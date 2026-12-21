/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SPONSORED_ADS, type AdPlacement } from '../data/sponsoredAds';

export const AD_SIM_STORAGE_SETTINGS_KEY = 'mangorema_ad_sim_settings_v1';
export const AD_SIM_STORAGE_METRICS_KEY = 'mangorema_ad_sim_metrics_v1';
export const AD_SIM_UPDATED_EVENT = 'mangorema:ad-sim-updated';
export const AD_SIM_OPEN_EVENT = 'mangorema:open-ad-simulator';

export const AD_SIM_CPM_FCFA = 1200;
export const AD_SIM_CPC_FCFA = 95;
export const AD_SIM_REWARDED_POINTS = 25;
export const AD_SIM_REWARDED_FCFA = 150;
export const AD_SIM_ROTATION_MS = 8000;

export interface AdSimulationSettings {
  /** Force ads to display even if user has a paid subscription or ad-free pass */
  forcePreview: boolean;
  /** Render inline native SponsoredAdCard units across tabs */
  showNativeBanners: boolean;
  /** Render floating compact sponsor strip at bottom of viewport */
  showStickyStrip: boolean;
  /** Automatically rotate multi-ad slots every 8s */
  autoRotate: boolean;
}

export interface AdCampaignMetrics {
  impressions: number;
  clicks: number;
  promoCopies: number;
  dismissals: number;
  rewardedViews: number;
  interstitialViews: number;
}

export type AdSimMetricsMap = Record<string, AdCampaignMetrics>;

export type AdSimEventKind =
  | 'impression'
  | 'click'
  | 'promoCopy'
  | 'dismiss'
  | 'rewardedView'
  | 'interstitialView';

export const DEFAULT_AD_SIM_SETTINGS: AdSimulationSettings = {
  forcePreview: true,
  showNativeBanners: true,
  showStickyStrip: true,
  autoRotate: true,
};

export function createEmptyMetrics(): AdCampaignMetrics {
  return {
    impressions: 0,
    clicks: 0,
    promoCopies: 0,
    dismissals: 0,
    rewardedViews: 0,
    interstitialViews: 0,
  };
}

export function seedBaselineAdMetrics(): AdSimMetricsMap {
  const seeded: AdSimMetricsMap = {};
  const seeds: Array<[number, number, number, number, number, number]> = [
    [420, 26, 11, 4, 8, 12],
    [365, 22, 9, 2, 5, 10],
    [290, 19, 7, 3, 4, 7],
    [245, 15, 6, 2, 3, 6],
    [310, 24, 12, 1, 7, 9],
    [215, 13, 5, 2, 2, 5],
    [195, 11, 4, 1, 2, 4],
    [180, 14, 3, 1, 4, 5],
    [160, 10, 4, 1, 2, 3],
    [205, 16, 6, 0, 5, 6],
    [275, 21, 9, 1, 6, 8],
    [230, 17, 7, 2, 3, 6],
  ];

  SPONSORED_ADS.forEach((ad, idx) => {
    const [imp, clk, cp, dis, rew, inter] = seeds[idx % seeds.length];
    seeded[ad.id] = {
      impressions: imp,
      clicks: clk,
      promoCopies: cp,
      dismissals: dis,
      rewardedViews: rew,
      interstitialViews: inter,
    };
  });

  return seeded;
}

export function loadAdSimSettings(): AdSimulationSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_AD_SIM_SETTINGS };
  try {
    const raw = window.localStorage.getItem(AD_SIM_STORAGE_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_AD_SIM_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AdSimulationSettings>;
    return {
      forcePreview:
        typeof parsed.forcePreview === 'boolean'
          ? parsed.forcePreview
          : DEFAULT_AD_SIM_SETTINGS.forcePreview,
      showNativeBanners:
        typeof parsed.showNativeBanners === 'boolean'
          ? parsed.showNativeBanners
          : DEFAULT_AD_SIM_SETTINGS.showNativeBanners,
      showStickyStrip:
        typeof parsed.showStickyStrip === 'boolean'
          ? parsed.showStickyStrip
          : DEFAULT_AD_SIM_SETTINGS.showStickyStrip,
      autoRotate:
        typeof parsed.autoRotate === 'boolean'
          ? parsed.autoRotate
          : DEFAULT_AD_SIM_SETTINGS.autoRotate,
    };
  } catch {
    return { ...DEFAULT_AD_SIM_SETTINGS };
  }
}

export function saveAdSimSettings(next: AdSimulationSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AD_SIM_STORAGE_SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues
  }
  window.dispatchEvent(new CustomEvent(AD_SIM_UPDATED_EVENT));
}

