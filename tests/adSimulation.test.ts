/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import {
  AD_SIM_CPM_FCFA,
  AD_SIM_CPC_FCFA,
  AD_SIM_REWARDED_FCFA,
  DEFAULT_AD_SIM_SETTINGS,
  applyAdSimEvent,
  computeSimulatedAdSummary,
  seedBaselineAdMetrics,
  shouldRenderSimulatedAds,
} from '../src/utils/adSimulation';
import { SPONSORED_ADS } from '../src/data/sponsoredAds';

describe('Ad Simulation Engine', () => {
  it('seeds realistic baseline metrics for every sponsored campaign', () => {
    const seeded = seedBaselineAdMetrics();
    expect(Object.keys(seeded)).toHaveLength(SPONSORED_ADS.length);
    const summary = computeSimulatedAdSummary(seeded);
    expect(summary.totalImpressions).toBeGreaterThan(2000);
    expect(summary.totalClicks).toBeGreaterThan(100);
    expect(summary.ctrPercent).toBeGreaterThan(0);
    expect(summary.estimatedRevenueFcfa).toBeGreaterThan(0);
  });

  it('tracks impression, click, promo copy, dismissal, interstitial, and rewarded events accurately', () => {
    const adId = SPONSORED_ADS[0].id;
    let map = {};
    map = applyAdSimEvent(map, adId, 'impression');
    map = applyAdSimEvent(map, adId, 'impression');
    map = applyAdSimEvent(map, adId, 'click');
    map = applyAdSimEvent(map, adId, 'promoCopy');
    map = applyAdSimEvent(map, adId, 'dismiss');
    map = applyAdSimEvent(map, adId, 'rewardedView');
    map = applyAdSimEvent(map, adId, 'interstitialView');

    const summary = computeSimulatedAdSummary(map);
    expect(summary.totalImpressions).toBe(2);
    expect(summary.totalClicks).toBe(1);
    expect(summary.totalPromoCopies).toBe(1);
    expect(summary.totalDismissals).toBe(1);
    expect(summary.totalRewardedViews).toBe(1);
    expect(summary.totalInterstitialViews).toBe(1);
    expect(summary.ctrPercent).toBe(50);

    const expectedRev = Math.round(
      (2 / 1000) * AD_SIM_CPM_FCFA + AD_SIM_CPC_FCFA + AD_SIM_REWARDED_FCFA
    );
    expect(summary.estimatedRevenueFcfa).toBe(expectedRev);
  });

  it('honors showNativeBanners and forcePreview flags when deciding visibility', () => {
    expect(shouldRenderSimulatedAds(false, { ...DEFAULT_AD_SIM_SETTINGS, forcePreview: true })).toBe(true);
    expect(shouldRenderSimulatedAds(false, { ...DEFAULT_AD_SIM_SETTINGS, forcePreview: false })).toBe(false);
    expect(shouldRenderSimulatedAds(true, { ...DEFAULT_AD_SIM_SETTINGS, forcePreview: false })).toBe(true);
    expect(
      shouldRenderSimulatedAds(true, { ...DEFAULT_AD_SIM_SETTINGS, showNativeBanners: false })
    ).toBe(false);
  });
});
