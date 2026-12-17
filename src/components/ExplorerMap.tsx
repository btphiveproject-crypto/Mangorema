import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  ActivitySiteCategory,
  CommunityTrail,
  EcoOrganization,
  ExpeditionEvent,
  FriendLocationShare,
  GabonActivitySite,
  MapFieldMarker,
  MapFieldMarkerKind,
  OfflineParkMapData,
  ShuttleLiveLocation,
  ShuttleService,
  UserLocationPrivacySettings,
} from '../types';
import {
  Check,
  Compass,
  Download,
  ExternalLink,
  Ghost,
  Globe,
  HardDrive,
  Layers,
  Locate,
  Lock,
  MapPin,
  Maximize2,
  Minimize2,
  Mountain,
  Route,
  Satellite,
  Search,
  Settings,
  Trash2,
  Undo2,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { localizeEvent, localizeShuttle } from '../i18n/catalogTranslations';
import { getShuttleStops } from '../utils/shuttleFilters';
import {
  isAccommodationCategory,
  isSiteEligibleInTouristZone,
  localizeActivitySite,
} from '../data/activitySites';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import {
  buildDirectionsUrl,
  calculateDistanceKm,
  calculateTrailDistanceKm,
  findNearestGabonPark,
  formatCoordsPair,
  formatDistanceKm,
} from '../utils/activityLocation';
import { formatContextBadgeLabel, isGhostModeCurrentlyActive } from '../utils/locationPrivacy';
import { getCatalogParkMapData } from '../utils/offlineMapStorage';
import { buildNgoMapCampaignPins } from '../utils/volunteerGamification';
import { sanitizeImageUrl } from '../utils/urlSecurity';
import {
  MAP_MARKER_META,
  MapFieldComposerModal,
  MapMarkerDraftInput,
  TrailDraftInput,
} from './MapFieldComposerModal';

export type MapBasemapStyle = 'standard' | 'topo' | 'satellite';

interface ExplorerMapProps {
  events: ExpeditionEvent[];
  selectedPark: string;
  onSelectEvent: (event: ExpeditionEvent) => void;
  showActivityLocations?: boolean;
  onToggleActivityLocations?: () => void;
  userGpsCoords?: [number, number] | null;
  focusedEventId?: string | null;
  onClearFocusedEvent?: () => void;
  offlineMode?: boolean;
  onToggleOfflineMode?: () => void;
  offlineMaps?: Record<string, OfflineParkMapData>;
  onDownloadParkOffline?: (parkId: string) => void;
  isDownloadingPark?: boolean;
  friendLocations?: FriendLocationShare[];
  locationPrivacy?: UserLocationPrivacySettings;
  onOpenPrivacySettings?: () => void;
  activitySites?: GabonActivitySite[];
  showPaidActivitySites?: boolean;
  selectedActivitySiteCategory?: ActivitySiteCategory | 'ALL';
  focusedActivitySiteCoords?: [number, number] | null;
  communityTrails?: CommunityTrail[];
  mapFieldMarkers?: MapFieldMarker[];
  currentUserId?: string | null;
  isAdmin?: boolean;
  authUser?: { uid: string; displayName: string | null } | null;
  onSignInGoogle?: () => void;
  onSaveCommunityTrail?: (input: TrailDraftInput) => Promise<void>;
  onDeleteCommunityTrail?: (trail: CommunityTrail) => Promise<void>;
  onSaveMapFieldMarker?: (input: MapMarkerDraftInput) => Promise<void>;
  onDeleteMapFieldMarker?: (marker: MapFieldMarker) => Promise<void>;
  focusedMapCoords?: { coords: [number, number]; zoom?: number; key: number } | null;
  externalMapToolRequest?: {
    tool: 'draw_trail' | MapFieldMarkerKind;
    key: number;
  } | null;
  shuttles?: ShuttleService[];
  shuttleLiveLocations?: ShuttleLiveLocation[];
  ecoOrganizations?: EcoOrganization[];
  onBookAccommodation?: (site: GabonActivitySite) => void;
}

interface InspectedFeature {
  kind: 'trail' | 'waypoint' | 'site' | 'community_trail' | 'field_marker' | 'shuttle_stop' | 'shuttle_driver' | 'ngo_campaign';
  title: string;
  subtitle: string;
  meta?: string;
  description?: string;
  authorName?: string;
  photoUrl?: string;
  coords: [number, number];
  accentColor: string;
  trailItem?: CommunityTrail;
  markerItem?: MapFieldMarker;
  accommodationSite?: GabonActivitySite;
}

interface QuickSearchEntry {
  id: string;
  kindLabel: string;
  title: string;
  subtitle: string;
  coords: [number, number];
  zoom: number;
  eventId?: string;
}

const PARK_CENTERS: Record<string, { coords: [number, number]; zoom: number }> = {
  mondah: { coords: [0.5833, 9.35], zoom: 12 },
  ivindo: { coords: [0.5167, 12.7833], zoom: 12 },
  denis: { coords: [0.3, 9.38], zoom: 12 },
  cristal: { coords: [0.45, 10.2833], zoom: 12 },
  loango: { coords: [-2.1667, 9.5667], zoom: 11 },
  lope: { coords: [-0.2, 11.6], zoom: 12 },
  all: { coords: [-0.25, 10.7], zoom: 7 },
};

function escapeHtml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createOfflineTopoLayer(): L.GridLayer {
  const TopoGrid = L.GridLayer.extend({
    createTile(coords: L.Coords) {
      const tile = document.createElement('canvas');
      const size = this.getTileSize();
      tile.width = size.x;
      tile.height = size.y;
      const ctx = tile.getContext('2d');
      if (!ctx) return tile;

      ctx.fillStyle = '#0d1511';
      ctx.fillRect(0, 0, size.x, size.y);

      ctx.strokeStyle = 'rgba(16, 185, 129, 0.14)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        const radius = (size.x / 3) * i;
        ctx.arc(
          coords.x % 2 === 0 ? 0 : size.x,
          coords.y % 2 === 0 ? 0 : size.y,
          radius,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.lineWidth = 1;
      for (let p = 0; p < size.x; p += 64) {
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, size.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(size.x, p);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(217, 119, 6, 0.18)';
      ctx.strokeRect(0, 0, size.x, size.y);

      ctx.fillStyle = 'rgba(148, 163, 184, 0.34)';
      ctx.font = '10px monospace';
      ctx.fillText(`Z${coords.z} · ${coords.x}:${coords.y}`, 8, 16);

      return tile;
    },
  });

  return new (TopoGrid as unknown as { new (): L.GridLayer })();
}

export const ExplorerMap: React.FC<ExplorerMapProps> = ({
  events,
  selectedPark,
  onSelectEvent,
  showActivityLocations = true,
  onToggleActivityLocations,
  userGpsCoords = null,
  focusedEventId = null,
  onClearFocusedEvent,
  offlineMode = false,
  onToggleOfflineMode,
  offlineMaps = {},
  onDownloadParkOffline,
  isDownloadingPark = false,
  friendLocations = [],
  locationPrivacy,
  onOpenPrivacySettings,
  activitySites = [],
  showPaidActivitySites = false,
  selectedActivitySiteCategory = 'ALL',
  focusedActivitySiteCoords = null,
  communityTrails = [],
  mapFieldMarkers = [],
  currentUserId = null,
  isAdmin = false,
  authUser = null,
  onSignInGoogle,
  onSaveCommunityTrail,
  onDeleteCommunityTrail,
  onSaveMapFieldMarker,
  onDeleteMapFieldMarker,
  focusedMapCoords = null,
  externalMapToolRequest = null,
  shuttles = [],
  shuttleLiveLocations = [],
  ecoOrganizations = [],
  onBookAccommodation,
}) => {
  const { lang, locale, t, tr } = useLanguage();
  const isOnline = useOnlineStatus();
  const effectiveOffline = offlineMode || !isOnline;

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const baseLayerRef = useRef<L.Layer | null>(null);
  const parkLayerRef = useRef<L.LayerGroup | null>(null);
  const communityTrailsLayerRef = useRef<L.LayerGroup | null>(null);
  const fieldMarkersLayerRef = useRef<L.LayerGroup | null>(null);
  const shuttleLayerRef = useRef<L.LayerGroup | null>(null);
  const ngoLayerRef = useRef<L.LayerGroup | null>(null);
  const eventsLayerRef = useRef<L.LayerGroup | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);
  const friendMarkersLayerRef = useRef<L.LayerGroup | null>(null);
  const activitySitesLayerRef = useRef<L.LayerGroup | null>(null);
  const draftLayerRef = useRef<L.LayerGroup | null>(null);
  const eventMarkersRef = useRef<Record<string, L.Marker>>({});
  const onSelectEventRef = useRef(onSelectEvent);
  onSelectEventRef.current = onSelectEvent;

  const [basemapStyle, setBasemapStyle] = useState<MapBasemapStyle>('standard');
  const [tileWarning, setTileWarning] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLayersOpen, setIsLayersOpen] = useState(false);
  const [showTrailsLayer, setShowTrailsLayer] = useState(true);
  const [showCommunityTrailsLayer, setShowCommunityTrailsLayer] = useState(true);
  const [showRiverMarkersLayer, setShowRiverMarkersLayer] = useState(true);
  const [showWildlifeMarkersLayer, setShowWildlifeMarkersLayer] = useState(true);
  const [showTreeMarkersLayer, setShowTreeMarkersLayer] = useState(true);
  const [showFriendsLayer, setShowFriendsLayer] = useState(true);
  const [showSitesLayer, setShowSitesLayer] = useState(true);
  const [showShuttlesLayer, setShowShuttlesLayer] = useState(true);
  const [showNgoCampaignsLayer, setShowNgoCampaignsLayer] = useState(true);
  const [localGpsCoords, setLocalGpsCoords] = useState<[number, number] | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [inspectedFeature, setInspectedFeature] = useState<InspectedFeature | null>(null);
  const [isDeletingFeature, setIsDeletingFeature] = useState(false);
  const [mapReadySeq, setMapReadySeq] = useState(0);

  // Interactive Creation State (Trails + River / Wildlife / Tree Markers)
  const [mapMode, setMapMode] = useState<'browse' | 'draw_trail' | 'pin_marker'>('browse');
  const [draftTrailPoints, setDraftTrailPoints] = useState<[number, number][]>([]);
  const [draftMarkerKind, setDraftMarkerKind] = useState<MapFieldMarkerKind>('RIVER');
  const [draftPinCoords, setDraftPinCoords] = useState<[number, number] | null>(null);
  const [composerModal, setComposerModal] = useState<{
    open: boolean;
    mode: 'trail' | 'marker';
  }>({ open: false, mode: 'trail' });

  const activeGpsCoords = localGpsCoords || userGpsCoords;
  const ghostActive = locationPrivacy ? isGhostModeCurrentlyActive(locationPrivacy) : false;
  const draftTrailDistanceKm = useMemo(
    () => calculateTrailDistanceKm(draftTrailPoints),
    [draftTrailPoints]
  );

  const downloadedList = useMemo(() => Object.values(offlineMaps), [offlineMaps]);
  const catalogParks = useMemo(() => getCatalogParkMapData(), []);

  const selectedParkOfflineData =
    selectedPark === 'all'
      ? downloadedList[0] || null
      : downloadedList.find((m) => m.parkId === selectedPark) || null;

  const nearestPark = useMemo(
    () => (activeGpsCoords ? findNearestGabonPark(activeGpsCoords) : null),
    [activeGpsCoords]
  );

  // Quick-jump search index (Parks + Events + Unlocked Outdoor Sites)
  const searchResults = useMemo<QuickSearchEntry[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    const list: QuickSearchEntry[] = [];

    catalogParks.forEach((park) => {
      list.push({
        id: `park-${park.parkId}`,
        kindLabel: tr('Parc National', 'National Park', 'محمية وطنية'),
        title: park.name,
        subtitle: park.region,
        coords: park.centerCoords,
        zoom: park.zoom,
      });
      park.trails.forEach((trail) => {
        list.push({
          id: `trail-${trail.id}`,
          kindLabel: tr('Sentier GPS', 'GPS Trail', 'مسار GPS'),
          title: trail.name,
          subtitle: `${trail.distanceKm} km · +${trail.elevationM}m · ${park.name}`,
          coords: trail.coords[Math.floor(trail.coords.length / 2)] || park.centerCoords,
          zoom: 13,
        });
      });
    });

    if (showActivityLocations) {
      events
        .filter((e) => e.locationEnabled !== false)
        .forEach((rawEvt) => {
          const evt = localizeEvent(rawEvt, lang);
          list.push({
            id: `evt-${evt.id}`,
            kindLabel: tr('Sortie', 'Expedition', 'رحلة'),
            title: evt.title,
            subtitle: `${evt.parkName} · ${evt.date}`,
            coords: evt.coords,
            zoom: 13,
            eventId: evt.id,
          });
        });
    }

    activitySites.forEach((rawSite) => {
      const isAccom = isAccommodationCategory(rawSite.category) || rawSite.isAccommodation === true;
      if (isAccom && !isSiteEligibleInTouristZone(rawSite)) return;
      if (!isAccom && !showPaidActivitySites) return;
      const site = localizeActivitySite(rawSite, lang);
      const zoneSummary = site.touristZoneTypeLabel
        ? `${site.touristZoneTypeLabel} · ${site.localizedTouristZoneName}`
        : site.parkName;
      list.push({
        id: `site-${site.id}`,
        kindLabel: `${site.categoryEmoji} ${site.categoryLabel}`,
        title: site.localizedName,
        subtitle: `${zoneSummary} · ${site.capacityLabel}`,
        coords: site.coords,
        zoom: 13,
      });
    });

    communityTrails.forEach((trail) => {
      list.push({
        id: `ctrail-${trail.id}`,
        kindLabel: tr('🥾 Sentier Communauté', '🥾 Community Trail', '🥾 مسار مجتمعي'),
        title: trail.name,
        subtitle: `${trail.distanceKm} km · ${trail.parkName} · ${trail.authorName}`,
        coords: trail.coords[Math.floor(trail.coords.length / 2)] || trail.coords[0],
        zoom: 13,
      });
    });

    mapFieldMarkers.forEach((m) => {
      const meta = MAP_MARKER_META[m.kind];
      const kindText = lang === 'en' ? meta.labelEn : lang === 'ar' ? meta.labelAr : meta.labelFr;
      list.push({
        id: `fmarker-${m.id}`,
        kindLabel: `${meta.emoji} ${kindText}`,
        title: m.title,
        subtitle: `${m.parkName}${m.subLabel ? ` · ${m.subLabel}` : ''}`,
        coords: m.coords,
        zoom: 14,
      });
    });

    shuttles.forEach((rawShuttle) => {
      const shuttle = localizeShuttle(rawShuttle, lang);
      const stops = getShuttleStops(rawShuttle, lang);
      stops.forEach((stop) => {
        list.push({
          id: `shuttle-stop-${rawShuttle.id}-${stop.id}`,
          kindLabel: stop.isHub
            ? tr('🚌 Hub Navette', '🚌 Shuttle Hub', '🚌 محطة الحافلة')
            : tr('🚏 Arrêt Navette', '🚏 Boarding Stop', '🚏 محطة توقف'),
          title: stop.name,
          subtitle: `${shuttle.departurePoint} → ${shuttle.destination} · ${stop.pickupTime} · ${stop.segmentPrice.toLocaleString(locale)} F`,
          coords: stop.coords,
          zoom: 13,
        });
      });
    });

    buildNgoMapCampaignPins(ecoOrganizations, 'all').forEach((pin) => {
      list.push({
        id: `ngo-${pin.id}`,
        kindLabel: tr('🤝 Action ONG', '🤝 NGO Action', '🤝 نشاط بيئي'),
        title: lang === 'en' ? pin.titleEn : lang === 'ar' ? pin.titleAr : pin.title,
        subtitle: `${pin.orgAcronym} · ${pin.locationLabel}`,
        coords: pin.coords,
        zoom: 13,
      });
    });

    if (!q) return list.slice(0, 10);
    return list
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.kindLabel.toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [
    activitySites,
    catalogParks,
    communityTrails,
    ecoOrganizations,
    events,
    lang,
    locale,
    mapFieldMarkers,
    searchQuery,
    showActivityLocations,
    showPaidActivitySites,
    shuttles,
    tr,
  ]);

  // 1. Initialize Leaflet map ONCE on mount (zero flicker on live updates)
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    let isDisposed = false;
    const initialView = PARK_CENTERS[selectedPark] || PARK_CENTERS.all;

    const map = L.map(container, {
      zoomControl: false,
      attributionControl: false,
      minZoom: 5,
      maxZoom: 18,
    }).setView(initialView.coords, initialView.zoom);

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.scale({ imperial: false, maxWidth: 110, position: 'bottomleft' }).addTo(map);

    parkLayerRef.current = L.layerGroup().addTo(map);
    communityTrailsLayerRef.current = L.layerGroup().addTo(map);
    shuttleLayerRef.current = L.layerGroup().addTo(map);
    ngoLayerRef.current = L.layerGroup().addTo(map);
    eventsLayerRef.current = L.layerGroup().addTo(map);
    activitySitesLayerRef.current = L.layerGroup().addTo(map);
    fieldMarkersLayerRef.current = L.layerGroup().addTo(map);
    friendMarkersLayerRef.current = L.layerGroup().addTo(map);
    userLayerRef.current = L.layerGroup().addTo(map);
    draftLayerRef.current = L.layerGroup().addTo(map);

    mapInstanceRef.current = map;
    setMapReadySeq((prev) => prev + 1);

    const timer = setTimeout(() => {
      if (!isDisposed && mapInstanceRef.current === map && container.isConnected) {
        map.invalidateSize();
      }
    }, 220);

    return () => {
      isDisposed = true;
      clearTimeout(timer);
      baseLayerRef.current = null;
      parkLayerRef.current = null;
      communityTrailsLayerRef.current = null;
      shuttleLayerRef.current = null;
      ngoLayerRef.current = null;
      eventsLayerRef.current = null;
      activitySitesLayerRef.current = null;
      fieldMarkersLayerRef.current = null;
      friendMarkersLayerRef.current = null;
      userLayerRef.current = null;
      draftLayerRef.current = null;
      eventMarkersRef.current = {};
      if (mapInstanceRef.current === map) {
        map.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Recompute map container size when expanded/collapsed and close on Escape
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const timer = setTimeout(() => {
      map.invalidateSize({ animate: false });
    }, 180);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isSearchOpen) setIsSearchOpen(false);
        else if (isLayersOpen) setIsLayersOpen(false);
        else if (isExpanded) setIsExpanded(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isExpanded, isLayersOpen, isSearchOpen]);

  // 2. Swap Basemap Tile Layer smoothly (Standard / Topo / Satellite / Offline Canvas)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (baseLayerRef.current) {
      map.removeLayer(baseLayerRef.current);
      baseLayerRef.current = null;
    }
    setTileWarning(null);

    if (effectiveOffline) {
      const offlineGrid = createOfflineTopoLayer().addTo(map);
      baseLayerRef.current = offlineGrid;
      return;
    }

    let tileLayer: L.TileLayer;
    if (basemapStyle === 'topo') {
      tileLayer = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
        maxZoom: 17,
      });
    } else if (basemapStyle === 'satellite') {
      tileLayer = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 18,
        }
      );
    } else {
      tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
      });
    }

    let tileErrorCount = 0;
    tileLayer.on('tileerror', () => {
      tileErrorCount += 1;
      if (tileErrorCount >= 4 && basemapStyle !== 'standard') {
        setTileWarning(
          tr(
            'Tuiles relief/satellite temporairement lentes — bascule vers Standard possible.',
            'Topo/Satellite tiles are slow — you can switch back to Standard.',
            'بلاطات التضاريس/الأقمار الصناعية بطيئة مؤقتاً — يمكنك التبديل إلى القياسي.'
          )
        );
      }
    });

    tileLayer.addTo(map);
    tileLayer.bringToBack();
    baseLayerRef.current = tileLayer;
  }, [basemapStyle, effectiveOffline, mapReadySeq, tr]);

  // 3. Render Parks, Official Trails & ANPN Waypoints (both Online & Offline!)
  useEffect(() => {
    const layer = parkLayerRef.current;
    const map = mapInstanceRef.current;
    if (!layer || !map) return;
    layer.clearLayers();

    if (!showTrailsLayer) return;

    const sourceParks: OfflineParkMapData[] = effectiveOffline
      ? downloadedList
      : catalogParks;

    const parksToRender =
      selectedPark === 'all'
        ? sourceParks
        : sourceParks.filter((p) => p.parkId === selectedPark);

    parksToRender.forEach((parkData) => {
      // Subtle park conservation perimeter rectangle
      const rect = L.rectangle(parkData.bounds, {
        color: basemapStyle === 'satellite' ? '#fbbf24' : '#d97706',
        weight: 1.5,
        dashArray: '6, 5',
        fillColor: '#10b981',
        fillOpacity: effectiveOffline ? 0.09 : 0.05,
      }).addTo(layer);

      rect.bindPopup(`
        <div class="mangorema-popup">
          <span class="mangorema-popup-kicker" style="color:#d97706;">${escapeHtml(
            parkData.region
          )}</span>
          <h4 class="mangorema-popup-title">${escapeHtml(parkData.name)}</h4>
          <p class="mangorema-popup-desc">${escapeHtml(
            effectiveOffline
              ? tr('Carte vectorielle hors-ligne disponible', 'Offline vector map cached', 'خريطة محلية دون اتصال')
              : `${parkData.trails.length} ${tr('sentier(s) GPS', 'GPS trail(s)', 'مسار GPS')} · ${parkData.waypoints.length} ${tr('repères ANPN', 'ANPN waypoints', 'نقاط ANPN')}`
          )}</p>
        </div>
      `);

      // Trails with contrast casing stroke so routes pop clearly over satellite or topo tiles
      parkData.trails.forEach((trail) => {
        L.polyline(trail.coords, {
          color: basemapStyle === 'satellite' || effectiveOffline ? '#080B09' : '#ffffff',
          weight: 7,
          opacity: 0.72,
          lineCap: 'round',
        }).addTo(layer);

        const trailLine = L.polyline(trail.coords, {
          color: trail.color,
          weight: 4,
          opacity: 0.96,
          lineCap: 'round',
        }).addTo(layer);

        const midCoord = trail.coords[Math.floor(trail.coords.length / 2)] || parkData.centerCoords;
        const distFromUser = activeGpsCoords
          ? formatDistanceKm(calculateDistanceKm(activeGpsCoords, midCoord))
          : null;
        const dirUrl = buildDirectionsUrl(midCoord);

        trailLine.bindPopup(`
          <div class="mangorema-popup">
            <span class="mangorema-popup-kicker" style="color:${trail.color};">🥾 ${escapeHtml(
              parkData.name
            )}</span>
            <h4 class="mangorema-popup-title">${escapeHtml(trail.name)}</h4>
            <p class="mangorema-popup-meta">${trail.distanceKm} km · +${trail.elevationM}m · ${escapeHtml(
          trail.difficulty
        )}${distFromUser ? ` · 📍 ${escapeHtml(distFromUser)}` : ''}</p>
            <div class="mangorema-popup-divider">
              <a href="${dirUrl}" target="_blank" rel="noopener noreferrer" class="mangorema-popup-btn-primary">${escapeHtml(
          tr('Itinéraire GPS', 'GPS Directions', 'الاتجاهات GPS')
        )}</a>
            </div>
          </div>
        `);

        trailLine.on('click', () => {
          setInspectedFeature({
            kind: 'trail',
            title: trail.name,
            subtitle: `${parkData.name} · ${trail.difficulty}`,
            meta: `${trail.distanceKm} km · +${trail.elevationM}m${
              distFromUser ? ` · ${distFromUser}` : ''
            }`,
            coords: midCoord,
            accentColor: trail.color,
          });
        });
      });

      // ANPN Waypoints (Ranger station, Camp, Water, Landmark)
      parkData.waypoints.forEach((wp) => {
        const wpIconHtml =
          wp.kind === 'ranger' ? '🛡️' : wp.kind === 'camp' ? '⛺' : wp.kind === 'water' ? '💧' : '📍';
        const wpColor =
          wp.kind === 'ranger'
            ? '#10b981'
            : wp.kind === 'camp'
            ? '#f59e0b'
            : wp.kind === 'water'
            ? '#38bdf8'
            : '#eab308';

        const wpIcon = L.divIcon({
          className: 'offline-wp-pin',
          html: `<div style="background:#0c100e;border:2px solid ${wpColor};width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:13px;box-shadow:0 3px 10px rgba(0,0,0,0.5);cursor:pointer;">${wpIconHtml}</div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
          popupAnchor: [0, -14],
        });

        const distFromUser = activeGpsCoords
          ? formatDistanceKm(calculateDistanceKm(activeGpsCoords, wp.coords))
          : null;
        const dirUrl = buildDirectionsUrl(wp.coords);

        const wpMarker = L.marker(wp.coords, { icon: wpIcon }).addTo(layer);
        wpMarker.bindPopup(`
          <div class="mangorema-popup">
            <span class="mangorema-popup-kicker" style="color:${wpColor};">${wpIconHtml} ANPN · Alt. ${
          wp.elevationM
        }m</span>
            <h4 class="mangorema-popup-title">${escapeHtml(wp.name)}</h4>
            <p class="mangorema-popup-desc">${escapeHtml(wp.note)}</p>
            <p class="mangorema-popup-meta">${escapeHtml(formatCoordsPair(wp.coords))}${
          distFromUser ? ` · ${escapeHtml(distFromUser)}` : ''
        }</p>
            <div class="mangorema-popup-divider">
              <a href="${dirUrl}" target="_blank" rel="noopener noreferrer" class="mangorema-popup-btn-secondary">${escapeHtml(
          tr('Itinéraire', 'Directions', 'الاتجاهات')
        )}</a>
            </div>
          </div>
        `);

        wpMarker.on('click', () => {
          setInspectedFeature({
            kind: 'waypoint',
            title: wp.name,
            subtitle: wp.note,
            meta: `Alt. ${wp.elevationM}m${distFromUser ? ` · ${distFromUser}` : ''}`,
            coords: wp.coords,
            accentColor: wpColor,
          });
        });
      });
    });
  }, [
    activeGpsCoords,
    basemapStyle,
    catalogParks,
    downloadedList,
    effectiveOffline,
    mapReadySeq,
    selectedPark,
    showTrailsLayer,
    tr,
  ]);

  // 4. Render Event Markers
  useEffect(() => {
    const layer = eventsLayerRef.current;
    const map = mapInstanceRef.current;
    if (!layer || !map) return;

    layer.clearLayers();
    eventMarkersRef.current = {};

    if (!showActivityLocations) return;

    events
      .filter((evt) => evt.locationEnabled !== false)
      .forEach((rawEvt) => {
        const evt = localizeEvent(rawEvt, lang);
        const customIcon = L.divIcon({
          className: 'custom-leaflet-pin',
          html: `
            <div style="background: linear-gradient(135deg, #78350f, #d97706); width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(0,0,0,0.45); border: 2px solid #ffffff; cursor: pointer;">
              <span style="font-size: 15px;">🌿</span>
            </div>
          `,
          iconSize: [34, 34],
          iconAnchor: [17, 17],
          popupAnchor: [0, -18],
        });

        const marker = L.marker(evt.coords, { icon: customIcon }).addTo(layer);
        eventMarkersRef.current[evt.id] = marker;

        const dirUrl = buildDirectionsUrl(evt.coords);
        const distLabel = activeGpsCoords
          ? formatDistanceKm(calculateDistanceKm(activeGpsCoords, evt.coords))
          : null;
        const safeBtnId = `book-btn-${evt.id.replace(/[^a-zA-Z0-9_-]/g, '')}`;

        const popupHtml = `
          <div class="mangorema-popup">
            <span class="mangorema-popup-kicker" style="color:#d97706;">${escapeHtml(
              evt.category
            )} · ${escapeHtml(evt.parkName)}</span>
            <h4 class="mangorema-popup-title">${escapeHtml(evt.title)}</h4>
            <p class="mangorema-popup-desc">📅 ${escapeHtml(evt.date)}${
          distLabel ? ` · 📍 ${escapeHtml(distLabel)}` : ''
        }</p>
            <p class="mangorema-popup-meta">${escapeHtml(formatCoordsPair(evt.coords))}</p>
            <div class="mangorema-popup-divider">
              <strong style="color:#d97706;font-size:12px;">${
                evt.basePrice === 0
                  ? escapeHtml(t.common.free)
                  : `${evt.basePrice.toLocaleString(locale)} F`
              }</strong>
              <div style="display:flex;gap:5px;">
                <a href="${dirUrl}" target="_blank" rel="noopener noreferrer" class="mangorema-popup-btn-secondary">${escapeHtml(
          tr('Itinéraire', 'Directions', 'الاتجاهات')
        )}</a>
                <button id="${safeBtnId}" class="mangorema-popup-btn-primary">${escapeHtml(
          tr('Réserver', 'Book', 'احجز')
        )}</button>
              </div>
            </div>
          </div>
        `;

        marker.bindPopup(popupHtml);
        marker.on('popupopen', () => {
          const btn = document.getElementById(safeBtnId);
          if (btn) {
            btn.onclick = () => {
              onSelectEventRef.current(rawEvt);
              map.closePopup();
            };
          }
        });
      });
  }, [activeGpsCoords, events, lang, locale, mapReadySeq, showActivityLocations, t.common.free, tr]);

  // 5. Render User GPS Location Marker + Pulsing Accuracy Halo
  useEffect(() => {
    const layer = userLayerRef.current;
    if (!layer || !mapInstanceRef.current) return;
    layer.clearLayers();
    if (!activeGpsCoords) return;

    L.circle(activeGpsCoords, {
      radius: 420,
      color: '#10b981',
      fillColor: '#10b981',
      fillOpacity: 0.14,
      weight: 1.5,
      dashArray: '4, 4',
    }).addTo(layer);

    const userMarker = L.circleMarker(activeGpsCoords, {
      radius: 8,
      color: '#ffffff',
      fillColor: '#10b981',
      fillOpacity: 0.95,
      weight: 2.5,
    }).addTo(layer);

    userMarker.bindPopup(`
      <div class="mangorema-popup">
        <span class="mangorema-popup-kicker" style="color:#059669;">📍 ${escapeHtml(
          tr('Votre position GPS', 'Your GPS location', 'موقعك عبر GPS')
        )}</span>
        <p class="mangorema-popup-meta">${escapeHtml(formatCoordsPair(activeGpsCoords))}</p>
        ${
          nearestPark
            ? `<p class="mangorema-popup-desc">${escapeHtml(
                tr('Site le plus proche :', 'Nearest site:', 'أقرب موقع:')
              )} <strong>${escapeHtml(nearestPark.label)}</strong> (${escapeHtml(
                formatDistanceKm(nearestPark.distanceKm)
              )})</p>`
            : ''
        }
      </div>
    `);
  }, [activeGpsCoords, mapReadySeq, nearestPark, tr]);

  // 6. Render Friend Markers with Safe Avatar Fallback
  useEffect(() => {
    const layer = friendMarkersLayerRef.current;
    if (!layer || !mapInstanceRef.current) return;
    layer.clearLayers();
    if (!showFriendsLayer) return;

    friendLocations.forEach((friend) => {
      const safeAvatar = friend.userAvatar ? sanitizeImageUrl(friend.userAvatar) : '';
      const initials = (friend.userName || 'AM').slice(0, 2).toUpperCase();
      const pinContent = safeAvatar
        ? `<img src="${escapeHtml(safeAvatar)}" alt="${escapeHtml(
            friend.userName
          )}" referrerpolicy="no-referrer" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='inline';" style="width:100%;height:100%;object-fit:cover;border-radius:50%;" /><span style="display:none;font-size:11px;font-weight:800;color:#ffffff;">${escapeHtml(
            initials
          )}</span>`
        : `<span style="font-size:11px;font-weight:800;color:#ffffff;">${escapeHtml(
            initials
          )}</span>`;

      const friendIcon = L.divIcon({
        className: 'friend-live-pin',
        html: `
          <div style="background: linear-gradient(135deg, #0284c7, #10b981); width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(2,132,199,0.5); border: 2px solid #ffffff; overflow: hidden; cursor: pointer;">
            ${pinContent}
          </div>
        `,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
        popupAnchor: [0, -18],
      });

      const contextLabel = formatContextBadgeLabel(friend.lastContextType, lang);
      const dirUrl = buildDirectionsUrl([friend.lat, friend.lng]);
      const distLabel = activeGpsCoords
        ? formatDistanceKm(calculateDistanceKm(activeGpsCoords, [friend.lat, friend.lng]))
        : null;

      const marker = L.marker([friend.lat, friend.lng], { icon: friendIcon }).addTo(layer);

      marker.bindPopup(`
        <div class="mangorema-popup">
          <span class="mangorema-popup-kicker" style="color:#0284c7;">👥 ${escapeHtml(
            tr('Ami MANGOREMA', 'MANGOREMA Friend', 'صديق مانغوريما')
          )}</span>
          <h4 class="mangorema-popup-title">${escapeHtml(friend.userName)}</h4>
          <p class="mangorema-popup-desc">${escapeHtml(contextLabel)}${
        friend.lastContextTitle ? ` · ${escapeHtml(friend.lastContextTitle)}` : ''
      }${distLabel ? ` (${escapeHtml(distLabel)})` : ''}</p>
          <p class="mangorema-popup-meta">${escapeHtml(
            formatCoordsPair([friend.lat, friend.lng])
          )} · ${escapeHtml(friend.updatedAtLabel)}</p>
          <div class="mangorema-popup-divider">
            <a href="${dirUrl}" target="_blank" rel="noopener noreferrer" class="mangorema-popup-btn-secondary">${escapeHtml(
        tr('Itinéraire', 'Directions', 'الاتجاهات')
      )}</a>
          </div>
        </div>
      `);
    });
  }, [activeGpsCoords, friendLocations, lang, mapReadySeq, showFriendsLayer, tr]);

  // 7. Render Unlocked Activity Sites (Camping, Bivouac, Hiking, Canoe, Climbing, etc.)
  useEffect(() => {
    const layer = activitySitesLayerRef.current;
    if (!layer || !mapInstanceRef.current) return;
    layer.clearLayers();

    if (!showSitesLayer || activitySites.length === 0) return;

    const visibleSites = activitySites.filter((site) => {
      const isAccom = isAccommodationCategory(site.category) || site.isAccommodation === true;
      if (isAccom && !isSiteEligibleInTouristZone(site)) return false;
      if (!isAccom && !showPaidActivitySites) return false;
      const catOk =
        selectedActivitySiteCategory === 'ALL' || site.category === selectedActivitySiteCategory;
      const parkOk = selectedPark === 'all' || site.parkId === selectedPark;
      return catOk && parkOk;
    });

    visibleSites.forEach((rawSite) => {
      const site = localizeActivitySite(rawSite, lang);
      const siteIcon = L.divIcon({
        className: 'paid-activity-site-pin',
        html: `
          <div style="background:#0c120f;border:2px solid ${site.categoryColor};width:32px;height:32px;border-radius:11px;display:flex;align-items:center;justify-content:center;font-size:15px;box-shadow:0 4px 12px rgba(0,0,0,0.45);cursor:pointer;">
            ${site.categoryEmoji}
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        popupAnchor: [0, -16],
      });

      const dirUrl = buildDirectionsUrl(site.coords);
      const distLabel = activeGpsCoords
        ? formatDistanceKm(calculateDistanceKm(activeGpsCoords, site.coords))
        : null;
      const zoneMetaText = site.touristZoneTypeLabel
        ? `${site.touristZoneTypeLabel} · ${site.localizedTouristZoneName}`
        : site.parkName;

      const marker = L.marker(site.coords, { icon: siteIcon }).addTo(layer);
      marker.bindPopup(`
        <div class="mangorema-popup">
          <span class="mangorema-popup-kicker" style="color:${site.categoryColor};">${site.categoryEmoji} ${escapeHtml(
        site.categoryLabel
      )} · ${escapeHtml(zoneMetaText)}</span>
          <h4 class="mangorema-popup-title">${escapeHtml(site.localizedName)}</h4>
          <p class="mangorema-popup-desc">${escapeHtml(site.localizedDescription)}</p>
          <p class="mangorema-popup-meta">${escapeHtml(site.difficulty)} · ${escapeHtml(
        site.capacityLabel
      )}${distLabel ? ` · ${escapeHtml(distLabel)}` : ''}</p>
          <p class="mangorema-popup-desc" style="color:#059669;font-weight:600;">${escapeHtml(
            site.amenities.join(' · ')
          )}</p>
          <div class="mangorema-popup-divider">
            <a href="${dirUrl}" target="_blank" rel="noopener noreferrer" style="background:${
        site.categoryColor
      };color:#080B09;text-decoration:none;border-radius:7px;padding:5px 9px;font-size:10.5px;font-weight:800;">
              ${escapeHtml(tr('Itinéraire GPS', 'GPS Directions', 'الاتجاهات GPS'))}
            </a>
          </div>
        </div>
      `);

      marker.on('click', () => {
        const isAccom = isAccommodationCategory(rawSite.category) || rawSite.isAccommodation === true;
        setInspectedFeature({
          kind: 'site',
          title: `${site.categoryEmoji} ${site.localizedName}`,
          subtitle: `${zoneMetaText} · ${site.capacityLabel}`,
          meta: distLabel ? `${distLabel} · ${site.bestSeason}` : site.bestSeason,
          coords: site.coords,
          accentColor: site.categoryColor,
          accommodationSite: isAccom ? rawSite : undefined,
        });
      });
    });
  }, [
    activeGpsCoords,
    activitySites,
    lang,
    mapReadySeq,
    selectedActivitySiteCategory,
    selectedPark,
    showPaidActivitySites,
    showSitesLayer,
    tr,
  ]);

  // Fly to focused site or park filter
  useEffect(() => {
    if (!mapInstanceRef.current || !focusedActivitySiteCoords) return;
    mapInstanceRef.current.flyTo(focusedActivitySiteCoords, 13, { duration: 0.7 });
  }, [focusedActivitySiteCoords]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (focusedEventId && eventMarkersRef.current[focusedEventId]) {
      const targetMarker = eventMarkersRef.current[focusedEventId];
      map.flyTo(targetMarker.getLatLng(), 13, { duration: 0.7 });
      targetMarker.openPopup();
      if (onClearFocusedEvent) onClearFocusedEvent();
      return;
    }

    const target = PARK_CENTERS[selectedPark] || PARK_CENTERS.all;
    map.flyTo(target.coords, target.zoom, { duration: 0.65 });
  }, [selectedPark, focusedEventId, onClearFocusedEvent, mapReadySeq]);

  // 8. Render Community-Created Trails
  useEffect(() => {
    const layer = communityTrailsLayerRef.current;
    if (!layer || !mapInstanceRef.current) return;
    layer.clearLayers();
    if (!showCommunityTrailsLayer) return;

    const visibleTrails = communityTrails.filter(
      (trail) => selectedPark === 'all' || trail.parkId === selectedPark || trail.parkId === 'autre'
    );

    visibleTrails.forEach((trail) => {
      L.polyline(trail.coords, {
        color: basemapStyle === 'satellite' || effectiveOffline ? '#080B09' : '#ffffff',
        weight: 7,
        opacity: 0.72,
        lineCap: 'round',
      }).addTo(layer);

      const line = L.polyline(trail.coords, {
        color: trail.color || '#10b981',
        weight: 4,
        dashArray: '8, 6',
        opacity: 0.96,
        lineCap: 'round',
      }).addTo(layer);

      const startPt = trail.coords[0];
      const midPt = trail.coords[Math.floor(trail.coords.length / 2)] || startPt;

      // Subtle start badge
      L.circleMarker(startPt, {
        radius: 5,
        color: '#ffffff',
        fillColor: trail.color || '#10b981',
        fillOpacity: 1,
        weight: 2,
      }).addTo(layer);

      const distLabel = activeGpsCoords
        ? formatDistanceKm(calculateDistanceKm(activeGpsCoords, startPt))
        : null;
      const dirUrl = buildDirectionsUrl(startPt);

      line.bindPopup(`
        <div class="mangorema-popup">
          <span class="mangorema-popup-kicker" style="color:${escapeHtml(
            trail.color || '#10b981'
          )};">🥾 ${escapeHtml(trail.parkName)} · ${escapeHtml(trail.difficulty)}</span>
          <h4 class="mangorema-popup-title">${escapeHtml(trail.name)}</h4>
          <p class="mangorema-popup-desc">${escapeHtml(trail.description)}</p>
          <p class="mangorema-popup-meta">${trail.distanceKm} km${
        trail.elevationM ? ` · +${trail.elevationM}m` : ''
      }${distLabel ? ` · 📍 ${escapeHtml(distLabel)}` : ''} · ${escapeHtml(trail.authorName)}</p>
          <div class="mangorema-popup-divider">
            <a href="${dirUrl}" target="_blank" rel="noopener noreferrer" class="mangorema-popup-btn-primary">${escapeHtml(
        tr('Départ GPS', 'Start GPS', 'نقطة البداية')
      )}</a>
          </div>
        </div>
      `);

      line.on('click', () => {
        if (mapMode !== 'browse') return;
        setInspectedFeature({
          kind: 'community_trail',
          title: `🥾 ${trail.name}`,
          subtitle: `${trail.parkName} · ${trail.difficulty}`,
          meta: `${trail.distanceKm} km${
            trail.elevationM ? ` · +${trail.elevationM}m` : ''
          }${distLabel ? ` · ${distLabel}` : ''}`,
          description: trail.description,
          authorName: trail.authorName,
          coords: midPt,
          accentColor: trail.color || '#10b981',
          trailItem: trail,
        });
      });
    });
  }, [
    activeGpsCoords,
    basemapStyle,
    communityTrails,
    effectiveOffline,
    mapMode,
    mapReadySeq,
    selectedPark,
    showCommunityTrailsLayer,
    tr,
  ]);

  // 9. Render Field Markers (Rivers, Wildlife Sightings, Notable Trees)
  useEffect(() => {
    const layer = fieldMarkersLayerRef.current;
    if (!layer || !mapInstanceRef.current) return;
    layer.clearLayers();

    const visibleMarkers = mapFieldMarkers.filter((m) => {
      if (m.kind === 'RIVER' && !showRiverMarkersLayer) return false;
      if (m.kind === 'WILDLIFE' && !showWildlifeMarkersLayer) return false;
      if (m.kind === 'TREE' && !showTreeMarkersLayer) return false;
      return selectedPark === 'all' || m.parkId === selectedPark || m.parkId === 'autre';
    });

    visibleMarkers.forEach((m) => {
      const meta = MAP_MARKER_META[m.kind];
      const kindLabel = lang === 'en' ? meta.labelEn : lang === 'ar' ? meta.labelAr : meta.labelFr;
      const safePhoto = m.photoUrl ? sanitizeImageUrl(m.photoUrl) : '';

      const pinIcon = L.divIcon({
        className: 'community-field-pin',
        html: `
          <div style="background:#0f1714;border:2.5px solid ${meta.color};width:34px;height:34px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:16px;box-shadow:0 4px 12px rgba(0,0,0,0.48);cursor:pointer;">
            ${meta.emoji}
          </div>
        `,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
        popupAnchor: [0, -17],
      });

      const distLabel = activeGpsCoords
        ? formatDistanceKm(calculateDistanceKm(activeGpsCoords, m.coords))
        : null;
      const dirUrl = buildDirectionsUrl(m.coords);

      const marker = L.marker(m.coords, { icon: pinIcon }).addTo(layer);
      marker.bindPopup(`
        <div class="mangorema-popup">
          <span class="mangorema-popup-kicker" style="color:${meta.color};">${meta.emoji} ${escapeHtml(
        kindLabel
      )} · ${escapeHtml(m.parkName)}</span>
          <h4 class="mangorema-popup-title">${escapeHtml(m.title)}</h4>
          ${
            m.subLabel
              ? `<p class="mangorema-popup-desc" style="color:${meta.color};font-weight:700;">${escapeHtml(
                  m.subLabel
                )}</p>`
              : ''
          }
          ${
            safePhoto
              ? `<img src="${escapeHtml(safePhoto)}" alt="${escapeHtml(
                  m.title
                )}" referrerpolicy="no-referrer" style="width:100%;height:96px;object-fit:cover;border-radius:8px;margin:4px 0;" />`
              : ''
          }
          <p class="mangorema-popup-desc">${escapeHtml(m.description)}</p>
          <p class="mangorema-popup-meta">${escapeHtml(m.authorName)} · ${escapeHtml(
        m.createdAtLabel
      )}${distLabel ? ` · 📍 ${escapeHtml(distLabel)}` : ''}</p>
          <div class="mangorema-popup-divider">
            <a href="${dirUrl}" target="_blank" rel="noopener noreferrer" class="mangorema-popup-btn-primary">${escapeHtml(
        tr('Itinéraire GPS', 'GPS Directions', 'الاتجاهات GPS')
      )}</a>
          </div>
        </div>
      `);

      marker.on('click', () => {
        if (mapMode !== 'browse') return;
        setInspectedFeature({
          kind: 'field_marker',
          title: `${meta.emoji} ${m.title}`,
          subtitle: `${kindLabel} · ${m.parkName}${m.subLabel ? ` · ${m.subLabel}` : ''}`,
          meta: `${m.authorName} · ${m.createdAtLabel}${distLabel ? ` · ${distLabel}` : ''}`,
          description: m.description,
          authorName: m.authorName,
          photoUrl: safePhoto || undefined,
          coords: m.coords,
          accentColor: meta.color,
          markerItem: m,
        });
      });
    });
  }, [
    activeGpsCoords,
    lang,
    mapFieldMarkers,
    mapMode,
    mapReadySeq,
    selectedPark,
    showRiverMarkersLayer,
    showTreeMarkersLayer,
    showWildlifeMarkersLayer,
    tr,
  ]);

  // 9b. Shuttle Hubs, Boarding Stops, Route Polylines & Live H-30 Driver GPS Pins
  useEffect(() => {
    const layer = shuttleLayerRef.current;
    if (!layer || !mapInstanceRef.current) return;
    layer.clearLayers();
    if (!showShuttlesLayer) return;

    shuttles.forEach((rawShuttle) => {
      const shuttle = localizeShuttle(rawShuttle, lang);
      const stops = getShuttleStops(rawShuttle, lang);
      const seatsLeft = Math.max(0, rawShuttle.totalSeats - rawShuttle.bookedSeats);
      const routePoints: [number, number][] =
        rawShuttle.routeCoords && rawShuttle.routeCoords.length >= 2
          ? rawShuttle.routeCoords
          : [
              ...stops.map((s) => s.coords),
              ...(rawShuttle.destinationCoords ? [rawShuttle.destinationCoords] : []),
            ];

      if (routePoints.length >= 2) {
        L.polyline(routePoints, {
          color: rawShuttle.isProvincialRoute ? '#f59e0b' : '#0ea5e9',
          weight: 3,
          opacity: 0.7,
          dashArray: '6 5',
        }).addTo(layer);
      }

      stops.forEach((stop, idx) => {
        const isHub = Boolean(stop.isHub || idx === 0);
        const bgColor = isHub ? '#0284c7' : '#0f766e';
        const emoji = isHub ? '🚌' : '🚏';
        const icon = L.divIcon({
          className: 'custom-shuttle-stop-pin',
          html: `<div style="width:${isHub ? 32 : 26}px;height:${
            isHub ? 32 : 26
          }px;border-radius:10px;background:${bgColor};border:2px solid #ffffff;box-shadow:0 3px 10px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;font-size:${
            isHub ? 15 : 13
          }px;">${emoji}</div>`,
          iconSize: isHub ? [32, 32] : [26, 26],
          iconAnchor: isHub ? [16, 16] : [13, 13],
        });

        const dirUrl = buildDirectionsUrl(stop.coords);
        const distLabel = activeGpsCoords
          ? formatDistanceKm(calculateDistanceKm(activeGpsCoords, stop.coords))
          : '';
        const seatsLabel =
          seatsLeft > 0
            ? `${seatsLeft} ${tr('places libres', 'seats left', 'أماكن متاحة')}`
            : tr('Complet', 'Full', 'مكتمل');

        const marker = L.marker(stop.coords, { icon }).addTo(layer);
        marker.bindPopup(`
          <div class="mangorema-popup-body" style="min-width:205px;">
            <span class="mangorema-popup-kicker" style="color:${bgColor};">${escapeHtml(
          isHub
            ? tr('Hub Départ Navette', 'Shuttle Departure Hub', 'محطة الانطلاق')
            : tr('Arrêt d’embarquement', 'Boarding Stop', 'نقطة الصعود')
        )}</span>
            <p class="mangorema-popup-title">${escapeHtml(stop.name)}</p>
            <p class="mangorema-popup-meta">${escapeHtml(shuttle.departurePoint)} → ${escapeHtml(
          shuttle.destination
        )}</p>
            <p class="mangorema-popup-meta">⏰ ${escapeHtml(stop.pickupTime)} · 💰 ${escapeHtml(
          stop.segmentPrice.toLocaleString(locale)
        )} FCFA · 💺 ${escapeHtml(seatsLabel)}${
          distLabel ? ` · 📍 ${escapeHtml(distLabel)}` : ''
        }</p>
            <div class="mangorema-popup-divider">
              <a href="${dirUrl}" target="_blank" rel="noopener noreferrer" class="mangorema-popup-btn-primary">${escapeHtml(
          tr('Itinéraire vers l’arrêt', 'Directions to Stop', 'الاتجاهات إلى المحطة')
        )}</a>
            </div>
          </div>
        `);

        marker.on('click', () => {
          if (mapMode !== 'browse') return;
          setInspectedFeature({
            kind: 'shuttle_stop',
            title: `${emoji} ${stop.name}`,
            subtitle: `${shuttle.departurePoint} → ${shuttle.destination}`,
            meta: `${stop.pickupTime} · ${stop.segmentPrice.toLocaleString(locale)} FCFA · ${seatsLabel}${
              distLabel ? ` · ${distLabel}` : ''
            }`,
            description: `${shuttle.type} (${shuttle.model}) · ${tr('Chauffeur', 'Driver', 'السائق')}: ${shuttle.driverName}`,
            coords: stop.coords,
            accentColor: bgColor,
          });
        });
      });
    });

    shuttleLiveLocations
      .filter((loc) => loc.status === 'EN_ROUTE' || loc.status === 'BOARDING')
      .forEach((loc) => {
        const icon = L.divIcon({
          className: 'custom-shuttle-driver-pin',
          html: `<div style="width:34px;height:34px;border-radius:9999px;background:#059669;border:2.5px solid #fef08a;box-shadow:0 0 0 3px rgba(16,185,129,0.28),0 4px 12px rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;font-size:16px;">🚐</div>`,
          iconSize: [34, 34],
          iconAnchor: [17, 17],
        });
        const dirUrl = buildDirectionsUrl([loc.lat, loc.lng]);
        const speedText =
          typeof loc.speedKmh === 'number' && loc.speedKmh > 0
            ? ` · ${Math.round(loc.speedKmh)} km/h`
            : '';
        const marker = L.marker([loc.lat, loc.lng], { icon, zIndexOffset: 700 }).addTo(layer);
        marker.bindPopup(`
          <div class="mangorema-popup-body" style="min-width:195px;">
            <span class="mangorema-popup-kicker" style="color:#059669;">${escapeHtml(
          tr('Chauffeur GPS en direct', 'Live Driver GPS', 'تتبع السائق المباشر')
        )}</span>
            <p class="mangorema-popup-title">${escapeHtml(loc.driverName)}</p>
            <p class="mangorema-popup-meta">${escapeHtml(loc.routeLabel || loc.shuttleId)}${escapeHtml(
          speedText
        )}</p>
            <p class="mangorema-popup-meta">${escapeHtml(loc.updatedAtLabel)}</p>
            <div class="mangorema-popup-divider">
              <a href="${dirUrl}" target="_blank" rel="noopener noreferrer" class="mangorema-popup-btn-primary">${escapeHtml(
          tr('Itinéraire GPS', 'GPS Directions', 'الاتجاهات GPS')
        )}</a>
            </div>
          </div>
        `);
        marker.on('click', () => {
          if (mapMode !== 'browse') return;
          setInspectedFeature({
            kind: 'shuttle_driver',
            title: `🚐 ${loc.driverName}`,
            subtitle: `${tr('Navette GPS en direct', 'Live Shuttle GPS', 'حافلة متتبعة مباشرة')} · ${
              loc.routeLabel || loc.shuttleId
            }`,
            meta: `${loc.updatedAtLabel}${speedText}`,
            coords: [loc.lat, loc.lng],
            accentColor: '#059669',
          });
        });
      });
  }, [
    activeGpsCoords,
    lang,
    locale,
    mapMode,
    mapReadySeq,
    showShuttlesLayer,
    shuttleLiveLocations,
    shuttles,
    tr,
  ]);

  // 9c. NGO & Association Meeting Point Pins
  useEffect(() => {
    const layer = ngoLayerRef.current;
    if (!layer || !mapInstanceRef.current) return;
    layer.clearLayers();
    if (!showNgoCampaignsLayer) return;

    const pins = buildNgoMapCampaignPins(ecoOrganizations, selectedPark);
    pins.forEach((pin) => {
      const titleText = lang === 'en' ? pin.titleEn : lang === 'ar' ? pin.titleAr : pin.title;
      const schedText = lang === 'en' ? pin.scheduleEn : pin.schedule;
      const distLabel = activeGpsCoords
        ? formatDistanceKm(calculateDistanceKm(activeGpsCoords, pin.coords))
        : '';
      const dirUrl = buildDirectionsUrl(pin.coords);

      const icon = L.divIcon({
        className: 'custom-ngo-campaign-pin',
        html: `<div style="width:32px;height:32px;border-radius:12px;background:#0d9488;border:2px solid #ffffff;box-shadow:0 3px 10px rgba(0,0,0,0.42);display:flex;align-items:center;justify-content:center;font-size:15px;">🤝</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const marker = L.marker(pin.coords, { icon }).addTo(layer);
      marker.bindPopup(`
        <div class="mangorema-popup-body" style="min-width:205px;">
          <span class="mangorema-popup-kicker" style="color:#0d9488;">🤝 ${escapeHtml(
            pin.orgAcronym
          )} · +75 pts Éco</span>
          <p class="mangorema-popup-title">${escapeHtml(titleText)}</p>
          <p class="mangorema-popup-meta">${escapeHtml(pin.locationLabel)} · ${escapeHtml(
            schedText
          )}${distLabel ? ` · 📍 ${escapeHtml(distLabel)}` : ''}</p>
          <div class="mangorema-popup-divider">
            <a href="${dirUrl}" target="_blank" rel="noopener noreferrer" class="mangorema-popup-btn-primary">${escapeHtml(
              tr('Itinéraire RDV', 'Meeting Directions', 'اتجاهات نقطة اللقاء')
            )}</a>
          </div>
        </div>
      `);

      marker.on('click', () => {
        if (mapMode !== 'browse') return;
        setInspectedFeature({
          kind: 'ngo_campaign',
          title: `🤝 ${titleText}`,
          subtitle: `${pin.orgAcronym} · ${pin.locationLabel}`,
          meta: `${schedText} · +75 pts Éco${distLabel ? ` · ${distLabel}` : ''}`,
          description: pin.activityRef.description,
          coords: pin.coords,
          accentColor: '#0d9488',
        });
      });
    });
  }, [
    activeGpsCoords,
    ecoOrganizations,
    lang,
    mapMode,
    mapReadySeq,
    selectedPark,
    showNgoCampaignsLayer,
    tr,
  ]);

  // 10. Interactive Draft Layer + Click Placement Listener
  useEffect(() => {
    const map = mapInstanceRef.current;
    const container = mapContainerRef.current;
    if (!map) return;

    if (container) {
      container.style.cursor = mapMode === 'browse' ? '' : 'crosshair';
    }

    if (mapMode === 'browse') return;

    const handleMapClick = (e: L.LeafletMouseEvent) => {
      const pt: [number, number] = [
        Math.round(e.latlng.lat * 100000) / 100000,
        Math.round(e.latlng.lng * 100000) / 100000,
      ];
      if (mapMode === 'draw_trail') {
        setDraftTrailPoints((prev) => {
          if (prev.length >= 80) return prev;
          return [...prev, pt];
        });
      } else if (mapMode === 'pin_marker') {
        setDraftPinCoords(pt);
      }
    };

    map.on('click', handleMapClick);
    return () => {
      map.off('click', handleMapClick);
      if (container) container.style.cursor = '';
    };
  }, [mapMode, mapReadySeq]);

  useEffect(() => {
    const layer = draftLayerRef.current;
    if (!layer || !mapInstanceRef.current) return;
    layer.clearLayers();

    if (mapMode === 'draw_trail' && draftTrailPoints.length > 0) {
      if (draftTrailPoints.length >= 2) {
        L.polyline(draftTrailPoints, {
          color: '#ffffff',
          weight: 7,
          opacity: 0.85,
          lineCap: 'round',
        }).addTo(layer);
        L.polyline(draftTrailPoints, {
          color: '#10b981',
          weight: 4,
          dashArray: '6, 6',
          opacity: 1,
          lineCap: 'round',
        }).addTo(layer);
      }

      draftTrailPoints.forEach((pt, idx) => {
        const ptIcon = L.divIcon({
          className: 'draft-trail-pt',
          html: `<div style="background:${
            idx === 0 ? '#d97706' : '#10b981'
          };color:#080B09;border:2px solid #ffffff;width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:900;box-shadow:0 2px 8px rgba(0,0,0,0.45);">${
            idx + 1
          }</div>`,
          iconSize: [22, 22],
          iconAnchor: [11, 11],
        });
        L.marker(pt, { icon: ptIcon, interactive: false }).addTo(layer);
      });
    }

    if (mapMode === 'pin_marker' && draftPinCoords) {
      const meta = MAP_MARKER_META[draftMarkerKind];
      L.circle(draftPinCoords, {
        radius: 180,
        color: meta.color,
        fillColor: meta.color,
        fillOpacity: 0.16,
        weight: 2,
      }).addTo(layer);

      const pinIcon = L.divIcon({
        className: 'draft-pin-marker',
        html: `<div style="background:#0f1714;border:3px solid ${meta.color};width:40px;height:40px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:20px;box-shadow:0 6px 18px rgba(0,0,0,0.55);transform:translateY(-4px);">${meta.emoji}</div>`,
        iconSize: [40, 40],
        iconAnchor: [20, 20],
      });
      L.marker(draftPinCoords, { icon: pinIcon, interactive: false }).addTo(layer);
    }
  }, [draftMarkerKind, draftPinCoords, draftTrailPoints, mapMode, mapReadySeq]);

  // Fly to externally focused coordinates (e.g. from Community Trails/Sightings list)
  useEffect(() => {
    if (!mapInstanceRef.current || !focusedMapCoords) return;
    mapInstanceRef.current.flyTo(
      focusedMapCoords.coords,
      focusedMapCoords.zoom ?? 14,
      { duration: 0.7 }
    );
  }, [focusedMapCoords]);

  // Handle external tool trigger requests (e.g. from ExplorerView directory strip)
  useEffect(() => {
    if (!externalMapToolRequest) return;
    setIsSearchOpen(false);
    setIsLayersOpen(false);
    setInspectedFeature(null);
    if (externalMapToolRequest.tool === 'draw_trail') {
      setMapMode('draw_trail');
    } else {
      setDraftMarkerKind(externalMapToolRequest.tool);
      setMapMode('pin_marker');
    }
  }, [externalMapToolRequest]);

  const startDrawTrailMode = () => {
    setIsSearchOpen(false);
    setIsLayersOpen(false);
    setInspectedFeature(null);
    if (mapMode === 'draw_trail') {
      setMapMode('browse');
      setDraftTrailPoints([]);
    } else {
      setDraftPinCoords(null);
      setMapMode('draw_trail');
    }
  };

  const startPinMarkerMode = (kind: MapFieldMarkerKind) => {
    setIsSearchOpen(false);
    setIsLayersOpen(false);
    setInspectedFeature(null);
    if (mapMode === 'pin_marker' && draftMarkerKind === kind) {
      setMapMode('browse');
      setDraftPinCoords(null);
    } else {
      setDraftTrailPoints([]);
      setDraftMarkerKind(kind);
      setMapMode('pin_marker');
    }
  };

  const handleAddCurrentGpsToDraft = () => {
    const applyCoords = (coords: [number, number]) => {
      if (mapMode === 'draw_trail') {
        setDraftTrailPoints((prev) => (prev.length >= 80 ? prev : [...prev, coords]));
      } else if (mapMode === 'pin_marker') {
        setDraftPinCoords(coords);
      }
      if (mapInstanceRef.current) {
        mapInstanceRef.current.flyTo(coords, 14, { duration: 0.6 });
      }
    };

    if (activeGpsCoords) {
      applyCoords(activeGpsCoords);
      return;
    }

    if (!navigator.geolocation) {
      setGeoMessage(
        tr(
          'GPS indisponible — touchez la carte pour placer le point.',
          'GPS unavailable — tap the map to place a point.',
          'GPS غير متاح — اضغط على الخريطة.'
        )
      );
      setTimeout(() => setGeoMessage(null), 3200);
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const coords: [number, number] = [
          Math.round(pos.coords.latitude * 100000) / 100000,
          Math.round(pos.coords.longitude * 100000) / 100000,
        ];
        setLocalGpsCoords(coords);
        applyCoords(coords);
      },
      () => {
        setIsLocating(false);
        setGeoMessage(
          tr(
            'GPS indisponible — touchez directement la carte.',
            'GPS unavailable — tap the map directly.',
            'GPS غير متاح — اضغط على الخريطة.'
          )
        );
        setTimeout(() => setGeoMessage(null), 3200);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleResetView = useCallback(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const target = PARK_CENTERS[selectedPark] || PARK_CENTERS.all;
    map.flyTo(target.coords, target.zoom, { duration: 0.65 });
  }, [selectedPark]);

  const handleLocateUser = () => {
    if (!navigator.geolocation) {
      setGeoMessage(
        tr(
          'Géolocalisation indisponible sur cet appareil.',
          'Geolocation unavailable on this device.',
          'تحديد الموقع غير متاح على هذا الجهاز.'
        )
      );
      setTimeout(() => setGeoMessage(null), 3200);
      return;
    }

    setIsLocating(true);
    setGeoMessage(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setLocalGpsCoords(coords);
        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo(coords, 13, { duration: 0.75 });
        }
      },
      () => {
        setIsLocating(false);
        setGeoMessage(
          tr(
            'GPS indisponible — carte centrée sur Libreville.',
            'GPS unavailable — map centered on Libreville.',
            'GPS غير متاح — تم تمركز الخريطة على ليبرفيل.'
          )
        );
        setTimeout(() => setGeoMessage(null), 3200);
        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo([0.4162, 9.4673], 12, { duration: 0.65 });
        }
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleJumpSearchResult = (item: QuickSearchEntry) => {
    const map = mapInstanceRef.current;
    setIsSearchOpen(false);
    setSearchQuery('');
    if (!map) return;

    if (item.eventId && eventMarkersRef.current[item.eventId]) {
      const marker = eventMarkersRef.current[item.eventId];
      map.flyTo(marker.getLatLng(), 13, { duration: 0.7 });
      marker.openPopup();
    } else {
      map.flyTo(item.coords, item.zoom, { duration: 0.7 });
      setInspectedFeature({
        kind: 'waypoint',
        title: item.title,
        subtitle: item.subtitle,
        meta: formatCoordsPair(item.coords),
        coords: item.coords,
        accentColor: '#d97706',
      });
    }
  };

  const wrapperClass = isExpanded
    ? 'fixed inset-2 sm:inset-4 z-[95] flex flex-col rounded-2xl overflow-hidden border border-stone-300 dark:border-white/15 shadow-2xl bg-stone-100 dark:bg-slate-950'
    : 'relative w-full rounded-2xl overflow-hidden border border-stone-200 dark:border-white/10 shadow-lg dark:shadow-xl bg-stone-100 dark:bg-slate-950';

  const mapViewportClass = isExpanded ? 'w-full flex-1 min-h-[320px]' : 'w-full h-80 md:h-[430px]';

  return (
    <>
      {isExpanded && (
        <div
          className="fixed inset-0 z-[90] bg-black/65 backdrop-blur-sm"
          onClick={() => setIsExpanded(false)}
          aria-hidden="true"
        />
      )}

      <div className={wrapperClass}>
        {/* Creation Action Strip (Draw Trail · River · Animal · Tree) */}
        <div className="bg-white/95 dark:bg-[#111614] border-b border-stone-200 dark:border-white/10 px-3 py-2 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={startDrawTrailMode}
              aria-pressed={mapMode === 'draw_trail'}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 border transition active:scale-95 whitespace-nowrap ${
                mapMode === 'draw_trail'
                  ? 'bg-emerald-600 text-white border-emerald-400 shadow-sm'
                  : 'bg-stone-100 dark:bg-white/5 text-slate-800 dark:text-slate-100 border-stone-200 dark:border-white/12 hover:border-emerald-500/50'
              }`}
            >
              <Route className="w-3.5 h-3.5 shrink-0" />
              <span>{tr('Tracer un sentier', 'Draw Trail', 'رسم مسار')}</span>
            </button>

            <button
              type="button"
              onClick={() => startPinMarkerMode('RIVER')}
              aria-pressed={mapMode === 'pin_marker' && draftMarkerKind === 'RIVER'}
              className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 border transition active:scale-95 whitespace-nowrap ${
                mapMode === 'pin_marker' && draftMarkerKind === 'RIVER'
                  ? 'bg-sky-600 text-white border-sky-400 shadow-sm'
                  : 'bg-stone-100 dark:bg-white/5 text-slate-800 dark:text-slate-100 border-stone-200 dark:border-white/12 hover:border-sky-500/50'
              }`}
            >
              <span>🌊</span>
              <span>{tr('Rivière', 'River', 'نهر')}</span>
            </button>

            <button
              type="button"
              onClick={() => startPinMarkerMode('WILDLIFE')}
              aria-pressed={mapMode === 'pin_marker' && draftMarkerKind === 'WILDLIFE'}
              className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 border transition active:scale-95 whitespace-nowrap ${
                mapMode === 'pin_marker' && draftMarkerKind === 'WILDLIFE'
                  ? 'bg-orange-600 text-white border-orange-400 shadow-sm'
                  : 'bg-stone-100 dark:bg-white/5 text-slate-800 dark:text-slate-100 border-stone-200 dark:border-white/12 hover:border-orange-500/50'
              }`}
            >
              <span>🦍</span>
              <span>{tr('Animal', 'Wildlife', 'حيوان')}</span>
            </button>

            <button
              type="button"
              onClick={() => startPinMarkerMode('TREE')}
              aria-pressed={mapMode === 'pin_marker' && draftMarkerKind === 'TREE'}
              className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 border transition active:scale-95 whitespace-nowrap ${
                mapMode === 'pin_marker' && draftMarkerKind === 'TREE'
                  ? 'bg-emerald-600 text-white border-emerald-400 shadow-sm'
                  : 'bg-stone-100 dark:bg-white/5 text-slate-800 dark:text-slate-100 border-stone-200 dark:border-white/12 hover:border-emerald-500/50'
              }`}
            >
              <span>🌳</span>
              <span>{tr('Arbre', 'Tree', 'شجرة')}</span>
            </button>
          </div>

          <span className="hidden md:inline text-[10px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
            {tr(
              `${communityTrails.length} sentier(s) · ${mapFieldMarkers.length} repère(s) terrain`,
              `${communityTrails.length} trail(s) · ${mapFieldMarkers.length} field pin(s)`,
              `${communityTrails.length} مسار · ${mapFieldMarkers.length} معلم`
            )}
          </span>
        </div>

        <div className="relative flex-1 flex flex-col">
          <div ref={mapContainerRef} className={mapViewportClass} />

          {/* Top-Start Compact Basemap Switcher, Search & Offline Toggle */}
          <div className="absolute top-3 start-3 z-[400] flex flex-col gap-2 max-w-[78%] sm:max-w-[72%]">
            <div className="flex items-center gap-1.5 flex-wrap">
              {/* Segmented Basemap Switcher (or Offline Mode Indicator) */}
              {effectiveOffline ? (
                <div className="bg-white/95 dark:bg-[#121614]/95 backdrop-blur-md px-3 py-1.5 rounded-xl border border-emerald-500/40 text-xs font-bold flex items-center gap-2 shadow-lg min-h-[40px]">
                  <HardDrive className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span className="text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                    {t.explorer.offlineLegendLabel}
                  </span>
                </div>
              ) : (
                <div
                  role="group"
                  aria-label={tr('Style de carte', 'Map style', 'نمط الخريطة')}
                  className="bg-white/95 dark:bg-[#121614]/95 backdrop-blur-md p-1 rounded-xl border border-stone-200 dark:border-white/12 flex items-center gap-0.5 shadow-lg"
                >
                  <button
                    type="button"
                    onClick={() => setBasemapStyle('standard')}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition whitespace-nowrap ${
                      basemapStyle === 'standard'
                        ? 'bg-amber-500 text-slate-950 shadow-sm'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-white/10'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5 shrink-0" />
                    <span>{tr('Plan', 'Map', 'خريطة')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBasemapStyle('topo')}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition whitespace-nowrap ${
                      basemapStyle === 'topo'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-white/10'
                    }`}
                  >
                    <Mountain className="w-3.5 h-3.5 shrink-0" />
                    <span>{tr('Relief', 'Topo', 'تضاريس')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBasemapStyle('satellite')}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition whitespace-nowrap ${
                      basemapStyle === 'satellite'
                        ? 'bg-sky-600 text-white shadow-sm'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-white/10'
                    }`}
                  >
                    <Satellite className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden xs:inline sm:inline">
                      {tr('Satellite', 'Satellite', 'أقمار')}
                    </span>
                  </button>
                </div>
              )}

              {/* Quick Map Search Trigger */}
              <button
                type="button"
                onClick={() => {
                  setIsSearchOpen((v) => !v);
                  setIsLayersOpen(false);
                }}
                aria-expanded={isSearchOpen}
                aria-label={tr('Rechercher sur la carte', 'Search on map', 'ابحث على الخريطة')}
                className={`min-h-[42px] px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 shadow-lg border transition active:scale-95 ${
                  isSearchOpen
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-white/95 dark:bg-[#121614]/95 text-slate-800 dark:text-slate-200 border-stone-200 dark:border-white/15 hover:border-amber-500/50'
                }`}
              >
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline whitespace-nowrap">
                  {tr('Chercher', 'Find', 'بحث')}
                </span>
              </button>

              {onToggleOfflineMode && (
                <button
                  type="button"
                  onClick={onToggleOfflineMode}
                  aria-pressed={effectiveOffline}
                  className={`min-h-[42px] px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 shadow-lg border transition active:scale-95 whitespace-nowrap ${
                    effectiveOffline
                      ? 'bg-emerald-600 text-white border-emerald-400'
                      : 'bg-white/95 dark:bg-[#121614]/95 text-slate-800 dark:text-slate-200 border-stone-200 dark:border-white/15 hover:border-emerald-500/50'
                  }`}
                >
                  <WifiOff className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden md:inline">
                    {effectiveOffline ? t.explorer.offlineModeActive : t.explorer.offlineModeBtn}
                  </span>
                </button>
              )}
            </div>

            {/* Map Quick-Jump Search Popover */}
            {isSearchOpen && (
              <div className="w-[260px] sm:w-[310px] bg-white/95 dark:bg-[#121614]/95 backdrop-blur-md rounded-2xl border border-stone-200 dark:border-white/15 shadow-2xl p-2.5 space-y-2">
                <div className="flex items-center gap-2 bg-stone-100 dark:bg-slate-900 rounded-xl px-2.5 py-1.5 border border-stone-200 dark:border-white/10">
                  <Search className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    autoFocus
                    placeholder={tr(
                      'Parc, sentier, sortie, site...',
                      'Park, trail, tour, site...',
                      'محمية، مسار، رحلة، موقع...'
                    )}
                    className="w-full bg-transparent text-xs text-slate-900 dark:text-white placeholder-slate-400 outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label={tr('Effacer', 'Clear', 'مسح')}
                      className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="max-h-52 overflow-y-auto space-y-1">
                  {searchResults.length === 0 ? (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 px-2 py-2 text-center">
                      {tr('Aucun lieu trouvé.', 'No matching location.', 'لا توجد نتائج.')}
                    </p>
                  ) : (
                    searchResults.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleJumpSearchResult(item)}
                        className="w-full text-start px-2.5 py-2 rounded-xl hover:bg-amber-500/15 dark:hover:bg-white/10 transition flex flex-col gap-0.5"
                      >
                        <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400">
                          {item.kindLabel}
                        </span>
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {item.title}
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {item.subtitle}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Top-End Vertical Utility Dock (44x44 touch targets) */}
          <div className="absolute top-3 end-3 z-[400] flex flex-col items-end gap-2">
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={handleLocateUser}
                disabled={isLocating}
                title={tr('Me localiser en direct', 'Locate me live', 'تحديد موقعي مباشرة')}
                aria-label={tr('Me localiser en direct', 'Locate me live', 'تحديد موقعي مباشرة')}
                className="w-11 h-11 rounded-xl bg-white/95 dark:bg-[#121614]/95 backdrop-blur-md border border-stone-200 dark:border-white/12 text-amber-700 dark:text-amber-400 flex items-center justify-center shadow-lg hover:bg-stone-100 dark:hover:bg-slate-800 transition active:scale-95"
              >
                <Locate
                  className={`w-4 h-4 ${
                    isLocating ? 'animate-spin text-emerald-600 dark:text-emerald-400' : ''
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={handleResetView}
                title={tr('Recentrer la vue', 'Reset map view', 'إعادة تمركز الخريطة')}
                aria-label={tr('Recentrer la vue', 'Reset map view', 'إعادة تمركز الخريطة')}
                className="w-11 h-11 rounded-xl bg-white/95 dark:bg-[#121614]/95 backdrop-blur-md border border-stone-200 dark:border-white/12 text-slate-700 dark:text-slate-200 flex items-center justify-center shadow-lg hover:bg-stone-100 dark:hover:bg-slate-800 transition active:scale-95"
              >
                <Compass className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsLayersOpen((v) => !v);
                  setIsSearchOpen(false);
                }}
                aria-expanded={isLayersOpen}
                title={tr('Couches de la carte', 'Map layers', 'طبقات الخريطة')}
                aria-label={tr('Couches de la carte', 'Map layers', 'طبقات الخريطة')}
                className={`w-11 h-11 rounded-xl backdrop-blur-md border flex items-center justify-center shadow-lg transition active:scale-95 ${
                  isLayersOpen
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-white/95 dark:bg-[#121614]/95 border-stone-200 dark:border-white/12 text-slate-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800'
                }`}
              >
                <Layers className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsExpanded((v) => !v)}
                title={
                  isExpanded
                    ? tr('Réduire la carte', 'Collapse map', 'تصغير الخريطة')
                    : tr('Agrandir la carte', 'Expand map', 'تكبير الخريطة')
                }
                aria-label={
                  isExpanded
                    ? tr('Réduire la carte', 'Collapse map', 'تصغير الخريطة')
                    : tr('Agrandir la carte', 'Expand map', 'تكبير الخريطة')
                }
                className="w-11 h-11 rounded-xl bg-white/95 dark:bg-[#121614]/95 backdrop-blur-md border border-stone-200 dark:border-white/12 text-slate-700 dark:text-slate-200 flex items-center justify-center shadow-lg hover:bg-stone-100 dark:hover:bg-slate-800 transition active:scale-95"
              >
                {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>

              {onOpenPrivacySettings && (
                <button
                  type="button"
                  onClick={onOpenPrivacySettings}
                  title={tr(
                    'Réglages localisation & confidentialité',
                    'Location & privacy settings',
                    'إعدادات الموقع والخصوصية'
                  )}
                  aria-label={tr(
                    'Réglages localisation & confidentialité',
                    'Location & privacy settings',
                    'إعدادات الموقع والخصوصية'
                  )}
                  className={`relative w-11 h-11 rounded-xl backdrop-blur-md border flex items-center justify-center shadow-lg transition active:scale-95 ${
                    ghostActive
                      ? 'bg-violet-600 text-white border-violet-400 hover:bg-violet-700'
                      : locationPrivacy?.visibilityMode === 'NONE'
                      ? 'bg-white/95 dark:bg-[#121614]/95 border-stone-300 dark:border-white/15 text-slate-600 dark:text-slate-300'
                      : 'bg-white/95 dark:bg-[#121614]/95 border-emerald-500/45 text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  <Settings className="w-4 h-4" />
                  <span
                    className={`absolute -top-1 -end-1 w-3 h-3 rounded-full border-2 border-white dark:border-[#121614] ${
                      ghostActive
                        ? 'bg-violet-300'
                        : locationPrivacy?.visibilityMode === 'NONE'
                        ? 'bg-slate-400'
                        : 'bg-emerald-500'
                    }`}
                  />
                </button>
              )}
            </div>

            {/* Layers Popover */}
            {isLayersOpen && (
              <div className="w-56 bg-white/95 dark:bg-[#121614]/95 backdrop-blur-md rounded-2xl border border-stone-200 dark:border-white/15 shadow-2xl p-3 space-y-2">
                <div className="flex items-center justify-between border-b border-stone-200 dark:border-white/10 pb-1.5">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                    {tr('Calques affichés', 'Visible Layers', 'الطبقات المعروضة')}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsLayersOpen(false)}
                    aria-label={tr('Fermer', 'Close', 'إغلاق')}
                    className="text-slate-400 hover:text-slate-800 dark:hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <label className="flex items-center justify-between gap-2 text-xs text-slate-800 dark:text-slate-200 cursor-pointer py-1">
                  <span>🥾 {tr('Sentiers & ANPN', 'Trails & ANPN', 'المسارات و ANPN')}</span>
                  <input
                    type="checkbox"
                    checked={showTrailsLayer}
                    onChange={(e) => setShowTrailsLayer(e.target.checked)}
                    className="accent-emerald-600 w-4 h-4"
                  />
                </label>

                <label className="flex items-center justify-between gap-2 text-xs text-slate-800 dark:text-slate-200 cursor-pointer py-1">
                  <span>
                    🧭 {tr('Sentiers créés', 'Custom Trails', 'مسارات مرسومة')} ({communityTrails.length})
                  </span>
                  <input
                    type="checkbox"
                    checked={showCommunityTrailsLayer}
                    onChange={(e) => setShowCommunityTrailsLayer(e.target.checked)}
                    className="accent-emerald-600 w-4 h-4"
                  />
                </label>

                <label className="flex items-center justify-between gap-2 text-xs text-slate-800 dark:text-slate-200 cursor-pointer py-1">
                  <span>
                    🌊 {tr('Rivières', 'Rivers', 'الأنهار')} (
                    {mapFieldMarkers.filter((m) => m.kind === 'RIVER').length})
                  </span>
                  <input
                    type="checkbox"
                    checked={showRiverMarkersLayer}
                    onChange={(e) => setShowRiverMarkersLayer(e.target.checked)}
                    className="accent-sky-600 w-4 h-4"
                  />
                </label>

                <label className="flex items-center justify-between gap-2 text-xs text-slate-800 dark:text-slate-200 cursor-pointer py-1">
                  <span>
                    🦍 {tr('Animaux', 'Wildlife', 'الحيوانات')} (
                    {mapFieldMarkers.filter((m) => m.kind === 'WILDLIFE').length})
                  </span>
                  <input
                    type="checkbox"
                    checked={showWildlifeMarkersLayer}
                    onChange={(e) => setShowWildlifeMarkersLayer(e.target.checked)}
                    className="accent-orange-600 w-4 h-4"
                  />
                </label>

                <label className="flex items-center justify-between gap-2 text-xs text-slate-800 dark:text-slate-200 cursor-pointer py-1">
                  <span>
                    🌳 {tr('Arbres', 'Trees', 'الأشجار')} (
                    {mapFieldMarkers.filter((m) => m.kind === 'TREE').length})
                  </span>
                  <input
                    type="checkbox"
                    checked={showTreeMarkersLayer}
                    onChange={(e) => setShowTreeMarkersLayer(e.target.checked)}
                    className="accent-emerald-600 w-4 h-4"
                  />
                </label>

                {onToggleActivityLocations && (
                  <label className="flex items-center justify-between gap-2 text-xs text-slate-800 dark:text-slate-200 cursor-pointer py-1">
                    <span>🌿 {tr('Sorties & Activités', 'Expeditions', 'الرحلات والأنشطة')}</span>
                    <input
                      type="checkbox"
                      checked={showActivityLocations}
                      onChange={onToggleActivityLocations}
                      className="accent-amber-600 w-4 h-4"
                    />
                  </label>
                )}

                <label className="flex items-center justify-between gap-2 text-xs text-slate-800 dark:text-slate-200 cursor-pointer py-1">
                  <span>
                    🏨{' '}
                    {showPaidActivitySites
                      ? tr('Hébergements & Sites', 'Stays & Sites', 'الإقامات والمواقع')
                      : tr('Hébergements touristiques', 'Tourist Stays', 'الإقامات السياحية')}
                  </span>
                  <input
                    type="checkbox"
                    checked={showSitesLayer}
                    onChange={(e) => setShowSitesLayer(e.target.checked)}
                    className="accent-emerald-600 w-4 h-4"
                  />
                </label>

                <label className="flex items-center justify-between gap-2 text-xs text-slate-800 dark:text-slate-200 cursor-pointer py-1">
                  <span>
                    🚌 {tr('Navettes & Arrêts', 'Shuttles & Stops', 'الحافلات والمحطات')} ({shuttles.length})
                  </span>
                  <input
                    type="checkbox"
                    checked={showShuttlesLayer}
                    onChange={(e) => setShowShuttlesLayer(e.target.checked)}
                    className="accent-sky-600 w-4 h-4"
                  />
                </label>

                <label className="flex items-center justify-between gap-2 text-xs text-slate-800 dark:text-slate-200 cursor-pointer py-1">
                  <span>
                    🤝 {tr('Actions ONG & Nettoyages', 'NGO & Cleanup Pins', 'أنشطة المنظمات')} ({buildNgoMapCampaignPins(ecoOrganizations, 'all').length})
                  </span>
                  <input
                    type="checkbox"
                    checked={showNgoCampaignsLayer}
                    onChange={(e) => setShowNgoCampaignsLayer(e.target.checked)}
                    className="accent-teal-600 w-4 h-4"
                  />
                </label>

                <label className="flex items-center justify-between gap-2 text-xs text-slate-800 dark:text-slate-200 cursor-pointer py-1">
                  <span>
                    👥 {tr('Amis en direct', 'Live Friends', 'الأصدقاء')} ({friendLocations.length})
                  </span>
                  <input
                    type="checkbox"
                    checked={showFriendsLayer}
                    onChange={(e) => setShowFriendsLayer(e.target.checked)}
                    className="accent-sky-600 w-4 h-4"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Quick Privacy Status Button (bottom-end above zoom controls) */}
          {onOpenPrivacySettings && (
            <button
              type="button"
              onClick={onOpenPrivacySettings}
              className={`absolute bottom-24 end-3 z-[400] px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 shadow-lg border transition active:scale-95 ${
                ghostActive
                  ? 'bg-violet-600/95 text-white border-violet-400'
                  : locationPrivacy?.visibilityMode === 'NONE'
                  ? 'bg-slate-900/90 text-slate-200 border-white/15'
                  : 'bg-white/95 dark:bg-[#121614]/95 text-emerald-700 dark:text-emerald-300 border-emerald-500/40'
              }`}
            >
              {ghostActive ? (
                <>
                  <Ghost className="w-3.5 h-3.5" />
                  <span>{tr('Mode Fantôme', 'Ghost Mode', 'وضع الشبح')}</span>
                </>
              ) : locationPrivacy?.visibilityMode === 'NONE' ? (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  <span>{tr('Position : Personne', 'Visibility: Nobody', 'الظهور: لا أحد')}</span>
                </>
              ) : (
                <>
                  <Users className="w-3.5 h-3.5" />
                  <span>
                    {locationPrivacy?.visibilityMode === 'SELECTED_FRIENDS'
                      ? tr(
                          `Amis (${locationPrivacy.selectedFriendUids.length})`,
                          `Friends (${locationPrivacy.selectedFriendUids.length})`,
                          `الأصدقاء (${locationPrivacy.selectedFriendUids.length})`
                        )
                      : tr('Tous vos amis', 'All friends', 'جميع الأصدقاء')}
                    {friendLocations.length > 0 ? ` · ${friendLocations.length} 📍` : ''}
                  </span>
                </>
              )}
            </button>
          )}

          {/* Interactive Trail Drawing / Field Pinning HUD */}
          {mapMode !== 'browse' && (
            <div className="absolute bottom-10 inset-x-3 z-[410] bg-white/95 dark:bg-[#0f1412]/95 backdrop-blur-md rounded-2xl border border-emerald-500/45 p-3 shadow-2xl space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-400 block truncate">
                    {mapMode === 'draw_trail'
                      ? tr(
                          '🥾 Mode Tracé de Sentier — Touchez la carte pour ajouter des points',
                          '🥾 Trail Drawing — Tap map to add waypoints',
                          '🥾 رسم المسار — اضغط على الخريطة لإضافة نقاط'
                        )
                      : `${MAP_MARKER_META[draftMarkerKind].emoji} ${tr(
                          'Touchez la carte pour placer le repère',
                          'Tap the map to drop the sighting pin',
                          'اضغط على الخريطة لوضع العلامة'
                        )}`}
                  </span>
                  <span className="text-[11px] font-mono text-slate-600 dark:text-slate-400 block truncate">
                    {mapMode === 'draw_trail'
                      ? `${draftTrailPoints.length}/80 pts · ${draftTrailDistanceKm} km`
                      : draftPinCoords
                      ? formatCoordsPair(draftPinCoords)
                      : tr('Aucun point placé', 'No pin placed yet', 'لم يتم وضع علامة')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMapMode('browse');
                    setDraftTrailPoints([]);
                    setDraftPinCoords(null);
                  }}
                  aria-label={tr('Quitter ce mode', 'Exit mode', 'إلغاء')}
                  className="w-9 h-9 rounded-xl bg-stone-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={handleAddCurrentGpsToDraft}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-stone-100 dark:bg-white/10 text-slate-800 dark:text-slate-100 text-[11px] font-bold flex items-center gap-1.5 hover:bg-stone-200 dark:hover:bg-white/15"
                >
                  <Locate className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    {mapMode === 'draw_trail'
                      ? tr('+ Point GPS', '+ GPS Point', '+ موقعي GPS')
                      : tr('Ma position GPS', 'My GPS Location', 'موقعي GPS')}
                  </span>
                </button>

                {mapMode === 'draw_trail' && draftTrailPoints.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setDraftTrailPoints((prev) => prev.slice(0, -1))}
                      className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-stone-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 text-[11px] font-bold flex items-center gap-1"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      <span>{tr('Retirer dernier', 'Undo', 'تراجع')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraftTrailPoints([])}
                      className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-rose-500/10 text-rose-700 dark:text-rose-300 text-[11px] font-bold"
                    >
                      {tr('Effacer', 'Clear', 'مسح')}
                    </button>
                  </>
                )}

                {mapMode === 'draw_trail' ? (
                  <button
                    type="button"
                    disabled={draftTrailPoints.length < 2}
                    onClick={() => setComposerModal({ open: true, mode: 'trail' })}
                    className="ms-auto min-h-[38px] px-3.5 py-1.5 rounded-xl copper-gradient text-slate-950 font-black text-[11px] flex items-center gap-1.5 shadow disabled:opacity-45"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>
                      {tr('Enregistrer sentier', 'Save Trail', 'حفظ المسار')} ({draftTrailPoints.length})
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!draftPinCoords}
                    onClick={() => setComposerModal({ open: true, mode: 'marker' })}
                    className="ms-auto min-h-[38px] px-3.5 py-1.5 rounded-xl copper-gradient text-slate-950 font-black text-[11px] flex items-center gap-1.5 shadow disabled:opacity-45"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{tr('Décrire & Publier', 'Add Details & Save', 'تفاصيل ونشر')}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Inspected Trail / Site / Waypoint Floating Detail Card */}
          {inspectedFeature && mapMode === 'browse' && (
            <div className="absolute bottom-10 start-3 end-16 sm:end-auto sm:max-w-sm z-[400] bg-white/95 dark:bg-[#121614]/95 backdrop-blur-md rounded-2xl border border-stone-200 dark:border-white/15 p-3 shadow-2xl space-y-2">
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0 space-y-0.5">
                  <span
                    className="text-[10px] font-extrabold uppercase tracking-wider block truncate"
                    style={{ color: inspectedFeature.accentColor }}
                  >
                    {inspectedFeature.subtitle}
                  </span>
                  <h4 className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                    {inspectedFeature.title}
                  </h4>
                  {inspectedFeature.meta && (
                    <p className="text-[11px] font-mono text-slate-600 dark:text-slate-400 truncate">
                      {inspectedFeature.meta}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href={buildDirectionsUrl(inspectedFeature.coords)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[36px] px-2.5 py-1.5 rounded-xl copper-gradient text-slate-950 font-black text-[11px] flex items-center gap-1 shadow-sm"
                  >
                    <MapPin className="w-3 h-3" />
                    <span>{tr('GPS', 'GPS', 'GPS')}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setInspectedFeature(null)}
                    aria-label={tr('Fermer', 'Close', 'إغلاق')}
                    className="w-8 h-8 rounded-xl bg-stone-100 dark:bg-white/10 text-slate-500 dark:text-slate-300 flex items-center justify-center"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {inspectedFeature.photoUrl && (
                <img
                  src={inspectedFeature.photoUrl}
                  alt={inspectedFeature.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-28 object-cover rounded-xl border border-stone-200 dark:border-white/10"
                />
              )}

              {inspectedFeature.description && (
                <p className="text-[11px] text-slate-700 dark:text-slate-300 line-clamp-2 leading-snug">
                  {inspectedFeature.description}
                </p>
              )}

              {inspectedFeature.accommodationSite && onBookAccommodation && (
                <button
                  type="button"
                  onClick={() => {
                    if (inspectedFeature.accommodationSite) {
                      onBookAccommodation(inspectedFeature.accommodationSite);
                    }
                  }}
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl copper-gradient text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <span>{tr('Réserver séjour daté', 'Book dated stay', 'حجز إقامة محددة')}</span>
                </button>
              )}

              {((inspectedFeature.trailItem &&
                onDeleteCommunityTrail &&
                (inspectedFeature.trailItem.userId === currentUserId || isAdmin)) ||
                (inspectedFeature.markerItem &&
                  onDeleteMapFieldMarker &&
                  (inspectedFeature.markerItem.userId === currentUserId || isAdmin))) && (
                <div className="flex justify-end pt-1 border-t border-stone-200 dark:border-white/10">
                  <button
                    type="button"
                    disabled={isDeletingFeature}
                    onClick={async () => {
                      setIsDeletingFeature(true);
                      try {
                        if (inspectedFeature.trailItem && onDeleteCommunityTrail) {
                          await onDeleteCommunityTrail(inspectedFeature.trailItem);
                        } else if (inspectedFeature.markerItem && onDeleteMapFieldMarker) {
                          await onDeleteMapFieldMarker(inspectedFeature.markerItem);
                        }
                        setInspectedFeature(null);
                      } finally {
                        setIsDeletingFeature(false);
                      }
                    }}
                    className="min-h-[32px] px-2.5 py-1 rounded-lg bg-rose-500/12 text-rose-700 dark:text-rose-300 text-[11px] font-bold flex items-center gap-1 hover:bg-rose-500/20 disabled:opacity-50"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>{tr('Supprimer', 'Delete', 'حذف')}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Geolocation or Tile Slowness Banner */}
          {(geoMessage || tileWarning) && (
            <div className="absolute bottom-11 start-3 z-[400] bg-slate-900/92 text-white text-[11px] px-3 py-1.5 rounded-xl border border-white/10 shadow max-w-[75%]">
              {geoMessage || tileWarning}
            </div>
          )}

          {/* Missing Park Offline Prompt Overlay */}
          {effectiveOffline && selectedPark !== 'all' && !selectedParkOfflineData && (
            <div className="absolute bottom-11 inset-x-3 z-[400] bg-white/95 dark:bg-[#121614]/95 border border-amber-500/50 rounded-2xl p-3 shadow-xl flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-slate-800 dark:text-slate-200 leading-snug">
                {t.explorer.offlineMissingNotice}
              </span>
              {onDownloadParkOffline && (
                <button
                  type="button"
                  disabled={isDownloadingPark}
                  onClick={() => onDownloadParkOffline(selectedPark)}
                  className="min-h-[38px] px-3 py-1.5 copper-gradient text-slate-950 font-black rounded-xl text-[11px] flex items-center gap-1.5 shrink-0 shadow active:scale-95 transition disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{t.explorer.offlineDownloadNowBtn}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Clean Unboxed Map Legend & GPS Proximity Footer */}
        <div className="bg-white dark:bg-[#121614] border-t border-stone-200 dark:border-white/10 px-3.5 py-2 flex items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar">
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-2.5 h-1 bg-emerald-500 rounded-full inline-block" />{' '}
              {tr('6 Parcs ANPN', '6 ANPN Parks', '6 محميات ANPN')}
            </span>
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-2.5 h-1 bg-amber-500 rounded-full inline-block" />{' '}
              {tr('Sentiers GPS', 'GPS Trails', 'مسارات GPS')}
            </span>
            {nearestPark && (
              <span className="whitespace-nowrap text-emerald-700 dark:text-emerald-400 font-semibold font-mono tabular-nums">
                · {nearestPark.label} ({formatDistanceKm(nearestPark.distanceKm)})
              </span>
            )}
            {effectiveOffline && (
              <span className="whitespace-nowrap text-emerald-700 dark:text-emerald-400 font-semibold">
                · {downloadedList.length} {tr('Hors-ligne', 'Offline', 'دون اتصال')}
              </span>
            )}
          </div>
          <span className="text-amber-700 dark:text-amber-500/85 font-semibold text-[10px] shrink-0">
            {tr('Touchez un sentier ou repère', 'Tap trail or pin', 'اضغط على مسار أو علامة')}
          </span>
        </div>
      </div>

      {/* Modal for Finishing Trail Creation or River / Wildlife / Tree Report */}
      <MapFieldComposerModal
        isOpen={composerModal.open}
        mode={composerModal.mode}
        initialMarkerKind={draftMarkerKind}
        trailPoints={draftTrailPoints}
        markerCoords={draftPinCoords}
        defaultParkId={selectedPark}
        authUser={authUser}
        onSignInGoogle={onSignInGoogle}
        onClose={() => setComposerModal((prev) => ({ ...prev, open: false }))}
        onSubmitTrail={async (input) => {
          await onSaveCommunityTrail?.(input);
          setDraftTrailPoints([]);
          setMapMode('browse');
        }}
        onSubmitMarker={async (input) => {
          await onSaveMapFieldMarker?.(input);
          setDraftPinCoords(null);
          setMapMode('browse');
        }}
      />
    </>
  );
};
