/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  TrendingUp,
  Check,
  Share2,
  Copy,
  ExternalLink,
  Footprints,
  Mountain,
  Leaf,
  Compass,
  Award,
  Pencil,
  ChevronRight,
  RotateCcw,
  Flame,
  Shield,
  HeartPulse,
  Zap,
} from 'lucide-react';
import type { TotemAnimalId, UserProfile } from '../types';
import {
  TOTEM_ANIMALS_CATALOG,
  TOTEM_GROWTH_STAGES,
  computeTotemMissions,
  computeTotemProgression,
  localizeTotemAnimal,
  localizeTotemStage,
  type TotemGrowthMission,
} from '../data/totemAnimals';
import { TotemArtworkSvg } from './TotemArtworkSvg';
import { TotemAvatar3DCanvas } from './TotemAvatar3DCanvas';
import { TotemMedallion3D, TotemStageTimeline } from './TotemMedallion3D';
import { useLanguage } from '../contexts/LanguageContext';

interface TotemCompanionCardProps {
  user: UserProfile;
  bookingsCount: number;
  ecoChallengesCount: number;
  ecoLogsCount: number;
  contributionsCount: number;
  onSelectTotem: (animalId: TotemAnimalId) => Promise<void> | void;
  onRenameTotem?: (nickname: string) => Promise<void> | void;
  onMissionAction?: (actionType: TotemGrowthMission['actionType']) => void;
  isSaving?: boolean;
}

