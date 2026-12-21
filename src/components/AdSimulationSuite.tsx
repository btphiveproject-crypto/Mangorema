/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronRight,
  Copy,
  Eye,
  Gift,
  MapPin,
  Megaphone,
  Play,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { SPONSORED_ADS, type SponsoredAdItem } from '../data/sponsoredAds';
import type { TabType } from '../types';
import {
  AD_PLACEMENT_LABELS,
  AD_SIM_CPM_FCFA,
  AD_SIM_CPC_FCFA,
  AD_SIM_REWARDED_POINTS,
  AD_SIM_ROTATION_MS,
  computeSimulatedAdSummary,
  recordAdSimEvent,
  resetAdSimMetrics,
  seedBaselineAdMetrics,
  saveAdSimMetrics,
  type AdSimMetricsMap,
  type AdSimulationSettings,
} from '../utils/adSimulation';
import { useLanguage } from '../contexts/LanguageContext';
import { sanitizeImageUrl } from '../utils/urlSecurity';

/* -------------------------------------------------------------------------- */
/*  Floating Compact Sponsor Strip                                            */
/* -------------------------------------------------------------------------- */

interface SimulatedAdStripProps {
  visible: boolean;
  autoRotate: boolean;
  dismissedAdIds: string[];
  onNavigateTab: (tab: TabType) => void;
  onOpenInterstitial: (ad: SponsoredAdItem, mode: 'interstitial' | 'rewarded') => void;
  onOpenSimulator: () => void;
  onDismissStrip: () => void;
}

export const SimulatedAdStrip: React.FC<SimulatedAdStripProps> = ({
  visible,
  autoRotate,
  dismissedAdIds,
  onNavigateTab,
  onOpenInterstitial,
  onOpenSimulator,
  onDismissStrip,
}) => {
  const { lang, tr } = useLanguage();
  const [index, setIndex] = useState(0);
  const availableAds = useMemo(() => {
    const filtered = SPONSORED_ADS.filter((a) => !dismissedAdIds.includes(a.id));
    return filtered.length > 0 ? filtered : SPONSORED_ADS;
  }, [dismissedAdIds]);

  const currentAd = availableAds[index % availableAds.length];

  useEffect(() => {
    if (!visible || !autoRotate || availableAds.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % availableAds.length);
    }, AD_SIM_ROTATION_MS);
    return () => window.clearInterval(timer);
  }, [visible, autoRotate, availableAds.length]);

  useEffect(() => {
    if (!visible || !currentAd) return;
    recordAdSimEvent(currentAd.id, 'impression');
  }, [visible, currentAd?.id]);

  if (!visible || !currentAd) return null;
  const copy = currentAd.copy[lang] || currentAd.copy.fr;
  const safeImg = sanitizeImageUrl(currentAd.image, { allowDataImage: true });

  return (
    <aside
      aria-label={tr('Bandeau publicitaire simulé', 'Simulated ad strip', 'شريط إعلاني تجريبي')}
      className="fixed bottom-[68px] lg:bottom-4 inset-x-3 lg:inset-x-auto lg:end-4 lg:w-[376px] z-30 glass-modal border border-amber-500/35 dark:border-amber-500/30 rounded-2xl p-2.5 shadow-xl transition-all"
    >
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => {
            recordAdSimEvent(currentAd.id, 'click');
            onOpenInterstitial(currentAd, 'interstitial');
          }}
          className="w-14 h-11 rounded-xl overflow-hidden bg-slate-900 shrink-0"
        >
          {safeImg && (
            <img
              src={safeImg}
              alt={copy.partnerName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            recordAdSimEvent(currentAd.id, 'click');
            onOpenInterstitial(currentAd, 'interstitial');
          }}
          className="flex-1 min-w-0 text-start"
        >
          <p className="text-[10px] font-semibold text-amber-700 dark:text-amber-400 truncate">
            {tr('Pub simulée', 'Simulated ad', 'إعلان تجريبي')} <span aria-hidden="true">·</span>{' '}
            {copy.partnerName}
          </p>
          <p className="text-xs font-bold text-slate-900 dark:text-white truncate mt-0.5">
            {copy.highlight}
          </p>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onOpenSimulator}
            title={tr('Ouvrir le simulateur pub', 'Open ad simulator', 'فتح محاكي الإعلانات')}
            aria-label={tr('Ouvrir le simulateur pub', 'Open ad simulator', 'فتح محاكي الإعلانات')}
            className="w-8 h-8 rounded-lg glass-surface border border-stone-200/80 dark:border-white/12 text-slate-700 dark:text-slate-200 hover:text-amber-600 dark:hover:text-amber-400 flex items-center justify-center transition"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              recordAdSimEvent(currentAd.id, 'click');
              onNavigateTab(currentAd.targetTab);
            }}
            aria-label={copy.ctaLabel}
            className="w-8 h-8 rounded-lg copper-gradient text-slate-950 flex items-center justify-center transition active:scale-95"
          >
            <ChevronRight className="w-4 h-4 rtl:rotate-180" />
          </button>
          <button
            type="button"
            onClick={onDismissStrip}
            title={tr('Masquer le bandeau', 'Hide strip', 'إخفاء الشريط')}
            aria-label={tr('Masquer le bandeau', 'Hide strip', 'إخفاء الشريط')}
            className="w-8 h-8 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
};

