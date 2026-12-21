/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import { INITIAL_SHUTTLES } from '../src/data/mockData';
import { localizeShuttle } from '../src/i18n/catalogTranslations';
import {
  extractDepartureHubs,
  extractDestinationHubs,
  filterShuttles,
} from '../src/utils/shuttleFilters';

describe('Multi-Hub Gabon Shuttle Network (Cocobeach, Kango & Corridors)', () => {
  it('provides shuttles from multiple departure hubs including Cocobeach and Kango corridors', () => {
    const ids = INITIAL_SHUTTLES.map((s) => s.id);
    expect(new Set(ids).size).toBe(INITIAL_SHUTTLES.length);
    expect(INITIAL_SHUTTLES.length).toBeGreaterThanOrEqual(10);

    const departureHubs = extractDepartureHubs(INITIAL_SHUTTLES, 'fr');
    expect(departureHubs.length).toBeGreaterThanOrEqual(6);

    const destinationHubs = extractDestinationHubs(INITIAL_SHUTTLES, 'fr');
    expect(destinationHubs).toContain('Cocobeach');
    expect(destinationHubs).toContain('Kango');

    for (const shuttle of INITIAL_SHUTTLES) {
      expect(shuttle.price).toBeGreaterThan(0);
      expect(shuttle.totalSeats).toBeGreaterThan(0);
      expect(shuttle.bookedSeats).toBeLessThanOrEqual(shuttle.totalSeats);
      expect(shuttle.pickupStops?.length ?? 0).toBeGreaterThanOrEqual(2);
    }
  });

  it('filters shuttles by destination, departure hub, vehicle type, and pickup stops', () => {
    const cocobeachShuttles = filterShuttles(INITIAL_SHUTTLES, {
      destinationHub: 'Cocobeach',
    });
    expect(cocobeachShuttles.length).toBeGreaterThanOrEqual(3);
    expect(
      cocobeachShuttles.some((s) => s.departureHub === 'Libreville · PK8')
    ).toBe(true);
    expect(
      cocobeachShuttles.some((s) => s.departureHub === 'Ntoum · Carrefour')
    ).toBe(true);

    const kangoShuttles = filterShuttles(INITIAL_SHUTTLES, {
      searchQuery: 'kango',
    });
    expect(kangoShuttles.length).toBeGreaterThanOrEqual(3);

    const ntoumStopMatches = filterShuttles(INITIAL_SHUTTLES, {
      searchQuery: 'kouame',
    });
    expect(ntoumStopMatches.length).toBeGreaterThanOrEqual(2);

    const boatShuttles = filterShuttles(INITIAL_SHUTTLES, {
      vehicleType: 'BOAT',
    });
    expect(boatShuttles.length).toBeGreaterThanOrEqual(2);
  });

  it('localizes all shuttles across FR, EN, and AR including hubs and pickup stops', () => {
    for (const shuttle of INITIAL_SHUTTLES) {
      const fr = localizeShuttle(shuttle, 'fr');
      const en = localizeShuttle(shuttle, 'en');
      const ar = localizeShuttle(shuttle, 'ar');

      expect(fr.destination).toBe(shuttle.destination);
      expect(en.departurePoint).not.toBe(shuttle.departurePoint);
      expect(ar.destination).not.toBe(shuttle.destination);
      expect(en.pickupStops?.length).toBe(shuttle.pickupStops?.length);
      expect(ar.pickupStops?.length).toBe(shuttle.pickupStops?.length);
    }
  });

  it('includes vehicle plates, explicit vehicle types, and unique primary driver photos', () => {
    const plates = INITIAL_SHUTTLES.map((s) => s.vehiclePlate).filter(Boolean);
    expect(plates.length).toBe(INITIAL_SHUTTLES.length);
    expect(new Set(plates).size).toBe(INITIAL_SHUTTLES.length);

    for (const shuttle of INITIAL_SHUTTLES) {
      expect(shuttle.vehicleType?.trim().length).toBeGreaterThan(2);
    }

    const driverPhotos = INITIAL_SHUTTLES.slice(0, 6).map((s) => s.driverPhoto).filter(Boolean);
    expect(driverPhotos.length).toBe(6);
    expect(new Set(driverPhotos).size).toBe(6);

    const byPlate = filterShuttles(INITIAL_SHUTTLES, { searchQuery: 'GA-482-LBV' });
    expect(byPlate.map((s) => s.id)).toEqual(['shut-1']);

    const localized = localizeShuttle(INITIAL_SHUTTLES[0], 'en');
    expect(localized.driverPhoto).toBe(INITIAL_SHUTTLES[0].driverPhoto);
    expect(localized.vehiclePlate).toBe('GA-482-LBV');
  });

  it('includes GABTOUR INTERNATIONAL shuttles on the Libreville–Cocobeach axis', () => {
    const gabtourShuttles = filterShuttles(INITIAL_SHUTTLES, {
      searchQuery: 'gabtour',
    });
    expect(gabtourShuttles.map((s) => s.id)).toEqual(
      expect.arrayContaining([
        'gabtour-lbv-cocobeach',
        'gabtour-lbv-ntoum',
        'gabtour-ntoum-cocobeach',
      ])
    );

    const lbvCocobeach = gabtourShuttles.find((s) => s.id === 'gabtour-lbv-cocobeach');
    expect(lbvCocobeach?.destinationHub).toBe('Cocobeach');
    expect(lbvCocobeach?.price).toBe(5000);
    expect(lbvCocobeach?.partnerName).toBe('GABTOUR INTERNATIONAL');
    expect(filterShuttles(INITIAL_SHUTTLES, { vehicleType: 'BUS', destinationHub: 'Cocobeach' }).some((s) => s.id === 'gabtour-lbv-cocobeach')).toBe(true);
  });
});