export const TotemCompanionCard: React.FC<TotemCompanionCardProps> = ({
  user,
  bookingsCount,
  ecoChallengesCount,
  ecoLogsCount,
  contributionsCount,
  onSelectTotem,
  onRenameTotem,
  onMissionAction,
  isSaving = false,
}) => {
  const { lang, locale, tr } = useLanguage();
  const [copiedTotemText, setCopiedTotemText] = useState(false);
  const [previewStage, setPreviewStage] = useState<1 | 2 | 3 | 4 | 5 | null>(null);
  const [isEditingName, setIsEditingName] = useState(false);
  const [nicknameInput, setNicknameInput] = useState(user.totemNickname || '');
  const [nicknameSavedNotice, setNicknameSavedNotice] = useState(false);
  const [levelUpSignal, setLevelUpSignal] = useState(0);

  useEffect(() => {
    setNicknameInput(user.totemNickname || '');
  }, [user.totemNickname]);

  const progression = computeTotemProgression({
    user,
    bookingsCount,
    ecoChallengesCount,
    ecoLogsCount,
    contributionsCount,
  });

  const prevEarnedStageRef = useRef<number>(progression.stageInfo.stage);
  useEffect(() => {
    if (progression.stageInfo.stage > prevEarnedStageRef.current) {
      setLevelUpSignal((prev) => prev + 1);
    }
    prevEarnedStageRef.current = progression.stageInfo.stage;
  }, [progression.stageInfo.stage]);

  const missions = computeTotemMissions({
    user,
    bookingsCount,
    ecoChallengesCount,
    ecoLogsCount,
    contributionsCount,
  });

  const activeStageNum = previewStage ?? progression.stageInfo.stage;
  const activeRawStage =
    TOTEM_GROWTH_STAGES.find((s) => s.stage === activeStageNum) || progression.stageInfo;

  const localizedAnimal = localizeTotemAnimal(progression.animal, lang);
  const localizedStage = localizeTotemStage(progression.stageInfo, lang);
  const localizedDisplayedStage = localizeTotemStage(activeRawStage, lang);
  const localizedNextStage = progression.nextStageInfo
    ? localizeTotemStage(progression.nextStageInfo, lang)
    : null;

  const isDormant = progression.vitality.state === 'dormant';
  const vitalityLabel =
    progression.vitality.state === 'dormant'
      ? tr('Endormi (7j+ sans sortie)', 'Sleeping (7d+ inactive)', 'نائم (7 أيام بدون نشاط)')
      : progression.vitality.state === 'resting'
      ? tr('Au repos', 'Resting', 'في راحة')
      : tr('Actif & éveillé', 'Active & Alert', 'نشيط ويقظ');

  const displayName = user.totemNickname?.trim()
    ? `${user.totemNickname.trim()} · ${localizedAnimal.name}`
    : localizedAnimal.name;

  const shareText = tr(
    `Mon animal totem sur MANGOREMA est ${localizedAnimal.emoji} ${displayName} (${localizedStage.label}) avec ${progression.xp} XP · ${user.totalKm} km parcourus au Gabon ! ${user.socialLinks?.autoHashtags || '#MANGOREMA #GabonOutdoor'}`,
    `My MANGOREMA spirit totem is ${localizedAnimal.emoji} ${displayName} (${localizedStage.label}) with ${progression.xp} XP · ${user.totalKm} km explored in Gabon! ${user.socialLinks?.autoHashtags || '#MANGOREMA #GabonOutdoor'}`,
    `حيوان الطوطم الخاص بي على مانغوريما هو ${localizedAnimal.emoji} ${displayName} (${localizedStage.label}) برصيد ${progression.xp} XP · ${user.totalKm} كم في الغابون! ${user.socialLinks?.autoHashtags || '#MANGOREMA #GabonOutdoor'}`
  );

  const shareTargetUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://mangorema.ga';
  const facebookShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    shareTargetUrl
  )}&quote=${encodeURIComponent(shareText)}`;

  const handleCopyTotemForTikTok = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedTotemText(true);
      setTimeout(() => setCopiedTotemText(false), 3000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSaveNickname = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onRenameTotem) return;
    await onRenameTotem(nicknameInput.trim().slice(0, 32));
    setIsEditingName(false);
    setNicknameSavedNotice(true);
    setTimeout(() => setNicknameSavedNotice(false), 2500);
  };

  const attributeRows = [
    {
      id: 'endurance',
      label: tr('Endurance', 'Endurance', 'التحمل'),
      value: progression.attributes.endurance,
      color: '#10b981',
      icon: Flame,
    },
    {
      id: 'eco',
      label: tr('Esprit Éco', 'Eco Spirit', 'الروح البيئية'),
      value: progression.attributes.ecoSpirit,
      color: '#34d399',
      icon: Leaf,
    },
    {
      id: 'field',
      label: tr('Savoir Terrain', 'Field Wisdom', 'خبرة الميدان'),
      value: progression.attributes.fieldWisdom,
      color: '#38bdf8',
      icon: Compass,
    },
    {
      id: 'elevation',
      label: tr('Ascension', 'Elevation', 'الصعود'),
      value: progression.attributes.elevation,
      color: '#fbbf24',
      icon: Mountain,
    },
  ];

  return (
    <div className="glass-card border border-amber-500/35 rounded-3xl p-4 sm:p-5 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl copper-gradient text-slate-950 flex items-center justify-center shadow-sm shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="font-serif-display font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate">
              {tr('Animal Totem Sculpté 3D & Évolutif', 'Living 3D Sculpted Totem', 'حيوان الطوطم ثلاثي الأبعاد')}
            </h3>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
              {tr(
                'Avatar 3D vivant sur socle sculpté · grandit avec vos sorties, défis & Google Fit',
                'Living 3D creature on carved pedestal · grows with hikes, eco challenges & Google Fit',
                'مجسم ثلاثي الأبعاد حي ينمو مع رحلاتك وتحدياتك وGoogle Fit'
              )}
            </p>
          </div>
        </div>

        <span className="text-xs font-mono font-black text-amber-700 dark:text-amber-400 tabular-nums shrink-0">
          {progression.xp.toLocaleString(locale)} XP · {tr('Niv.', 'Lv.', 'مستوى')}{' '}
          {progression.stageInfo.stage}/5
        </span>
      </div>

      {/* Main Interactive 3D Hero Stage Showcase (Reference Image 4) */}
      <div
        className={`rounded-2xl bg-gradient-to-br ${progression.animal.bgGradient} border border-white/15 p-4 sm:p-5 text-white space-y-4`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          {/* Left: Interactive Three.js 3D Creature on Carved Pedestal */}
          <div className="lg:col-span-6 space-y-2.5">
            <TotemAvatar3DCanvas
              animalId={progression.animal.id}
              stage={activeStageNum}
              accentColor={progression.animal.accentColor}
              materialLabel={localizedAnimal.material}
              vitalityPercent={progression.vitality.vitalityPercent}
              initialMode={isDormant ? 'dormant' : 'idle'}
              levelUpSignal={levelUpSignal}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="min-w-0 flex-1">
                <span className="text-[11px] font-mono font-bold text-amber-300 block truncate">
                  {localizedDisplayedStage.label}
                </span>
                <span className="text-[10px] text-slate-300 block truncate">
                  {localizedAnimal.idleBehavior}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setLevelUpSignal((prev) => prev + 1)}
                  className="min-h-[36px] px-2.5 py-1 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/40 text-amber-200 text-[10px] font-bold inline-flex items-center gap-1 transition"
                >
                  <Zap className="w-3 h-3 text-amber-300" />
                  <span>{tr('Évolution 3D', 'Level-Up FX', 'تأثير التطور')}</span>
                </button>

                {previewStage !== null && previewStage !== progression.stageInfo.stage && (
                  <button
                    type="button"
                    onClick={() => setPreviewStage(null)}
                    className="min-h-[36px] px-2.5 py-1 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[10px] font-bold inline-flex items-center gap-1 transition"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>
                      {tr(
                        `Niv. ${progression.stageInfo.stage}`,
                        `Lv. ${progression.stageInfo.stage}`,
                        `مستوى ${progression.stageInfo.stage}`
                      )}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right: 2D Crest Pairing, Identity, Vitality, Growth Bar & Attributes */}
          <div className="lg:col-span-6 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="shrink-0 hidden sm:block">
                  <TotemArtworkSvg
                    animalId={progression.animal.id}
                    stage={activeStageNum}
                    primaryColor={progression.animal.primaryColor}
                    accentColor={progression.animal.accentColor}
                    size="sm"
                  />
                </div>
                <div className="min-w-0">
                  <h4 className="font-serif-display text-lg sm:text-xl font-bold text-white leading-tight">
                    {user.totemNickname?.trim() ? (
                      <>
                        <span>{user.totemNickname.trim()}</span>
                        <span className="text-xs sm:text-sm font-sans font-medium text-amber-300 ms-2">
                          ({localizedAnimal.name})
                        </span>
                      </>
                    ) : (
                      localizedAnimal.name
                    )}
                  </h4>
                  <p className="text-xs font-semibold text-emerald-300 mt-0.5">
                    {localizedAnimal.spiritTitle} · {localizedAnimal.habitat}
                  </p>
                  <p className="text-[11px] text-amber-200/90 font-semibold mt-0.5">
                    {localizedAnimal.material}
                  </p>
                  <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                    {localizedAnimal.trait}
                  </p>
                  <p className="text-[10px] text-amber-300/90 font-semibold mt-1">
                    {tr('Affinité :', 'Affinity:', 'التخصص:')} {localizedAnimal.affinityFocus}
                  </p>
                </div>
              </div>

              {onRenameTotem && !isEditingName && (
                <button
                  type="button"
                  onClick={() => setIsEditingName(true)}
                  className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-bold text-white flex items-center gap-1 shrink-0 transition"
                >
                  <Pencil className="w-3 h-3" />
                  <span>{user.totemNickname ? tr('Renommer', 'Rename', 'تعديل الاسم') : tr('Baptiser', 'Name', 'تسمية')}</span>
                </button>
              )}
            </div>

            {/* Vitality Status Meter (Scenario B: Dormant / Resting / Active) */}
            <div className="flex items-center justify-between gap-2 bg-black/30 border border-white/10 rounded-xl px-3 py-2 text-[11px]">
              <span className="flex items-center gap-1.5 text-slate-200 font-semibold">
                <HeartPulse
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isDormant ? 'text-amber-400' : 'text-emerald-400'
                  }`}
                />
                <span>{tr('Vitalité', 'Vitality', 'الحيوية')} · {vitalityLabel}</span>
              </span>
              <span className="font-mono font-bold text-amber-300 tabular-nums shrink-0">
                {progression.vitality.vitalityPercent}%
              </span>
            </div>

            {onRenameTotem && isEditingName && (
              <form onSubmit={handleSaveNickname} className="flex flex-wrap items-center gap-2 bg-black/35 border border-white/15 rounded-xl p-2">
                <input
                  type="text"
                  maxLength={32}
                  value={nicknameInput}
                  onChange={(e) => setNicknameInput(e.target.value)}
                  placeholder={tr('Ex: Koumba, Ivindo, Nzambi...', 'Ex: Koumba, Ivindo...', 'مثال: كومبا...')}
                  className="flex-1 min-w-[140px] min-h-[38px] px-2.5 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400/60"
                />
                <button
                  type="submit"
                  disabled={isSaving}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg copper-gradient text-slate-950 font-black text-[11px] flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{tr('Valider', 'Save', 'حفظ')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNicknameInput(user.totemNickname || '');
                    setIsEditingName(false);
                  }}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-white/10 text-[11px] text-slate-200 font-semibold"
                >
                  {tr('Annuler', 'Cancel', 'إلغاء')}
                </button>
              </form>
            )}

            {nicknameSavedNotice && (
              <p className="text-[11px] text-emerald-300 font-semibold">
                {tr('Nom du Totem enregistré !', 'Totem name saved!', 'تم حفظ اسم الطوطم!')}
              </p>
            )}

            {/* Growth Progress Bar */}
            <div className="space-y-1.5 bg-black/30 border border-white/10 rounded-xl p-3">
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span className="text-slate-200 flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>{localizedDisplayedStage.evolutionTrait}</span>
                </span>
                <span className="font-mono text-amber-300 tabular-nums shrink-0 ms-2">
                  {progression.progressPercent}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.max(6, progression.progressPercent)}%`,
                    background: `linear-gradient(90deg, ${progression.animal.primaryColor}, ${progression.animal.accentColor})`,
                  }}
                />
              </div>
              <p className="text-[10px] text-slate-300">
                {localizedNextStage
                  ? tr(
                      `Encore ${progression.xpToNextStage.toLocaleString(locale)} XP pour atteindre : ${localizedNextStage.label}`,
                      `${progression.xpToNextStage.toLocaleString(locale)} XP left to reach: ${localizedNextStage.label}`,
                      `يتبقى ${progression.xpToNextStage.toLocaleString(locale)} XP للوصول إلى: ${localizedNextStage.label}`
                    )
                  : tr(
                      'Croissance maximale atteinte : votre Totem rayonne à travers tout le Gabon.',
                      'Maximum growth reached: your Totem shines across all Gabon parks.',
                      'اكتمل النمو الأقصى: طوطمك يسطع في جميع محميات الغابون.'
                    )}
              </p>
            </div>

            {/* 4 Living Totem Attributes */}
            <div className="grid grid-cols-2 gap-2">
              {attributeRows.map((attr) => {
                const Icon = attr.icon;
                return (
                  <div
                    key={attr.id}
                    className="rounded-xl bg-black/25 border border-white/10 px-2.5 py-2 space-y-1"
                  >
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-300 flex items-center gap-1 truncate">
                        <Icon className="w-3 h-3 shrink-0" style={{ color: attr.color }} />
                        <span className="truncate">{attr.label}</span>
                      </span>
                      <strong className="font-mono text-white tabular-nums">{attr.value}/100</strong>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(4, attr.value)}%`,
                          backgroundColor: attr.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* XP Source Breakdown + Quick Share Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px]">
          <div className="rounded-xl bg-white/5 border border-white/10 px-2.5 py-1.5">
            <span className="text-slate-400 flex items-center gap-1">
              <Leaf className="w-3 h-3 text-emerald-400" />
              {tr('Éco-défis', 'Eco', 'البيئة')}
            </span>
            <strong className="text-white font-mono tabular-nums block mt-0.5">
              +{progression.breakdown.ecoPointsXp + progression.breakdown.challengesXp} XP
            </strong>
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 px-2.5 py-1.5">
            <span className="text-slate-400 flex items-center gap-1">
              <Mountain className="w-3 h-3 text-amber-400" />
              {tr('Km & Dénivelé', 'Trails', 'المسارات')}
            </span>
            <strong className="text-white font-mono tabular-nums block mt-0.5">
              +{progression.breakdown.distanceAscentXp} XP
            </strong>
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 px-2.5 py-1.5">
            <span className="text-slate-400 flex items-center gap-1">
              <Compass className="w-3 h-3 text-sky-400" />
              {tr('Sorties & Logs', 'Field', 'الميدان')}
            </span>
            <strong className="text-white font-mono tabular-nums block mt-0.5">
              +{progression.breakdown.expeditionsXp + progression.breakdown.communityLogsXp} XP
            </strong>
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 px-2.5 py-1.5">
            <span className="text-slate-400 flex items-center gap-1">
              <Footprints className="w-3 h-3 text-rose-400" />
              Google Fit
            </span>
            <strong className="text-white font-mono tabular-nums block mt-0.5">
              +{progression.breakdown.googleFitXp} XP
            </strong>
          </div>
        </div>

        {/* Quick Share Totem on Facebook / TikTok */}
        <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-slate-300 flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-amber-400" />
            <span>
              {tr('Partager l’évolution de mon Totem :', 'Share my Totem growth:', 'مشاركة تطور الطوطم:')}
            </span>
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <a
              href={facebookShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold flex items-center gap-1.5 transition"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Facebook</span>
            </a>

            <button
              type="button"
              onClick={() => void handleCopyTotemForTikTok()}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-white text-[11px] font-bold flex items-center gap-1.5 transition"
            >
              {copiedTotemText ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>{copiedTotemText ? tr('Copié pour TikTok', 'Copied for TikTok', 'تم النسخ لتيك توك') : 'TikTok'}</span>
            </button>

            <a
              href={user.socialLinks?.tiktokProfileUrl || 'https://www.tiktok.com/upload'}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold flex items-center gap-1.5 transition"
            >
              <Share2 className="w-3 h-3" />
              <span>{tr('Ouvrir TikTok', 'Open TikTok', 'فتح تيك توك')}</span>
            </a>
          </div>
        </div>
      </div>

      {/* Interactive 5-Stage Evolution Timeline (Reference Image 5) */}
      <TotemStageTimeline
        animalId={progression.animal.id}
        currentEarnedStage={progression.stageInfo.stage}
        activePreviewStage={activeStageNum}
        onSelectStage={(stageNum) =>
          setPreviewStage(stageNum === progression.stageInfo.stage ? null : stageNum)
        }
      />

      {/* Actionable Growth Missions: Comment faire grandir mon Totem */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>
              {tr(
                'Comment faire grandir mon Totem :',
                'How to grow my Totem:',
                'كيف تجعل طوطمك ينمو:'
              )}
            </span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {missions.map((mission) => {
            const title =
              lang === 'en' ? mission.titleEn : lang === 'ar' ? mission.titleAr : mission.titleFr;
            const progressText =
              lang === 'en'
                ? mission.progressTextEn
                : lang === 'ar'
                ? mission.progressTextAr
                : mission.progressTextFr;
            const hasDone = mission.completedCount > 0;
            return (
              <button
                key={mission.id}
                type="button"
                onClick={() => onMissionAction?.(mission.actionType)}
                className="min-h-[54px] p-3 rounded-2xl glass-surface border border-white/55 dark:border-white/12 hover:border-amber-500/50 text-start flex items-center justify-between gap-2.5 transition active:scale-[0.98]"
              >
                <div className="min-w-0 flex-1">
                  <strong className="text-xs font-bold text-slate-900 dark:text-white block truncate">
                    {title}
                  </strong>
                  <span className="text-[10px] text-slate-600 dark:text-slate-400 block truncate mt-0.5">
                    {progressText} ·{' '}
                    <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
                      {mission.rewardLabel}
                    </span>
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {hasDone && (
                    <span className="w-5 h-5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                  <ChevronRight className="w-4 h-4 text-slate-400 rtl:rotate-180" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Carved Wood Display Cabinet: 6 Sculpted Medallions (Reference Image 3) */}
      <div className="space-y-2.5">
        <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
          {tr(
            'Collection Totem-Objet · Choisir votre animal sculpté du Gabon :',
            'Sculpted Medallion Collection · Choose your Gabon Totem:',
            'مجموعة الطوطم المنحوت · اختر حيوان الطوطم الخاص بك في الغابون:'
          )}
        </span>
        <div className="rounded-3xl bg-gradient-to-b from-[#5b381e] via-[#452814] to-[#2e1a0c] border border-amber-700/45 p-3 sm:p-4 shadow-inner">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {TOTEM_ANIMALS_CATALOG.map((rawAnimal) => {
              const animal = localizeTotemAnimal(rawAnimal, lang);
              const isSelected = progression.animal.id === rawAnimal.id;
              return (
                <button
                  key={rawAnimal.id}
                  type="button"
                  disabled={isSaving}
                  aria-pressed={isSelected}
                  onClick={() => void onSelectTotem(rawAnimal.id)}
                  className={`min-h-[124px] p-3 rounded-2xl border text-center flex flex-col items-center justify-center gap-2 transition active:scale-[0.98] ${
                    isSelected
                      ? 'bg-amber-500/20 border-amber-400 ring-2 ring-amber-400/50 shadow-lg'
                      : 'bg-black/25 border-white/10 hover:border-amber-400/45 hover:bg-black/35'
                  }`}
                >
                  <TotemMedallion3D
                    animalId={rawAnimal.id}
                    stage={isSelected ? activeStageNum : progression.stageInfo.stage}
                    size="sm"
                    selected={isSelected}
                    dormant={isSelected && isDormant}
                  />
                  <div className="min-w-0 w-full space-y-0.5">
                    <strong className="text-[11px] font-serif-display font-bold uppercase tracking-wide text-amber-100 block truncate">
                      {animal.name}
                    </strong>
                    <span className="text-[9px] text-amber-200/80 block truncate">
                      {animal.material}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
