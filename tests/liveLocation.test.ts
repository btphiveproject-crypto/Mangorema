/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import {
  buildActivityLiveLocationId,
  clampLiveLocationTelemetry,
  formatLivePingAge,
  haversineMeters,
  normalizeLiveLocationStatus,
  sortActivityLiveLocations,
} from '../src/utils/liveLocation.ts';
import {
  calculateTrailDistanceKm,
  findNearestGabonPark,
  formatDistanceKm,
  isValidTrailCoords,
} from '../src/utils/activityLocation.ts';
import { getCatalogParkMapData } from '../src/utils/offlineMapStorage.ts';
import type { ActivityLiveLocation } from '../src/types.ts';

describe('liveLocation superadmin telemetry helpers', () => {
  it('builds deterministic valid Firestore document IDs bounded <= 128 chars', () => {
    const id = buildActivityLiveLocationId('userABC_123', 'evt-mondah-1');
    expect(id).toBe('userABC_123__evt-mondah-1');
    expect(id.length).toBeLessThanOrEqual(128);
    expect(/^[a-zA-Z0-9_-]+$/.test(id)).toBe(true);

    const longUid = 'u'.repeat(100);
    const longAct = 'a'.repeat(100);
    const bounded = buildActivityLiveLocationId(longUid, longAct);
    expect(bounded.length).toBeLessThanOrEqual(128);
  });

  it('sanitizes dangerous characters from location ID segments', () => {
    const id = buildActivityLiveLocationId('bob/../admin', 'evt!@#1');
    expect(/^[a-zA-Z0-9_-]+$/.test(id)).toBe(true);
    expect(id).not.toContain('..');
    expect(id).not.toContain('/');
  });

  it('clamps coordinates, accuracy, speed, and heading within strict bounds', () => {
    expect(clampLiveLocationTelemetry({ lat: Number.NaN, lng: 9.4 })).toBeNull();
    expect(clampLiveLocationTelemetry({ lat: 0.4, lng: Infinity })).toBeNull();

    const clamped = clampLiveLocationTelemetry({
      lat: 145.1234567,
      lng: -240.9876543,
      accuracyM: 999999,
      speedKmh: 999,
      headingDeg: 420,
    });
    expect(clamped).toEqual({
      lat: 90,
      lng: -180,
      accuracyM: 50000,
      speedKmh: 500,
      headingDeg: 360,
    });
  });

  it('prioritizes SOS alerts before ACTIVE, PAUSED, and ENDED in superadmin feed', () => {
    const base = {
      userName: 'Explorer',
      activityId: 'evt-1',
      activityTitle: 'Mondah',
      parkName: 'Mondah',
      lat: 0.58,
      lng: 9.35,
      updatedAtLabel: '10:00',
    };
    const items: ActivityLiveLocation[] = [
      { ...base, id: '1', userId: 'u1', status: 'ENDED', updatedAtMs: 5000 },
      { ...base, id: '2', userId: 'u2', status: 'ACTIVE', updatedAtMs: 1000 },
      { ...base, id: '3', userId: 'u3', status: 'SOS', updatedAtMs: 500 },
      { ...base, id: '4', userId: 'u4', status: 'PAUSED', updatedAtMs: 4000 },
      { ...base, id: '5', userId: 'u5', status: 'ACTIVE', updatedAtMs: 3000 },
    ];
    const sorted = sortActivityLiveLocations(items);
    expect(sorted.map((i) => i.id)).toEqual(['3', '5', '2', '4', '1']);
  });

  it('normalizes unknown live status safely and computes distance & age labels', () => {
    expect(normalizeLiveLocationStatus('INVALID')).toBe('ACTIVE');
    expect(normalizeLiveLocationStatus('SOS')).toBe('SOS');
    expect(haversineMeters(0.58, 9.35, 0.58, 9.35)).toBe(0);
    expect(haversineMeters(0.58, 9.35, 0.581, 9.35)).toBeGreaterThan(100);
    expect(formatLivePingAge(100000, 105000, 'fr')).toBe("À l'instant");
    expect(formatLivePingAge(100000, 130000, 'en')).toBe('30s ago');
  });
});

describe('Explorer & Safety Map geospatial catalog', () => {
  it('detects nearest Gabon park accurately from coordinates', () => {
    const nearMondah = findNearestGabonPark([0.583, 9.35]);
    expect(nearMondah).not.toBeNull();
    expect(nearMondah?.label).toBe('Parc National de la Mondah');
    expect(nearMondah?.distanceKm).toBeLessThan(0.5);
    expect(formatDistanceKm(0.45)).toBe('450 m');

    const nearIvindo = findNearestGabonPark([0.52, 12.78]);
    expect(nearIvindo?.label).toBe("Parc National de l'Ivindo");
    expect(nearIvindo?.distanceKm).toBeLessThan(1);

    expect(findNearestGabonPark([999, 9.4] as [number, number])).toBeNull();
  });

  it('provides full trail and ANPN waypoint vectors for all 6 Gabon national parks', () => {
    const catalog = getCatalogParkMapData();
    expect(catalog).toHaveLength(6);
    expect(catalog.map((p) => p.parkId)).toEqual([
      'mondah',
      'ivindo',
      'denis',
      'cristal',
      'loango',
      'lope',
    ]);
    for (const park of catalog) {
      expect(park.trails.length).toBeGreaterThanOrEqual(1);
      expect(park.waypoints.length).toBeGreaterThanOrEqual(2);
      expect(park.bounds).toHaveLength(2);
    }
  });

  it('validates custom trail coordinate lists and computes total trail distance accurately', () => {
    expect(isValidTrailCoords([[0.58, 9.35]])).toBe(false);
    expect(isValidTrailCoords([[0.58, 9.35], [120, 9.35]])).toBe(false);

    const sampleTrail: [number, number][] = [
      [0.58, 9.35],
      [0.59, 9.35],
      [0.59, 9.36],
    ];
    expect(isValidTrailCoords(sampleTrail)).toBe(true);
    const totalKm = calculateTrailDistanceKm(sampleTrail);
    expect(totalKm).toBeGreaterThan(2);
    expect(totalKm).toBeLessThan(2.5);
    expect(calculateTrailDistanceKm([[0.58, 9.35]])).toBe(0);
  });
});