/* -------------------------------------------------------------------------- */
/*  Interstitial & Rewarded Ad Modal (5s countdown)                           */
/* -------------------------------------------------------------------------- */

interface AdInterstitialModalProps {
  ad: SponsoredAdItem | null;
  mode: 'interstitial' | 'rewarded';
  onClose: () => void;
  onNavigateTab: (tab: TabType) => void;
  onClaimReward?: (ad: SponsoredAdItem) => Promise<void> | void;
}

export const AdInterstitialModal: React.FC<AdInterstitialModalProps> = ({
  ad,
  mode,
  onClose,
  onNavigateTab,
  onClaimReward,
}) => {
  const { lang, tr } = useLanguage();
  const [secondsLeft, setSecondsLeft] = useState(5);
  const [copied, setCopied] = useState(false);
  const [rewardClaimed, setRewardClaimed] = useState(false);

  useEffect(() => {
    if (!ad) return;
    setSecondsLeft(5);
    setCopied(false);
    setRewardClaimed(false);
    recordAdSimEvent(ad.id, mode === 'rewarded' ? 'rewardedView' : 'interstitialView');

    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [ad, mode]);

  if (!ad) return null;

  const copy = ad.copy[lang] || ad.copy.fr;
  const safeImg = sanitizeImageUrl(ad.image, { allowDataImage: true });
  const progressPct = Math.round(((5 - secondsLeft) / 5) * 100);
  const canClose = mode === 'interstitial' || secondsLeft === 0;

  const handleCopyCode = async () => {
    if (!ad.promoCode) return;
    try {
      await navigator.clipboard.writeText(ad.promoCode);
    } catch {
      // Ignore clipboard failure
    }
    recordAdSimEvent(ad.id, 'promoCopy');
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleClaim = async () => {
    if (rewardClaimed || secondsLeft > 0 || !onClaimReward) return;
    setRewardClaimed(true);
    await onClaimReward(ad);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-5 animate-in fade-in"
      onClick={canClose ? onClose : undefined}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#101613] border border-amber-500/40 w-full max-w-md rounded-3xl overflow-hidden shadow-2xl text-start"
      >
        {/* Top Countdown Progress Bar */}
        <div className="h-1 w-full bg-stone-200 dark:bg-white/10">
          <div
            className="h-full bg-amber-500 transition-all duration-700 ease-linear"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Hero Visual */}
        <div className="relative aspect-[16/10] bg-slate-900 overflow-hidden">
          {safeImg && (
            <img
              src={safeImg}
              alt={copy.headline}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/40" />

          <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-amber-200 drop-shadow">
              {mode === 'rewarded'
                ? tr(
                    `Publicité récompensée simulée · +${AD_SIM_REWARDED_POINTS} pts`,
                    `Simulated rewarded ad · +${AD_SIM_REWARDED_POINTS} pts`,
                    `إعلان مكافأة تجريبي · +${AD_SIM_REWARDED_POINTS} نقطة`
                  )
                : tr(
                    'Format interstitiel simulé',
                    'Simulated interstitial format',
                    'تنسيق إعلاني تجريبي'
                  )}
            </span>

            {canClose ? (
              <button
                type="button"
                onClick={onClose}
                aria-label={tr('Fermer', 'Close', 'إغلاق')}
                className="min-w-[36px] h-9 px-2.5 rounded-full bg-black/65 border border-white/25 text-white text-xs font-bold flex items-center justify-center gap-1 hover:bg-black/85 transition"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <span className="h-8 px-2.5 rounded-full bg-black/65 border border-white/20 text-white text-xs font-mono tabular-nums flex items-center justify-center">
                {secondsLeft}s
              </span>
            )}
          </div>

          <div className="absolute bottom-3 inset-x-4 text-white space-y-1">
            <p className="text-[11px] font-semibold text-amber-300">
              {copy.partnerName} <span aria-hidden="true">·</span> {copy.highlight}
            </p>
            <h3 className="font-serif-display text-lg font-bold leading-snug">
              {copy.headline}
            </h3>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="truncate">{ad.locationLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{copy.category}</span>
          </div>

          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
            {copy.description}
          </p>

          {ad.promoCode && (
            <div className="bg-stone-50 dark:bg-white/5 border border-stone-200/80 dark:border-white/10 rounded-2xl p-3 flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                  {tr('Code promo partenaire', 'Partner promo code', 'رمز الخصم')}
                </span>
                <strong className="font-mono text-sm font-black text-emerald-700 dark:text-emerald-400">
                  {ad.promoCode}
                </strong>
              </div>
              <button
                type="button"
                onClick={handleCopyCode}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/15 text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{tr('Copié', 'Copied', 'تم النسخ')}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{tr('Copier', 'Copy', 'نسخ')}</span>
                  </>
                )}
              </button>
            </div>
          )}

          {mode === 'rewarded' && (
            <button
              type="button"
              disabled={secondsLeft > 0 || rewardClaimed}
              onClick={handleClaim}
              className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 transition ${
                rewardClaimed
                  ? 'bg-emerald-600/20 text-emerald-800 dark:text-emerald-300 border border-emerald-500/40'
                  : secondsLeft > 0
                  ? 'bg-stone-200 dark:bg-white/10 text-slate-600 dark:text-slate-400 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white active:scale-95'
              }`}
            >
              <Gift className="w-4 h-4 shrink-0" />
              <span>
                {rewardClaimed
                  ? tr(
                      `+${AD_SIM_REWARDED_POINTS} pts éco crédités`,
                      `+${AD_SIM_REWARDED_POINTS} eco-points credited`,
                      `تمت إضافة +${AD_SIM_REWARDED_POINTS} نقطة بيئية`
                    )
                  : secondsLeft > 0
                  ? tr(
                      `Patientez ${secondsLeft} s pour débloquer +${AD_SIM_REWARDED_POINTS} pts`,
                      `Wait ${secondsLeft}s to unlock +${AD_SIM_REWARDED_POINTS} pts`,
                      `انتظر ${secondsLeft} ث لفتح +${AD_SIM_REWARDED_POINTS} نقطة`
                    )
                  : tr(
                      `Réclamer mes +${AD_SIM_REWARDED_POINTS} pts éco`,
                      `Claim +${AD_SIM_REWARDED_POINTS} eco-points`,
                      `احصل على +${AD_SIM_REWARDED_POINTS} نقطة بيئية`
                    )}
              </span>
            </button>
          )}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                recordAdSimEvent(ad.id, 'click');
                onClose();
                onNavigateTab(ad.targetTab);
              }}
              className="flex-1 min-h-[42px] px-4 py-2 copper-gradient text-slate-950 font-black text-xs rounded-xl flex items-center justify-center gap-1.5 active:scale-95 transition"
            >
              <span>{copy.ctaLabel}</span>
              <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={!canClose}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-stone-200 dark:border-white/15 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-45"
            >
              {canClose
                ? tr('Fermer', 'Close', 'إغلاق')
                : `${secondsLeft}s`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  Ad Simulator Control Panel & Campaign Metrics Modal                       */
/* -------------------------------------------------------------------------- */

interface AdSimulatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AdSimulationSettings;
  onUpdateSettings: (next: AdSimulationSettings) => void;
  metrics: AdSimMetricsMap;
  onMetricsChanged: (next: AdSimMetricsMap) => void;
  dismissedCount: number;
  onRestoreDismissed: () => void;
  isFreeTier: boolean;
  onLaunchInterstitial: (ad: SponsoredAdItem, mode: 'interstitial' | 'rewarded') => void;
}

export const AdSimulatorModal: React.FC<AdSimulatorModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  metrics,
  onMetricsChanged,
  dismissedCount,
  onRestoreDismissed,
  isFreeTier,
  onLaunchInterstitial,
}) => {
  const { lang, locale, tr } = useLanguage();
  const [selectedPlacement, setSelectedPlacement] = useState<string>('ALL');

  const summary = useMemo(() => computeSimulatedAdSummary(metrics), [metrics]);

  const filteredAds = useMemo(() => {
    if (selectedPlacement === 'ALL') return SPONSORED_ADS;
    return SPONSORED_ADS.filter((a) => a.placement === selectedPlacement);
  }, [selectedPlacement]);

  if (!isOpen) return null;

  const toggleSetting = (key: keyof AdSimulationSettings) => {
    onUpdateSettings({
      ...settings,
      [key]: !settings[key],
    });
  };

  const randomAd = SPONSORED_ADS[Math.floor(Date.now() / 1000) % SPONSORED_ADS.length];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-md p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#121614] border border-amber-500/35 w-full max-w-2xl rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto no-scrollbar shadow-2xl text-start"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white/95 dark:bg-[#121614]/95 backdrop-blur-md border-b border-stone-200 dark:border-white/10 p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl copper-gradient text-slate-950 flex items-center justify-center shrink-0">
              <Megaphone className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                {tr('Simulation locale · Données fictives', 'Local simulation · Mock stats', 'محاكاة محلية · بيانات تجريبية')}
              </p>
              <h3 className="font-serif-display font-bold text-base sm:text-lg text-slate-900 dark:text-white truncate">
                {tr('Simulateur de Publicités', 'Ad Simulator', 'محاكي الإعلانات')}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr('Fermer', 'Close', 'إغلاق')}
            className="w-9 h-9 rounded-full bg-stone-100 dark:bg-white/8 border border-stone-200 dark:border-white/10 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-5">
          {/* Simulated Revenue & Engagement KPIs */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h4 className="font-bold text-xs text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>{tr('Performances simulées (session + base locale)', 'Simulated performance (session + local baseline)', 'الأداء التجريبي')}</span>
              </h4>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                CPM {AD_SIM_CPM_FCFA} F · CPC {AD_SIM_CPC_FCFA} F
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-2xl bg-stone-50 dark:bg-white/5 border border-stone-200/80 dark:border-white/10 p-3">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  {tr('Impressions', 'Impressions', 'الظهور')}
                </span>
                <strong className="font-mono text-lg font-black text-slate-900 dark:text-white tabular-nums">
                  {summary.totalImpressions.toLocaleString(locale)}
                </strong>
              </div>
              <div className="rounded-2xl bg-stone-50 dark:bg-white/5 border border-stone-200/80 dark:border-white/10 p-3">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  {tr('Clics · CTR', 'Clicks · CTR', 'النقرات')}
                </span>
                <strong className="font-mono text-lg font-black text-slate-900 dark:text-white tabular-nums">
                  {summary.totalClicks} <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">({summary.ctrPercent}%)</span>
                </strong>
              </div>
              <div className="rounded-2xl bg-stone-50 dark:bg-white/5 border border-stone-200/80 dark:border-white/10 p-3">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  {tr('Codes copiés', 'Codes copied', 'نسخ الرموز')}
                </span>
                <strong className="font-mono text-lg font-black text-slate-900 dark:text-white tabular-nums">
                  {summary.totalPromoCopies}
                </strong>
              </div>
              <div className="rounded-2xl bg-amber-50/75 dark:bg-amber-950/30 border border-amber-500/30 p-3">
                <span className="text-[11px] text-amber-800 dark:text-amber-300 block">
                  {tr('Revenu simulé', 'Simulated rev.', 'العائد التجريبي')}
                </span>
                <strong className="font-mono text-lg font-black text-amber-900 dark:text-amber-300 tabular-nums">
                  {summary.estimatedRevenueFcfa.toLocaleString(locale)} F
                </strong>
              </div>
            </div>
          </div>

          {/* Quick Interactive Format Triggers */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onLaunchInterstitial(randomAd, 'interstitial');
              }}
              className="min-h-[42px] px-4 py-2 copper-gradient text-slate-950 font-extrabold text-xs rounded-xl flex items-center gap-1.5 active:scale-95 transition"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{tr('Tester un interstitiel', 'Test interstitial', 'تجربة إعلان بيني')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onLaunchInterstitial(randomAd, 'rewarded');
              }}
              className="min-h-[42px] px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 active:scale-95 transition"
            >
              <Gift className="w-3.5 h-3.5" />
              <span>
                {tr(
                  `Tester pub récompensée (+${AD_SIM_REWARDED_POINTS} pts)`,
                  `Test rewarded ad (+${AD_SIM_REWARDED_POINTS} pts)`,
                  `إعلان مكافأة (+${AD_SIM_REWARDED_POINTS} نقطة)`
                )}
              </span>
            </button>

            {dismissedCount > 0 && (
              <button
                type="button"
                onClick={onRestoreDismissed}
                className="min-h-[42px] px-3.5 py-2 border border-stone-200 dark:border-white/15 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-white/10 transition"
              >
                {tr(`Réafficher (${dismissedCount})`, `Restore (${dismissedCount})`, `استعادة (${dismissedCount})`)}
              </button>
            )}
          </div>

          {/* Display Toggles */}
          <div className="space-y-2 border-t border-stone-200 dark:border-white/10 pt-4">
            <h4 className="font-bold text-xs text-slate-700 dark:text-slate-300">
              {tr('Formats actifs dans l’application', 'Active ad formats in the app', 'التنسيقات النشطة')}
            </h4>

            <div className="divide-y divide-stone-200/80 dark:divide-white/10">
              {(
                [
                  {
                    key: 'forcePreview' as const,
                    label: tr('Forcer l’aperçu (ignorer abonnement / pass)', 'Force preview (override ad-free plan)', 'إجبار المعاينة'),
                    desc: isFreeTier
                      ? tr('Votre compte actuel est déjà en formule gratuite.', 'Your account is already on the free tier.', 'حسابك مجاني بالفعل.')
                      : tr('Affiche les pubs simulées même si votre compte est sans pub.', 'Shows simulated ads even on your ad-free plan.', 'يعرض الإعلانات رغم اشتراكك.'),
                  },
                  {
                    key: 'showNativeBanners' as const,
                    label: tr('Bannières natives intégrées (8 vues)', 'Inline native banners (8 views)', 'لافتات مدمجة'),
                    desc: tr('Cartes partenaires dans Accueil, Explorer, Sorties, Équipement, etc.', 'Partner cards inside Home, Explorer, Outings, Gear, etc.', 'بطاقات الشركاء داخل الأقسام.'),
                  },
                  {
                    key: 'showStickyStrip' as const,
                    label: tr('Bandeau flottant bas d’écran', 'Floating bottom sponsor strip', 'شريط سفلي عائم'),
                    desc: tr('Rappel compact au-dessus de la barre mobile.', 'Compact strip above the mobile tab bar.', 'شريط مدمج فوق شريط التنقل.'),
                  },
                  {
                    key: 'autoRotate' as const,
                    label: tr('Rotation automatique (8 s)', 'Auto-rotate slots (8s)', 'تدوير تلقائي (8 ث)'),
                    desc: tr('Fait défiler les campagnes actives automatiquement.', 'Cycles active partner campaigns automatically.', 'يتنقل بين الحملات تلقائيًا.'),
                  },
                ]
              ).map((item) => {
                const active = settings[item.key];
                return (
                  <div
                    key={item.key}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {item.desc}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={active}
                      onClick={() => toggleSetting(item.key)}
                      className={`w-11 h-6 rounded-full p-0.5 flex items-center transition shrink-0 ${
                        active ? 'bg-amber-500 justify-end' : 'bg-stone-300 dark:bg-slate-700 justify-start'
                      }`}
                    >
                      <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Campaign List */}
          <div className="space-y-3 border-t border-stone-200 dark:border-white/10 pt-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h4 className="font-bold text-xs text-slate-700 dark:text-slate-300">
                {tr(
                  `Catalogue des campagnes simulées (${filteredAds.length}/${SPONSORED_ADS.length})`,
                  `Simulated campaign catalog (${filteredAds.length}/${SPONSORED_ADS.length})`,
                  `قائمة الحملات التجريبية (${filteredAds.length}/${SPONSORED_ADS.length})`
                )}
              </h4>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const seeded = seedBaselineAdMetrics();
                    saveAdSimMetrics(seeded);
                    onMetricsChanged(seeded);
                  }}
                  className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  {tr('Recharger démo', 'Seed demo', 'إعادة تحميل')}
                </button>
                <span aria-hidden="true" className="text-slate-400">·</span>
                <button
                  type="button"
                  onClick={() => onMetricsChanged(resetAdSimMetrics())}
                  className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 hover:underline inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{tr('À zéro', 'Zero', 'تصفير')}</span>
                </button>
              </div>
            </div>

            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {(['ALL', ...Object.keys(AD_PLACEMENT_LABELS)] as const).map((pl) => {
                const active = selectedPlacement === pl;
                const label =
                  pl === 'ALL'
                    ? tr('Toutes', 'All', 'الكل')
                    : AD_PLACEMENT_LABELS[pl as keyof typeof AD_PLACEMENT_LABELS][lang];
                return (
                  <button
                    key={pl}
                    type="button"
                    onClick={() => setSelectedPlacement(pl)}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap border transition ${
                      active
                        ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                        : 'bg-stone-50 dark:bg-white/5 border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="divide-y divide-stone-200/80 dark:divide-white/10">
              {filteredAds.map((ad) => {
                const copy = ad.copy[lang] || ad.copy.fr;
                const stat = metrics[ad.id] || {
                  impressions: 0,
                  clicks: 0,
                  promoCopies: 0,
                  dismissals: 0,
                  rewardedViews: 0,
                  interstitialViews: 0,
                };
                const ctr =
                  stat.impressions > 0
                    ? Math.round((stat.clicks / stat.impressions) * 1000) / 10
                    : 0;
                const safeImg = sanitizeImageUrl(ad.image, { allowDataImage: true });

                return (
                  <div key={ad.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {safeImg && (
                        <img
                          src={safeImg}
                          alt={copy.partnerName}
                          referrerPolicy="no-referrer"
                          className="w-12 h-9 rounded-lg object-cover shrink-0 bg-slate-900"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {copy.partnerName}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate font-mono tabular-nums">
                          {AD_PLACEMENT_LABELS[ad.placement][lang]} · {stat.impressions} imp · {stat.clicks} clics ({ctr}%)
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onLaunchInterstitial(ad, 'interstitial');
                      }}
                      className="min-h-[36px] px-2.5 py-1 rounded-lg border border-stone-200 dark:border-white/15 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-amber-500/50 flex items-center gap-1 shrink-0 transition"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{tr('Voir', 'Preview', 'معاينة')}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
