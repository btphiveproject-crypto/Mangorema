/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AppLanguage, ShuttleService, ShuttleStopOption } from '../types';
import { localizeShuttle } from '../i18n/catalogTranslations';

export type ShuttleVehicleFilter = 'ALL' | 'BUS' | '4X4' | 'BOAT';

export interface ShuttleFilterCriteria {
  vehicleType?: ShuttleVehicleFilter;
  departureHub?: string;
  destinationHub?: string;
  searchQuery?: string;
  lang?: AppLanguage;
}

export interface ProvincialRouteTemplate {
  id: string;
  province: string;
  label: string;
  type: ShuttleService['type'];
  model: string;
  departureHub: string;
  destinationHub: string;
  departurePoint: string;
  destination: string;
  departureCoords: [number, number];
  destinationCoords: [number, number];
  routeCoords: [number, number][];
  pickupStopsDetail: ShuttleStopOption[];
  defaultPrice: number;
  defaultDuration: string;
  defaultDepartureTime: string;
  defaultTotalSeats: number;
  defaultVehiclePlate: string;
  defaultVehicleType: string;
}

export const PROVINCIAL_ROUTE_TEMPLATES: ProvincialRouteTemplate[] = [
  {
    id: 'tpl-lambarene',
    province: 'Moyen-Ogooué',
    label: 'Libreville → Lambaréné',
    type: 'Minibus 15 places',
    model: 'Toyota Coaster Lambaréné Express',
    departureHub: 'Libreville · PK8',
    destinationHub: 'Lambaréné',
    departurePoint: 'Gare Routière PK8 (Libreville)',
    destination: 'Lambaréné · Débarcadère & Lacs',
    departureCoords: [0.3915, 9.5245],
    destinationCoords: [-0.6986, 10.2286],
    routeCoords: [
      [0.3915, 9.5245],
      [0.3762, 9.7591],
      [0.1815, 10.1064],
      [-0.1724, 10.1842],
      [-0.6986, 10.2286],
    ],
    pickupStopsDetail: [
      {
        id: 'stop-lmb-pk8',
        name: 'Gare PK8 (Libreville)',
        coords: [0.3915, 9.5245],
        pickupTime: '06h00',
        segmentPrice: 12000,
        isHub: true,
      },
      {
        id: 'stop-lmb-ntoum',
        name: 'Carrefour Ntoum',
        coords: [0.3762, 9.7591],
        pickupTime: '06h40',
        segmentPrice: 10500,
      },
      {
        id: 'stop-lmb-kango',
        name: 'Centre Kango',
        coords: [0.1815, 10.1064],
        pickupTime: '07h45',
        segmentPrice: 8000,
      },
      {
        id: 'stop-lmb-bifoun',
        name: 'Carrefour Bifoun',
        coords: [-0.1724, 10.1842],
        pickupTime: '08h45',
        segmentPrice: 5000,
      },
    ],
    defaultPrice: 12000,
    defaultDuration: '4h00',
    defaultDepartureTime: '06h00',
    defaultTotalSeats: 15,
    defaultVehiclePlate: 'GA-512-LBV',
    defaultVehicleType: 'Minibus Coaster 15 Places',
  },
  {
    id: 'tpl-mouila',
    province: 'Ngounié',
    label: 'Libreville → Mouila',
    type: '4x4 Tout-Terrain',
    model: 'Toyota Land Cruiser Ngounié',
    departureHub: 'Libreville · PK8',
    destinationHub: 'Mouila',
    departurePoint: 'Gare Routière PK8 (Libreville)',
    destination: 'Mouila · Lac Bleu & Chutes',
    departureCoords: [0.3915, 9.5245],
    destinationCoords: [-1.8685, 11.0558],
    routeCoords: [
      [0.3915, 9.5245],
      [-0.1724, 10.1842],
      [-0.6986, 10.2286],
      [-1.2145, 10.6184],
      [-1.8685, 11.0558],
    ],
    pickupStopsDetail: [
      {
        id: 'stop-mou-pk8',
        name: 'Gare PK8 (Libreville)',
        coords: [0.3915, 9.5245],
        pickupTime: '05h30',
        segmentPrice: 22000,
        isHub: true,
      },
      {
        id: 'stop-mou-bifoun',
        name: 'Bifoun',
        coords: [-0.1724, 10.1842],
        pickupTime: '08h15',
        segmentPrice: 16500,
      },
      {
        id: 'stop-mou-lambarene',
        name: 'Lambaréné (Pont)',
        coords: [-0.6986, 10.2286],
        pickupTime: '09h30',
        segmentPrice: 12500,
      },
      {
        id: 'stop-mou-fougamou',
        name: 'Fougamou',
        coords: [-1.2145, 10.6184],
        pickupTime: '11h00',
        segmentPrice: 7500,
      },
    ],
    defaultPrice: 22000,
    defaultDuration: '7h30',
    defaultDepartureTime: '05h30',
    defaultTotalSeats: 7,
    defaultVehiclePlate: 'GA-628-NGO',
    defaultVehicleType: '4x4 Tout-Terrain Expédition',
  },
  {
    id: 'tpl-port-gentil',
    province: 'Ogooué-Maritime',
    label: 'Libreville → Port-Gentil',
    type: 'Bateau Rapide',
    model: 'Catamaran Maritime Express',
    departureHub: 'Libreville · Port-Môle',
    destinationHub: 'Port-Gentil',
    departurePoint: 'Port-Môle · Embarcadère Maritime',
    destination: 'Port-Gentil · Cap Lopez & Lagune',
    departureCoords: [0.3902, 9.4398],
    destinationCoords: [-0.7193, 8.7815],
    routeCoords: [
      [0.3902, 9.4398],
      [0.145, 9.245],
      [-0.312, 9.015],
      [-0.7193, 8.7815],
    ],
    pickupStopsDetail: [
      {
        id: 'stop-pog-mole',
        name: 'Port-Môle (Libreville)',
        coords: [0.3902, 9.4398],
        pickupTime: '07h00',
        segmentPrice: 35000,
        isHub: true,
      },
      {
        id: 'stop-pog-denis',
        name: 'Escale Pointe-Denis',
        coords: [0.3018, 9.3492],
        pickupTime: '07h30',
        segmentPrice: 31000,
      },
    ],
    defaultPrice: 35000,
    defaultDuration: '3h30',
    defaultDepartureTime: '07h00',
    defaultTotalSeats: 24,
    defaultVehiclePlate: 'LBV-MAR-310',
    defaultVehicleType: 'Catamaran Rapide Certifié',
  },
  {
    id: 'tpl-franceville',
    province: 'Haut-Ogooué',
    label: 'Owendo → Franceville',
    type: '4x4 Tout-Terrain',
    model: '4x4 Grand Sud · Plateaux Batéké',
    departureHub: 'Owendo · Gare',
    destinationHub: 'Franceville',
    departurePoint: 'Gare d’Owendo (Parking Nord)',
    destination: 'Franceville · Pont de Liane Poubara',
    departureCoords: [0.2965, 9.4982],
    destinationCoords: [-1.6333, 13.5833],
    routeCoords: [
      [0.2965, 9.4982],
      [-0.2, 11.6],
      [-0.8167, 12.7],
      [-1.375, 13.198],
      [-1.6333, 13.5833],
    ],
    pickupStopsDetail: [
      {
        id: 'stop-fcv-owendo',
        name: 'Gare d’Owendo',
        coords: [0.2965, 9.4982],
        pickupTime: '05h00',
        segmentPrice: 38000,
        isHub: true,
      },
      {
        id: 'stop-fcv-lope',
        name: 'Carrefour Lopé',
        coords: [-0.2, 11.6],
        pickupTime: '09h30',
        segmentPrice: 24000,
      },
      {
        id: 'stop-fcv-lastoursville',
        name: 'Lastoursville',
        coords: [-0.8167, 12.7],
        pickupTime: '12h15',
        segmentPrice: 14000,
      },
      {
        id: 'stop-fcv-moanda',
        name: 'Moanda Centre',
        coords: [-1.5665, 13.1987],
        pickupTime: '14h00',
        segmentPrice: 6000,
      },
    ],
    defaultPrice: 38000,
    defaultDuration: '10h30',
    defaultDepartureTime: '05h00',
    defaultTotalSeats: 6,
    defaultVehiclePlate: 'GA-840-FCV',
    defaultVehicleType: '4x4 Longue Distance Grand Sud',
  },
];

