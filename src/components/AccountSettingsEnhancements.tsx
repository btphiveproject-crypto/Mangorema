/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Activity,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  ExternalLink,
  Footprints,
  HeartPulse,
  Link2,
  Loader2,
  Lock,
  RefreshCw,
  Ruler,
  Scale,
  Share2,
  Unlink,
  User,
  AlertCircle,
  MapPin,
} from 'lucide-react';
import type {
  SocialShareLinks,
  TabType,
  TotemAnimalId,
  UserBiometrics,
  UserGender,
  UserProfile,
} from '../types';
import {
  clearGoogleFitAccessToken,
  getGoogleFitAccessToken,
  refreshGoogleFitAccessToken,
} from '../firebase';
import {
  fetchGoogleFitSummary,
  normalizeFacebookUrlOrHandle,
  normalizeTikTokUrlOrHandle,
} from '../utils/googleFit';
import {
  computeBiometricInsights,
  computeTotemProgression,
  localizeTotemAnimal,
  localizeTotemStage,
  type TotemGrowthMission,
} from '../data/totemAnimals';
import {
  ACTIVITY_SITE_CATEGORIES,
  GABON_ACTIVITY_SITES,
  canViewActivitySites,
} from '../data/activitySites';
import { TotemCompanionCard } from './TotemCompanionCard';
import { useLanguage } from '../contexts/LanguageContext';

interface AccountSettingsEnhancementsProps {
  user: UserProfile;
  authUser?: { uid: string; email: string | null; displayName: string | null; photoURL: string | null } | null;
  isAdmin?: boolean;
  bookingsCount: number;
  ecoChallengesCount: number;
  ecoLogsCount: number;
  contributionsCount: number;
  onSaveAccountEnhancements: (
    patch: Partial<Pick<UserProfile, 'biometrics' | 'totemAnimal' | 'totemNickname' | 'googleFit' | 'socialLinks'>>
  ) => Promise<void>;
  onNavigateTab?: (tab: TabType) => void;
  onTotemMissionAction?: (actionType: TotemGrowthMission['actionType']) => void;
}

