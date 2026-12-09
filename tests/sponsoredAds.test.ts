/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import {
  SPONSORED_ADS,
  getAdForPlacement,
  getAdsForPlacement,
  type AdPlacement,
} from '../src/data/sponsoredAds';

describe('Free-Tier Sponsored Ads Catalog & Placement Logic', () => {
  const placements: AdPlacement[] = [
    'home',
    'explorer',
    'sorties',
    'equipement',
    'transports',
    'social',
    'galerie',
    'safety',
  ];

  it('provides at least one localized FR/EN/AR sponsored ad for every app placement', () => {
    expect(SPONSORED_ADS.length).toBeGreaterThanOrEqual(12);

    for (const placement of placements) {
      const ads = getAdsForPlacement(placement);
      expect(ads.length).toBeGreaterThanOrEqual(1);
      for (const ad of ads) {
        expect(ad.placement).toBe(placement);
        expect(ad.copy.fr.headline.length).toBeGreaterThan(5);
        expect(ad.copy.en.headline.length).toBeGreaterThan(5);
        expect(ad.copy.ar.headline.length).toBeGreaterThan(5);
        expect(ad.copy.fr.ctaLabel.length).toBeGreaterThan(2);
      }
    }
  });

  it('cycles to the next placement ad on dismissal and hides once all placement ads are dismissed', () => {
    const homeAds = getAdsForPlacement('home');
    expect(homeAds.length).toBe(2);

    const afterFirstDismiss = getAdsForPlacement('home', [homeAds[0].id]);
    expect(afterFirstDismiss).toHaveLength(1);
    expect(afterFirstDismiss[0].id).toBe(homeAds[1].id);
    expect(getAdForPlacement('home', [homeAds[0].id])?.id).toBe(homeAds[1].id);

    const afterAllDismissed = getAdsForPlacement(
      'home',
      homeAds.map((a) => a.id)
    );
    expect(afterAllDismissed).toHaveLength(0);
    expect(getAdForPlacement('home', homeAds.map((a) => a.id))).toBeNull();
  });
});
