/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowRight,
  Award,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import type { CommunityActivityType, UserProfile } from '../types';
import {
  buildTotemLevelUpShareText,
  localizeTotemAnimal,
  localizeTotemStage,
  type TotemProgressionResult,
} from '../data/totemAnimals';
import { TotemMedallion3D } from './TotemMedallion3D';
import { TotemAvatar3DCanvas } from './TotemAvatar3DCanvas';
import { useLanguage } from '../contexts/LanguageContext';

interface TotemLevelUpModalProps {
  isOpen: boolean;
  previousStage: 1 | 2 | 3 | 4 | 5;
  progression: TotemProgressionResult;
  user: UserProfile;
  onClose: () => void;
  onShareToSocialFeed?: (payload: {
    parkName: string;
    activityType: CommunityActivityType;
    title: string;
    description: string;
  }) => Promise<void>;
}

export const TotemLevelUpModal: React.FC<TotemLevelUpModalProps> = ({
  isOpen,
  previousStage,
  progression,
  user,
  onClose,
  onShareToSocialFeed,
}) => {
  const { lang, locale, tr } = useLanguage();
  const [isPostingFeed, setIsPostingFeed] = useState(false);
  const [postedToFeed, setPostedToFeed] = useState(false);
  const [copiedTikTok, setCopiedTikTok] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setPostedToFeed(false);
    setCopiedTikTok(false);
    setShareError(null);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reducedMotion) {
      try {
        confetti({
          particleCount: 70,
          spread: 70,
          origin: { y: 0.55 },
          colors: ['#f59e0b', '#10b981', '#fde047', '#38bdf8'],
        });
      } catch {
        // Ignore confetti errors in headless browsers
      }
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, progression.stageInfo.stage]);

  if (!isOpen) return null;

  const localizedAnimal = localizeTotemAnimal(progression.animal, lang);
  const localizedStage = localizeTotemStage(progression.stageInfo, lang);
  const displayName = user.totemNickname?.trim()
    ? `${user.totemNickname.trim()} · ${localizedAnimal.name}`
    : localizedAnimal.name;

  const shareText = buildTotemLevelUpShareText({
    animal: progression.animal,
    stageInfo: progression.stageInfo,
    totemNickname: user.totemNickname,
    xp: progression.xp,
    totalKm: user.totalKm,
    autoHashtags: user.socialLinks?.autoHashtags,
    lang,
  });

  const originUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://mangorema.ga';
  const facebookShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    originUrl
  )}&quote=${encodeURIComponent(shareText)}`;

  const handlePublishToSocialFeed = async () => {
    if (!onShareToSocialFeed || isPostingFeed || postedToFeed) return;
    setShareError(null);
    setIsPostingFeed(true);
    try {
      const feedTitle = tr(
        `Évolution Totem : ${displayName} passe Stade ${progression.stageInfo.stage}/5 !`,
        `Totem Evolution: ${displayName} reached Stage ${progression.stageInfo.stage}/5!`,
        `تطور الطوطم: ${displayName} وصل إلى المستوى ${progression.stageInfo.stage}/5!`
      );
      await onShareToSocialFeed({
        parkName: user.favoritePark || 'Parc National de la Mondah',
        activityType: 'ECO_ACTION',
        title: feedTitle.slice(0, 120),
        description: shareText.slice(0, 600),
      });
      setPostedToFeed(true);
    } catch (err) {
      setShareError(
        err instanceof Error
          ? err.message
          : tr(
              'Impossible de publier sur le fil social.',
              'Unable to publish to the social feed.',
              'تعذر النشر في موجز المجتمع.'
            )
      );
    } finally {
      setIsPostingFeed(false);
    }
  };

  const handleCopyForTikTok = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedTikTok(true);
      setTimeout(() => setCopiedTikTok(false), 3500);
    } catch {
      setShareError(
        tr(
          'Copie automatique bloquée par le navigateur.',
          'Clipboard copy blocked by your browser.',
          'تم حظر النسخ التلقائي بواسطة المتصفح.'
        )
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={tr(
        'Montée de niveau Animal Totem',
        'Totem Animal Level Up',
        'ترقية مستوى حيوان الطوطم'
      )}
      className="fixed inset-0 z-[140] bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className={`w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-gradient-to-br ${progression.animal.bgGradient} border-t sm:border border-amber-400/50 text-white shadow-2xl max-h-[94dvh] flex flex-col overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Banner */}
        <div className="px-5 pt-4 pb-3 border-b border-white/15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl copper-gradient text-slate-950 flex items-center justify-center shadow-md shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                {previousStage < progression.stageInfo.stage ? (
                  <>
                    <span>{tr('Évolution Débloquée', 'Evolution Unlocked', 'تم فتح تطور جديد')}</span>
                    <span className="font-mono tabular-nums inline-flex items-center gap-1">
                      Niv. {previousStage}
                      <ArrowRight className="w-3 h-3" />
                      {progression.stageInfo.stage}
                    </span>
                  </>
                ) : (
                  <span>
                    {tr('Rayonnement Totem', 'Totem Milestone', 'إنجاز الطوطم')} · Niv.{' '}
                    {progression.stageInfo.stage}/5
                  </span>
                )}
              </span>
              <h3 className="font-serif-display font-bold text-lg text-white truncate">
                {displayName}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={tr('Fermer', 'Close', 'إغلاق')}
            className="min-w-[44px] min-h-[44px] rounded-2xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Celebration Content */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Interactive 3D Level-Up Stage Showcase */}
          <div className="relative rounded-3xl overflow-hidden border border-amber-400/35 bg-black/35">
            <TotemAvatar3DCanvas
              animalId={progression.animal.id}
              stage={progression.stageInfo.stage}
              accentColor={progression.animal.accentColor}
              materialLabel={localizedAnimal.material}
              vitalityPercent={progression.vitality.vitalityPercent}
              initialMode="levelup"
              levelUpSignal={progression.stageInfo.stage}
            />
            <div className="absolute top-3 start-3 flex items-center gap-2 pointer-events-none">
              <TotemMedallion3D
                animalId={progression.animal.id}
                stage={progression.stageInfo.stage}
                size="xs"
                selected
                className="!w-11 !h-11"
              />
            </div>
          </div>

          {/* Unlocked Stage & Perk */}
          <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-emerald-300 flex items-center gap-1.5">
                <Award className="w-4 h-4 shrink-0" />
                {localizedStage.label}
              </span>
              <span className="font-mono text-xs font-bold text-amber-300 tabular-nums">
                {progression.xp.toLocaleString(locale)} XP
              </span>
            </div>
            <p className="text-xs text-slate-100 leading-relaxed">
              {localizedStage.evolutionTrait}
            </p>
            <p className="text-[11px] text-amber-200 font-semibold">
              {tr('Atout débloqué :', 'Unlocked perk:', 'الميزة المفتوحة:')} {localizedStage.perk}
            </p>
          </div>

          {shareError && (
            <p className="text-xs text-rose-200 bg-rose-500/20 border border-rose-400/35 rounded-xl px-3 py-2">
              {shareError}
            </p>
          )}

          {/* Quick Share Actions */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-amber-200">
              {tr(
                'Partager cette évolution en 1 clic :',
                'Share this evolution in one tap:',
                'شارك هذا التطور بنقرة واحدة:'
              )}
            </p>

            {onShareToSocialFeed && (
              <button
                type="button"
                disabled={isPostingFeed || postedToFeed}
                onClick={() => void handlePublishToSocialFeed()}
                className={`w-full min-h-[48px] px-4 py-2.5 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition active:scale-[0.98] ${
                  postedToFeed
                    ? 'bg-emerald-500 text-slate-950'
                    : 'copper-gradient text-slate-950 hover:brightness-105'
                }`}
              >
                {isPostingFeed ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : postedToFeed ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>
                  {postedToFeed
                    ? tr(
                        'Publié sur le fil Social MANGOREMA !',
                        'Published to MANGOREMA Social Feed!',
                        'تم النشر في موجز مانغوريما!'
                      )
                    : tr(
                        'Partager sur le fil Social MANGOREMA',
                        'Share to MANGOREMA Social Feed',
                        'مشاركة في موجز مانغوريما الاجتماعي'
                      )}
                </span>
              </button>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <a
                href={facebookShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-3 py-2 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                <span>Facebook</span>
              </a>

              <button
                type="button"
                onClick={() => void handleCopyForTikTok()}
                className="min-h-[44px] px-3 py-2 rounded-2xl bg-white text-slate-950 hover:bg-stone-100 font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition"
              >
                {copiedTikTok ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : (
                  <Copy className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>
                  {copiedTikTok
                    ? tr('Légende copiée !', 'Caption copied!', 'تم النسخ!')
                    : tr('Copier pour TikTok', 'Copy for TikTok', 'نسخ لتيك توك')}
                </span>
              </button>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-300 pt-0.5">
              {user.socialLinks?.facebookProfileUrl ? (
                <a
                  href={user.socialLinks.facebookProfileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-amber-300 truncate"
                >
                  FB · {user.socialLinks.facebookHandle || tr('Mon profil', 'My profile', 'ملفي')}
                </a>
              ) : (
                <span />
              )}
              <a
                href={user.socialLinks?.tiktokProfileUrl || 'https://www.tiktok.com/upload'}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-amber-300 truncate"
              >
                {user.socialLinks?.tiktokHandle
                  ? `TikTok · ${user.socialLinks.tiktokHandle} ↗`
                  : tr('Ouvrir TikTok Upload ↗', 'Open TikTok Upload ↗', 'فتح تيك توك ↗')}
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
