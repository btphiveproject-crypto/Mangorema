/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  Mail,
  Send,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { SafetyCheckinSession, TrustedContact } from '../types';
import {
  buildOverdueAlertPayload,
  buildTrustedContactDispatchLinks,
  formatDeadlineClockLabel,
  formatSafetyCountdown,
} from '../utils/safetyCheckin';
import { useLanguage } from '../contexts/LanguageContext';

export interface StartSafetyCheckinInput {
  trailName: string;
  parkName: string;
  durationMinutes: number;
  customDeadlineAtMs?: number;
  notes?: string;
}

interface TrailSafetyCheckinCardProps {
  activeSession: SafetyCheckinSession | null;
  recentSessions?: SafetyCheckinSession[];
  trustedContacts: TrustedContact[];
  currentCoords: [number, number];
  explorerName: string;
  defaultParkName?: string;
  onStartSession: (input: StartSafetyCheckinInput) => Promise<void>;
  onConfirmSafeReturn: (session: SafetyCheckinSession) => Promise<void>;
  onCancelSession: (session: SafetyCheckinSession) => Promise<void>;
}

const PRESET_MINUTES = [30, 60, 120, 240];

const PARK_OPTIONS = [
  'Parc National de Pongara',
  'Arboretum Raponda Walker (Mondah)',
  'Parc National de Loango',
  'Parc National de la Lopé',
  'Parc National d’Ivindo',
  'Cap Estérias / Bolokoboué',
  'Monts de Cristal',
];

