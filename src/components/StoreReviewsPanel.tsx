/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { CheckCircle2, Cloud, Loader2, LogIn, MessageSquare, Send, Star, Trash2 } from 'lucide-react';
import type { StoreReview } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { sanitizeImageUrl } from '../utils/urlSecurity';

interface StoreReviewsPanelProps {
  targetId: string;
  targetKind: 'STORE' | 'RENTAL';
  targetName: string;
  reviews: StoreReview[];
  authUser?: {
    uid: string;
    email?: string | null;
    displayName: string | null;
    photoURL: string | null;
  } | null;
  onSignInGoogle?: () => void;
  onAddStoreReview?: (payload: {
    targetId: string;
    targetKind: 'STORE' | 'RENTAL';
    targetName: string;
    rating: number;
    comment: string;
  }) => Promise<void>;
  onDeleteStoreReview?: (reviewId: string) => Promise<void>;
  compact?: boolean;
}

export const StoreReviewsPanel: React.FC<StoreReviewsPanelProps> = ({
  targetId,
  targetKind,
  targetName,
  reviews,
  authUser,
  onSignInGoogle,
  onAddStoreReview,
  onDeleteStoreReview,
  compact = false,
}) => {
  const { tr } = useLanguage();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const targetReviews = useMemo(
    () =>
      reviews.filter(
        (r) => r.targetId === targetId && r.targetKind === targetKind
      ),
    [reviews, targetId, targetKind]
  );

  const avgRating = useMemo(() => {
    if (targetReviews.length === 0) return 0;
    const sum = targetReviews.reduce((acc, r) => acc + r.rating, 0);
    return Math.round((sum / targetReviews.length) * 10) / 10;
  }, [targetReviews]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddStoreReview) return;
    const trimmed = comment.trim();
    if (trimmed.length < 3) {
      setFeedback({
        ok: false,
        msg: tr(
          'Écrivez au moins 3 caractères.',
          'Write at least 3 characters.',
          'اكتب 3 أحرف على الأقل.'
        ),
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      await onAddStoreReview({
        targetId,
        targetKind,
        targetName,
        rating,
        comment: trimmed,
      });
      setComment('');
      setRating(5);
      setFeedback({
        ok: true,
        msg: tr(
          'Avis client publié.',
          'Customer review published.',
          'تم نشر تقييمك.'
        ),
      });
    } catch (err: unknown) {
      setFeedback({
        ok: false,
        msg:
          err instanceof Error
            ? err.message
            : tr('Impossible de publier cet avis.', 'Failed to publish review.', 'تعذر نشر التقييم.'),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (reviewId: string) => {
    if (!onDeleteStoreReview) return;
    setDeletingId(reviewId);
    try {
      await onDeleteStoreReview(reviewId);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div
      className={`rounded-2xl border border-stone-200/85 dark:border-white/12 bg-stone-50/80 dark:bg-slate-950/75 ${
        compact ? 'p-3 space-y-2.5' : 'p-4 space-y-3'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <MessageSquare className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
            {tr('Avis clients vérifiés', 'Verified Customer Reviews', 'تقييمات العملاء الموثقة')} · {targetName}
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-mono font-bold tabular-nums shrink-0">
          <Star className="w-3.5 h-3.5 text-amber-500 fill-current" />
          <span className="text-slate-900 dark:text-white">
            {targetReviews.length > 0 ? avgRating.toFixed(1) : '—'}
          </span>
          <span className="text-[11px] font-sans font-normal text-slate-500 dark:text-slate-400">
            ({targetReviews.length})
          </span>
        </div>
      </div>

      {targetReviews.length === 0 ? (
        <p className="text-[11px] text-slate-600 dark:text-slate-400">
          {tr(
            'Aucun avis client pour le moment. Partagez votre expérience sur la qualité du matériel et l’accueil.',
            'No customer reviews yet. Share your experience about gear quality and service.',
            'لا توجد تقييمات بعد. شارك رأيك حول جودة المعدات والخدمة.'
          )}
        </p>
      ) : (
        <div className="space-y-2 max-h-48 overflow-y-auto no-scrollbar pe-0.5">
          {targetReviews.map((rev) => {
            const isOwn = Boolean(authUser && authUser.uid === rev.userId);
            const safeAvatar = sanitizeImageUrl(rev.authorAvatar);
            return (
              <div
                key={rev.id}
                className="rounded-xl bg-white dark:bg-slate-900/90 border border-stone-200 dark:border-white/10 p-2.5 space-y-1"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {safeAvatar ? (
                      <img
                        src={safeAvatar}
                        alt={rev.authorName}
                        referrerPolicy="no-referrer"
                        className="w-6 h-6 rounded-full object-cover border border-amber-500/40 shrink-0"
                      />
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-300 flex items-center justify-center text-[10px] font-bold shrink-0">
                        {rev.authorName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <strong className="text-[11px] text-slate-900 dark:text-white truncate">
                          {rev.authorName}
                        </strong>
                        {rev.isSynced && (
                          <span className="text-[9px] text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-0.5 shrink-0">
                            <Cloud className="w-2.5 h-2.5" />
                            <span>{tr('Vérifié', 'Synced', 'موثق')}</span>
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-500 block">{rev.createdAtLabel}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((starVal) => (
                        <Star
                          key={starVal}
                          className={`w-3 h-3 ${
                            starVal <= rev.rating
                              ? 'text-amber-500 fill-current'
                              : 'text-slate-300 dark:text-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                    {isOwn && onDeleteStoreReview && (
                      <button
                        type="button"
                        onClick={() => void handleDelete(rev.id)}
                        disabled={deletingId === rev.id}
                        aria-label={tr('Supprimer', 'Delete', 'حذف')}
                        className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition"
                      >
                        {deletingId === rev.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Trash2 className="w-3 h-3" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-[11px] text-slate-700 dark:text-slate-200 leading-snug">
                  {rev.comment}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {onAddStoreReview && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl bg-white dark:bg-slate-900 border border-amber-500/30 p-2.5 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-900 dark:text-white">
              {tr('Laisser une note', 'Leave a rating', 'أضف تقييمك')}
            </span>
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((starVal) => (
                <button
                  key={starVal}
                  type="button"
                  onClick={() => setRating(starVal)}
                  aria-label={`${starVal}/5`}
                  className="p-0.5 transition active:scale-90"
                >
                  <Star
                    className={`w-4 h-4 ${
                      starVal <= rating
                        ? 'text-amber-500 fill-current'
                        : 'text-slate-300 dark:text-slate-600'
                    }`}
                  />
                </button>
              ))}
              <span className="text-[11px] font-mono font-bold text-amber-700 dark:text-amber-400 ms-1 tabular-nums">
                {rating}/5
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              maxLength={400}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={tr(
                'État du matériel, délais de remise, accueil boutique...',
                'Gear condition, handover time, store welcome...',
                'حالة المعدات، وقت التسليم، استقبال المتجر...'
              )}
              className="flex-1 min-h-[38px] bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500"
            />
            {authUser ? (
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[38px] px-3.5 py-1.5 copper-gradient text-slate-950 font-black rounded-xl text-xs flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>{tr('Publier', 'Post', 'نشر')}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignInGoogle}
                className="min-h-[38px] px-3 py-1.5 copper-gradient text-slate-950 font-black rounded-xl text-[11px] flex items-center justify-center gap-1.5 shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{tr('Google', 'Google', 'غوغل')}</span>
              </button>
            )}
          </div>

          {feedback && (
            <div
              className={`rounded-lg px-2.5 py-1.5 text-[11px] flex items-center gap-1.5 ${
                feedback.ok
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-500/35 text-emerald-800 dark:text-emerald-300'
                  : 'bg-red-50 dark:bg-red-950/60 border border-red-500/35 text-red-800 dark:text-red-300'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{feedback.msg}</span>
            </div>
          )}
        </form>
      )}
    </div>
  );
};
