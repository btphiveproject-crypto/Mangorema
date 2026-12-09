/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { RentalConditionInspection, RentalDepositStatus } from '../types';
import { MediaCaptureBox } from './MediaCaptureBox';
import { sanitizeImageUrl } from '../utils/urlSecurity';
import { buildRentalInspectionId, resolveRentalDepositSummary } from '../utils/rentalInspections';
import { useLanguage } from '../contexts/LanguageContext';

export interface RentalInspectionItemDescriptor {
  refId: string;
  title: string;
  depositAmount: number;
}

export interface SaveRentalInspectionPhotoInput {
  orderId: string;
  refNumber: string;
  itemRefId: string;
  itemTitle: string;
  ownerUserId: string;
  renterUserId: string;
  depositAmount: number;
  stage: 'pickup' | 'return';
  photoBlob: Blob;
  notes?: string;
  onProgress?: (pct: number) => void;
}

export interface ResolveRentalDepositInput {
  orderId: string;
  refNumber: string;
  itemRefId: string;
  itemTitle: string;
  ownerUserId: string;
  renterUserId: string;
  depositAmount: number;
  depositStatus: RentalDepositStatus;
  retainedAmount?: number;
  resolutionNote?: string;
}

interface RentalInspectionPanelProps {
  orderId: string;
  refNumber: string;
  ownerUserId: string;
  renterUserId: string;
  rentalItems: RentalInspectionItemDescriptor[];
  inspections: RentalConditionInspection[];
  canManageDeposit?: boolean;
  onSaveInspectionPhoto?: (input: SaveRentalInspectionPhotoInput) => Promise<void>;
  onResolveDeposit?: (input: ResolveRentalDepositInput) => Promise<void>;
}