export const AccountSettingsEnhancements: React.FC<AccountSettingsEnhancementsProps> = ({
  user,
  authUser,
  isAdmin = false,
  bookingsCount,
  ecoChallengesCount,
  ecoLogsCount,
  contributionsCount,
  onSaveAccountEnhancements,
  onNavigateTab,
  onTotemMissionAction,
}) => {
  const { lang, locale, tr } = useLanguage();

  // 1. Google Fit State
  const [isSyncingFit, setIsSyncingFit] = useState(false);
  const [fitFeedback, setFitFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // 2. Biometrics State
  const [heightInput, setHeightInput] = useState<string>(
    user.biometrics?.heightCm ? String(user.biometrics.heightCm) : ''
  );
  const [weightInput, setWeightInput] = useState<string>(
    user.biometrics?.weightKg ? String(user.biometrics.weightKg) : ''
  );
  const [ageInput, setAgeInput] = useState<string>(
    user.biometrics?.age ? String(user.biometrics.age) : ''
  );
  const [genderInput, setGenderInput] = useState<UserGender>(
    user.biometrics?.gender || 'NON_PRECISE'
  );
  const [isSavingBio, setIsSavingBio] = useState(false);
  const [bioFeedback, setBioFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // 3. Totem State
  const [isSavingTotem, setIsSavingTotem] = useState(false);

  // 4. Facebook & TikTok State
  const [fbInput, setFbInput] = useState<string>(
    user.socialLinks?.facebookHandle || user.socialLinks?.facebookProfileUrl || ''
  );
  const [ttInput, setTtInput] = useState<string>(
    user.socialLinks?.tiktokHandle || user.socialLinks?.tiktokProfileUrl || ''
  );
  const [hashtagsInput, setHashtagsInput] = useState<string>(
    user.socialLinks?.autoHashtags || '#MANGOREMA #GabonOutdoor #EcotourismeGabon'
  );
  const [isSavingSocial, setIsSavingSocial] = useState(false);
  const [socialFeedback, setSocialFeedback] = useState<string | null>(null);
  const [copiedQuickCaption, setCopiedQuickCaption] = useState(false);

  useEffect(() => {
    setHeightInput(user.biometrics?.heightCm ? String(user.biometrics.heightCm) : '');
    setWeightInput(user.biometrics?.weightKg ? String(user.biometrics.weightKg) : '');
    setAgeInput(user.biometrics?.age ? String(user.biometrics.age) : '');
    setGenderInput(user.biometrics?.gender || 'NON_PRECISE');
  }, [user.biometrics]);

  useEffect(() => {
    setFbInput(user.socialLinks?.facebookHandle || user.socialLinks?.facebookProfileUrl || '');
    setTtInput(user.socialLinks?.tiktokHandle || user.socialLinks?.tiktokProfileUrl || '');
    setHashtagsInput(
      user.socialLinks?.autoHashtags || '#MANGOREMA #GabonOutdoor #EcotourismeGabon'
    );
  }, [user.socialLinks]);

  const parsedBiometrics: UserBiometrics = {
    heightCm: heightInput ? Number(heightInput) : undefined,
    weightKg: weightInput ? Number(weightInput) : undefined,
    age: ageInput ? Number(ageInput) : undefined,
    gender: genderInput,
  };
  const { bmi, dailyWaterLiters } = computeBiometricInsights(parsedBiometrics);

  const sitesUnlocked = canViewActivitySites(user.subscription, isAdmin);

  // --- Handler 1: Google Fit ---
  const handleConnectAndSyncGoogleFit = async (forcePrompt = false) => {
    setIsSyncingFit(true);
    setFitFeedback(null);
    try {
      let token = forcePrompt ? null : getGoogleFitAccessToken();
      if (!token) {
        token = await refreshGoogleFitAccessToken();
      }
      const fitData = await fetchGoogleFitSummary(token, lang);

      // Optionally prefill biometrics if height/weight present in Google Fit and user hasn't entered them yet
      const nextBioPatch: UserBiometrics | undefined =
        (!user.biometrics?.heightCm && fitData.heightCmFromFit) ||
        (!user.biometrics?.weightKg && fitData.weightKgFromFit)
          ? {
              ...user.biometrics,
              heightCm: user.biometrics?.heightCm || fitData.heightCmFromFit,
              weightKg: user.biometrics?.weightKg || fitData.weightKgFromFit,
              updatedAtLabel: fitData.lastSyncedLabel,
            }
          : undefined;

      await onSaveAccountEnhancements({
        googleFit: fitData,
        ...(nextBioPatch ? { biometrics: nextBioPatch } : {}),
      });

      setFitFeedback({
        type: 'ok',
        text: tr(
          `Google Fit synchronisé (${fitData.stepsToday ?? 0} pas aujourd’hui · ${fitData.distanceKmWeekly ?? 0} km sur 7 jours).`,
          `Google Fit synced (${fitData.stepsToday ?? 0} steps today · ${fitData.distanceKmWeekly ?? 0} km over 7 days).`,
          `تمت مزامنة Google Fit (${fitData.stepsToday ?? 0} خطوة اليوم · ${fitData.distanceKmWeekly ?? 0} كم في 7 أيام).`
        ),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === 'TOKEN_EXPIRED_OR_DENIED') {
        clearGoogleFitAccessToken();
        setFitFeedback({
          type: 'err',
          text: tr(
            'Autorisation Google Fit refusée ou expirée. Cliquez sur « Lier / Actualiser » pour renouveler l’accès.',
            'Google Fit permission denied or expired. Click "Link / Refresh" to grant access.',
            'تم رفض إذن Google Fit أو انتهت صلاحيته. انقر على "ربط / تحديث" لتجديد الوصول.'
          ),
        });
      } else if (msg.startsWith('FIT_API_ERROR:403')) {
        setFitFeedback({
          type: 'err',
          text: tr(
            'Activez l’API Google Fitness dans votre console Google Cloud ou réautorisez les permissions Fitness.',
            'Ensure Google Fitness API is enabled on the OAuth project or re-authorize Fitness permissions.',
            'تأكد من تفعيل واجهة Google Fitness في مشروع OAuth أو أعد تفويض الأذونات.'
          ),
        });
      } else {
        setFitFeedback({
          type: 'err',
          text:
            msg ||
            tr(
              'Impossible de contacter Google Fit pour le moment.',
              'Unable to reach Google Fit right now.',
              'تعذر الاتصال بـ Google Fit حالياً.'
            ),
        });
      }
    } finally {
      setIsSyncingFit(false);
    }
  };

  const handleDisconnectGoogleFit = async () => {
    clearGoogleFitAccessToken();
    setIsSyncingFit(true);
    try {
      await onSaveAccountEnhancements({
        googleFit: { connected: false },
      });
      setFitFeedback({
        type: 'ok',
        text: tr('Compte Google Fit délié.', 'Google Fit unlinked.', 'تم فصل حساب Google Fit.'),
      });
    } finally {
      setIsSyncingFit(false);
    }
  };

  // --- Handler 2: Biometrics ---
  const handleSaveBiometrics = async (e: React.FormEvent) => {
    e.preventDefault();
    setBioFeedback(null);

    const h = heightInput.trim() ? Number(heightInput) : undefined;
    const w = weightInput.trim() ? Number(weightInput) : undefined;
    const a = ageInput.trim() ? Number(ageInput) : undefined;

    if (h !== undefined && (!Number.isFinite(h) || h < 50 || h > 260)) {
      setBioFeedback({
        type: 'err',
        text: tr('Taille invalide (50 à 260 cm).', 'Invalid height (50 to 260 cm).', 'الطول غير صالح (50 إلى 260 سم).'),
      });
      return;
    }
    if (w !== undefined && (!Number.isFinite(w) || w < 20 || w > 350)) {
      setBioFeedback({
        type: 'err',
        text: tr('Poids invalide (20 à 350 kg).', 'Invalid weight (20 to 350 kg).', 'الوزن غير صالح (20 إلى 350 كغ).'),
      });
      return;
    }
    if (a !== undefined && (!Number.isFinite(a) || a < 10 || a > 120)) {
      setBioFeedback({
        type: 'err',
        text: tr('Âge invalide (10 à 120 ans).', 'Invalid age (10 to 120 yrs).', 'العمر غير صالح (10 إلى 120 سنة).'),
      });
      return;
    }

    setIsSavingBio(true);
    try {
      const updatedAtLabel = new Date().toLocaleDateString(locale);
      await onSaveAccountEnhancements({
        biometrics: {
          ...(h !== undefined ? { heightCm: Math.round(h) } : {}),
          ...(w !== undefined ? { weightKg: Number(w.toFixed(1)) } : {}),
          ...(a !== undefined ? { age: Math.round(a) } : {}),
          gender: genderInput,
          updatedAtLabel,
        },
      });
      setBioFeedback({
        type: 'ok',
        text: tr(
          'Informations physiques enregistrées en privé sur votre compte.',
          'Physical details saved privately to your account.',
          'تم حفظ المعلومات الجسدية بشكل خاص في حسابك.'
        ),
      });
    } catch (err) {
      setBioFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : tr('Erreur de sauvegarde.', 'Save failed.', 'فشل الحفظ.'),
      });
    } finally {
      setIsSavingBio(false);
    }
  };

  // --- Handler 3: Totem ---
  const handleSelectTotem = async (animalId: TotemAnimalId) => {
    setIsSavingTotem(true);
    try {
      await onSaveAccountEnhancements({ totemAnimal: animalId });
    } finally {
      setIsSavingTotem(false);
    }
  };

  const handleRenameTotem = async (nickname: string) => {
    setIsSavingTotem(true);
    try {
      await onSaveAccountEnhancements({ totemNickname: nickname });
    } finally {
      setIsSavingTotem(false);
    }
  };

  const handleMissionAction = (actionType: TotemGrowthMission['actionType']) => {
    if (actionType === 'google_fit') {
      void handleConnectAndSyncGoogleFit(!getGoogleFitAccessToken());
      return;
    }
    if (onTotemMissionAction) {
      onTotemMissionAction(actionType);
      return;
    }
    if (actionType === 'sorties') {
      onNavigateTab?.('sorties');
    } else if (actionType === 'explorer') {
      onNavigateTab?.('explorer');
    }
  };

  // --- Handler 4: Facebook & TikTok ---
  const handleSaveSocialLinks = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSocial(true);
    setSocialFeedback(null);
    try {
      const fb = normalizeFacebookUrlOrHandle(fbInput);
      const tt = normalizeTikTokUrlOrHandle(ttInput);
      const nextLinks: SocialShareLinks = {
        facebookConnected: Boolean(fb.handle),
        ...(fb.handle ? { facebookHandle: fb.handle } : {}),
        ...(fb.profileUrl ? { facebookProfileUrl: fb.profileUrl } : {}),
        tiktokConnected: Boolean(tt.handle),
        ...(tt.handle ? { tiktokHandle: tt.handle } : {}),
        ...(tt.profileUrl ? { tiktokProfileUrl: tt.profileUrl } : {}),
        autoHashtags: hashtagsInput.trim().slice(0, 160) || '#MANGOREMA #GabonOutdoor',
      };
      await onSaveAccountEnhancements({ socialLinks: nextLinks });
      setSocialFeedback(
        tr(
          'Liaisons Facebook & TikTok enregistrées pour le partage rapide.',
          'Facebook & TikTok links saved for quick sharing.',
          'تم حفظ روابط فيسبوك وتيك توك للمشاركة السريعة.'
        )
      );
    } finally {
      setIsSavingSocial(false);
    }
  };

  const progression = computeTotemProgression({
    user,
    bookingsCount,
    ecoChallengesCount,
    ecoLogsCount,
    contributionsCount,
  });
  const locAnimal = localizeTotemAnimal(progression.animal, lang);
  const locStage = localizeTotemStage(progression.stageInfo, lang);
  const originUrl = typeof window !== 'undefined' ? window.location.origin : 'https://mangorema.ga';
  const quickShareCaption = [
    `🌿 ${user.name} · MANGOREMA Gabon`,
    `${locAnimal.emoji} ${locAnimal.name} (${locStage.label} · ${progression.xp} XP)`,
    `🥾 ${user.totalKm} km · +${user.totalAscent}m · ♻️ ${user.ecoPoints ?? 0} pts éco`,
    hashtagsInput.trim() || '#MANGOREMA #GabonOutdoor',
  ].join('\n');

  const fbSharerHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    originUrl
  )}&quote=${encodeURIComponent(quickShareCaption)}`;

  const handleQuickTikTokShare = async () => {
    try {
      await navigator.clipboard.writeText(quickShareCaption);
      setCopiedQuickCaption(true);
      setTimeout(() => setCopiedQuickCaption(false), 3000);
    } catch {
      // ignore clipboard errors
    }

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `MANGOREMA · ${user.name}`,
          text: quickShareCaption,
          url: originUrl,
        });
      } catch {
        // dismissed
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. GOOGLE FIT + 2. BIOMETRICS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Card 1: Google Fit Integration */}
        <div className="glass-card border border-emerald-500/30 rounded-3xl p-4 sm:p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Activity className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-serif-display font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                  {tr('Liaison Google Fit', 'Google Fit Integration', 'الربط مع Google Fit')}
                </h3>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                  {tr(
                    'Synchronisez vos pas, kilomètres, minutes actives et calories réelles',
                    'Sync real steps, distance, active minutes & calories',
                    'مزامنة الخطوات والمسافة والدقائق النشطة والسعرات الحقيقية'
                  )}
                </p>
              </div>
            </div>

            <span
              className={`text-[11px] font-bold shrink-0 ${
                user.googleFit?.connected
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {user.googleFit?.connected
                ? tr('Connecté', 'Connected', 'متصل')
                : tr('Non lié', 'Not linked', 'غير مرتبط')}
            </span>
          </div>

          {user.googleFit?.connected ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="glass-surface rounded-2xl p-2.5">
                  <Footprints className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 mx-auto mb-1" />
                  <strong className="text-sm font-black font-mono tabular-nums text-slate-900 dark:text-white block">
                    {(user.googleFit.stepsToday ?? 0).toLocaleString(locale)}
                  </strong>
                  <span className="text-[10px] text-slate-600 dark:text-slate-400">
                    {tr('Pas auj.', 'Steps today', 'خطوات اليوم')}
                  </span>
                </div>
                <div className="glass-surface rounded-2xl p-2.5">
                  <Compass className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 mx-auto mb-1" />
                  <strong className="text-sm font-black font-mono tabular-nums text-slate-900 dark:text-white block">
                    {user.googleFit.distanceKmWeekly ?? 0} km
                  </strong>
                  <span className="text-[10px] text-slate-600 dark:text-slate-400">
                    {tr('7 derniers j.', 'Last 7 days', 'آخر 7 أيام')}
                  </span>
                </div>
                <div className="glass-surface rounded-2xl p-2.5">
                  <HeartPulse className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 mx-auto mb-1" />
                  <strong className="text-sm font-black font-mono tabular-nums text-slate-900 dark:text-white block">
                    {user.googleFit.activeMinutesWeekly ?? 0}m
                  </strong>
                  <span className="text-[10px] text-slate-600 dark:text-slate-400">
                    {tr('Actives (7j)', 'Active (7d)', 'نشط (7أ)')}
                  </span>
                </div>
                <div className="glass-surface rounded-2xl p-2.5">
                  <Activity className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 mx-auto mb-1" />
                  <strong className="text-sm font-black font-mono tabular-nums text-slate-900 dark:text-white block">
                    {(user.googleFit.caloriesToday ?? 0).toLocaleString(locale)}
                  </strong>
                  <span className="text-[10px] text-slate-600 dark:text-slate-400">
                    {tr('kcal auj.', 'kcal today', 'سعرة اليوم')}
                  </span>
                </div>
              </div>

              {user.googleFit.lastSyncedLabel && (
                <p className="text-[10px] text-slate-600 dark:text-slate-400 font-mono">
                  {user.googleFit.lastSyncedLabel} · {(user.googleFit.stepsWeekly ?? 0).toLocaleString(locale)}{' '}
                  {tr('pas / 7j', 'steps / 7d', 'خطوة / 7 أيام')}
                </p>
              )}
            </div>
          ) : (
            <div className="glass-surface rounded-2xl p-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {tr(
                'Reliez votre compte Google Fit pour alimenter automatiquement la croissance de votre Animal Totem et suivre vos efforts quotidiens en sentier.',
                'Link your Google Fit account to feed your Totem Animal growth and track daily trail activity.',
                'اربط حساب Google Fit لتغذية نمو حيوان الطوطم الخاص بك ومتابعة نشاطك اليومي.'
              )}
            </div>
          )}

          {fitFeedback && (
            <div
              className={`rounded-xl px-3 py-2 text-[11px] font-medium flex items-center gap-2 border ${
                fitFeedback.type === 'ok'
                  ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-500/10 border-rose-500/35 text-rose-800 dark:text-rose-200'
              }`}
            >
              {fitFeedback.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{fitFeedback.text}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isSyncingFit}
              onClick={() => void handleConnectAndSyncGoogleFit(!getGoogleFitAccessToken())}
              className="min-h-[44px] flex-1 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition disabled:opacity-50"
            >
              {isSyncingFit ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : user.googleFit?.connected ? (
                <RefreshCw className="w-4 h-4" />
              ) : (
                <Link2 className="w-4 h-4" />
              )}
              <span>
                {user.googleFit?.connected
                  ? tr('Actualiser Google Fit', 'Refresh Google Fit', 'تحديث Google Fit')
                  : tr('Lier à Google Fit', 'Connect Google Fit', 'الربط بـ Google Fit')}
              </span>
            </button>

            {user.googleFit?.connected && (
              <button
                type="button"
                disabled={isSyncingFit}
                onClick={() => void handleDisconnectGoogleFit()}
                className="min-h-[44px] px-3 py-2 rounded-xl glass-surface text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-rose-500/40 flex items-center gap-1.5 transition"
              >
                <Unlink className="w-3.5 h-3.5" />
                <span>{tr('Délier', 'Unlink', 'فصل')}</span>
              </button>
            )}
          </div>
          {!authUser && (
            <p className="text-[10px] text-amber-700 dark:text-amber-400">
              {tr(
                'La liaison ouvrira la fenêtre Google OAuth pour autoriser l’accès en lecture à Google Fit.',
                'Linking opens Google OAuth consent to authorize read-only Google Fit access.',
                'سيفتح الربط نافذة موافقة Google OAuth لتخويل القراءة من Google Fit.'
              )}
            </p>
          )}
        </div>

        {/* Card 2: Private Physical Profile (Height, Weight, Age, Gender) */}
        <form
          onSubmit={handleSaveBiometrics}
          className="glass-card border border-amber-500/30 rounded-3xl p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl copper-gradient text-slate-950 flex items-center justify-center shrink-0 shadow-sm">
                <User className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-serif-display font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                  {tr('Profil Physique & Biométrie', 'Body Metrics & Profile', 'المعلومات الجسدية')}
                </h3>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                  {tr(
                    'Taille, poids, âge & sexe (stockage privé uniquement sur votre compte)',
                    'Height, weight, age & sex (stored privately on your account only)',
                    'الطول والوزن والعمر والجنس (محفوظة بشكل خاص في حسابك فقط)'
                  )}
                </p>
              </div>
            </div>
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">
              {tr('Privé', 'Private', 'خاص')}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1 mb-1">
                <Ruler className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>{tr('Taille (cm)', 'Height (cm)', 'الطول (سم)')}</span>
              </label>
              <input
                type="number"
                min={50}
                max={260}
                step={1}
                value={heightInput}
                onChange={(e) => setHeightInput(e.target.value)}
                placeholder="175"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl glass-surface text-xs sm:text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1 mb-1">
                <Scale className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>{tr('Poids (kg)', 'Weight (kg)', 'الوزن (كغ)')}</span>
              </label>
              <input
                type="number"
                min={20}
                max={350}
                step={0.1}
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                placeholder="70"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl glass-surface text-xs sm:text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                {tr('Âge (ans)', 'Age (yrs)', 'العمر (سنة)')}
              </label>
              <input
                type="number"
                min={10}
                max={120}
                step={1}
                value={ageInput}
                onChange={(e) => setAgeInput(e.target.value)}
                placeholder="29"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl glass-surface text-xs sm:text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                {tr('Sexe', 'Gender', 'الجنس')}
              </label>
              <select
                value={genderInput}
                onChange={(e) => setGenderInput(e.target.value as UserGender)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl glass-surface text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              >
                <option value="NON_PRECISE" className="bg-white dark:bg-slate-900">
                  {tr('Non précisé', 'Prefer not to say', 'غير محدد')}
                </option>
                <option value="FEMME" className="bg-white dark:bg-slate-900">
                  {tr('Femme', 'Female', 'أنثى')}
                </option>
                <option value="HOMME" className="bg-white dark:bg-slate-900">
                  {tr('Homme', 'Male', 'ذكر')}
                </option>
                <option value="AUTRE" className="bg-white dark:bg-slate-900">
                  {tr('Autre', 'Other', 'آخر')}
                </option>
              </select>
            </div>
          </div>

          {(bmi !== null || dailyWaterLiters !== null) && (
            <div className="glass-surface rounded-2xl p-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              {bmi !== null && (
                <span className="text-slate-700 dark:text-slate-200 font-semibold font-mono tabular-nums">
                  IMC : <strong className="text-amber-700 dark:text-amber-400">{bmi}</strong>
                </span>
              )}
              {dailyWaterLiters !== null && (
                <span className="text-slate-700 dark:text-slate-200 font-semibold font-mono tabular-nums">
                  {tr('Hydratation sentier conseillée :', 'Trail hydration target:', 'الترطيب الموصى به:')}{' '}
                  <strong className="text-emerald-700 dark:text-emerald-400">{dailyWaterLiters} L</strong>
                </span>
              )}
            </div>
          )}

          {bioFeedback && (
            <div
              className={`rounded-xl px-3 py-2 text-[11px] font-medium flex items-center gap-2 border ${
                bioFeedback.type === 'ok'
                  ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-500/10 border-rose-500/35 text-rose-800 dark:text-rose-200'
              }`}
            >
              {bioFeedback.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{bioFeedback.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSavingBio}
            className="w-full min-h-[44px] px-4 py-2 rounded-xl copper-gradient text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition disabled:opacity-50"
          >
            {isSavingBio ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            <span>{tr('Enregistrer mes informations physiques', 'Save body details', 'حفظ معلوماتي الجسدية')}</span>
          </button>
        </form>
      </div>

      {/* 3. EVOLVING TOTEM ANIMAL COMPANION */}
      <TotemCompanionCard
        user={user}
        bookingsCount={bookingsCount}
        ecoChallengesCount={ecoChallengesCount}
        ecoLogsCount={ecoLogsCount}
        contributionsCount={contributionsCount}
        onSelectTotem={handleSelectTotem}
        onRenameTotem={handleRenameTotem}
        onMissionAction={handleMissionAction}
        isSaving={isSavingTotem}
      />

      {/* 4. FACEBOOK & TIKTOK LINKING + 5. PAID VISUAL SITES STATUS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Card 4: Facebook & TikTok Quick Share Linking */}
        <form
          onSubmit={handleSaveSocialLinks}
          className="glass-card border border-sky-500/30 rounded-3xl p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/35 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
                <Share2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-serif-display font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                  {tr('Facebook & TikTok · Partage Rapide', 'Facebook & TikTok · Quick Share', 'فيسبوك وتيك توك · مشاركة سريعة')}
                </h3>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                  {tr(
                    'Liez vos comptes pour partager sorties, badges et Totem en un geste',
                    'Link your accounts to share hikes, badges & Totem in one tap',
                    'اربط حساباتك لمشاركة الرحلات والشارات والطوطم بنقرة واحدة'
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <div>
              <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between mb-1">
                <span>{tr('Profil / Page Facebook (@pseudo ou URL)', 'Facebook Profile / Page (@handle or URL)', 'حساب فيسبوك (اسم المستخدم أو الرابط)')}</span>
                {user.socialLinks?.facebookConnected && (
                  <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                    {tr('Lié', 'Linked', 'مرتبط')}
                  </span>
                )}
              </label>
              <input
                type="text"
                maxLength={180}
                value={fbInput}
                onChange={(e) => setFbInput(e.target.value)}
                placeholder="https://www.facebook.com/monprofil ou mon.pseudo"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl glass-surface text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between mb-1">
                <span>{tr('Compte TikTok (@pseudo ou URL)', 'TikTok Account (@handle or URL)', 'حساب تيك توك (اسم المستخدم أو الرابط)')}</span>
                {user.socialLinks?.tiktokConnected && (
                  <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                    {tr('Lié', 'Linked', 'مرتبط')}
                  </span>
                )}
              </label>
              <input
                type="text"
                maxLength={180}
                value={ttInput}
                onChange={(e) => setTtInput(e.target.value)}
                placeholder="@moncompte.gabon ou https://www.tiktok.com/@moncompte"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl glass-surface text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                {tr('Hashtags automatiques', 'Default hashtags', 'الوسوم التلقائية')}
              </label>
              <input
                type="text"
                maxLength={160}
                value={hashtagsInput}
                onChange={(e) => setHashtagsInput(e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 rounded-xl glass-surface text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              />
            </div>
          </div>

          {socialFeedback && (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/35 px-3 py-2 text-[11px] font-medium text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{socialFeedback}</span>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={isSavingSocial}
              className="min-h-[44px] flex-1 px-4 py-2 rounded-xl copper-gradient text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-sm transition disabled:opacity-50"
            >
              {isSavingSocial ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
              <span>{tr('Enregistrer les liaisons', 'Save social links', 'حفظ الروابط')}</span>
            </button>
          </div>

          {/* 1-Click Quick Share Test / Action Bar */}
          <div className="pt-3 border-t border-stone-200 dark:border-white/10 space-y-2">
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block">
              {tr('Partage rapide en 1 clic :', 'One-tap quick share:', 'مشاركة سريعة بنقرة واحدة:')}
            </span>
            <div className="grid grid-cols-2 gap-2">
              <a
                href={fbSharerHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                <span>Facebook</span>
              </a>

              <button
                type="button"
                onClick={() => void handleQuickTikTokShare()}
                className="min-h-[42px] px-3 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition"
              >
                {copiedQuickCaption ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>
                  {copiedQuickCaption
                    ? tr('Légende copiée', 'Caption copied', 'تم النسخ')
                    : tr('Partager TikTok', 'Share TikTok', 'مشاركة تيك توك')}
                </span>
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-600 dark:text-slate-400">
              {user.socialLinks?.facebookProfileUrl && (
                <a
                  href={user.socialLinks.facebookProfileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-blue-600 dark:hover:text-blue-400 underline truncate"
                >
                  FB: {user.socialLinks.facebookHandle}
                </a>
              )}
              <a
                href={user.socialLinks?.tiktokProfileUrl || 'https://www.tiktok.com/upload'}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-amber-600 dark:hover:text-amber-400 underline truncate ms-auto"
              >
                {user.socialLinks?.tiktokHandle
                  ? `TikTok: ${user.socialLinks.tiktokHandle}`
                  : tr('Ouvrir TikTok Upload ↗', 'Open TikTok Upload ↗', 'فتح رفع تيك توك ↗')}
              </a>
            </div>
          </div>
        </form>

        {/* Card 5: Paid Tier Visual Activity Sites Summary */}
        <div
          className={`glass-card rounded-3xl p-4 sm:p-5 space-y-4 border ${
            sitesUnlocked ? 'border-emerald-500/35' : 'border-amber-500/35'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  sitesUnlocked
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                }`}
              >
                {sitesUnlocked ? <MapPin className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
              </div>
              <div className="min-w-0">
                <h3 className="font-serif-display font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                  {tr('Sites Visuels Outdoor sur la Carte', 'Visual Outdoor Activity Sites', 'مواقع الأنشطة المرئية على الخريطة')}
                </h3>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  {sitesUnlocked
                    ? tr(
                        `${GABON_ACTIVITY_SITES.length} sites débloqués avec votre formule ${user.subscription}`,
                        `${GABON_ACTIVITY_SITES.length} sites unlocked with your ${user.subscription} plan`,
                        `تم فتح ${GABON_ACTIVITY_SITES.length} موقعاً مع باقتك ${user.subscription}`
                      )
                    : tr(
                        'Visible uniquement à partir de Starter (500 F) — au-dessus du compte gratuit',
                        'Visually unlocked starting from Starter (500 F) — above free tier',
                        'تظهر مرئياً ابتداءً من باقة Starter (500 F) فوق الحساب المجاني'
                      )}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ACTIVITY_SITE_CATEGORIES.map((cat) => {
              const count = GABON_ACTIVITY_SITES.filter((s) => s.category === cat.id).length;
              const label = lang === 'en' ? cat.labelEn : lang === 'ar' ? cat.labelAr : cat.labelFr;
              return (
                <div
                  key={cat.id}
                  className={`rounded-2xl p-2.5 border text-xs ${
                    sitesUnlocked
                      ? 'glass-surface border-white/55 dark:border-white/12'
                      : 'bg-stone-100/70 dark:bg-slate-950/60 border-stone-200 dark:border-white/10 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-base">{cat.emoji}</span>
                    <span className="font-mono font-bold text-[11px] text-amber-700 dark:text-amber-400 tabular-nums">
                      {count}
                    </span>
                  </div>
                  <span className="text-[11px] font-bold text-slate-900 dark:text-white block truncate mt-1">
                    {label}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="glass-surface rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[11px] text-slate-700 dark:text-slate-300">
              {sitesUnlocked
                ? tr(
                    'Camping, bivouac, hôtels & maisons d’hôtes (zones touristiques), randonnée, pique-nique, canoë et escalade actifs sur Explorer.',
                    'Camping, bivouac, tourist-zone hotels & guest houses, hiking, picnic, canoeing & climbing pins live on Explorer.',
                    'التخييم والفنادق وبيوت الضيافة (في المناطق السياحية) والمشي والنزهة والتجديف مفعّلة في خريطة الاستكشاف.'
                  )
                : tr(
                    'Passez à Starter (500 F) ou supérieur ci-dessous pour afficher ces repères visuels sur la carte.',
                    'Select Starter (500 F) or higher below to display visual site pins on the map.',
                    'اختر باقة Starter (500 F) أو أعلى أدناه لإظهار هذه المعالم على الخريطة.'
                  )}
            </span>

            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab('explorer')}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl copper-gradient text-slate-950 font-black text-[11px] flex items-center gap-1.5 shrink-0 shadow-sm active:scale-95 transition"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>{tr('Ouvrir la carte Explorer', 'Open Explorer Map', 'فتح خريطة الاستكشاف')}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
