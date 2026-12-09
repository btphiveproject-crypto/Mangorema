/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  MapPin,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import type { AccountType, TotemAnimalId } from '../types';
import {
  TOTEM_GROWTH_STAGES,
  localizeTotemAnimal,
  localizeTotemStage,
  resolveTotemAnimal,
} from '../data/totemAnimals';
import { getAccountTypeShortLabel } from '../data/accountTypes';
import { TotemMedallion3D } from './TotemMedallion3D';
import { sanitizeImageUrl } from '../utils/urlSecurity';
import { useLanguage } from '../contexts/LanguageContext';
import type { ChatRecipientTarget } from './PrivateChatSection';

export interface ExplorerDetailTarget {
  uid: string;
  displayName: string;
  accountType?: AccountType;
  roleLabel?: string;
  city?: string;
  favoritePark?: string;
  bio?: string;
  avatarUrl?: string;
  totemAnimal?: TotemAnimalId;
  totemNickname?: string;
  totemStage?: 1 | 2 | 3 | 4 | 5;
  ecoPoints?: number;
  contributionsCount?: number;
  isVerified?: boolean;
}

interface ExplorerProfileModalProps {
  member: ExplorerDetailTarget | null;
  isSelf?: boolean;
  isFollowing?: boolean;
  onClose: () => void;
  onToggleFollow?: (uid: string) => void;
  onSendMessage?: (target: ChatRecipientTarget) => void;
  onOpenOwnTotemSettings?: () => void;
}