export function normalizeShuttleSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function getShuttleStops(
  shuttle: ShuttleService,
  lang: AppLanguage = 'fr'
): ShuttleStopOption[] {
  const localized = localizeShuttle(shuttle, lang);
  if (Array.isArray(shuttle.pickupStopsDetail) && shuttle.pickupStopsDetail.length > 0) {
    return shuttle.pickupStopsDetail.map((stop, idx) => ({
      ...stop,
      name: localized.pickupStops?.[idx] || stop.name,
    }));
  }

  const rawNames =
    (localized.pickupStops && localized.pickupStops.length > 0
      ? localized.pickupStops
      : shuttle.pickupStops) || [localized.departurePoint];
  const baseCoords: [number, number] = shuttle.departureCoords || [0.3915, 9.5245];
  const destCoords: [number, number] = shuttle.destinationCoords || baseCoords;
  const totalStops = Math.max(1, rawNames.length);

  return rawNames.map((name, idx) => {
    const ratio = totalStops <= 1 ? 0 : idx / (totalStops - 1);
    const lat =
      Math.round((baseCoords[0] + (destCoords[0] - baseCoords[0]) * ratio) * 10000) / 10000;
    const lng =
      Math.round((baseCoords[1] + (destCoords[1] - baseCoords[1]) * ratio) * 10000) / 10000;
    const discountFactor = Math.max(0.45, 1 - ratio * 0.45);
    const segmentPrice =
      idx === 0
        ? shuttle.price
        : Math.max(500, Math.round((shuttle.price * discountFactor) / 500) * 500);
    return {
      id: `${shuttle.id}-stop-${idx}`,
      name,
      coords: [lat, lng],
      pickupTime: idx === 0 ? shuttle.departureTime : shuttle.departureTime,
      segmentPrice,
      isHub: idx === 0,
    };
  });
}

