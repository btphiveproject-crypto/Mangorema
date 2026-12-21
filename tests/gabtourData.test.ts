/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import {
  GABTOUR_COCOBEACH_CIRCUIT,
  GABTOUR_PARTNER_INFO,
  GABTOUR_POSTER_IMAGE,
  GABTOUR_ROUTES,
  GABTOUR_SHUTTLE_SERVICES,
} from '../src/data/gabtourData';

describe('GABTOUR INTERNATIONAL — Cocobeach Circuit & Transport', () => {
  it('references the attached official poster asset and exact contact details', () => {
    expect(GABTOUR_POSTER_IMAGE).toBe(
      '/assets/aistudio/865634497_1803443481786359_849751013922377064_n_0f0079fa.jpg'
    );
    expect(GABTOUR_PARTNER_INFO.phones.map((p) => p.display)).toEqual([
      '077 483 111',
      '062 483 111',
    ]);
    expect(GABTOUR_PARTNER_INFO.whatsapp.display).toBe('074 021 646');
    expect(GABTOUR_PARTNER_INFO.stewardName).toBe('Juste Wilfrid');
  });

  it('defines exact fares for Libreville–Ntoum, Ntoum–Cocobeach, and Libreville–Cocobeach', () => {
    const byId = Object.fromEntries(GABTOUR_ROUTES.map((r) => [r.id, r.priceFcfa]));
    expect(byId['gabtour-lbv-ntoum']).toBe(1000);
    expect(byId['gabtour-ntoum-cocobeach']).toBe(5000);
    expect(byId['gabtour-lbv-cocobeach']).toBe(5000);
    expect(GABTOUR_SHUTTLE_SERVICES).toHaveLength(3);
  });

  it('includes the full Cocobeach sightseeing circuit and all 5 advertised services', () => {
    expect(GABTOUR_COCOBEACH_CIRCUIT.length).toBeGreaterThanOrEqual(5);
    expect(GABTOUR_PARTNER_INFO.services).toHaveLength(5);
  });
});