export const RentalInspectionPanel: React.FC<RentalInspectionPanelProps> = ({
  orderId,
  refNumber,
  ownerUserId,
  renterUserId,
  rentalItems,
  inspections,
  canManageDeposit = false,
  onSaveInspectionPhoto,
  onResolveDeposit,
}) => {
  const { locale, tr } = useLanguage();
  const [expanded, setExpanded] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [blobsByKey, setBlobsByKey] = useState<Record<string, Blob | null>>({});
  const [notesByKey, setNotesByKey] = useState<Record<string, string>>({});
  const [progressByKey, setProgressByKey] = useState<Record<string, number | null>>({});
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [retainedInputs, setRetainedInputs] = useState<Record<string, string>>({});
  const [resolutionNotes, setResolutionNotes] = useState<Record<string, string>>({});
  const [partialOpenFor, setPartialOpenFor] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  if (rentalItems.length === 0) return null;

  const findInspection = (itemRefId: string): RentalConditionInspection | undefined => {
    const expectedId = buildRentalInspectionId(orderId, itemRefId);
    return inspections.find(
      (ins) => ins.id === expectedId || (ins.orderId === orderId && ins.itemRefId === itemRefId)
    );
  };

  const pickupCount = rentalItems.filter((it) => Boolean(findInspection(it.refId)?.pickupPhotoUrl)).length;
  const returnCount = rentalItems.filter((it) => Boolean(findInspection(it.refId)?.returnPhotoUrl)).length;
  const releasedCount = rentalItems.filter((it) => {
    const st = findInspection(it.refId)?.depositStatus;
    return st === 'RELEASED' || st === 'PARTIAL_RETAINED';
  }).length;

  const handleUploadStage = async (
    item: RentalInspectionItemDescriptor,
    stage: 'pickup' | 'return'
  ) => {
    if (!onSaveInspectionPhoto) return;
    const key = `${item.refId}:${stage}`;
    const blob = blobsByKey[key];
    if (!blob) return;
    setFeedbackError(null);
    setSavingKey(key);
    try {
      await onSaveInspectionPhoto({
        orderId,
        refNumber,
        itemRefId: item.refId,
        itemTitle: item.title,
        ownerUserId,
        renterUserId,
        depositAmount: item.depositAmount,
        stage,
        photoBlob: blob,
        notes: notesByKey[key]?.trim() || undefined,
        onProgress: (pct) => setProgressByKey((prev) => ({ ...prev, [key]: pct })),
      });
      setBlobsByKey((prev) => ({ ...prev, [key]: null }));
      setNotesByKey((prev) => ({ ...prev, [key]: '' }));
      setProgressByKey((prev) => ({ ...prev, [key]: null }));
      setActiveKey(null);
    } catch (err) {
      setFeedbackError(err instanceof Error ? err.message : tr('Échec envoi photo.', 'Upload failed.', 'فشل رفع الصورة.'));
    } finally {
      setSavingKey(null);
    }
  };

  const handleDepositDecision = async (
    item: RentalInspectionItemDescriptor,
    nextStatus: RentalDepositStatus
  ) => {
    if (!onResolveDeposit) return;
    setFeedbackError(null);
    const key = `deposit:${item.refId}`;
    setSavingKey(key);
    try {
      const retained =
        nextStatus === 'PARTIAL_RETAINED'
          ? Math.min(item.depositAmount, Math.max(0, Math.round(Number(retainedInputs[item.refId] || 0))))
          : 0;
      await onResolveDeposit({
        orderId,
        refNumber,
        itemRefId: item.refId,
        itemTitle: item.title,
        ownerUserId,
        renterUserId,
        depositAmount: item.depositAmount,
        depositStatus: nextStatus,
        retainedAmount: retained,
        resolutionNote: resolutionNotes[item.refId]?.trim() || undefined,
      });
      setPartialOpenFor(null);
    } catch (err) {
      setFeedbackError(err instanceof Error ? err.message : tr('Action caution impossible.', 'Deposit action failed.', 'تعذر تحديث التأمين.'));
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="mt-2 pt-2 border-t border-stone-200 dark:border-white/10">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full min-h-[40px] px-2.5 py-2 rounded-xl bg-stone-100/90 dark:bg-slate-900/70 border border-stone-200 dark:border-white/10 flex items-center justify-between gap-2 text-left hover:border-amber-500/40 transition"
      >
        <div className="flex items-center gap-2 min-w-0">
          <Camera className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <div className="min-w-0">
            <span className="font-bold text-[11px] text-slate-900 dark:text-white block truncate">
              {tr('État des lieux photo & suivi caution', 'Photo Inspection & Deposit Tracking', 'فحص الحالة بالصور ومتابعة التأمين')}
            </span>
            <span className="text-[10px] text-slate-600 dark:text-slate-400 block tabular-nums truncate">
              {tr('Retrait', 'Pickup', 'الاستلام')} {pickupCount}/{rentalItems.length} ·{' '}
              {tr('Retour', 'Return', 'الإرجاع')} {returnCount}/{rentalItems.length} ·{' '}
              {tr('Cautions traitées', 'Deposits settled', 'التأمينات')} {releasedCount}/{rentalItems.length}
            </span>
          </div>
        </div>
        {expanded ? (
          <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
        )}
      </button>

      {expanded && (
        <div className="mt-2 space-y-2.5">
          {feedbackError && (
            <div className="p-2 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-500/30 text-[11px] text-red-700 dark:text-red-300 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{feedbackError}</span>
            </div>
          )}

          {rentalItems.map((item) => {
            const ins = findInspection(item.refId);
            const depositStatus: RentalDepositStatus = ins?.depositStatus || 'HELD';
            const summary = resolveRentalDepositSummary({
              depositAmount: item.depositAmount,
              depositStatus,
              retainedAmount: ins?.retainedAmount,
            });
            const safePickupUrl = sanitizeImageUrl(ins?.pickupPhotoUrl);
            const safeReturnUrl = sanitizeImageUrl(ins?.returnPhotoUrl);
            const pickupKey = `${item.refId}:pickup`;
            const returnKey = `${item.refId}:return`;

            return (
              <div
                key={item.refId}
                className="rounded-xl p-2.5 bg-white/80 dark:bg-slate-950/70 border border-stone-200 dark:border-white/10 space-y-2.5 text-[11px]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <strong className="text-slate-900 dark:text-white block truncate">{item.title}</strong>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {tr('Caution :', 'Deposit:', 'التأمين:')} {item.depositAmount.toLocaleString(locale)} F
                    </span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md font-bold text-[10px] shrink-0 ${
                      depositStatus === 'RELEASED'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : depositStatus === 'PARTIAL_RETAINED'
                        ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {depositStatus === 'RELEASED'
                      ? tr('Caution restituée 100%', 'Deposit 100% released', 'تم رد التأمين 100%')
                      : depositStatus === 'PARTIAL_RETAINED'
                      ? tr(
                          `Retenue ${summary.retainedAmount.toLocaleString(locale)} F`,
                          `Retained ${summary.retainedAmount.toLocaleString(locale)} F`,
                          `مقتطع ${summary.retainedAmount.toLocaleString(locale)} F`
                        )
                      : tr('Caution séquestrée', 'Deposit held', 'التأمين محجوز')}
                  </span>
                </div>

                {/* Pickup & Return Photo Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {/* Pickup */}
                  <div className="p-2 rounded-lg bg-stone-50 dark:bg-slate-900/60 border border-stone-200 dark:border-white/10 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[10px] uppercase text-slate-600 dark:text-slate-300">
                        {tr('1. Retrait matériel', '1. Pickup state', '1. حالة الاستلام')}
                      </span>
                      {safePickupUrl && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      )}
                    </div>
                    {safePickupUrl && (
                      <div className="space-y-1">
                        <img
                          src={safePickupUrl}
                          alt={tr('Photo retrait', 'Pickup photo', 'صورة الاستلام')}
                          className="w-full h-24 object-cover rounded-lg border border-stone-200 dark:border-white/10"
                        />
                        {ins?.pickupAtLabel && (
                          <span className="text-[10px] text-slate-500 block">{ins.pickupAtLabel}</span>
                        )}
                        {ins?.pickupNotes && (
                          <p className="text-[10px] text-slate-700 dark:text-slate-300">{ins.pickupNotes}</p>
                        )}
                      </div>
                    )}
                    {onSaveInspectionPhoto && depositStatus === 'HELD' && (
                      activeKey === pickupKey ? (
                        <div className="space-y-1.5">
                          <MediaCaptureBox
                            compact
                            label={tr('Photo retrait', 'Pickup photo', 'صورة الاستلام')}
                            selectedBlob={blobsByKey[pickupKey] ?? null}
                            uploadProgress={progressByKey[pickupKey] ?? null}
                            onBlobChange={(blob) => setBlobsByKey((prev) => ({ ...prev, [pickupKey]: blob }))}
                          />
                          <input
                            type="text"
                            maxLength={240}
                            value={notesByKey[pickupKey] || ''}
                            onChange={(e) => setNotesByKey((prev) => ({ ...prev, [pickupKey]: e.target.value }))}
                            placeholder={tr('Note état retrait (rayures, accessoires...)', 'Condition note at pickup...', 'ملاحظة حالة الاستلام...')}
                            className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-[11px]"
                          />
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              disabled={!blobsByKey[pickupKey] || savingKey === pickupKey}
                              onClick={() => void handleUploadStage(item, 'pickup')}
                              className="flex-1 min-h-[40px] px-2.5 rounded-lg bg-emerald-600 text-white font-bold text-[11px] disabled:opacity-50 flex items-center justify-center gap-1"
                            >
                              {savingKey === pickupKey && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                              <span>{tr('Valider retrait', 'Save pickup', 'حفظ الاستلام')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setActiveKey(null)}
                              className="min-h-[40px] px-2.5 rounded-lg bg-stone-200 dark:bg-slate-800 text-[11px] font-semibold"
                            >
                              {tr('Annuler', 'Cancel', 'إلغاء')}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setActiveKey(pickupKey)}
                          className="w-full min-h-[40px] px-2 py-1.5 rounded-lg border border-dashed border-amber-500/40 text-amber-800 dark:text-amber-300 font-bold text-[11px] flex items-center justify-center gap-1.5"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span>
                            {safePickupUrl
                              ? tr('Mettre à jour photo retrait', 'Update pickup photo', 'تحديث صورة الاستلام')
                              : tr('Ajouter photo retrait', 'Add pickup photo', 'إضافة صورة الاستلام')}
                          </span>
                        </button>
                      )
                    )}
                  </div>

                  {/* Return */}
                  <div className="p-2 rounded-lg bg-stone-50 dark:bg-slate-900/60 border border-stone-200 dark:border-white/10 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[10px] uppercase text-slate-600 dark:text-slate-300">
                        {tr('2. Retour matériel', '2. Return state', '2. حالة الإرجاع')}
                      </span>
                      {safeReturnUrl && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      )}
                    </div>
                    {safeReturnUrl && (
                      <div className="space-y-1">
                        <img
                          src={safeReturnUrl}
                          alt={tr('Photo retour', 'Return photo', 'صورة الإرجاع')}
                          className="w-full h-24 object-cover rounded-lg border border-stone-200 dark:border-white/10"
                        />
                        {ins?.returnAtLabel && (
                          <span className="text-[10px] text-slate-500 block">{ins.returnAtLabel}</span>
                        )}
                        {ins?.returnNotes && (
                          <p className="text-[10px] text-slate-700 dark:text-slate-300">{ins.returnNotes}</p>
                        )}
                      </div>
                    )}
                    {onSaveInspectionPhoto && depositStatus === 'HELD' && (
                      activeKey === returnKey ? (
                        <div className="space-y-1.5">
                          <MediaCaptureBox
                            compact
                            label={tr('Photo retour', 'Return photo', 'صورة الإرجاع')}
                            selectedBlob={blobsByKey[returnKey] ?? null}
                            uploadProgress={progressByKey[returnKey] ?? null}
                            onBlobChange={(blob) => setBlobsByKey((prev) => ({ ...prev, [returnKey]: blob }))}
                          />
                          <input
                            type="text"
                            maxLength={240}
                            value={notesByKey[returnKey] || ''}
                            onChange={(e) => setNotesByKey((prev) => ({ ...prev, [returnKey]: e.target.value }))}
                            placeholder={tr('Note état retour (propre, complet...)', 'Condition note at return...', 'ملاحظة حالة الإرجاع...')}
                            className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-[11px]"
                          />
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              disabled={!blobsByKey[returnKey] || savingKey === returnKey}
                              onClick={() => void handleUploadStage(item, 'return')}
                              className="flex-1 min-h-[40px] px-2.5 rounded-lg bg-emerald-600 text-white font-bold text-[11px] disabled:opacity-50 flex items-center justify-center gap-1"
                            >
                              {savingKey === returnKey && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                              <span>{tr('Valider retour', 'Save return', 'حفظ الإرجاع')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setActiveKey(null)}
                              className="min-h-[40px] px-2.5 rounded-lg bg-stone-200 dark:bg-slate-800 text-[11px] font-semibold"
                            >
                              {tr('Annuler', 'Cancel', 'إلغاء')}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setActiveKey(returnKey)}
                          className="w-full min-h-[40px] px-2 py-1.5 rounded-lg border border-dashed border-amber-500/40 text-amber-800 dark:text-amber-300 font-bold text-[11px] flex items-center justify-center gap-1.5"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span>
                            {safeReturnUrl
                              ? tr('Mettre à jour photo retour', 'Update return photo', 'تحديث صورة الإرجاع')
                              : tr('Ajouter photo retour', 'Add return photo', 'إضافة صورة الإرجاع')}
                          </span>
                        </button>
                      )
                    )}
                  </div>
                </div>

                {/* Store / Owner Deposit Settlement Controls */}
                {canManageDeposit && onResolveDeposit && depositStatus === 'HELD' && item.depositAmount > 0 && (
                  <div className="pt-2 border-t border-stone-200 dark:border-white/10 space-y-2">
                    <input
                      type="text"
                      maxLength={240}
                      value={resolutionNotes[item.refId] || ''}
                      onChange={(e) =>
                        setResolutionNotes((prev) => ({ ...prev, [item.refId]: e.target.value }))
                      }
                      placeholder={tr('Observation boutique lors du contrôle retour...', 'Store inspection observation...', 'ملاحظة المتجر عند فحص الإرجاع...')}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-white/10 text-[11px]"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        disabled={savingKey === `deposit:${item.refId}`}
                        onClick={() => void handleDepositDecision(item, 'RELEASED')}
                        className="flex-1 min-h-[40px] px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center justify-center gap-1.5 disabled:opacity-50"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>
                          {tr('Retour conforme · Libérer caution 100%', 'Conforme return · Release 100%', 'إرجاع سليم · رد التأمين 100%')}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPartialOpenFor((prev) => (prev === item.refId ? null : item.refId))
                        }
                        className="min-h-[40px] px-2.5 rounded-lg bg-amber-500/15 text-amber-800 dark:text-amber-300 font-bold text-[11px] border border-amber-500/30"
                      >
                        {tr('Retenue partielle', 'Partial retain', 'اقتطاع جزئي')}
                      </button>
                    </div>
                    {partialOpenFor === item.refId && (
                      <div className="flex items-center gap-1.5 bg-amber-50 dark:bg-amber-950/30 p-2 rounded-lg border border-amber-500/30">
                        <input
                          type="number"
                          min={0}
                          max={item.depositAmount}
                          value={retainedInputs[item.refId] || ''}
                          onChange={(e) =>
                            setRetainedInputs((prev) => ({ ...prev, [item.refId]: e.target.value }))
                          }
                          placeholder={`0 – ${item.depositAmount} F`}
                          className="w-32 px-2 py-1.5 rounded-lg bg-white dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-[11px] tabular-nums"
                        />
                        <button
                          type="button"
                          disabled={savingKey === `deposit:${item.refId}`}
                          onClick={() => void handleDepositDecision(item, 'PARTIAL_RETAINED')}
                          className="min-h-[40px] px-3 rounded-lg bg-amber-600 text-white font-bold text-[11px]"
                        >
                          {tr('Valider retenue', 'Confirm retain', 'تأكيد الاقتطاع')}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {depositStatus !== 'HELD' && (
                  <div className="px-2.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-[10px] text-emerald-800 dark:text-emerald-300 tabular-nums">
                    <strong>
                      {tr('Restitution :', 'Refunded:', 'المبلغ المسترد:')}{' '}
                      {summary.refundedAmount.toLocaleString(locale)} F
                    </strong>
                    {summary.retainedAmount > 0 && (
                      <span> · {tr('Retenue :', 'Retained:', 'المقتطع:')} {summary.retainedAmount.toLocaleString(locale)} F</span>
                    )}
                    {ins?.resolutionNote && <span className="block mt-0.5">{ins.resolutionNote}</span>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