export function resolveShuttleStopOption(
  shuttle: ShuttleService,
  stopId?: string | null,
  lang: AppLanguage = 'fr'
): ShuttleStopOption | undefined {
  const stops = getShuttleStops(shuttle, lang);
  if (stops.length === 0) return undefined;
  if (!stopId) return stops[0];
  return stops.find((s) => s.id === stopId) || stops[0];
}

export function computeShuttleSegmentPrice(
  shuttle: ShuttleService,
  stopId?: string | null
): number {
  const resolved = resolveShuttleStopOption(shuttle, stopId, 'fr');
  return resolved ? resolved.segmentPrice : shuttle.price;
}

export function parseShuttleDepartureMs(
  departureTime: string,
  departureDate?: string,
  nowMs: number = Date.now()
): number | null {
  const match = String(departureTime || '').match(/(\d{1,2})[h:](\d{2})/i);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (!Number.isFinite(hour) || !Number.isFinite(minute) || hour > 23 || minute > 59) {
    return null;
  }

  let baseDate: Date;
  if (departureDate && /^\d{4}-\d{2}-\d{2}$/.test(departureDate)) {
    const [y, m, d] = departureDate.split('-').map(Number);
    baseDate = new Date(y, m - 1, d, hour, minute, 0, 0);
  } else {
    const now = new Date(nowMs);
    baseDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute, 0, 0);
  }
  const ms = baseDate.getTime();
  return Number.isFinite(ms) ? ms : null;
}

