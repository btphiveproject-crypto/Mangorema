/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Compass,
  Crosshair,
  ExternalLink,
  Gauge,
  LocateFixed,
  Navigation,
  PauseCircle,
  Radio,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { ActivityLiveLocation, LiveLocationStatus } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { buildDirectionsUrl, formatCoordsPair } from '../utils/activityLocation';
import { formatLivePingAge } from '../utils/liveLocation';

interface SuperadminLiveTrackingModalProps {
  isOpen: boolean;
  onClose: () => void;
  locations: ActivityLiveLocation[];
  wsConnected: boolean;
  onUpdateStatus: (locationId: string, status: LiveLocationStatus, note?: string) => Promise<void>;
  onDeleteLocation: (locationId: string) => Promise<void>;
}

const GABON_DEFAULT_CENTER: [number, number] = [0.42, 10.2];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getStatusVisuals(status: LiveLocationStatus) {
  switch (status) {
    case 'SOS':
      return {
        color: '#ef4444',
        ring: 'rgba(239, 68, 68, 0.35)',
        badgeClass: 'bg-rose-500/20 text-rose-200 border-rose-500/50',
      };
    case 'PAUSED':
      return {
        color: '#f59e0b',
        ring: 'rgba(245, 158, 11, 0.25)',
        badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-500/40',
      };
    case 'ENDED':
      return {
        color: '#64748b',
        ring: 'rgba(100, 116, 139, 0.2)',
        badgeClass: 'bg-slate-500/20 text-slate-300 border-slate-500/35',
      };
    case 'ACTIVE':
    default:
      return {
        color: '#10b981',
        ring: 'rgba(16, 185, 129, 0.28)',
        badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-500/45',
      };
  }
}

