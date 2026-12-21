/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import {
  COASTAL_TIDE_STATIONS,
  computeTideCoefficient,
  evaluateTideHeightM,
  getZoneTideForecast,
  isCoastalWeatherZone,
} from '../src/utils/tideService';

describe('Gabon Coastal Tide Service', () => {
  it('identifies coastal vs inland weather zones accurately', () => {
    expect(isCoastalWeatherZone('mondah')).toBe(true);
    expect(isCoastalWeatherZone('pongara')).toBe(true);
    expect(isCoastalWeatherZone('loango')).toBe(true);
    expect(isCoastalWeatherZone('ivindo')).toBe(false);
    expect(isCoastalWeatherZone('lope')).toBe(false);
    expect(isCoastalWeatherZone('cristal')).toBe(false);
  });

  it('produces realistic semi-diurnal heights and coefficients for Gabon coast', () => {
    const now = Date.UTC(2026, 11, 19, 12, 0, 0);
    const station = COASTAL_TIDE_STATIONS.pongara;
    const h = evaluateTideHeightM(station, now);
    expect(h).toBeGreaterThanOrEqual(0.2);
    expect(h).toBeLessThanOrEqual(2.4);

    const coeff = computeTideCoefficient(station, now);
    expect(coeff).toBeGreaterThanOrEqual(35);
    expect(coeff).toBeLessThanOrEqual(112);
  });

  it('generates a 24h curve and next high/low tide events for coastal parks and null for inland parks', () => {
    const now = Date.UTC(2026, 11, 19, 12, 0, 0);
    const mondah = getZoneTideForecast('mondah', now, 'fr');
    expect(mondah).not.toBeNull();
    expect(mondah!.samples).toHaveLength(25);
    expect(mondah!.nextHigh.type).toBe('HIGH');
    expect(mondah!.nextLow.type).toBe('LOW');
    expect(mondah!.nextHigh.heightM).toBeGreaterThan(mondah!.nextLow.heightM);
    expect(mondah!.advisory.text.length).toBeGreaterThan(10);

    expect(getZoneTideForecast('ivindo', now, 'fr')).toBeNull();
  });
});
