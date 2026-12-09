import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { SafetyIncident } from '../types';
import {
  AlertTriangle,
  Globe,
  Locate,
  MapPin,
  PlusCircle,
  Satellite,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { localizeIncident } from '../i18n/catalogTranslations';
import {
  buildDirectionsUrl,
  calculateDistanceKm,
  formatCoordsPair,
  formatDistanceKm,
} from '../utils/activityLocation';

interface SafetyMapProps {
  incidents: SafetyIncident[];
  onAddIncident: (incident: Omit<SafetyIncident, 'id' | 'reportedAt'>) => void;
}

type SafetyFilterType = 'ALL' | SafetyIncident['type'];

function escapeHtml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const SafetyMap: React.FC<SafetyMapProps> = ({ incidents, onAddIncident }) => {
  const { lang, tr } = useLanguage();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const baseLayerRef = useRef<L.TileLayer | null>(null);
  const incidentsLayerRef = useRef<L.LayerGroup | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);
  const draftPinLayerRef = useRef<L.LayerGroup | null>(null);

  const [basemapStyle, setBasemapStyle] = useState<'standard' | 'satellite'>('standard');
  const [filterType, setFilterType] = useState<SafetyFilterType>('ALL');
  const [showReportForm, setShowReportForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newType, setNewType] = useState<SafetyIncident['type']>('flood');
  const [newSeverity, setNewSeverity] = useState<SafetyIncident['severity']>('medium');
  const [currentCoords, setCurrentCoords] = useState<[number, number]>([0.575, 9.35]);
  const [userGpsCoords, setUserGpsCoords] = useState<[number, number] | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [mapReadySeq, setMapReadySeq] = useState(0);

  const showReportFormRef = useRef(showReportForm);
  showReportFormRef.current = showReportForm;

  const filteredIncidents = useMemo(
    () =>
      filterType === 'ALL'
        ? incidents
        : incidents.filter((inc) => inc.type === filterType),
    [filterType, incidents]
  );

  // 1. Initialize Leaflet map ONCE
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    let isDisposed = false;
    const map = L.map(container, {
      zoomControl: false,
      attributionControl: false,
      minZoom: 5,
      maxZoom: 18,
    }).setView([0.575, 9.35], 11);

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.scale({ imperial: false, maxWidth: 110, position: 'bottomleft' }).addTo(map);

    incidentsLayerRef.current = L.layerGroup().addTo(map);
    userLayerRef.current = L.layerGroup().addTo(map);
    draftPinLayerRef.current = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (showReportFormRef.current) {
        setCurrentCoords([Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5))]);
      }
    });

    mapInstanceRef.current = map;
    setMapReadySeq((prev) => prev + 1);

    // Best-effort initial geolocation
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (isDisposed || mapInstanceRef.current !== map || !container.isConnected) return;
          const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
          setUserGpsCoords(coords);
          if (!showReportFormRef.current) {
            setCurrentCoords(coords);
          }
        },
        () => {},
        { enableHighAccuracy: false, timeout: 7000 }
      );
    }

    const timer = setTimeout(() => {
      if (!isDisposed && mapInstanceRef.current === map && container.isConnected) {
        map.invalidateSize();
      }
    }, 240);

    return () => {
      isDisposed = true;
      clearTimeout(timer);
      baseLayerRef.current = null;
      incidentsLayerRef.current = null;
      userLayerRef.current = null;
      draftPinLayerRef.current = null;
      if (mapInstanceRef.current === map) {
        map.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // 2. Basemap switcher (Plan vs Satellite)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (baseLayerRef.current) {
      map.removeLayer(baseLayerRef.current);
      baseLayerRef.current = null;
    }

    const tileLayer =
      basemapStyle === 'satellite'
        ? L.tileLayer(
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
            { maxZoom: 18 }
          )
        : L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 });

    tileLayer.addTo(map);
    tileLayer.bringToBack();
    baseLayerRef.current = tileLayer;
  }, [basemapStyle, mapReadySeq]);

  // 3. Render Incident & Ranger Station Markers cleanly without resetting viewport
  useEffect(() => {
    const layer = incidentsLayerRef.current;
    if (!layer || !mapInstanceRef.current) return;
    layer.clearLayers();

    filteredIncidents.forEach((rawInc) => {
      const inc = localizeIncident(rawInc, lang);
      let pinColor = '#ef4444';
      let pinIcon = '⚠️';

      if (inc.type === 'ranger_station') {
        pinColor = '#10b981';
        pinIcon = '🛡️';
      } else if (inc.type === 'wildlife') {
        pinColor = '#f59e0b';
        pinIcon = '🐘';
      } else if (inc.type === 'trail_blocked') {
        pinColor = '#f97316';
        pinIcon = '🪵';
      } else if (inc.type === 'medical') {
        pinColor = '#dc2626';
        pinIcon = '🩹';
      }

      const customIcon = L.divIcon({
        className: 'safety-pin',
        html: `
          <div style="background: ${pinColor}; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0,0,0,0.45); border: 2px solid #ffffff; font-size: 14px; cursor: pointer;">
            ${pinIcon}
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        popupAnchor: [0, -16],
      });

      const marker = L.marker(inc.coords, { icon: customIcon }).addTo(layer);
      const severityBadge =
        inc.severity === 'high'
          ? tr('ÉLEVÉ', 'HIGH', 'مرتفع')
          : inc.severity === 'medium'
          ? tr('MOYEN', 'MEDIUM', 'متوسط')
          : tr('FAIBLE', 'LOW', 'منخفض');

      const distLabel = userGpsCoords
        ? formatDistanceKm(calculateDistanceKm(userGpsCoords, inc.coords))
        : null;
      const dirUrl = buildDirectionsUrl(inc.coords);

      marker.bindPopup(`
        <div class="mangorema-popup">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">
            <span style="font-size:9px;font-weight:800;padding:2px 6px;border-radius:5px;background:${
              inc.severity === 'high' ? '#dc2626' : '#d97706'
            };color:#ffffff;">
              ${escapeHtml(severityBadge)}
            </span>
            ${
              inc.verifiedByANPN
                ? `<span style="font-size:10px;color:#059669;font-weight:800;">✓ ${escapeHtml(
                    tr('Validé ANPN', 'ANPN Verified', 'معتمد من ANPN')
                  )}</span>`
                : `<span style="font-size:10px;color:#64748b;font-weight:600;">${escapeHtml(
                    tr('Signalement usager', 'User report', 'بلاغ مستخدم')
                  )}</span>`
            }
          </div>
          <h4 class="mangorema-popup-title">${escapeHtml(inc.title)}</h4>
          <p class="mangorema-popup-desc">${escapeHtml(inc.description)}</p>
          <p class="mangorema-popup-meta">${escapeHtml(inc.reportedAt)}${
        distLabel ? ` · 📍 ${escapeHtml(distLabel)}` : ''
      }</p>
          <div class="mangorema-popup-divider">
            <a href="${dirUrl}" target="_blank" rel="noopener noreferrer" class="mangorema-popup-btn-secondary">${escapeHtml(
        tr('Itinéraire GPS', 'GPS Directions', 'الاتجاهات GPS')
      )}</a>
          </div>
        </div>
      `);
    });
  }, [filteredIncidents, lang, mapReadySeq, tr, userGpsCoords]);

  // 4. Render User Live GPS Marker
  useEffect(() => {
    const layer = userLayerRef.current;
    if (!layer || !mapInstanceRef.current) return;
    layer.clearLayers();
    if (!userGpsCoords) return;

    L.circle(userGpsCoords, {
      radius: 300,
      color: '#0284c7',
      fillColor: '#38bdf8',
      fillOpacity: 0.16,
      weight: 1.5,
    }).addTo(layer);

    L.circleMarker(userGpsCoords, {
      radius: 7,
      color: '#ffffff',
      fillColor: '#0284c7',
      fillOpacity: 0.95,
      weight: 2,
    })
      .addTo(layer)
      .bindPopup(
        `<div class="mangorema-popup"><strong class="mangorema-popup-title">📍 ${escapeHtml(
          tr('Votre position actuelle', 'Your current location', 'موقعك الحالي')
        )}</strong><p class="mangorema-popup-meta">${escapeHtml(
          formatCoordsPair(userGpsCoords)
        )}</p></div>`
      );
  }, [mapReadySeq, tr, userGpsCoords]);

  // 5. Draft Pin Marker when reporting an incident
  useEffect(() => {
    const layer = draftPinLayerRef.current;
    if (!layer || !mapInstanceRef.current) return;
    layer.clearLayers();
    if (!showReportForm) return;

    const draftIcon = L.divIcon({
      className: 'safety-draft-pin',
      html: `<div style="background:#f59e0b;color:#080B09;width:30px;height:30px;border-radius:50%;border:2px solid #ffffff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:14px;box-shadow:0 4px 12px rgba(245,158,11,0.6);">⌖</div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 15],
    });
    L.marker(currentCoords, { icon: draftIcon }).addTo(layer);
  }, [currentCoords, mapReadySeq, showReportForm]);

  const handleLocateMe = () => {
    if (!navigator.geolocation) return;
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setUserGpsCoords(coords);
        setCurrentCoords(coords);
        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo(coords, 13, { duration: 0.7 });
        }
      },
      () => {
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    onAddIncident({
      title: newTitle.trim(),
      description:
        newDesc.trim() ||
        tr(
          'Signalement terrain transmis par un randonneur MANGOREMA.',
          'Field alert submitted by a MANGOREMA hiker.',
          'بلاغ ميداني مُرسل من متجول MANGOREMA.'
        ),
      type: newType,
      severity: newSeverity,
      coords: currentCoords,
      verifiedByANPN: false,
    });

    setNewTitle('');
    setNewDesc('');
    setShowReportForm(false);
  };

  const filterChips: Array<{ id: SafetyFilterType; label: string }> = [
    { id: 'ALL', label: `${tr('Tous', 'All', 'الكل')} (${incidents.length})` },
    { id: 'flood', label: `⚠️ ${tr('Crues', 'Floods', 'فيضانات')}` },
    { id: 'wildlife', label: `🐘 ${tr('Faune', 'Wildlife', 'حياة برية')}` },
    { id: 'trail_blocked', label: `🪵 ${tr('Sentiers', 'Trails', 'مسارات')}` },
    { id: 'ranger_station', label: `🛡️ ${tr('Postes ANPN', 'ANPN Posts', 'مراكز ANPN')}` },
  ];

  return (
    <div className="space-y-3">
      {/* Quick Hazard Layer Filter */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        {filterChips.map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => setFilterType(chip.id)}
            className={`min-h-[38px] px-3 py-1 rounded-xl text-xs font-bold whitespace-nowrap border transition ${
              filterType === chip.id
                ? 'bg-red-600 text-white border-red-500 shadow-sm'
                : 'glass-card border-stone-200 dark:border-white/12 text-slate-700 dark:text-slate-300'
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      <div className="relative w-full rounded-2xl overflow-hidden border border-stone-200 dark:border-white/10 shadow-lg dark:shadow-xl bg-stone-100 dark:bg-slate-950">
        <div ref={mapContainerRef} className="w-full h-72 md:h-96" />

        {/* Floating Top-Start Basemap Switcher */}
        <div className="absolute top-3 start-3 z-[400] flex items-center gap-1.5 flex-wrap max-w-[68%]">
          <div className="bg-white/95 dark:bg-[#121614]/95 backdrop-blur-md p-1 rounded-xl border border-stone-200 dark:border-white/10 flex items-center gap-0.5 shadow-md">
            <button
              type="button"
              onClick={() => setBasemapStyle('standard')}
              className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition ${
                basemapStyle === 'standard'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{tr('Plan', 'Map', 'خريطة')}</span>
            </button>
            <button
              type="button"
              onClick={() => setBasemapStyle('satellite')}
              className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition ${
                basemapStyle === 'satellite'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              <Satellite className="w-3.5 h-3.5" />
              <span>{tr('Satellite', 'Satellite', 'أقمار')}</span>
            </button>
          </div>
        </div>

        {/* Top-End Controls: Locate Me + Add Report */}
        <div className="absolute top-3 end-3 z-[400] flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleLocateMe}
            disabled={isLocating}
            aria-label={tr('Me localiser en direct', 'Locate me live', 'تحديد موقعي مباشرة')}
            title={tr('Me localiser en direct', 'Locate me live', 'تحديد موقعي مباشرة')}
            className="w-10 h-10 rounded-xl bg-white/95 dark:bg-[#121614]/95 backdrop-blur-md border border-stone-200 dark:border-white/10 text-amber-700 dark:text-amber-400 flex items-center justify-center shadow-lg transition active:scale-95"
          >
            <Locate className={`w-4 h-4 ${isLocating ? 'animate-spin text-emerald-500' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => setShowReportForm(!showReportForm)}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg transition active:scale-95"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>{tr('Signaler', 'Report', 'إبلاغ')}</span>
          </button>
        </div>

        {/* Tap-to-pin hint banner when report form is open */}
        {showReportForm && (
          <div className="absolute bottom-11 start-3 z-[400] bg-amber-500 text-slate-950 text-[11px] font-bold px-3 py-1.5 rounded-xl shadow-lg flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span>
              {tr(
                'Touchez la carte pour ajuster le point exact',
                'Tap map to adjust exact hazard point',
                'اضغط على الخريطة لضبط موقع الخطر'
              )}
            </span>
          </div>
        )}

        {/* Legend */}
        <div className="bg-white dark:bg-[#121614] border-t border-stone-200 dark:border-white/10 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="text-sm">⚠️</span>{' '}
              {tr('Crue / Inondation', 'Flood / High water', 'فيضان / ارتفاع المياه')}
            </span>
            <span className="flex items-center gap-1">
              <span className="text-sm">🐘</span>{' '}
              {tr('Faune active', 'Active wildlife', 'حياة برية نشطة')}
            </span>
            <span className="flex items-center gap-1">
              <span className="text-sm">🛡️</span>{' '}
              {tr('Poste Secours', 'Ranger Post', 'مركز إنقاذ')}
            </span>
          </div>
          <span className="text-emerald-700 dark:text-emerald-400 font-medium text-[10px]">
            {tr('Ligne VHF 1404 active', 'VHF Line 1404 active', 'خط الطوارئ VHF 1404 نشط')}
          </span>
        </div>
      </div>

      {/* Incident Form Modal / Drawer */}
      {showReportForm && (
        <form
          onSubmit={handleSubmitReport}
          className="bg-white dark:bg-[#121614] border border-amber-500/50 dark:border-amber-600/40 rounded-2xl p-4 space-y-3 shadow-lg animate-in fade-in"
        >
          <div className="flex items-center justify-between border-b border-stone-200 dark:border-white/10 pb-2">
            <h4 className="font-bold text-sm text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-500" />
              {tr(
                'Signaler un risque ou obstacle sur le sentier',
                'Report a trail hazard or obstacle',
                'الإبلاغ عن خطر أو عائق على المسار'
              )}
            </h4>
            <button
              type="button"
              onClick={() => setShowReportForm(false)}
              className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              {tr('Annuler', 'Cancel', 'إلغاء')}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-1">
                {tr("Type d'aléa :", 'Hazard type:', 'نوع الخطر:')}
              </label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as SafetyIncident['type'])}
                className="w-full bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-white/10 rounded-lg p-2 text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:border-amber-500"
              >
                <option value="flood">
                  🌊 {tr('Crue / Rivière impraticable', 'Flood / Impassable river', 'فيضان / نهر غير صالح للعبور')}
                </option>
                <option value="wildlife">
                  🐘 {tr('Faune dangereuse (éléphants/buffles)', 'Dangerous wildlife (elephants/buffaloes)', 'حيوانات برية خطيرة (أفيال/جاموس)')}
                </option>
                <option value="trail_blocked">
                  🪵 {tr('Arbre couché / Éboulement', 'Fallen tree / Landslide', 'شجرة ساقطة / انهيار')}
                </option>
                <option value="medical">
                  🩹 {tr('Blessure / Assistance requise', 'Injury / Assistance needed', 'إصابة / بحاجة لمساعدة')}
                </option>
              </select>
            </div>
            <div>
              <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-1">
                {tr("Niveau d'urgence :", 'Urgency level:', 'مستوى الطوارئ:')}
              </label>
              <select
                value={newSeverity}
                onChange={(e) => setNewSeverity(e.target.value as SafetyIncident['severity'])}
                className="w-full bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-white/10 rounded-lg p-2 text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:border-amber-500"
              >
                <option value="low">{tr('Faible (Informatif)', 'Low (Advisory)', 'منخفض (إعلامي)')}</option>
                <option value="medium">{tr('Moyen (Ralentissement / Risque)', 'Medium (Delay / Risk)', 'متوسط (بطء / خطر)')}</option>
                <option value="high">{tr('Élevé (Danger direct)', 'High (Direct danger)', 'مرتفع (خطر مباشر)')}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-1">
              {tr('Titre court :', 'Short title:', 'عنوان قصير:')}
            </label>
            <input
              type="text"
              placeholder={tr(
                'Ex: Pont de lianes détérioré au km 6',
                'E.g.: Damaged vine bridge at km 6',
                'مثال: تضرر جسر اللبلاب عند الكيلومتر 6'
              )}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              required
              className="w-full bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-white/10 rounded-lg p-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-1">
              {tr('Précisions utiles pour les écogardes :', 'Helpful details for rangers:', 'تفاصيل مفيدة لحراس الغابة:')}
            </label>
            <textarea
              rows={2}
              placeholder={tr(
                'Description du lieu, repères visuels...',
                'Location description, visual landmarks...',
                'وصف الموقع والمعالم المرئية...'
              )}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="w-full bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-white/10 rounded-lg p-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 pt-1">
            <span>
              {tr(
                'GPS sélectionné (touchez la carte pour ajuster)',
                'Selected GPS (tap map to adjust)',
                'إحداثيات GPS المحددة (اضغط على الخريطة للتعديل)'
              )}
            </span>
            <span className="font-mono text-amber-700 dark:text-amber-400 tabular-nums">
              [{currentCoords[0].toFixed(4)}, {currentCoords[1].toFixed(4)}]
            </span>
          </div>

          <button
            type="submit"
            className="w-full min-h-[44px] py-2.5 bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold rounded-xl text-xs uppercase tracking-wider transition"
          >
            {tr('Diffuser le signalement aux randonneurs', 'Broadcast alert to hikers', 'نشر البلاغ للمتجولين')}
          </button>
        </form>
      )}
    </div>
  );
};