export const ExplorerProfileModal: React.FC<ExplorerProfileModalProps> = ({
  member,
  isSelf = false,
  isFollowing = false,
  onClose,
  onToggleFollow,
  onSendMessage,
  onOpenOwnTotemSettings,
}) => {
  const { lang, locale, tr } = useLanguage();
  const [brokenAvatar, setBrokenAvatar] = useState(false);

  useEffect(() => {
    setBrokenAvatar(false);
  }, [member?.uid, member?.avatarUrl]);

  useEffect(() => {
    if (!member) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [member, onClose]);

  if (!member) return null;

  const safeAvatar = !brokenAvatar ? sanitizeImageUrl(member.avatarUrl) : '';
  const initials = (member.displayName || 'EX').trim().slice(0, 2).toUpperCase();
  const resolvedRole =
    member.roleLabel ||
    getAccountTypeShortLabel(member.accountType || 'PARTICULIER', lang);

  const stageNum: 1 | 2 | 3 | 4 | 5 =
    member.totemStage && member.totemStage >= 1 && member.totemStage <= 5
      ? member.totemStage
      : 1;
  const totemDef = member.totemAnimal ? resolveTotemAnimal(member.totemAnimal) : null;
  const localizedTotem = totemDef ? localizeTotemAnimal(totemDef, lang) : null;
  const rawStage =
    TOTEM_GROWTH_STAGES.find((s) => s.stage === stageNum) || TOTEM_GROWTH_STAGES[0];
  const localizedStage = localizeTotemStage(rawStage, lang);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${tr('Fiche explorateur', 'Explorer profile', 'ملف المستكشف')} · ${member.displayName}`}
      className="fixed inset-0 z-[130] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-white dark:bg-[#101613] border-t sm:border border-stone-200 dark:border-white/15 rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile bottom-sheet grab handle */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Header */}
        <div className="px-5 pt-3 sm:pt-5 pb-4 border-b border-stone-200/80 dark:border-white/10 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            {safeAvatar ? (
              <img
                src={safeAvatar}
                alt={member.displayName}
                referrerPolicy="no-referrer"
                onError={() => setBrokenAvatar(true)}
                className="w-16 h-16 rounded-full object-cover border-2 border-amber-500/65 shadow-sm shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 font-extrabold text-lg flex items-center justify-center border-2 border-amber-500/50 shrink-0">
                {initials}
              </div>
            )}

            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-1.5">
                <h3 className="font-serif-display font-bold text-lg text-slate-900 dark:text-white truncate">
                  {member.displayName}
                </h3>
                {member.isVerified && (
                  <ShieldCheck
                    className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"
                    aria-label={tr('Identité vérifiée', 'Verified identity', 'هوية موثقة')}
                  />
                )}
              </div>
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 truncate">
                {resolvedRole}
                {member.city ? ` · ${member.city}` : ''}
              </p>
              {member.favoritePark && (
                <p className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1 truncate">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{member.favoritePark}</span>
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={tr('Fermer', 'Close', 'إغلاق')}
            className="min-w-[44px] min-h-[44px] rounded-2xl glass-surface text-slate-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-white/10 flex items-center justify-center shrink-0 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {member.bio ? (
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
              {member.bio}
            </p>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400 italic">
              {tr(
                'Explorateur actif au cœur des parcs nationaux du Gabon.',
                'Active explorer across Gabon national parks.',
                'مستكشف نشط في المنتزهات الوطنية بالغابون.'
              )}
            </p>
          )}

          {/* Clean tabular metrics strip */}
          <div className="grid grid-cols-3 gap-2.5 rounded-2xl bg-stone-100/85 dark:bg-white/[0.04] border border-stone-200/80 dark:border-white/10 p-3 text-center tabular-nums">
            <div>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                {tr('Éco-points', 'Eco-points', 'النقاط البيئية')}
              </span>
              <strong className="font-mono text-sm font-extrabold text-emerald-700 dark:text-emerald-400">
                {(member.ecoPoints ?? 0).toLocaleString(locale)}
              </strong>
            </div>
            <div>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                {tr('Photos terrain', 'Field photos', 'صور الميدان')}
              </span>
              <strong className="font-mono text-sm font-extrabold text-slate-900 dark:text-white">
                {(member.contributionsCount ?? 0).toLocaleString(locale)}
              </strong>
            </div>
            <div>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                {tr('Stade Totem', 'Totem stage', 'مستوى الطوطم')}
              </span>
              <strong className="font-mono text-sm font-extrabold text-amber-700 dark:text-amber-400">
                {totemDef ? `${stageNum}/5` : '—'}
              </strong>
            </div>
          </div>

          {/* Sculpted Animal Totem Card */}
          {totemDef && localizedTotem ? (
            <div
              className={`rounded-3xl bg-gradient-to-br ${totemDef.bgGradient} border border-amber-500/35 p-4 text-white space-y-3`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>{tr('Animal Totem Sculpté', 'Sculpted Spirit Totem', 'حيوان الطوطم المنحوت')}</span>
                </span>
                <span className="font-mono font-bold text-emerald-300 tabular-nums">
                  {tr('Niv.', 'Lv.', 'م')} {stageNum}/5
                </span>
              </div>

              <div className="flex items-center gap-3.5">
                <TotemMedallion3D
                  animalId={totemDef.id}
                  stage={stageNum}
                  size="md"
                  selected
                  className="shrink-0"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <h4 className="font-serif-display font-bold text-base text-white truncate">
                    {member.totemNickname?.trim()
                      ? `${member.totemNickname.trim()} · ${localizedTotem.name}`
                      : localizedTotem.name}
                  </h4>
                  <p className="text-xs font-semibold text-emerald-300 truncate">
                    {localizedStage.label}
                  </p>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    {localizedStage.evolutionTrait}
                  </p>
                </div>
              </div>

              <div className="pt-2.5 border-t border-white/10 space-y-1 text-[11px] text-slate-300">
                <p>
                  <strong className="text-amber-200">{tr('Matériau :', 'Material:', 'المادة:')}</strong>{' '}
                  {localizedTotem.material}
                </p>
                <p>
                  <strong className="text-emerald-200">{tr('Habitat :', 'Habitat:', 'الموطن:')}</strong>{' '}
                  {localizedTotem.habitat}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-stone-100/80 dark:bg-white/[0.04] border border-dashed border-stone-300 dark:border-white/15 p-4 text-center text-xs text-slate-500 dark:text-slate-400">
              {tr(
                'Ce membre n’a pas encore synchronisé son Animal Totem public.',
                'This member has not synced their public Spirit Totem yet.',
                'لم يزامن هذا العضو حيوان الطوطم العام بعد.'
              )}
            </div>
          )}
        </div>

        {/* Bottom Ergonomic Action Bar */}
        <div className="p-4 border-t border-stone-200/80 dark:border-white/10 bg-stone-50/90 dark:bg-slate-950/75 flex items-center gap-2.5 shrink-0">
          {isSelf ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenOwnTotemSettings?.();
              }}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition"
            >
              <Sparkles className="w-4 h-4" />
              <span>{tr('Personnaliser mon Totem 3D', 'Customize my 3D Totem', 'تخصيص الطوطم 3D')}</span>
            </button>
          ) : (
            <>
              {onToggleFollow && (
                <button
                  type="button"
                  onClick={() => onToggleFollow(member.uid)}
                  className={`min-h-[48px] px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 flex-1 transition active:scale-[0.98] ${
                    isFollowing
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40'
                      : 'glass-surface border border-stone-300 dark:border-white/15 text-slate-800 dark:text-slate-100 hover:bg-white dark:hover:bg-white/10'
                  }`}
                >
                  {isFollowing ? <UserCheck className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                  <span>
                    {isFollowing
                      ? tr('Suivi(e)', 'Following', 'متابَع')
                      : tr('Suivre', 'Follow', 'متابعة')}
                  </span>
                </button>
              )}

              {onSendMessage && (
                <button
                  type="button"
                  onClick={() => {
                    const target: ChatRecipientTarget = {
                      uid: member.uid,
                      displayName: member.displayName,
                      avatarUrl: safeAvatar || undefined,
                      subtitle: resolvedRole,
                      accountType: member.accountType,
                    };
                    onClose();
                    onSendMessage(target);
                  }}
                  className="min-h-[48px] px-4 py-2.5 rounded-2xl copper-gradient text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 flex-1 shadow-sm active:scale-[0.98] transition"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>{tr('Message privé', 'Private message', 'رسالة خاصة')}</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
