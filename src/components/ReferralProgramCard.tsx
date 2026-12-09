/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Gift,
  Loader2,
  Share2,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { ReferralClaimRecord, UserProfile } from '../types';
import {
  REFERRAL_INVITEE_BONUS,
  REFERRAL_SPONSOR_BONUS,
  buildExplorerReferralCode,
  normalizeReferralCodeInput,
} from '../data/activityPoints';
import { useLanguage } from '../contexts/LanguageContext';

interface ReferralProgramCardProps {
  uid?: string;
  user: UserProfile;
  myReferralClaim: ReferralClaimRecord | null;
  sponsorReferralClaims: ReferralClaimRecord[];
  onClaimReferralCode?: (code: string) => Promise<void>;
}

export const ReferralProgramCard: React.FC<ReferralProgramCardProps> = ({
  uid,
  user,
  myReferralClaim,
  sponsorReferralClaims,
  onClaimReferralCode,
}) => {
  const { tr } = useLanguage();
  const [codeInput, setCodeInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackOk, setFeedbackOk] = useState<string | null>(null);

  const personalCode =
    user.referralCode || buildExplorerReferralCode(uid || 'MANG241', user.name);

  const rewardedCount = sponsorReferralClaims.filter((c) => c.status === 'REWARDED').length;
  const pendingCount = sponsorReferralClaims.filter((c) => c.status === 'PENDING_FIRST_OUTING').length;
  const earnedReferralPts = rewardedCount * REFERRAL_SPONSOR_BONUS;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(personalCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setFeedbackOk(`Code : ${personalCode}`);
    }
  };

  const handleShareInvite = async () => {
    const shareText = tr(
      `Rejoins-moi sur MANGOREMA Gabon avec mon code ${personalCode} et gagne +${REFERRAL_INVITEE_BONUS} pts dès ta première sortie !`,
      `Join me on MANGOREMA Gabon with code ${personalCode} and get +${REFERRAL_INVITEE_BONUS} pts on your first confirmed outing!`,
      `انضم إلي على MANGOREMA باستخدام الرمز ${personalCode} واحصل على +${REFERRAL_INVITEE_BONUS} نقطة!`
    );
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Invitation MANGOREMA',
          text: shareText,
        });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setFeedbackOk(shareText);
    }
  };

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onClaimReferralCode) return;
    const clean = normalizeReferralCodeInput(codeInput);
    if (clean.length < 5) {
      setFeedbackError(tr('Code parrain invalide.', 'Invalid referral code.', 'رمز الإحالة غير صالح.'));
      return;
    }
    setFeedbackError(null);
    setFeedbackOk(null);
    setSubmitting(true);
    try {
      await onClaimReferralCode(clean);
      setCodeInput('');
      setFeedbackOk(
        tr(
          `Code ${clean} enregistré ! +${REFERRAL_INVITEE_BONUS} pts offerts dès votre 1ère sortie confirmée.`,
          `Code ${clean} saved! +${REFERRAL_INVITEE_BONUS} pts unlocked on your 1st confirmed outing.`,
          `تم تسجيل الرمز ${clean}!`
        )
      );
    } catch (err) {
      setFeedbackError(
        err instanceof Error ? err.message : tr('Impossible de valider ce code.', 'Could not claim code.', 'تعذر تفعيل الرمز.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="profile-referral-program"
      className="glass-card border border-amber-500/35 rounded-3xl p-4 sm:p-5 space-y-3.5 text-xs"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1">
            <UserPlus className="w-3.5 h-3.5" />
            <span>
              {tr('Parrainage d’explorateurs', 'Explorer Referral Program', 'برنامج إحالة المستكشفين')}
            </span>
          </span>
          <h3 className="font-serif-display text-sm sm:text-base font-bold text-slate-900 dark:text-white mt-0.5">
            {tr(
              `Invitez vos amis : +${REFERRAL_SPONSOR_BONUS} pts pour chacun`,
              `Invite friends: +${REFERRAL_SPONSOR_BONUS} pts each`,
              `ادعُ أصدقاءك: +${REFERRAL_SPONSOR_BONUS} نقطة لكل منكما`
            )}
          </h3>
        </div>
        <span className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
          +{earnedReferralPts} pts
        </span>
      </div>

      {/* Personal Code Display */}
      <div className="p-3 rounded-2xl bg-stone-50 dark:bg-slate-950/70 border border-stone-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[10px] uppercase font-bold text-slate-500 block">
            {tr('Mon code d’invitation personnel', 'My personal invite code', 'رمز الدعوة الشخصي')}
          </span>
          <strong className="font-mono text-base font-black tracking-wider text-amber-700 dark:text-amber-400">
            {personalCode}
          </strong>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void handleCopyCode()}
            className="min-h-[40px] px-3 rounded-xl glass-surface border border-stone-200 dark:border-white/10 font-bold text-[11px] flex items-center gap-1.5"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? tr('Copié', 'Copied', 'تم النسخ') : tr('Copier', 'Copy', 'نسخ')}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleShareInvite()}
            className="min-h-[40px] px-3 rounded-xl copper-gradient text-slate-950 font-black text-[11px] flex items-center gap-1.5 shadow-sm"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{tr('Inviter', 'Invite', 'دعوة')}</span>
          </button>
        </div>
      </div>

      {/* Sponsor Stats */}
      <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
        <span className="flex items-center gap-1">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          {rewardedCount} {tr('filleul(s) validé(s)', 'rewarded referral(s)', 'إحالة مفعلة')}
        </span>
        {pendingCount > 0 && (
          <span className="flex items-center gap-1 text-amber-700 dark:text-amber-400">
            <Sparkles className="w-3.5 h-3.5" />
            {pendingCount} {tr('en attente de 1ère sortie', 'awaiting 1st outing', 'بانتظار أول رحلة')}
          </span>
        )}
      </div>

      {/* Invitee Redemption */}
      {myReferralClaim || user.referredByCode ? (
        <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Gift className="w-4 h-4 text-emerald-600 shrink-0" />
            <div className="min-w-0">
              <strong className="text-emerald-800 dark:text-emerald-300 block truncate">
                {tr('Parrainage actif :', 'Referred by:', 'مدعو بواسطة:')}{' '}
                {myReferralClaim?.sponsorName || user.referredByCode}
              </strong>
              <span className="text-[10px] text-slate-600 dark:text-slate-400">
                {myReferralClaim?.status === 'REWARDED'
                  ? tr(`+${myReferralClaim.rewardPoints} pts crédités !`, `+${myReferralClaim.rewardPoints} pts credited!`, 'تمت إضافة النقاط!')
                  : tr('Bonus débloqué automatiquement dès votre 1ère sortie confirmée.', 'Bonus unlocks automatically on your 1st confirmed outing.', 'تُفتح المكافأة عند تأكيد أول رحلة.')}
              </span>
            </div>
          </div>
        </div>
      ) : (
        onClaimReferralCode && (
          <form onSubmit={handleClaim} className="space-y-2 pt-1 border-t border-stone-200 dark:border-white/10">
            <label className="text-[10px] font-bold uppercase text-slate-500 block">
              {tr('Vous avez été invité par un explorateur ?', 'Have a friend’s referral code?', 'هل لديك رمز دعوة؟')}
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                maxLength={24}
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                placeholder="MANG-XXXX-YYYY"
                className="flex-1 min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-slate-950 border border-stone-200 dark:border-white/10 font-mono text-xs uppercase"
              />
              <button
                type="submit"
                disabled={submitting || codeInput.trim().length < 5}
                className="min-h-[40px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 disabled:opacity-50 shrink-0"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{tr('Valider', 'Apply', 'تفعيل')}</span>
              </button>
            </div>
            {feedbackError && <p className="text-[11px] text-red-600 dark:text-red-400">{feedbackError}</p>}
            {feedbackOk && <p className="text-[11px] text-emerald-700 dark:text-emerald-400">{feedbackOk}</p>}
          </form>
        )
      )}
    </section>
  );
};