export const TrailSafetyCheckinCard: React.FC<TrailSafetyCheckinCardProps> = ({
  activeSession,
  recentSessions = [],
  trustedContacts,
  currentCoords,
  explorerName,
  defaultParkName = 'Parc National de Pongara',
  onStartSession,
  onConfirmSafeReturn,
  onCancelSession,
}) => {
  const { tr } = useLanguage();
  const [trailName, setTrailName] = useState('Sentier Mangrove & Savane');
  const [parkName, setParkName] = useState(defaultParkName);
  const [durationMinutes, setDurationMinutes] = useState<number>(120);
  const [customTime, setCustomTime] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!activeSession) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [activeSession]);

  const countdown = useMemo(() => {
    if (!activeSession) return null;
    return formatSafetyCountdown(activeSession.deadlineAtMs, nowMs);
  }, [activeSession, nowMs]);

  const overduePayload = useMemo(() => {
    if (!activeSession) return null;
    const coords: [number, number] =
      typeof activeSession.lastLat === 'number' && typeof activeSession.lastLng === 'number'
        ? [activeSession.lastLat, activeSession.lastLng]
        : currentCoords;
    return buildOverdueAlertPayload({
      session: activeSession,
      explorerName,
      lastCoords: coords,
    });
  }, [activeSession, currentCoords, explorerName]);

  const dispatchLinks = useMemo(() => {
    if (!overduePayload) return [];
    return buildTrustedContactDispatchLinks({
      contacts: trustedContacts,
      smsBody: overduePayload.smsBody,
    });
  }, [overduePayload, trustedContacts]);

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTrail = trailName.trim();
    if (cleanTrail.length < 3) {
      setErrorMsg(tr('Indiquez le nom du sentier (3 car. min).', 'Enter the trail name (min 3 chars).', 'أدخل اسم المسار (3 أحرف على الأقل).'));
      return;
    }
    setErrorMsg(null);
    let customDeadlineAtMs: number | undefined;
    if (customTime) {
      const [hh, mm] = customTime.split(':').map(Number);
      if (Number.isFinite(hh) && Number.isFinite(mm)) {
        const target = new Date();
        target.setHours(hh, mm, 0, 0);
        if (target.getTime() <= Date.now() + 60_000) {
          target.setDate(target.getDate() + 1);
        }
        customDeadlineAtMs = target.getTime();
      }
    }

    setIsSubmitting(true);
    try {
      await onStartSession({
        trailName: cleanTrail,
        parkName,
        durationMinutes,
        customDeadlineAtMs,
        notes: notes.trim() || undefined,
      });
      setNotes('');
      setCustomTime('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : tr('Activation impossible.', 'Could not start check-in.', 'تعذر تفعيل المتابعة.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSafeReturn = async () => {
    if (!activeSession) return;
    setIsSubmitting(true);
    try {
      await onConfirmSafeReturn(activeSession);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = async () => {
    if (!activeSession) return;
    setIsSubmitting(true);
    try {
      await onCancelSession(activeSession);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isAlerted =
    activeSession?.status === 'OVERDUE_ALERTED' || Boolean(countdown?.isOverdue);

  return (
    <div
      className={`glass-card rounded-3xl p-4 sm:p-5 border space-y-3.5 ${
        isAlerted
          ? 'border-red-500/65 bg-red-50/60 dark:bg-red-950/35'
          : activeSession
          ? 'border-emerald-500/45 bg-emerald-50/40 dark:bg-emerald-950/25'
          : 'border-white/60 dark:border-white/12'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            <span>
              {tr('Check-in sécurité sentier', 'Trail Return Check-In', 'تسجيل العودة الآمنة')}
            </span>
          </span>
          <h3 className="font-serif-display text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-0.5">
            {activeSession
              ? activeSession.trailName
              : tr('Heure limite de retour automatique', 'Automatic Return Deadline', 'موعد العودة التلقائي')}
          </h3>
        </div>
        <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1 shrink-0 tabular-nums">
          <Users className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          {trustedContacts.length} {tr('proche(s)', 'contact(s)', 'جهات')}
        </span>
      </div>

      {!activeSession ? (
        <form onSubmit={handleStart} className="space-y-3 text-xs">
          <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
            {tr(
              'Fixez votre heure limite avant de partir. Sans confirmation à temps, votre dernier point GPS est transmis automatiquement à vos proches de confiance et aux écogardes ANPN.',
              'Set your return deadline before hiking. If unconfirmed in time, your last GPS coordinates are automatically sent to your trusted contacts and ANPN rangers.',
              'حدد موعد عودتك قبل الانطلاق. عند التأخر سيتم إرسال آخر إحداثيات GPS تلقائياً لأقربائك الموثوقين وحراس ANPN.'
            )}
          </p>

          {errorMsg && (
            <div className="p-2 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-500/30 text-[11px] text-red-700 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                {tr('Sentier / Itinéraire', 'Trail / Route', 'المسار')}
              </label>
              <input
                type="text"
                maxLength={120}
                value={trailName}
                onChange={(e) => setTrailName(e.target.value)}
                className="w-full min-h-[40px] px-2.5 py-2 rounded-xl bg-white dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs"
                required
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                {tr('Parc / Zone', 'Park / Zone', 'المنتزه')}
              </label>
              <select
                value={parkName}
                onChange={(e) => setParkName(e.target.value)}
                className="w-full min-h-[40px] px-2.5 py-2 rounded-xl bg-white dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs"
              >
                {PARK_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase text-slate-500 block">
              {tr('Délai ou heure limite de retour', 'Duration or custom return time', 'المدة أو ساعة العودة')}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_MINUTES.map((mins) => {
                const selected = !customTime && durationMinutes === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => {
                      setCustomTime('');
                      setDurationMinutes(mins);
                    }}
                    className={`min-h-[40px] px-3 rounded-xl font-bold text-[11px] border transition tabular-nums ${
                      selected
                        ? 'copper-gradient text-slate-950 border-amber-400 shadow-sm'
                        : 'bg-white dark:bg-slate-950 border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {mins < 60 ? `${mins} min` : `${mins / 60} h`}
                  </button>
                );
              })}
              <input
                type="time"
                value={customTime}
                onChange={(e) => setCustomTime(e.target.value)}
                aria-label={tr('Heure limite personnalisée', 'Custom return time', 'ساعة مخصصة')}
                className="min-h-[40px] px-2.5 rounded-xl bg-white dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs tabular-nums"
              />
            </div>
          </div>

          <input
            type="text"
            maxLength={220}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={tr('Point de départ, véhicule, accompagnants (optionnel)...', 'Start point, companions (optional)...', 'نقطة الانطلاق، المرافقون...')}
            className="w-full min-h-[40px] px-2.5 py-2 rounded-xl bg-white dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs"
          />

          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              GPS: [{currentCoords[0].toFixed(4)}, {currentCoords[1].toFixed(4)}]
            </span>
            <span>
              {trustedContacts.length === 0
                ? tr('Ajoutez des proches dans Profil', 'Add contacts in Profile', 'أضف جهات في الملف')
                : tr(`Alerte → ${trustedContacts.length} proche(s) + 1404`, `Alert → ${trustedContacts.length} contact(s) + 1404`, `تنبيه → ${trustedContacts.length} + 1404`)}
            </span>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center gap-2 transition disabled:opacity-50"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>
              {tr('Activer le check-in sécurité', 'Start Safety Check-In', 'تفعيل متابعة السلامة')}
            </span>
          </button>
        </form>
      ) : (
        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2 bg-white/85 dark:bg-slate-950/75 p-3 rounded-2xl border border-stone-200 dark:border-white/10">
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-500 block">
                {activeSession.parkName} · {tr('Limite', 'Deadline', 'الحد')}{' '}
                {activeSession.deadlineLabel || formatDeadlineClockLabel(activeSession.deadlineAtMs)}
              </span>
              <strong
                className={`text-2xl font-mono font-black tabular-nums ${
                  isAlerted
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {isAlerted ? `+${countdown?.formatted || '00:00'}` : countdown?.formatted || '00:00'}
              </strong>
            </div>
            <div className="text-right text-[10px] font-mono tabular-nums text-slate-600 dark:text-slate-300">
              <span className="block font-bold">
                {isAlerted
                  ? tr('DÉPASSEMENT SIGNALÉ', 'OVERDUE ALERT SENT', 'تم إرسال تنبيه التأخر')
                  : tr('SURVEILLANCE ACTIVE', 'ACTIVE MONITORING', 'مراقبة نشطة')}
              </span>
              <span>
                [{(activeSession.lastLat ?? currentCoords[0]).toFixed(4)},{' '}
                {(activeSession.lastLng ?? currentCoords[1]).toFixed(4)}]
              </span>
            </div>
          </div>

          {isAlerted && overduePayload && (
            <div className="p-3 rounded-2xl bg-red-600/10 border border-red-500/40 space-y-2 text-[11px]">
              <div className="flex items-start gap-2 text-red-700 dark:text-red-300 font-bold">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {tr(
                    'Heure limite dépassée ! Dernier point GPS transmis aux écogardes et prêt pour vos proches :',
                    'Return deadline passed! Last GPS coordinate logged for rangers and ready for contacts:',
                    'تم تجاوز موعد العودة! تم تسجيل آخر موقع GPS للحراس وجاهز للإرسال:'
                  )}
                </span>
              </div>
              {dispatchLinks.length > 0 && (
                <div className="space-y-1.5">
                  {dispatchLinks.map((lnk) => (
                    <div
                      key={lnk.contactId}
                      className="flex items-center justify-between gap-2 bg-white/80 dark:bg-slate-950/70 px-2.5 py-1.5 rounded-xl border border-red-500/20"
                    >
                      <span className="font-bold text-slate-900 dark:text-white truncate">{lnk.name}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {lnk.whatsappHref && (
                          <a
                            href={lnk.whatsappHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[10px] flex items-center gap-1"
                          >
                            <MessageCircle className="w-3 h-3" />
                            WhatsApp
                          </a>
                        )}
                        {lnk.smsHref && (
                          <a
                            href={lnk.smsHref}
                            className="px-2 py-1 rounded-lg bg-slate-800 text-white font-bold text-[10px] flex items-center gap-1"
                          >
                            <Send className="w-3 h-3" />
                            SMS
                          </a>
                        )}
                        {lnk.mailtoHref && (
                          <a
                            href={lnk.mailtoHref}
                            className="px-2 py-1 rounded-lg bg-amber-600 text-white font-bold text-[10px] flex items-center gap-1"
                          >
                            <Mail className="w-3 h-3" />
                            Email
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => void handleSafeReturn()}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {tr('Je suis rentré en sécurité', 'I returned safely', 'عدت بأمان')}
              </span>
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => void handleCancel()}
              className="min-h-[44px] px-3 py-2.5 rounded-2xl glass-surface text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center justify-center gap-1 disabled:opacity-50"
            >
              <XCircle className="w-4 h-4" />
              <span>{tr('Annuler', 'Cancel', 'إلغاء')}</span>
            </button>
          </div>
        </div>
      )}

      {!activeSession && recentSessions.length > 0 && (
        <div className="pt-2 border-t border-stone-200 dark:border-white/10 space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
          {recentSessions.slice(0, 2).map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-2">
              <span className="truncate">{s.trailName}</span>
              <span className="shrink-0 font-semibold">
                {s.status === 'CHECKED_IN'
                  ? tr('Clôturé sain et sauf', 'Returned safely', 'عاد بأمان')
                  : s.status === 'OVERDUE_ALERTED'
                  ? tr('Alerte transmise', 'Overdue alerted', 'تم التنبيه')
                  : tr('Annulé', 'Cancelled', 'ملغى')}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