export const SuperadminLiveTrackingModal: React.FC<SuperadminLiveTrackingModalProps> = ({
  isOpen,
  onClose,
  locations,
  wsConnected,
  onUpdateStatus,
  onDeleteLocation,
}) => {
  const { lang, tr } = useLanguage();
  const isOnline = useOnlineStatus();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | LiveLocationStatus>('ALL');
  const [activityFilter, setActivityFilter] = useState<string>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isPurgingEnded, setIsPurgingEnded] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const hasFittedInitialRef = useRef(false);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 5000);
    return () => window.clearInterval(timer);
  }, [isOpen]);

  const counts = useMemo(() => {
    let active = 0;
    let sos = 0;
    let paused = 0;
    let ended = 0;
    for (const loc of locations) {
      if (loc.status === 'SOS') sos += 1;
      else if (loc.status === 'ACTIVE') active += 1;
      else if (loc.status === 'PAUSED') paused += 1;
      else ended += 1;
    }
    return { active, sos, paused, ended, total: locations.length };
  }, [locations]);

  const activityOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const loc of locations) {
      if (!map.has(loc.activityId)) {
        map.set(loc.activityId, loc.activityTitle);
      }
    }
    return Array.from(map.entries());
  }, [locations]);

  const filteredLocations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return locations.filter((loc) => {
      if (statusFilter !== 'ALL' && loc.status !== statusFilter) return false;
      if (activityFilter !== 'ALL' && loc.activityId !== activityFilter) return false;
      if (!q) return true;
      return (
        loc.userName.toLowerCase().includes(q) ||
        loc.activityTitle.toLowerCase().includes(q) ||
        loc.parkName.toLowerCase().includes(q) ||
        (loc.note || '').toLowerCase().includes(q)
      );
    });
  }, [locations, searchQuery, statusFilter, activityFilter]);

  // Initialize Leaflet map when modal opens
  useEffect(() => {
    if (!isOpen) {
      hasFittedInitialRef.current = false;
      return;
    }
    const container = mapContainerRef.current;
    if (!container) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    }

    const map = L.map(container, {
      zoomControl: false,
      attributionControl: false,
    }).setView(GABON_DEFAULT_CENTER, 7);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    if (isOnline) {
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
      }).addTo(map);
    }

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = layerGroup;

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 180);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, [isOpen, isOnline]);

  // Sync Leaflet markers whenever filteredLocations or selection changes
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!isOpen || !map || !layer) return;

    layer.clearLayers();
    const boundsPoints: [number, number][] = [];

    for (const loc of filteredLocations) {
      if (
        typeof loc.lat !== 'number' ||
        typeof loc.lng !== 'number' ||
        !Number.isFinite(loc.lat) ||
        !Number.isFinite(loc.lng)
      ) {
        continue;
      }

      const visuals = getStatusVisuals(loc.status);
      const isSelected = selectedId === loc.id;
      boundsPoints.push([loc.lat, loc.lng]);

      if (typeof loc.accuracyM === 'number' && loc.accuracyM > 0 && loc.status !== 'ENDED') {
        L.circle([loc.lat, loc.lng], {
          radius: Math.min(loc.accuracyM, 1200),
          color: visuals.color,
          fillColor: visuals.color,
          fillOpacity: 0.12,
          weight: 1,
          opacity: 0.45,
        }).addTo(layer);
      }

      const initial = escapeHtml((loc.userName || 'E').trim().charAt(0).toUpperCase() || 'E');
      const iconHtml = `
        <div style="position:relative;display:flex;align-items:center;justify-content:center;width:${isSelected ? 40 : 34}px;height:${isSelected ? 40 : 34}px;">
          <span style="position:absolute;inset:0;border-radius:9999px;background:${visuals.ring};${loc.status === 'SOS' ? 'animation:ping 1.2s cubic-bezier(0,0,0.2,1) infinite;' : ''}"></span>
          <span style="position:relative;display:flex;align-items:center;justify-content:center;width:${isSelected ? 30 : 26}px;height:${isSelected ? 30 : 26}px;border-radius:9999px;background:${visuals.color};color:#fff;font-weight:800;font-size:12px;border:2px solid ${isSelected ? '#ffffff' : 'rgba(15,23,42,0.85)'};box-shadow:0 6px 16px rgba(0,0,0,0.45);">
            ${initial}
          </span>
        </div>
      `;

      const marker = L.marker([loc.lat, loc.lng], {
        icon: L.divIcon({
          className: 'mangorema-live-pin',
          html: iconHtml,
          iconSize: [isSelected ? 40 : 34, isSelected ? 40 : 34],
          iconAnchor: [isSelected ? 20 : 17, isSelected ? 20 : 17],
        }),
      });

      const ageText = formatLivePingAge(loc.updatedAtMs, nowMs, lang);
      const speedText =
        typeof loc.speedKmh === 'number' ? `${loc.speedKmh.toFixed(1)} km/h` : '—';
      const accText = typeof loc.accuracyM === 'number' ? `±${Math.round(loc.accuracyM)} m` : '—';

      marker.bindPopup(
        `<div style="min-width:190px;font-family:system-ui,sans-serif;color:#0f172a;">
          <div style="font-weight:800;font-size:13px;margin-bottom:2px;">${escapeHtml(loc.userName)}</div>
          <div style="font-size:11px;color:#475569;margin-bottom:6px;">${escapeHtml(loc.activityTitle)}</div>
          <div style="font-size:11px;display:flex;justify-content:space-between;gap:8px;">
            <span><strong>Status:</strong> ${escapeHtml(loc.status)}</span>
            <span><strong>MAJ:</strong> ${escapeHtml(ageText)}</span>
          </div>
          <div style="font-size:11px;display:flex;justify-content:space-between;gap:8px;margin-top:2px;">
            <span><strong>GPS:</strong> ${escapeHtml(accText)}</span>
            <span><strong>Vitesse:</strong> ${escapeHtml(speedText)}</span>
          </div>
          ${
            loc.note
              ? `<div style="margin-top:6px;padding:4px 6px;border-radius:6px;background:#fef2f2;color:#991b1b;font-size:11px;">${escapeHtml(loc.note)}</div>`
              : ''
          }
        </div>`
      );

      marker.on('click', () => {
        setSelectedId(loc.id);
      });

      marker.addTo(layer);
    }

    if (boundsPoints.length > 0 && !hasFittedInitialRef.current) {
      hasFittedInitialRef.current = true;
      if (boundsPoints.length === 1) {
        map.setView(boundsPoints[0], 14);
      } else {
        map.fitBounds(L.latLngBounds(boundsPoints), { padding: [44, 44], maxZoom: 15 });
      }
    }
  }, [isOpen, filteredLocations, selectedId, nowMs, lang]);

  const handleFocusLocation = (loc: ActivityLiveLocation) => {
    setSelectedId(loc.id);
    if (mapRef.current) {
      mapRef.current.flyTo([loc.lat, loc.lng], 15, { duration: 0.7 });
    }
  };

  const handleFitAll = () => {
    const map = mapRef.current;
    if (!map) return;
    const pts = filteredLocations
      .filter((l) => Number.isFinite(l.lat) && Number.isFinite(l.lng))
      .map((l): [number, number] => [l.lat, l.lng]);
    if (pts.length === 0) {
      map.flyTo(GABON_DEFAULT_CENTER, 7, { duration: 0.6 });
      return;
    }
    if (pts.length === 1) {
      map.flyTo(pts[0], 14, { duration: 0.6 });
      return;
    }
    map.fitBounds(L.latLngBounds(pts), { padding: [44, 44], maxZoom: 15 });
  };

  const handleStatusChange = async (
    loc: ActivityLiveLocation,
    nextStatus: LiveLocationStatus,
    note?: string
  ) => {
    setBusyId(loc.id);
    try {
      await onUpdateStatus(loc.id, nextStatus, note);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (locId: string) => {
    setBusyId(locId);
    try {
      await onDeleteLocation(locId);
      if (selectedId === locId) setSelectedId(null);
    } finally {
      setBusyId(null);
    }
  };

  const handlePurgeEnded = async () => {
    const endedList = locations.filter((l) => l.status === 'ENDED');
    if (endedList.length === 0) return;
    setIsPurgingEnded(true);
    try {
      for (const item of endedList) {
        await onDeleteLocation(item.id);
      }
    } finally {
      setIsPurgingEnded(false);
    }
  };

  if (!isOpen) return null;

  const statusLabel = (s: LiveLocationStatus) => {
    switch (s) {
      case 'SOS':
        return tr('ALERTE SOS', 'SOS ALERT', 'تنبيه طوارئ');
      case 'PAUSED':
        return tr('En pause', 'Paused', 'متوقف مؤقتًا');
      case 'ENDED':
        return tr('Terminé', 'Ended', 'انتهى');
      case 'ACTIVE':
      default:
        return tr('En direct', 'Live', 'مباشر');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1300] flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-label={tr('Suivi GPS Superadmin', 'Superadmin Live GPS', 'تتبع GPS للمشرف')}
    >
      <div className="glass-modal w-full max-w-6xl h-[92vh] max-h-[860px] rounded-2xl border border-emerald-500/25 flex flex-col overflow-hidden shadow-2xl">
        {/* Top Header Bar */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-white/10 bg-white/[0.03] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-300">
              <Radio className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-white font-serif-display">
                  {tr(
                    'Centre de Suivi GPS Live — Superadmin',
                    'Superadmin Live GPS Monitoring',
                    'مركز مراقبة GPS المباشر — المشرف الأعلى'
                  )}
                </h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-200 border border-amber-500/30">
                  <ShieldCheck className="w-3 h-3" />
                  {tr('Accès Restreint', 'Restricted Access', 'وصول مقيد')}
                </span>
                {wsConnected && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                    WS Live
                  </span>
                )}
              </div>
              <p className="text-xs text-white/60">
                {tr(
                  'Position en temps réel des participants ayant activé le partage pendant leur activité.',
                  'Real-time GPS positions of participants actively sharing during expeditions.',
                  'المواقع الفورية للمشاركين الذين فعّلوا المشاركة أثناء الأنشطة.'
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {counts.ended > 0 && (
              <button
                type="button"
                onClick={handlePurgeEnded}
                disabled={isPurgingEnded}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 text-white/80 border border-white/15 transition-colors disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {tr(`Purger terminés (${counts.ended})`, `Clear ended (${counts.ended})`, `حذف المنتهية (${counts.ended})`)}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={tr('Fermer', 'Close', 'إغلاق')}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-white/80 hover:text-white border border-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* KPI & Filter Bar */}
        <div className="px-4 sm:px-6 py-2.5 border-b border-white/10 bg-black/20 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: 'ALL', label: tr(`Tous (${counts.total})`, `All (${counts.total})`, `الكل (${counts.total})`), cls: 'border-white/20 text-white/85' },
                { key: 'SOS', label: tr(`SOS (${counts.sos})`, `SOS (${counts.sos})`, `طوارئ (${counts.sos})`), cls: 'border-rose-500/40 text-rose-200' },
                { key: 'ACTIVE', label: tr(`En direct (${counts.active})`, `Live (${counts.active})`, `مباشر (${counts.active})`), cls: 'border-emerald-500/40 text-emerald-200' },
                { key: 'PAUSED', label: tr(`Pause (${counts.paused})`, `Paused (${counts.paused})`, `متوقف (${counts.paused})`), cls: 'border-amber-500/40 text-amber-200' },
                { key: 'ENDED', label: tr(`Terminés (${counts.ended})`, `Ended (${counts.ended})`, `منتهي (${counts.ended})`), cls: 'border-slate-500/40 text-slate-300' },
              ] as const
            ).map((chip) => {
              const selected = statusFilter === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => setStatusFilter(chip.key)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
                    selected
                      ? 'bg-white/15 border-white/40 text-white shadow-sm'
                      : `bg-white/[0.03] hover:bg-white/10 ${chip.cls}`
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 flex-1 sm:flex-initial justify-end">
            {activityOptions.length > 0 && (
              <select
                value={activityFilter}
                onChange={(e) => setActivityFilter(e.target.value)}
                aria-label={tr('Filtrer par activité', 'Filter by activity', 'تصفية حسب النشاط')}
                className="px-2.5 py-1.5 rounded-xl text-xs bg-white/5 border border-white/15 text-white focus:outline-none focus:border-emerald-500/50 max-w-[200px]"
              >
                <option value="ALL" className="bg-slate-900">
                  {tr('Toutes les activités', 'All activities', 'جميع الأنشطة')}
                </option>
                {activityOptions.map(([actId, title]) => (
                  <option key={actId} value={actId} className="bg-slate-900">
                    {title}
                  </option>
                ))}
              </select>
            )}

            <div className="relative min-w-[180px]">
              <Search className="w-3.5 h-3.5 text-white/40 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={tr('Participant, parc…', 'Participant, park…', 'مشارك، منتزه…')}
                className="w-full pl-8 pr-3 py-1.5 rounded-xl text-xs bg-white/5 border border-white/15 text-white placeholder:text-white/40 focus:outline-none focus:border-emerald-500/50"
              />
            </div>
          </div>
        </div>

        {/* Main Split Body: Map + Live Participant Feed */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Interactive Map Canvas */}
          <div className="lg:col-span-7 relative min-h-[260px] lg:min-h-0 bg-slate-950 border-b lg:border-b-0 lg:border-r border-white/10">
            <div ref={mapContainerRef} className="absolute inset-0 w-full h-full" />

            <div className="absolute top-3 left-3 z-[400] flex items-center gap-2">
              <button
                type="button"
                onClick={handleFitAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-950/85 hover:bg-slate-900 text-white border border-white/20 backdrop-blur-md shadow-lg transition-colors"
              >
                <Crosshair className="w-3.5 h-3.5 text-emerald-400" />
                {tr('Recentrer vue globale', 'Fit all markers', 'توسيط الخريطة')}
              </button>
            </div>

            {filteredLocations.length === 0 && (
              <div className="absolute inset-0 z-[390] pointer-events-none flex items-center justify-center p-4">
                <div className="px-4 py-3 rounded-2xl bg-slate-950/80 border border-white/15 backdrop-blur-md text-center max-w-sm">
                  <Users className="w-6 h-6 text-emerald-400 mx-auto mb-1.5" />
                  <p className="text-xs font-semibold text-white">
                    {tr(
                      'Aucun participant en direct pour ce filtre',
                      'No live participants for this filter',
                      'لا يوجد مشاركون مباشرون لهذا المرشح'
                    )}
                  </p>
                  <p className="text-[11px] text-white/60 mt-1">
                    {tr(
                      'Dès qu’un participant active « Partager GPS en direct » sur une sortie, sa position apparaît ici automatiquement.',
                      'As soon as a participant enables Live GPS sharing on an activity, their pin appears here automatically.',
                      'بمجرد تفعيل المشاركة المباشرة على نشاط ما، يظهر الموقع هنا تلقائيًا.'
                    )}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Live Telemetry Sidebar */}
          <div className="lg:col-span-5 overflow-y-auto p-3 sm:p-4 space-y-2.5 bg-black/25">
            {filteredLocations.length === 0 ? (
              <div className="p-6 text-center rounded-2xl border border-dashed border-white/15 text-white/60 text-xs">
                {tr(
                  'En attente de signaux GPS participants…',
                  'Waiting for participant GPS signals…',
                  'في انتظار إشارات GPS للمشاركين…'
                )}
              </div>
            ) : (
              filteredLocations.map((loc) => {
                const visuals = getStatusVisuals(loc.status);
                const isSelected = selectedId === loc.id;
                const isBusy = busyId === loc.id;
                const ageLabel = formatLivePingAge(loc.updatedAtMs, nowMs, lang);
                const isStale =
                  loc.status === 'ACTIVE' &&
                  typeof loc.updatedAtMs === 'number' &&
                  nowMs - loc.updatedAtMs > 120_000;

                return (
                  <div
                    key={loc.id}
                    className={`rounded-2xl p-3.5 border transition-all ${
                      loc.status === 'SOS'
                        ? 'bg-rose-950/35 border-rose-500/60 shadow-lg shadow-rose-950/30'
                        : isSelected
                          ? 'bg-emerald-950/30 border-emerald-400/50'
                          : 'bg-white/[0.04] border-white/10 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleFocusLocation(loc)}
                        className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                      >
                        {loc.userAvatar ? (
                          <img
                            src={loc.userAvatar}
                            alt={loc.userName}
                            className="w-9 h-9 rounded-full object-cover border border-white/20 shrink-0"
                          />
                        ) : (
                          <div
                            className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 border border-white/20"
                            style={{ backgroundColor: visuals.color }}
                          >
                            {(loc.userName || 'E').trim().charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-bold text-white truncate">
                              {loc.userName}
                            </span>
                            {isStale && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-200 border border-amber-500/30">
                                {tr('Signal lent', 'Stale', 'بطيء')}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-white/65 truncate">
                            {loc.activityTitle} · {loc.parkName}
                          </p>
                        </div>
                      </button>

                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border shrink-0 ${visuals.badgeClass}`}
                      >
                        {loc.status === 'SOS' && <AlertTriangle className="w-3 h-3 animate-pulse" />}
                        {loc.status === 'PAUSED' && <PauseCircle className="w-3 h-3" />}
                        {statusLabel(loc.status)}
                      </span>
                    </div>

                    {loc.note && (
                      <div className="mt-2 px-2.5 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-[11px] text-rose-100">
                        {loc.note}
                      </div>
                    )}

                    <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px] text-white/75">
                      <div className="flex items-center gap-1 bg-black/25 rounded-lg px-2 py-1">
                        <Clock className="w-3 h-3 text-emerald-300 shrink-0" />
                        <span className="truncate">{ageLabel}</span>
                      </div>
                      <div className="flex items-center gap-1 bg-black/25 rounded-lg px-2 py-1">
                        <LocateFixed className="w-3 h-3 text-sky-300 shrink-0" />
                        <span className="truncate">
                          {typeof loc.accuracyM === 'number' ? `±${Math.round(loc.accuracyM)}m` : 'GPS'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 bg-black/25 rounded-lg px-2 py-1">
                        <Gauge className="w-3 h-3 text-amber-300 shrink-0" />
                        <span className="truncate">
                          {typeof loc.speedKmh === 'number' ? `${loc.speedKmh} km/h` : '0 km/h'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 bg-black/25 rounded-lg px-2 py-1">
                        <Compass className="w-3 h-3 text-purple-300 shrink-0" />
                        <span className="truncate">{formatCoordsPair([loc.lat, loc.lng])}</span>
                      </div>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleFocusLocation(loc)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 border border-emerald-500/30 transition-colors"
                      >
                        <Navigation className="w-3 h-3" />
                        {tr('Centrer', 'Focus', 'تحديد')}
                      </button>

                      <a
                        href={buildDirectionsUrl([loc.lat, loc.lng])}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white/5 hover:bg-white/10 text-white/80 border border-white/15 transition-colors"
                      >
                        <ExternalLink className="w-3 h-3" />
                        Maps
                      </a>

                      {loc.status === 'SOS' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleStatusChange(
                              loc,
                              'ACTIVE',
                              tr(
                                'SOS pris en charge par superadmin',
                                'SOS acknowledged by superadmin',
                                'تمت معالجة الطوارئ من المشرف'
                              )
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 border border-amber-500/40 transition-colors disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          {tr('Résoudre SOS', 'Resolve SOS', 'حل الطوارئ')}
                        </button>
                      )}

                      {loc.status !== 'ENDED' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatusChange(loc, 'ENDED')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white/5 hover:bg-white/10 text-white/75 border border-white/15 transition-colors disabled:opacity-50"
                        >
                          {tr('Clôturer', 'End', 'إنهاء')}
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDelete(loc.id)}
                        aria-label={tr('Supprimer session GPS', 'Delete GPS session', 'حذف جلسة GPS')}
                        className="ml-auto inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-200 border border-rose-500/25 transition-colors disabled:opacity-50"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