export function loadAdSimMetrics(): AdSimMetricsMap {
  if (typeof window === 'undefined') return seedBaselineAdMetrics();
  try {
    const raw = window.localStorage.getItem(AD_SIM_STORAGE_METRICS_KEY);
    if (!raw) {
      const seeded = seedBaselineAdMetrics();
      window.localStorage.setItem(AD_SIM_STORAGE_METRICS_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as AdSimMetricsMap;
    return parsed && typeof parsed === 'object' ? parsed : seedBaselineAdMetrics();
  } catch {
    return seedBaselineAdMetrics();
  }
}

export function saveAdSimMetrics(metrics: AdSimMetricsMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AD_SIM_STORAGE_METRICS_KEY, JSON.stringify(metrics));
  } catch {
    // Ignore storage quota issues
  }
  window.dispatchEvent(new CustomEvent(AD_SIM_UPDATED_EVENT));
}

export function applyAdSimEvent(
  current: AdSimMetricsMap,
  adId: string,
  kind: AdSimEventKind
): AdSimMetricsMap {
  const prev = current[adId] || createEmptyMetrics();
  const next: AdCampaignMetrics = { ...prev };
  if (kind === 'impression') next.impressions += 1;
  else if (kind === 'click') next.clicks += 1;
  else if (kind === 'promoCopy') next.promoCopies += 1;
  else if (kind === 'dismiss') next.dismissals += 1;
  else if (kind === 'rewardedView') next.rewardedViews += 1;
  else if (kind === 'interstitialView') next.interstitialViews += 1;

  return {
    ...current,
    [adId]: next,
  };
}

export function recordAdSimEvent(adId: string, kind: AdSimEventKind): AdSimMetricsMap {
  const current = loadAdSimMetrics();
  const updated = applyAdSimEvent(current, adId, kind);
  saveAdSimMetrics(updated);
  return updated;
}

export function resetAdSimMetrics(): AdSimMetricsMap {
  const empty: AdSimMetricsMap = {};
  for (const ad of SPONSORED_ADS) {
    empty[ad.id] = createEmptyMetrics();
  }
  saveAdSimMetrics(empty);
  return empty;
}

export interface AdSimSummary {
  totalImpressions: number;
  totalClicks: number;
  totalPromoCopies: number;
  totalDismissals: number;
  totalRewardedViews: number;
  totalInterstitialViews: number;
  ctrPercent: number;
  estimatedRevenueFcfa: number;
}

export function computeSimulatedAdSummary(metrics: AdSimMetricsMap): AdSimSummary {
  let totalImpressions = 0;
  let totalClicks = 0;
  let totalPromoCopies = 0;
  let totalDismissals = 0;
  let totalRewardedViews = 0;
  let totalInterstitialViews = 0;

  for (const row of Object.values(metrics)) {
    totalImpressions += Math.max(0, row.impressions || 0);
    totalClicks += Math.max(0, row.clicks || 0);
    totalPromoCopies += Math.max(0, row.promoCopies || 0);
    totalDismissals += Math.max(0, row.dismissals || 0);
    totalRewardedViews += Math.max(0, row.rewardedViews || 0);
    totalInterstitialViews += Math.max(0, row.interstitialViews || 0);
  }

  const ctrPercent =
    totalImpressions > 0
      ? Math.round((totalClicks / totalImpressions) * 1000) / 10
      : 0;

  const estimatedRevenueFcfa = Math.round(
    (totalImpressions / 1000) * AD_SIM_CPM_FCFA +
      totalClicks * AD_SIM_CPC_FCFA +
      totalRewardedViews * AD_SIM_REWARDED_FCFA
  );

  return {
    totalImpressions,
    totalClicks,
    totalPromoCopies,
    totalDismissals,
    totalRewardedViews,
    totalInterstitialViews,
    ctrPercent,
    estimatedRevenueFcfa,
  };
}

export function shouldRenderSimulatedAds(
  isFreeTier: boolean,
  settings: AdSimulationSettings
): boolean {
  return settings.showNativeBanners && (isFreeTier || settings.forcePreview);
}

export function openAdSimulatorModal(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(AD_SIM_OPEN_EVENT));
}

export const AD_PLACEMENT_LABELS: Record<AdPlacement, { fr: string; en: string; ar: string }> = {
  home: { fr: 'Accueil', en: 'Home', ar: 'الرئيسية' },
  explorer: { fr: 'Explorer', en: 'Explorer', ar: 'استكشاف' },
  sorties: { fr: 'Sorties', en: 'Outings', ar: 'الرحلات' },
  equipement: { fr: 'Équipement', en: 'Gear', ar: 'المعدات' },
  transports: { fr: 'Transports', en: 'Shuttles', ar: 'النقل' },
  social: { fr: 'Social', en: 'Social', ar: 'المجتمع' },
  galerie: { fr: 'Galerie', en: 'Gallery', ar: 'المعرض' },
  safety: { fr: 'Sécurité', en: 'Safety', ar: 'السلامة' },
};
