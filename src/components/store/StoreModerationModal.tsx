/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  Package,
  ShieldCheck,
  Store,
  Tent,
  X,
  XCircle,
} from 'lucide-react';
import { VendorListing } from '../../types';
import { sanitizeImageUrl } from '../../utils/urlSecurity';
import { useLanguage } from '../../contexts/LanguageContext';

interface StoreModerationModalProps {
  isOpen: boolean;
  onClose: () => void;
  listings: VendorListing[];
  onModerateListing: (
    listingId: string,
    decision: 'APPROVED' | 'REJECTED',
    reason?: string
  ) => Promise<void>;
}

type ModerationFilter = 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'ALL';

export const StoreModerationModal: React.FC<StoreModerationModalProps> = ({
  isOpen,
  onClose,
  listings,
  onModerateListing,
}) => {
  const { locale, t, tr } = useLanguage();
  const [filter, setFilter] = useState<ModerationFilter>('PENDING_REVIEW');
  const [rejectReasonById, setRejectReasonById] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [zoomedPhoto, setZoomedPhoto] = useState<{ title: string; url: string } | null>(null);

  const commerceListings = useMemo(
    () =>
      listings.filter(
        (l) => l.ownerRole === 'store' || l.listingKind === 'product' || l.listingKind === 'rental'
      ),
    [listings]
  );

  const counts = useMemo(() => {
    const pending = commerceListings.filter(
      (l) => !l.moderationStatus || l.moderationStatus === 'PENDING_REVIEW'
    ).length;
    const approved = commerceListings.filter((l) => l.moderationStatus === 'APPROVED').length;
    const rejected = commerceListings.filter((l) => l.moderationStatus === 'REJECTED').length;
    return { pending, approved, rejected, all: commerceListings.length };
  }, [commerceListings]);

  const filtered = useMemo(() => {
    return commerceListings.filter((l) => {
      const effective = l.moderationStatus || 'PENDING_REVIEW';
      if (filter === 'ALL') return true;
      return effective === filter;
    });
  }, [commerceListings, filter]);

  if (!isOpen) return null;

  const handleDecision = async (listingId: string, decision: 'APPROVED' | 'REJECTED') => {
    setErrorMsg(null);
    const reason = rejectReasonById[listingId]?.trim() || '';
    if (decision === 'REJECTED' && reason.length < 3) {
      setErrorMsg(
        tr(
          'Indiquez un motif de refus clair (minimum 3 caractères) avant de refuser.',
          'Please enter a clear rejection reason (minimum 3 characters) before declining.',
          'يرجى إدخال سبب رفض واضح (3 أحرف على الأقل) قبل الرفض.'
        )
      );
      return;
    }

    setBusyId(listingId);
    try {
      await onModerateListing(listingId, decision, reason || undefined);
      setRejectReasonById((prev) => {
        const next = { ...prev };
        delete next[listingId];
        return next;
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : tr(
              'Erreur lors de la modération du produit.',
              'Error while moderating this item.',
              'حدث خطأ أثناء مراجعة المنتج.'
            )
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-[#0e1411] text-slate-100 border border-white/15 rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-white/10 flex items-center justify-between gap-3 shrink-0 bg-[#121a16]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl copper-gradient text-slate-950 flex items-center justify-center shrink-0 shadow">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">
                {tr(
                  'Modération Commerces & Catalogue',
                  'Stores & Catalog Moderation',
                  'مراجعة المتاجر والكتالوج'
                )}
              </span>
              <h3 className="font-serif-display font-bold text-base sm:text-lg text-white truncate">
                {tr(
                  `Validation des produits & locations (${counts.pending} en attente)`,
                  `Products & rentals review (${counts.pending} pending)`,
                  `مراجعة المنتجات والتأجير (${counts.pending} قيد الانتظار)`
                )}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-slate-300 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Bar */}
        <div className="px-4 sm:px-6 py-3 border-b border-white/10 flex flex-wrap items-center gap-2 bg-slate-950/40 shrink-0">
          {(
            [
              {
                id: 'PENDING_REVIEW',
                label: tr(
                  `En attente (${counts.pending})`,
                  `Pending (${counts.pending})`,
                  `قيد الانتظار (${counts.pending})`
                ),
              },
              {
                id: 'APPROVED',
                label: tr(
                  `Validés (${counts.approved})`,
                  `Approved (${counts.approved})`,
                  `معتمد (${counts.approved})`
                ),
              },
              {
                id: 'REJECTED',
                label: tr(
                  `Refusés (${counts.rejected})`,
                  `Rejected (${counts.rejected})`,
                  `مرفوض (${counts.rejected})`
                ),
              },
              {
                id: 'ALL',
                label: tr(
                  `Tous (${counts.all})`,
                  `All (${counts.all})`,
                  `الكل (${counts.all})`
                ),
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                filter === tab.id
                  ? 'copper-gradient text-slate-950 border-amber-400 shadow'
                  : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/35 text-xs text-rose-200 font-semibold">
              {errorMsg}
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center text-xs text-slate-400">
              {tr(
                'Aucun article commerce dans cette file pour le moment.',
                'No store item in this moderation queue right now.',
                'لا توجد عناصر متاجر في قائمة المراجعة هذه حاليًا.'
              )}
            </div>
          ) : (
            filtered.map((item) => {
              const safeImg = sanitizeImageUrl(item.imageUrl);
              const effectiveStatus = item.moderationStatus || 'PENDING_REVIEW';
              const isBusy = busyId === item.id;
              const isRental = item.listingKind === 'rental';

              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-white/12 bg-slate-900/70 p-4 space-y-3.5"
                >
                  <div className="flex items-start gap-3.5">
                    {safeImg ? (
                      <button
                        type="button"
                        onClick={() => setZoomedPhoto({ title: item.title, url: safeImg })}
                        className="relative w-24 h-24 rounded-2xl overflow-hidden border border-white/15 bg-slate-950 shrink-0 group"
                        title={tr(
                          'Agrandir la photo produit',
                          'Enlarge product photo',
                          'تكبير صورة المنتج'
                        )}
                      >
                        <img
                          src={safeImg}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <Eye className="w-5 h-5 text-white" />
                        </span>
                      </button>
                    ) : (
                      <div className="w-24 h-24 rounded-2xl border border-dashed border-amber-500/40 bg-amber-500/10 flex flex-col items-center justify-center text-center p-2 shrink-0">
                        {isRental ? (
                          <Tent className="w-6 h-6 text-amber-400" />
                        ) : (
                          <Package className="w-6 h-6 text-amber-400" />
                        )}
                        <span className="text-[10px] text-amber-300 font-semibold mt-1">
                          {tr('Sans photo', 'No photo', 'بدون صورة')}
                        </span>
                      </div>
                    )}

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1">
                            <Store className="w-3 h-3 shrink-0" />
                            <span className="truncate">
                              {item.storeName || item.ownerName} ·{' '}
                              {isRental
                                ? tr('Location', 'Rental', 'تأجير')
                                : tr('Vente', 'Sale', 'بيع')}
                            </span>
                          </span>
                          <h4 className="font-bold text-sm text-white leading-snug mt-0.5">
                            {item.title}
                          </h4>
                        </div>

                        <span
                          className={`text-[11px] font-black shrink-0 flex items-center gap-1 ${
                            effectiveStatus === 'APPROVED'
                              ? 'text-emerald-400'
                              : effectiveStatus === 'REJECTED'
                              ? 'text-rose-400'
                              : 'text-amber-400'
                          }`}
                        >
                          {effectiveStatus === 'APPROVED' ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{tr('Validé', 'Approved', 'معتمد')}</span>
                            </>
                          ) : effectiveStatus === 'REJECTED' ? (
                            <>
                              <XCircle className="w-3.5 h-3.5" />
                              <span>{tr('Refusé', 'Rejected', 'مرفوض')}</span>
                            </>
                          ) : (
                            <>
                              <Clock className="w-3.5 h-3.5" />
                              <span>{tr('En attente', 'Pending', 'قيد الانتظار')}</span>
                            </>
                          )}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums">
                        <strong className="font-mono text-amber-300">
                          {item.price.toLocaleString(locale)} F
                          {isRental ? tr(' / jour', ' / day', ' / يوم') : ''}
                        </strong>
                        {isRental && typeof item.depositAmount === 'number' && (
                          <span className="text-slate-300 font-mono">
                            {tr('Caution :', 'Deposit:', 'التأمين:')}{' '}
                            {item.depositAmount.toLocaleString(locale)} F
                          </span>
                        )}
                        <span className="text-emerald-300 font-semibold">
                          {tr('Quantité dispo :', 'Available qty:', 'الكمية المتوفرة:')}{' '}
                          {item.stockOrCapacity}
                        </span>
                        <span className="text-slate-400">{item.category}</span>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed">{item.description}</p>

                      {item.specs && item.specs.length > 0 && (
                        <p className="text-[11px] text-slate-400">
                          {tr('Détails :', 'Specs:', 'المواصفات:')} {item.specs.join(' · ')}
                        </p>
                      )}

                      <p className="text-[10px] text-slate-500">
                        {tr('Retrait :', 'Pickup:', 'الاستلام:')} {item.location} ·{' '}
                        {tr('Soumis le', 'Submitted on', 'تم التقديم في')} {item.createdAtLabel}
                      </p>
                    </div>
                  </div>

                  {item.moderationReason && effectiveStatus === 'REJECTED' && (
                    <div className="rounded-xl bg-rose-500/10 border border-rose-500/25 px-3 py-2 text-xs text-rose-200">
                      {tr('Motif actuel :', 'Current reason:', 'السبب الحالي:')}{' '}
                      {item.moderationReason}
                    </div>
                  )}

                  <div className="space-y-2 pt-2 border-t border-white/10">
                    <input
                      type="text"
                      maxLength={350}
                      value={rejectReasonById[item.id] ?? ''}
                      onChange={(e) =>
                        setRejectReasonById((prev) => ({
                          ...prev,
                          [item.id]: e.target.value,
                        }))
                      }
                      placeholder={tr(
                        'Motif si refus (ex: photo floue, prix manquant, produit non conforme...)',
                        'Reason if rejected (e.g. blurry photo, missing price, non-compliant item...)',
                        'سبب الرفض إن وجد (مثلاً: صورة غير واضحة، سعر مفقود...)'
                      )}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950/80 border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                    />

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDecision(item.id, 'APPROVED')}
                        className="min-h-[44px] py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 transition disabled:opacity-50"
                      >
                        {isBusy ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                        <span>
                          {tr('Valider & publier', 'Approve & publish', 'اعتماد ونشر')}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDecision(item.id, 'REJECTED')}
                        className="min-h-[44px] py-2 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-200 font-bold text-xs flex items-center justify-center gap-1.5 transition disabled:opacity-50"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>{tr('Refuser', 'Decline', 'رفض')}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Photo Lightbox */}
      {zoomedPhoto && (
        <div
          className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-4"
          onClick={() => setZoomedPhoto(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-xl w-full bg-slate-950 border border-white/20 rounded-3xl overflow-hidden shadow-2xl"
          >
            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-white truncate">{zoomedPhoto.title}</span>
              <button
                type="button"
                onClick={() => setZoomedPhoto(null)}
                aria-label={t.common.close}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={zoomedPhoto.url}
              alt={zoomedPhoto.title}
              className="w-full max-h-[75vh] object-contain bg-black"
            />
          </div>
        </div>
      )}
    </div>
  );
};
