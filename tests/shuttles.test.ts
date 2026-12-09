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
});
