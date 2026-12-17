/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
/// <reference types="google.maps" />

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APILoadingStatus,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  ActivitySiteCategory,
  EcoOrganization,
  ExpeditionEvent,
  GabonActivitySite,
  MapFieldMarker,
  ShuttleLiveLocation,
  ShuttleService,
} from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { localizeEvent, localizeShuttle } from '../i18n/catalogTranslations';
import { getShuttleStops } from '../utils/shuttleFilters';
import { isAccommodationCategory, localizeActivitySite } from '../data/activitySites';
import { buildNgoMapCampaignPins } from '../utils/volunteerGamification';
import { MAP_MARKER_META } from './MapFieldComposerModal';
import {
  Bus,
  Car,
  Compass,
  Footprints,
  Layers,
  Locate,
  MapPin,
  Maximize2,
  Minimize2,
  Mountain,
  Navigation,
  RefreshCw,
  Route,
  Search,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';

interface GoogleExplorerMapProps {
  events: ExpeditionEvent[];
  selectedPark: string;
  onSelectEvent: (event: ExpeditionEvent) => void;
  showActivityLocations?: boolean;
  userGpsCoords?: [number, number] | null;
  focusedEventId?: string | null;
  focusedMapCoords?: { coords: [number, number]; zoom?: number; key: number } | null;
  activitySites?: GabonActivitySite[];
  showPaidActivitySites?: boolean;
  selectedActivitySiteCategory?: ActivitySiteCategory | 'ALL';
  mapFieldMarkers?: MapFieldMarker[];
  shuttles?: ShuttleService[];
  shuttleLiveLocations?: ShuttleLiveLocation[];
  ecoOrganizations?: EcoOrganization[];
  onBookAccommodation?: (site: GabonActivitySite) => void;
  onSwitchToOfflineMap?: () => void;
}

interface LatLngPoint {
  lat: number;
  lng: number;
}

interface ActiveInfoState {
  id: string;
  kind: 'event' | 'shuttle_stop' | 'shuttle_driver' | 'site' | 'field_marker' | 'ngo_campaign' | 'searched_place';
  title: string;
  subtitle: string;
  meta?: string;
  description?: string;
  position: LatLngPoint;
  eventRef?: ExpeditionEvent;
  siteRef?: GabonActivitySite;
}

interface RouteTarget {
  title: string;
  position: LatLngPoint;
}

const LIBREVILLE_DEFAULT_CENTER: LatLngPoint = { lat: 0.4162, lng: 9.4673 };
const GOOGLE_ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

const PARK_CAMERA_CENTERS: Record<string, { center: LatLngPoint; zoom: number }> = {
  all: { center: { lat: 0.45, lng: 9.65 }, zoom: 8 },
  mondah: { center: { lat: 0.562, lng: 9.338 }, zoom: 12 },
  pongara: { center: { lat: 0.354, lng: 9.342 }, zoom: 11 },
  denis: { center: { lat: 0.354, lng: 9.342 }, zoom: 11 },
  ivindo: { center: { lat: 0.514, lng: 12.801 }, zoom: 11 },
  cristal: { center: { lat: 0.461, lng: 10.281 }, zoom: 11 },
  loango: { center: { lat: -2.094, lng: 9.577 }, zoom: 10 },
  lope: { center: { lat: -0.2, lng: 11.6 }, zoom: 10 },
  akanda: { center: { lat: 0.625, lng: 9.42 }, zoom: 12 },
};

function notifyQuotaIfExceeded(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  if (
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('OverQuotaMapError') ||
    msg.includes('QuotaExceededError')
  ) {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
    return true;
  }
  return false;
}

function resolveParkCenter(parkKey: string): { center: LatLngPoint; zoom: number } {
  const lower = (parkKey || '').toLowerCase();
  if (lower.includes('mondah')) return PARK_CAMERA_CENTERS.mondah;
  if (lower.includes('denis') || lower.includes('pongara') || lower.includes('nyoni')) {
    return PARK_CAMERA_CENTERS.pongara;
  }
  if (lower.includes('ivindo') || lower.includes('djidji')) return PARK_CAMERA_CENTERS.ivindo;
  if (lower.includes('cristal') || lower.includes('kingu')) return PARK_CAMERA_CENTERS.cristal;
  if (lower.includes('loango')) return PARK_CAMERA_CENTERS.loango;
  if (lower.includes('lop')) return PARK_CAMERA_CENTERS.lope;
  if (lower.includes('akanda')) return PARK_CAMERA_CENTERS.akanda;
  return PARK_CAMERA_CENTERS.all;
}

function serializeLatLngVal(
  pt: google.maps.LatLng | google.maps.LatLngLiteral | null | undefined
): string {
  if (!pt) return '';
  const lat = typeof pt.lat === 'function' ? pt.lat() : pt.lat;
  const lng = typeof pt.lng === 'function' ? pt.lng() : pt.lng;
  return `${lat},${lng}`;
}

function serializeAutocompleteOptions(
  opts: Partial<google.maps.places.AutocompleteRequest>
): string {
  let biasKey = '';
  const b = opts.locationBias;
  if (b && typeof b !== 'string' && 'east' in b) {
    biasKey = `b:${b.north},${b.south},${b.east},${b.west}`;
  } else if (b && typeof b !== 'string' && 'lat' in b) {
    biasKey = `p:${serializeLatLngVal(b)}`;
  }
  return [
    opts.language ?? '',
    opts.region ?? '',
    opts.includedRegionCodes?.join(',') ?? '',
    biasKey,
  ].join('|');
}

function useGooglePlacesAutocomplete(
  inputString: string,
  requestOptions: Partial<google.maps.places.AutocompleteRequest>
) {
  const placesLib = useMapsLibrary('places');
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const requestOptionsRef = useRef(requestOptions);

  useEffect(() => {
    requestOptionsRef.current = requestOptions;
  });

  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const trimmed = inputString.trim();
  const optionsKey = serializeAutocompleteOptions(requestOptions);

  useEffect(() => {
    if (!placesLib) return;

    if (trimmed.length < 2) {
      lastFetchedKeyRef.current = null;
      setSuggestions((prev) => (prev.length > 0 ? [] : prev));
      setError(null);
      setIsLoading(false);
      return;
    }

    const requestKey = `${trimmed}::${optionsKey}::${retryCount}`;
    if (lastFetchedKeyRef.current === requestKey) return;

    let cancelled = false;
    let completed = false;

    const timerId = window.setTimeout(() => {
      if (cancelled) return;
      lastFetchedKeyRef.current = requestKey;

      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }

      const request: google.maps.places.AutocompleteRequest = {
        ...requestOptionsRef.current,
        input: trimmed,
        sessionToken: sessionTokenRef.current,
      };

      setIsLoading(true);
      setError(null);

      AutocompleteSuggestion.fetchAutocompleteSuggestions(request)
        .then((res) => {
          if (cancelled) return;
          completed = true;
          setSuggestions(Array.isArray(res?.suggestions) ? res.suggestions : []);
          setIsLoading(false);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          completed = true;
          notifyQuotaIfExceeded(err);
          setSuggestions([]);
          setIsLoading(false);
          setError(err instanceof Error ? err : new Error(String(err)));
        });
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      if (!completed) {
        if (lastFetchedKeyRef.current === requestKey) {
          lastFetchedKeyRef.current = null;
        }
        setIsLoading(false);
      }
    };
  }, [placesLib, trimmed, optionsKey, retryCount]);

  const retry = useCallback(() => {
    lastFetchedKeyRef.current = null;
    setError(null);
    setRetryCount((c) => c + 1);
  }, []);

  const resetSession = useCallback(() => {
    sessionTokenRef.current = null;
    lastFetchedKeyRef.current = null;
    setError(null);
    setSuggestions([]);
    setIsLoading(false);
  }, []);

  return {
    placesLib,
    suggestions,
    isLoading,
    error,
    retry,
    resetSession,
  };
}

type ComputeRoutesPromise = ReturnType<typeof google.maps.routes.Route.computeRoutes>;

const GoogleRouteRenderer: React.FC<{
  origin: LatLngPoint;
  destination: LatLngPoint;
  travelMode: google.maps.TravelModeString;
  onRouteSummary: (summary: {
    distanceKm: number;
    durationMinutes: number;
    error: string | null;
    isLoading: boolean;
    retry: () => void;
  }) => void;
}> = ({ origin, destination, travelMode, onRouteSummary }) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: ComputeRoutesPromise } | null>(null);
  const onRouteSummaryRef = useRef(onRouteSummary);
  onRouteSummaryRef.current = onRouteSummary;

  const [retryCounter, setRetryCounter] = useState(0);

  const originLat = origin.lat;
  const originLng = origin.lng;
  const destLat = destination.lat;
  const destLng = destination.lng;

  const triggerRetry = useCallback(() => {
    lastFetchedKeyRef.current = null;
    setRetryCounter((c) => c + 1);
  }, []);

  useEffect(() => {
    if (!routesLib || !map) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      return;
    }

    const requestKey = `${originLat},${originLng}->${destLat},${destLng}:${travelMode}:${retryCounter}`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    const reusesInFlight = inFlightRef.current?.key === requestKey;
    let activePromise: ComputeRoutesPromise;

    if (reusesInFlight && inFlightRef.current) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      onRouteSummaryRef.current({
        distanceKm: 0,
        durationMinutes: 0,
        error: null,
        isLoading: true,
        retry: triggerRetry,
      });

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: { lat: originLat, lng: originLng },
        destination: { lat: destLat, lng: destLng },
        travelMode,
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      };

      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    activePromise
      .then((response) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;

        const route = response?.routes?.[0];
        if (!route) {
          onRouteSummaryRef.current({
            distanceKm: 0,
            durationMinutes: 0,
            error: 'Aucun itinéraire routier trouvé entre ces deux points.',
            isLoading: false,
            retry: triggerRetry,
          });
          return;
        }

        const newPolylines = route.createPolylines();
        newPolylines.forEach((polyline: google.maps.Polyline) => {
          polyline.setOptions({
            strokeColor: travelMode === 'WALKING' ? '#10b981' : '#f59e0b',
            strokeOpacity: 0.95,
            strokeWeight: 5,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (route.viewport) {
          map.fitBounds(route.viewport);
        }

        const distanceKm = Math.round(((route.distanceMeters || 0) / 1000) * 10) / 10;
        const durationMinutes = Math.max(1, Math.round((route.durationMillis || 0) / 60000));
        onRouteSummaryRef.current({
          distanceKm,
          durationMinutes,
          error: null,
          isLoading: false,
          retry: triggerRetry,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        notifyQuotaIfExceeded(err);
        onRouteSummaryRef.current({
          distanceKm: 0,
          durationMinutes: 0,
          error: err instanceof Error ? err.message : 'Calcul d’itinéraire impossible.',
          isLoading: false,
          retry: triggerRetry,
        });
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originLat, originLng, destLat, destLng, travelMode, retryCounter, triggerRetry]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
};

const CameraFocusController: React.FC<{
  selectedPark: string;
  focusedEvent: ExpeditionEvent | null;
  focusedMapCoords?: { coords: [number, number]; zoom?: number; key: number } | null;
  searchedPlaceViewport?: google.maps.LatLngBounds | null;
  searchedPlaceLocation?: LatLngPoint | null;
}> = ({
  selectedPark,
  focusedEvent,
  focusedMapCoords,
  searchedPlaceViewport,
  searchedPlaceLocation,
}) => {
  const map = useMap();

  useEffect(() => {
    if (!map || !focusedEvent) return;
    map.panTo({ lat: focusedEvent.coords[0], lng: focusedEvent.coords[1] });
    map.setZoom(13);
  }, [map, focusedEvent]);

  useEffect(() => {
    if (!map || !focusedMapCoords) return;
    map.panTo({ lat: focusedMapCoords.coords[0], lng: focusedMapCoords.coords[1] });
    map.setZoom(focusedMapCoords.zoom || 13);
  }, [map, focusedMapCoords]);

  useEffect(() => {
    if (!map || focusedEvent || focusedMapCoords) return;
    const cam = resolveParkCenter(selectedPark);
    map.panTo(cam.center);
    map.setZoom(cam.zoom);
  }, [map, selectedPark, focusedEvent, focusedMapCoords]);

  useEffect(() => {
    if (!map) return;
    if (searchedPlaceViewport) {
      map.fitBounds(searchedPlaceViewport);
    } else if (searchedPlaceLocation) {
      map.panTo(searchedPlaceLocation);
      map.setZoom(14);
    }
  }, [map, searchedPlaceViewport, searchedPlaceLocation]);

  return null;
};

const AdvancedPinWithInfo: React.FC<{
  position: LatLngPoint;
  title: string;
  background: string;
  borderColor: string;
  glyphColor: string;
  glyphText: string;
  scale?: number;
  isSelected: boolean;
  onSelect: (anchor: google.maps.marker.AdvancedMarkerElement | null) => void;
}> = ({
  position,
  title,
  background,
  borderColor,
  glyphColor,
  glyphText,
  scale = 1,
  isSelected,
  onSelect,
}) => {
  const markerInstanceRef = useRef<google.maps.marker.AdvancedMarkerElement | null>(null);
  const handleRef = useCallback((el: google.maps.marker.AdvancedMarkerElement | null) => {
    markerInstanceRef.current = el;
  }, []);

  return (
    <AdvancedMarker
      ref={handleRef}
      position={position}
      title={title}
      zIndex={isSelected ? 50 : 10}
      onClick={() => onSelect(markerInstanceRef.current)}
    >
      <Pin
        background={background}
        borderColor={borderColor}
        glyphColor={glyphColor}
        glyphText={glyphText}
        scale={isSelected ? scale * 1.18 : scale}
      />
    </AdvancedMarker>
  );
};

const GoogleExplorerMapInner: React.FC<GoogleExplorerMapProps> = ({
  events,
  selectedPark,
  onSelectEvent,
  showActivityLocations = true,
  userGpsCoords,
  focusedEventId,
  focusedMapCoords,
  activitySites = [],
  showPaidActivitySites = false,
  selectedActivitySiteCategory = 'ALL',
  mapFieldMarkers = [],
  shuttles = [],
  shuttleLiveLocations = [],
  ecoOrganizations = [],
  onBookAccommodation,
  onSwitchToOfflineMap,
}) => {
  const { lang, tr } = useLanguage();
  const loadingStatus = useApiLoadingStatus();
  const map = useMap();

  const [mapTypeId, setMapTypeId] = useState<'roadmap' | 'terrain' | 'hybrid'>('terrain');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showShuttlesLayer, setShowShuttlesLayer] = useState(true);
  const [showSitesLayer, setShowSitesLayer] = useState(true);
  const [showFieldMarkersLayer, setShowFieldMarkersLayer] = useState(true);
  const [showNgoLayer, setShowNgoLayer] = useState(true);

  const [activeInfo, setActiveInfo] = useState<ActiveInfoState | null>(null);
  const [activeAnchor, setActiveAnchor] = useState<google.maps.marker.AdvancedMarkerElement | null>(null);

  // Places (New) Search state
  const [placeQuery, setPlaceQuery] = useState('');
  const [searchedPlace, setSearchedPlace] = useState<{
    name: string;
    address: string;
    position: LatLngPoint;
    viewport?: google.maps.LatLngBounds;
  } | null>(null);

  // Routes API state
  const [routeTarget, setRouteTarget] = useState<RouteTarget | null>(null);
  const [travelMode, setTravelMode] = useState<google.maps.TravelModeString>('DRIVING');
  const [routeSummary, setRouteSummary] = useState<{
    distanceKm: number;
    durationMinutes: number;
    error: string | null;
    isLoading: boolean;
    retry: () => void;
  } | null>(null);

  useEffect(() => {
    if (loadingStatus === APILoadingStatus.AUTH_FAILURE) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
    }
  }, [loadingStatus]);

  const autocompleteOptions = useMemo<Partial<google.maps.places.AutocompleteRequest>>(
    () => ({
      language: lang,
      region: 'GA',
      includedRegionCodes: ['GA'],
    }),
    [lang]
  );

  const {
    placesLib,
    suggestions,
    isLoading: isSearchingPlaces,
    error: placesError,
    retry: retryPlaces,
    resetSession,
  } = useGooglePlacesAutocomplete(placeQuery, autocompleteOptions);

  const handleSelectSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;
      const place = suggestion.placePrediction.toPlace();
      try {
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location', 'viewport'],
        });
        const loc = place.location;
        if (!loc) return;
        const pos: LatLngPoint = {
          lat: loc.lat(),
          lng: loc.lng(),
        };
        const name = place.displayName || suggestion.placePrediction.text.text;
        const address = place.formattedAddress || 'Gabon';

        setSearchedPlace({
          name,
          address,
          position: pos,
          viewport: place.viewport || undefined,
        });
        setActiveInfo({
          id: `place-${name}`,
          kind: 'searched_place',
          title: name,
          subtitle: address,
          position: pos,
        });
        setActiveAnchor(null);
        setPlaceQuery('');
        resetSession();
      } catch (err: unknown) {
        notifyQuotaIfExceeded(err);
      }
    },
    [placesLib, resetSession]
  );

  const visibleEvents = useMemo(() => {
    if (!showActivityLocations) return [];
    const localized = events
      .filter((e) => e.locationEnabled !== false)
      .map((e) => localizeEvent(e, lang));
    if (selectedPark === 'all') return localized;
    const key = selectedPark.toLowerCase();
    return localized.filter((e) => {
      const hay = `${e.parkName} ${e.location}`.toLowerCase();
      if (key === 'denis') {
        return hay.includes('denis') || hay.includes('pongara') || hay.includes('nyoni');
      }
      if (key === 'lope') {
        return hay.includes('lop');
      }
      return hay.includes(key);
    });
  }, [events, lang, selectedPark, showActivityLocations]);

  const focusedEvent = useMemo(
    () => (focusedEventId ? events.find((e) => e.id === focusedEventId) || null : null),
    [events, focusedEventId]
  );

  const visibleSites = useMemo(() => {
    if (!showPaidActivitySites || !showSitesLayer) return [];
    return activitySites.filter(
      (s) =>
        selectedActivitySiteCategory === 'ALL' ||
        s.category === selectedActivitySiteCategory
    );
  }, [activitySites, showPaidActivitySites, showSitesLayer, selectedActivitySiteCategory]);

  const shuttleStopPins = useMemo(() => {
    if (!showShuttlesLayer) return [];
    const pins: Array<{
      id: string;
      shuttleTitle: string;
      stopName: string;
      pickupTime: string;
      price: number;
      position: LatLngPoint;
      isHub: boolean;
    }> = [];
    for (const shuttle of shuttles) {
      const locShuttle = localizeShuttle(shuttle, lang);
      const stops = getShuttleStops(shuttle, lang);
      for (const stop of stops) {
        pins.push({
          id: `${shuttle.id}-${stop.id}`,
          shuttleTitle: `${locShuttle.departurePoint} → ${locShuttle.destination}`,
          stopName: stop.name,
          pickupTime: stop.pickupTime,
          price: stop.segmentPrice,
          position: { lat: stop.coords[0], lng: stop.coords[1] },
          isHub: Boolean(stop.isHub),
        });
      }
    }
    return pins;
  }, [shuttles, lang, showShuttlesLayer]);

  const ngoPins = useMemo(
    () => buildNgoMapCampaignPins(ecoOrganizations, selectedPark),
    [ecoOrganizations, selectedPark]
  );

  const originForRouting: LatLngPoint = useMemo(
    () =>
      userGpsCoords
        ? { lat: userGpsCoords[0], lng: userGpsCoords[1] }
        : LIBREVILLE_DEFAULT_CENTER,
    [userGpsCoords]
  );

  const handleRecenterUser = () => {
    if (!map) return;
    if (userGpsCoords) {
      map.panTo({ lat: userGpsCoords[0], lng: userGpsCoords[1] });
      map.setZoom(13);
    } else {
      map.panTo(LIBREVILLE_DEFAULT_CENTER);
      map.setZoom(11);
    }
  };

  if (loadingStatus === APILoadingStatus.FAILED || loadingStatus === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="glass-card border border-amber-500/40 rounded-3xl p-5 text-center space-y-3">
        <p className="text-sm font-bold text-slate-900 dark:text-white">
          {tr(
            'Impossible de charger Google Maps pour le moment.',
            'Unable to load Google Maps right now.',
            'تعذر تحميل خرائط Google حالياً.'
          )}
        </p>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          {tr(
            'Vérifiez votre connexion ou basculez vers la carte terrain hors-ligne MANGOREMA.',
            'Check your network connection or switch to the offline field map.',
            'تحقق من اتصالك بالشبكة أو انتقل إلى الخريطة الميدانية دون اتصال.'
          )}
        </p>
        {onSwitchToOfflineMap && (
          <button
            type="button"
            onClick={onSwitchToOfflineMap}
            className="min-h-[40px] px-4 py-2 copper-gradient text-slate-950 rounded-xl text-xs font-black inline-flex items-center gap-1.5"
          >
            <WifiOff className="w-3.5 h-3.5" />
            <span>{tr('Ouvrir carte hors-ligne', 'Open offline map', 'فتح الخريطة دون اتصال')}</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className={`glass-card border border-stone-200/85 dark:border-white/15 rounded-3xl overflow-hidden shadow-xl flex flex-col ${
        isFullscreen ? 'fixed inset-3 z-50 bg-white dark:bg-slate-950' : ''
      }`}
    >
      {/* Top Toolbar: Places (New) Search + Map Layers & Type Switcher */}
      <div className="p-3 border-b border-stone-200 dark:border-white/10 bg-white/90 dark:bg-slate-900/90 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Places (New) Autocomplete Search */}
          <div className="relative flex-1 min-w-[210px]">
            <Search className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={placeQuery}
              onChange={(e) => setPlaceQuery(e.target.value)}
              placeholder={tr(
                'Rechercher un lieu au Gabon (Google Places)...',
                'Search a place in Gabon (Google Places)...',
                'ابحث عن مكان في الغابون...'
              )}
              className="w-full min-h-[40px] pl-9 pr-8 py-1.5 bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/12 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
            />
            {placeQuery && (
              <button
                type="button"
                onClick={() => {
                  setPlaceQuery('');
                  resetSession();
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                aria-label={tr('Effacer', 'Clear', 'مسح')}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Autocomplete Suggestions Dropdown */}
            {(suggestions.length > 0 || placesError || isSearchingPlaces) && placeQuery.trim().length >= 2 && (
              <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/15 rounded-2xl shadow-2xl overflow-hidden max-h-60 overflow-y-auto">
                {isSearchingPlaces && (
                  <div className="px-3 py-2 text-[11px] text-slate-500">
                    {tr('Recherche Google Places...', 'Searching Google Places...', 'جاري البحث...')}
                  </div>
                )}
                {placesError && (
                  <div className="px-3 py-2 text-[11px] text-amber-700 dark:text-amber-300 flex items-center justify-between gap-2">
                    <span>{tr('Recherche temporairement indisponible.', 'Search unavailable.', 'البحث غير متاح.')}</span>
                    <button
                      type="button"
                      onClick={retryPlaces}
                      className="font-bold underline flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" />
                      {tr('Réessayer', 'Retry', 'إعادة المحاولة')}
                    </button>
                  </div>
                )}
                {suggestions.map((s) => {
                  const pred = s.placePrediction;
                  if (!pred) return null;
                  return (
                    <button
                      key={pred.placeId || pred.text.text}
                      type="button"
                      onClick={() => void handleSelectSuggestion(s)}
                      className="w-full text-start px-3 py-2 text-xs text-slate-800 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-amber-950/40 border-b last:border-b-0 border-stone-100 dark:border-white/5 flex items-start gap-2"
                    >
                      <MapPin className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <span className="truncate">{pred.text.text}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Map Type Switcher + Locate + Offline Switch + Fullscreen */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <div className="inline-flex items-center p-0.5 rounded-xl bg-stone-100 dark:bg-slate-800 border border-stone-200/80 dark:border-white/10">
              {([
                { id: 'terrain' as const, label: tr('Relief', 'Terrain', 'تضاريس') },
                { id: 'roadmap' as const, label: tr('Plan', 'Map', 'خريطة') },
                { id: 'hybrid' as const, label: tr('Satellite', 'Satellite', 'أقمار') },
              ]).map((mt) => (
                <button
                  key={mt.id}
                  type="button"
                  onClick={() => setMapTypeId(mt.id)}
                  className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                    mapTypeId === mt.id
                      ? 'bg-white dark:bg-amber-500 text-slate-950 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  {mt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleRecenterUser}
              className="min-h-[36px] px-2.5 py-1 rounded-xl bg-stone-100 dark:bg-slate-800 border border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-200 text-[11px] font-semibold flex items-center gap-1"
              title={tr('Ma position', 'My location', 'موقعي')}
            >
              <Locate className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden sm:inline">{tr('GPS', 'GPS', 'GPS')}</span>
            </button>

            {onSwitchToOfflineMap && (
              <button
                type="button"
                onClick={onSwitchToOfflineMap}
                className="min-h-[36px] px-2.5 py-1 rounded-xl bg-stone-100 dark:bg-slate-800 border border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-200 text-[11px] font-semibold flex items-center gap-1"
                title={tr('Carte terrain & dessin hors-ligne', 'Offline topo & drawing map', 'خريطة ميدانية')}
              >
                <Layers className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>{tr('Outils terrain', 'Field tools', 'أدوات الميدان')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsFullscreen((v) => !v)}
              className="min-h-[36px] w-[36px] rounded-xl bg-stone-100 dark:bg-slate-800 border border-stone-200 dark:border-white/10 flex items-center justify-center text-slate-700 dark:text-slate-200"
              aria-label={tr('Plein écran', 'Fullscreen', 'ملء الشاشة')}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Layer Toggles & Active Route Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowShuttlesLayer((v) => !v)}
              className={`px-2.5 py-1 rounded-lg border font-semibold flex items-center gap-1 transition ${
                showShuttlesLayer
                  ? 'bg-sky-500/15 border-sky-500/40 text-sky-800 dark:text-sky-300'
                  : 'bg-stone-100 dark:bg-slate-800 border-stone-200 dark:border-white/10 text-slate-500'
              }`}
            >
              <Bus className="w-3 h-3" />
              <span>{tr('Navettes', 'Shuttles', 'حافلات')} ({shuttleStopPins.length})</span>
            </button>

            {showPaidActivitySites && (
              <button
                type="button"
                onClick={() => setShowSitesLayer((v) => !v)}
                className={`px-2.5 py-1 rounded-lg border font-semibold flex items-center gap-1 transition ${
                  showSitesLayer
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-800 dark:text-emerald-300'
                    : 'bg-stone-100 dark:bg-slate-800 border-stone-200 dark:border-white/10 text-slate-500'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                <span>{tr('Sites & Hôtels', 'Sites & Stays', 'مواقع وإقامات')} ({visibleSites.length})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowFieldMarkersLayer((v) => !v)}
              className={`px-2.5 py-1 rounded-lg border font-semibold flex items-center gap-1 transition ${
                showFieldMarkersLayer
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-800 dark:text-amber-300'
                  : 'bg-stone-100 dark:bg-slate-800 border-stone-200 dark:border-white/10 text-slate-500'
              }`}
            >
              <Mountain className="w-3 h-3" />
              <span>{tr('Terrain', 'Field', 'الميدان')} ({mapFieldMarkers.length})</span>
            </button>

            {ngoPins.length > 0 && (
              <button
                type="button"
                onClick={() => setShowNgoLayer((v) => !v)}
                className={`px-2.5 py-1 rounded-lg border font-semibold flex items-center gap-1 transition ${
                  showNgoLayer
                    ? 'bg-teal-500/15 border-teal-500/40 text-teal-800 dark:text-teal-300'
                    : 'bg-stone-100 dark:bg-slate-800 border-stone-200 dark:border-white/10 text-slate-500'
                }`}
              >
                <span>🤝</span>
                <span>{tr('Actions ONG & Nettoyages', 'NGO & Cleanups', 'أنشطة المنظمات')} ({ngoPins.length})</span>
              </button>
            )}
          </div>

          {routeTarget && (
            <div className="flex flex-wrap items-center gap-2 bg-amber-500/15 border border-amber-500/40 text-amber-900 dark:text-amber-200 px-2.5 py-1 rounded-xl">
              <Route className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              <span className="font-bold truncate max-w-[160px]">{routeTarget.title}</span>
              {routeSummary?.isLoading ? (
                <span className="font-mono">{tr('Calcul...', 'Routing...', 'حساب...')}</span>
              ) : routeSummary?.error ? (
                <button
                  type="button"
                  onClick={routeSummary.retry}
                  className="underline font-bold text-rose-700 dark:text-rose-300"
                >
                  {tr('Réessayer', 'Retry', 'إعادة')}
                </button>
              ) : routeSummary ? (
                <span className="font-mono font-bold">
                  {routeSummary.distanceKm} km · {routeSummary.durationMinutes} min
                </span>
              ) : null}

              <div className="flex items-center gap-1 border-l border-amber-500/30 pl-2">
                <button
                  type="button"
                  onClick={() => setTravelMode('DRIVING')}
                  className={`p-1 rounded ${
                    travelMode === 'DRIVING'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                  title={tr('Voiture / 4x4', 'Driving', 'سيارة')}
                >
                  <Car className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setTravelMode('WALKING')}
                  className={`p-1 rounded ${
                    travelMode === 'WALKING'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                  title={tr('À pied', 'Walking', 'مشي')}
                >
                  <Footprints className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRouteTarget(null);
                    setRouteSummary(null);
                  }}
                  className="p-1 rounded hover:bg-amber-500/20"
                  title={tr('Effacer itinéraire', 'Clear route', 'مسح المسار')}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Explicit Sized Map Container (CF2: Never 0x0) */}
      <div className={`relative w-full ${isFullscreen ? 'flex-1 min-h-[380px]' : 'h-[430px] sm:h-[520px]'}`}>
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={LIBREVILLE_DEFAULT_CENTER}
          defaultZoom={8}
          mapTypeId={mapTypeId}
          gestureHandling="greedy"
          disableDefaultUI={false}
          streetViewControl={true}
          mapTypeControl={false}
          fullscreenControl={false}
          internalUsageAttributionIds={GOOGLE_ATTRIBUTION_IDS}
          style={{ width: '100%', height: '100%' }}
        >
          <CameraFocusController
            selectedPark={selectedPark}
            focusedEvent={focusedEvent}
            focusedMapCoords={focusedMapCoords}
            searchedPlaceViewport={searchedPlace?.viewport || null}
            searchedPlaceLocation={searchedPlace?.position || null}
          />

          {routeTarget && (
            <GoogleRouteRenderer
              origin={originForRouting}
              destination={routeTarget.position}
              travelMode={travelMode}
              onRouteSummary={setRouteSummary}
            />
          )}

          {/* User GPS Location Marker */}
          {userGpsCoords && (
            <AdvancedMarker
              position={{ lat: userGpsCoords[0], lng: userGpsCoords[1] }}
              title={tr('Votre position GPS', 'Your GPS location', 'موقعك الحالي')}
              zIndex={40}
            >
              <Pin
                background="#0284c7"
                borderColor="#e0f2fe"
                glyphColor="#ffffff"
                glyphText="GPS"
                scale={1}
              />
            </AdvancedMarker>
          )}

          {/* Expedition Event Markers */}
          {visibleEvents.map((evt) => (
            <AdvancedPinWithInfo
              key={evt.id}
              position={{ lat: evt.coords[0], lng: evt.coords[1] }}
              title={evt.title}
              background="#d97706"
              borderColor="#78350f"
              glyphColor="#ffffff"
              glyphText="🌿"
              isSelected={activeInfo?.id === `evt-${evt.id}`}
              onSelect={(anchor) => {
                setActiveAnchor(anchor);
                setActiveInfo({
                  id: `evt-${evt.id}`,
                  kind: 'event',
                  title: evt.title,
                  subtitle: `${evt.parkName} · ${evt.location}`,
                  meta: `${evt.date} · ${evt.duration} · ${evt.difficulty}`,
                  description: evt.description,
                  position: { lat: evt.coords[0], lng: evt.coords[1] },
                  eventRef: evt,
                });
              }}
            />
          ))}

          {/* Shuttle Stop Markers */}
          {shuttleStopPins.map((stop) => (
            <AdvancedPinWithInfo
              key={stop.id}
              position={stop.position}
              title={stop.stopName}
              background={stop.isHub ? '#0284c7' : '#0ea5e9'}
              borderColor="#0c4a6e"
              glyphColor="#ffffff"
              glyphText="🚌"
              scale={stop.isHub ? 1 : 0.85}
              isSelected={activeInfo?.id === `stop-${stop.id}`}
              onSelect={(anchor) => {
                setActiveAnchor(anchor);
                setActiveInfo({
                  id: `stop-${stop.id}`,
                  kind: 'shuttle_stop',
                  title: stop.stopName,
                  subtitle: stop.shuttleTitle,
                  meta: `${stop.pickupTime} · ${stop.price.toLocaleString()} FCFA`,
                  position: stop.position,
                });
              }}
            />
          ))}

          {/* Live Shuttle Driver Markers */}
          {showShuttlesLayer &&
            shuttleLiveLocations.map((driver) => (
              <AdvancedPinWithInfo
                key={`drv-${driver.shuttleId}`}
                position={{ lat: driver.lat, lng: driver.lng }}
                title={`${driver.driverName} (${driver.status})`}
                background="#059669"
                borderColor="#064e3b"
                glyphColor="#ffffff"
                glyphText="🚐"
                isSelected={activeInfo?.id === `drv-${driver.shuttleId}`}
                onSelect={(anchor) => {
                  setActiveAnchor(anchor);
                  setActiveInfo({
                    id: `drv-${driver.shuttleId}`,
                    kind: 'shuttle_driver',
                    title: `${driver.driverName} · ${driver.status}`,
                    subtitle: driver.routeLabel || tr('Navette en direct', 'Live shuttle', 'حافلة مباشرة'),
                    meta: `${driver.updatedAtLabel}${driver.speedKmh ? ` · ${driver.speedKmh} km/h` : ''}`,
                    position: { lat: driver.lat, lng: driver.lng },
                  });
                }}
              />
            ))}

          {/* Paid Activity Sites & Eco-lodges */}
          {visibleSites.map((site) => {
            const loc = localizeActivitySite(site, lang);
            const isStay = isAccommodationCategory(site.category);
            return (
              <AdvancedPinWithInfo
                key={`site-${site.id}`}
                position={{ lat: site.coords[0], lng: site.coords[1] }}
                title={loc.name}
                background={isStay ? '#7c3aed' : '#10b981'}
                borderColor={isStay ? '#4c1d95' : '#064e3b'}
                glyphColor="#ffffff"
                glyphText={isStay ? '🏨' : '📍'}
                scale={0.92}
                isSelected={activeInfo?.id === `site-${site.id}`}
                onSelect={(anchor) => {
                  setActiveAnchor(anchor);
                  setActiveInfo({
                    id: `site-${site.id}`,
                    kind: 'site',
                    title: loc.name,
                    subtitle: `${site.province} · ${loc.touristZoneName || site.parkName}`,
                    meta: site.pricePerNightXaf
                      ? `${site.pricePerNightXaf.toLocaleString()} FCFA / nuit`
                      : `${site.capacityLabel} · ${site.bestSeason}`,
                    description: loc.description,
                    position: { lat: site.coords[0], lng: site.coords[1] },
                    siteRef: site,
                  });
                }}
              />
            );
          })}

          {/* Community Field Markers (Rivers, Wildlife, Notable Trees) */}
          {showFieldMarkersLayer &&
            mapFieldMarkers.map((marker) => {
              const meta = MAP_MARKER_META[marker.kind];
              return (
                <AdvancedPinWithInfo
                  key={`field-${marker.id}`}
                  position={{ lat: marker.coords[0], lng: marker.coords[1] }}
                  title={marker.title}
                  background={meta.color}
                  borderColor="#1e293b"
                  glyphColor="#ffffff"
                  glyphText={meta.emoji}
                  scale={0.88}
                  isSelected={activeInfo?.id === `field-${marker.id}`}
                  onSelect={(anchor) => {
                    setActiveAnchor(anchor);
                    setActiveInfo({
                      id: `field-${marker.id}`,
                      kind: 'field_marker',
                      title: `${meta.emoji} ${marker.title}`,
                      subtitle: marker.parkName,
                      meta: marker.createdAtLabel,
                      description: marker.description,
                      position: { lat: marker.coords[0], lng: marker.coords[1] },
                    });
                  }}
                />
              );
            })}

          {/* NGO & Cleanup Meeting Point Pins */}
          {showNgoLayer &&
            ngoPins.map((pin) => {
              const titleText = lang === 'en' ? pin.titleEn : lang === 'ar' ? pin.titleAr : pin.title;
              const schedText = lang === 'en' ? pin.scheduleEn : pin.schedule;
              return (
                <AdvancedPinWithInfo
                  key={`ngo-${pin.id}`}
                  position={{ lat: pin.coords[0], lng: pin.coords[1] }}
                  title={`${pin.orgAcronym} · ${titleText}`}
                  background="#0d9488"
                  borderColor="#134e4a"
                  glyphColor="#ffffff"
                  glyphText="🤝"
                  scale={0.94}
                  isSelected={activeInfo?.id === `ngo-${pin.id}`}
                  onSelect={(anchor) => {
                    setActiveAnchor(anchor);
                    setActiveInfo({
                      id: `ngo-${pin.id}`,
                      kind: 'ngo_campaign',
                      title: `🤝 ${titleText}`,
                      subtitle: `${pin.orgAcronym} · ${pin.locationLabel}`,
                      meta: `${schedText} · +75 pts Éco`,
                      description: pin.activityRef.description,
                      position: { lat: pin.coords[0], lng: pin.coords[1] },
                    });
                  }}
                />
              );
            })}

          {/* Searched Google Place Marker */}
          {searchedPlace && (
            <AdvancedPinWithInfo
              position={searchedPlace.position}
              title={searchedPlace.name}
              background="#e11d48"
              borderColor="#881337"
              glyphColor="#ffffff"
              glyphText="★"
              scale={1.1}
              isSelected={activeInfo?.kind === 'searched_place'}
              onSelect={(anchor) => {
                setActiveAnchor(anchor);
                setActiveInfo({
                  id: `place-${searchedPlace.name}`,
                  kind: 'searched_place',
                  title: searchedPlace.name,
                  subtitle: searchedPlace.address,
                  position: searchedPlace.position,
                });
              }}
            />
          )}

          {/* Anchored InfoWindow */}
          {activeInfo && (
            <InfoWindow
              anchor={activeAnchor || undefined}
              position={activeAnchor ? undefined : activeInfo.position}
              maxWidth={296}
              onCloseClick={() => {
                setActiveInfo(null);
                setActiveAnchor(null);
              }}
            >
              <div className="p-1.5 space-y-2.5 text-slate-900 min-w-[210px]">
                <div className="space-y-0.5">
                  {activeInfo.meta && (
                    <span className="text-[10px] font-mono tabular-nums uppercase tracking-wide text-amber-700 font-bold block">
                      {activeInfo.meta}
                    </span>
                  )}
                  <strong className="text-[13px] font-black block leading-snug text-slate-950">
                    {activeInfo.title}
                  </strong>
                  <span className="text-[11px] text-slate-600 block leading-snug">
                    {activeInfo.subtitle}
                  </span>
                </div>

                {activeInfo.description && (
                  <p className="text-[11px] text-slate-700 leading-relaxed line-clamp-3 border-t border-stone-200 pt-1.5">
                    {activeInfo.description}
                  </p>
                )}

                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() =>
                      setRouteTarget({
                        title: activeInfo.title,
                        position: activeInfo.position,
                      })
                    }
                    className="min-h-[34px] px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] flex items-center gap-1.5 transition"
                  >
                    <Navigation className="w-3 h-3" />
                    <span>{tr('Itinéraire', 'Directions', 'الاتجاهات')}</span>
                  </button>

                  {activeInfo.eventRef && (
                    <button
                      type="button"
                      onClick={() => onSelectEvent(activeInfo.eventRef!)}
                      className="min-h-[34px] px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px] flex items-center gap-1.5 transition"
                    >
                      <Compass className="w-3 h-3" />
                      <span>{tr('Voir sortie', 'View trip', 'عرض الرحلة')}</span>
                    </button>
                  )}

                  {activeInfo.siteRef &&
                    isAccommodationCategory(activeInfo.siteRef.category) &&
                    onBookAccommodation && (
                      <button
                        type="button"
                        onClick={() => onBookAccommodation(activeInfo.siteRef!)}
                        className="min-h-[34px] px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-bold text-[11px] transition"
                      >
                        {tr('Réserver séjour', 'Book stay', 'حجز إقامة')}
                      </button>
                    )}
                </div>
              </div>
            </InfoWindow>
          )}
        </GoogleMap>
      </div>
    </div>
  );
};

export const GoogleExplorerMap: React.FC<GoogleExplorerMapProps> = (props) => {
  const { lang, tr } = useLanguage();
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();

  if (!apiKey) {
    return (
      <div className="glass-card border border-amber-500/35 rounded-3xl p-5 text-center space-y-2">
        <p className="text-xs font-bold text-slate-900 dark:text-white">
          {tr(
            'Clé Google Maps Platform non détectée dans cet environnement.',
            'Google Maps Platform key is not configured in this environment.',
            'مفتاح خرائط Google غير مهيأ في هذه البيئة.'
          )}
        </p>
        {props.onSwitchToOfflineMap && (
          <button
            type="button"
            onClick={props.onSwitchToOfflineMap}
            className="min-h-[38px] px-4 py-1.5 copper-gradient text-slate-950 rounded-xl text-xs font-black"
          >
            {tr('Utiliser la carte terrain MANGOREMA', 'Use MANGOREMA field map', 'استخدام الخريطة الميدانية')}
          </button>
        )}
      </div>
    );
  }

  return (
    <APIProvider
      apiKey={apiKey}
      libraries={['marker', 'places', 'routes']}
      language={lang}
      region="GA"
    >
      <GoogleExplorerMapInner {...props} />
    </APIProvider>
  );
};