export function isDriverTrackingWindowOpen(
  shuttle: ShuttleService,
  nowMs: number = Date.now()
): {
  inH30Window: boolean;
  minutesUntilDeparture: number | null;
  status: 'H30_READY' | 'DEPARTED_ACTIVE' | 'TOO_EARLY' | 'SCHEDULE_OPEN';
} {
  const targetMs = parseShuttleDepartureMs(shuttle.departureTime, shuttle.departureDateIso, nowMs);
  if (targetMs === null) {
    return { inH30Window: true, minutesUntilDeparture: null, status: 'SCHEDULE_OPEN' };
  }
  const diffMin = Math.round((targetMs - nowMs) / 60000);
  if (diffMin <= 30 && diffMin >= 0) {
    return { inH30Window: true, minutesUntilDeparture: diffMin, status: 'H30_READY' };
  }
  if (diffMin < 0 && diffMin >= -240) {
    return { inH30Window: true, minutesUntilDeparture: diffMin, status: 'DEPARTED_ACTIVE' };
  }
  if (diffMin > 30) {
    return { inH30Window: false, minutesUntilDeparture: diffMin, status: 'TOO_EARLY' };
  }
  return { inH30Window: true, minutesUntilDeparture: diffMin, status: 'SCHEDULE_OPEN' };
}

export function matchesShuttleVehicleType(
  shuttle: ShuttleService,
  vehicleType: ShuttleVehicleFilter = 'ALL'
): boolean {
  if (vehicleType === 'ALL') return true;
  if (vehicleType === 'BUS') {
    return shuttle.type.includes('Minibus') || shuttle.type.includes('Navette');
  }
  if (vehicleType === '4X4') {
    return shuttle.type.includes('4x4');
  }
  if (vehicleType === 'BOAT') {
    return shuttle.type.includes('Bateau') || shuttle.type.includes('Pirogue');
  }
  return true;
}

export function extractDepartureHubs(
  shuttles: ShuttleService[],
  lang: AppLanguage = 'fr'
): string[] {
  const hubs = new Set<string>();
  for (const s of shuttles) {
    const localized = localizeShuttle(s, lang);
    const hub = localized.departureHub || s.departureHub || s.departurePoint;
    if (hub) hubs.add(hub);
  }
  return Array.from(hubs);
}

export function extractDestinationHubs(
  shuttles: ShuttleService[],
  lang: AppLanguage = 'fr'
): string[] {
  const hubs = new Set<string>();
  for (const s of shuttles) {
    const localized = localizeShuttle(s, lang);
    const hub = localized.destinationHub || s.destinationHub || s.destination;
    if (hub) hubs.add(hub);
  }
  return Array.from(hubs);
}

export function filterShuttles(
  shuttles: ShuttleService[],
  criteria: ShuttleFilterCriteria
): ShuttleService[] {
  const {
    vehicleType = 'ALL',
    departureHub = 'ALL',
    destinationHub = 'ALL',
    searchQuery = '',
    lang = 'fr',
  } = criteria;

  const normalizedQuery = normalizeShuttleSearchText(searchQuery);

  return shuttles.filter((raw) => {
    if (!matchesShuttleVehicleType(raw, vehicleType)) {
      return false;
    }

    const localized = localizeShuttle(raw, lang);
    const rawDepHub = raw.departureHub || raw.departurePoint;
    const locDepHub = localized.departureHub || rawDepHub;
    if (departureHub !== 'ALL' && rawDepHub !== departureHub && locDepHub !== departureHub) {
      return false;
    }

    const rawDestHub = raw.destinationHub || raw.destination;
    const locDestHub = localized.destinationHub || rawDestHub;
    if (destinationHub !== 'ALL' && rawDestHub !== destinationHub && locDestHub !== destinationHub) {
      return false;
    }

    if (normalizedQuery) {
      const haystack = normalizeShuttleSearchText(
        [
          raw.type,
          raw.model,
          raw.departurePoint,
          raw.destination,
          raw.departureHub || '',
          raw.destinationHub || '',
          ...(raw.pickupStops || []),
          ...(raw.pickupStopsDetail?.map((s) => s.name) || []),
          localized.type,
          localized.departurePoint,
          localized.destination,
          localized.departureHub || '',
          localized.destinationHub || '',
          ...(localized.pickupStops || []),
          raw.driverName,
          raw.partnerName || '',
          raw.vehiclePlate || '',
          raw.vehicleType || '',
        ].join(' ')
      );
      if (!haystack.includes(normalizedQuery)) {
        return false;
      }
    }

    return true;
  });
}
