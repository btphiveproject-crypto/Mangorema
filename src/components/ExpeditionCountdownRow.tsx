/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Clock, CheckCircle2 } from 'lucide-react';
import type { Booking } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import {
  type BookingCountdownInput,
  getExpeditionCountdownSnapshot,
  padCountdownUnit,
} from '../utils/expeditionCountdown';

export function useCountdownNowMs(active: boolean): number {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!active) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [active]);

  return nowMs;
}

interface ExpeditionCountdownRowProps {
  booking: BookingCountdownInput;
  nowMs: number;
  variant?: 'card' | 'modal';
}

export const ExpeditionCountdownRow: React.FC<ExpeditionCountdownRowProps> = ({
  booking,
  nowMs,
  variant = 'card',
}) => {
  const { locale, tr } = useLanguage();
  const snapshot = getExpeditionCountdownSnapshot(booking, nowMs);

  const wrapperClass =
    variant === 'modal'
      ? 'pb-2.5 border-b border-stone-200 dark:border-white/5 flex items-center justify-between gap-3 flex-wrap'
      : 'pt-2.5 border-t border-stone-200 dark:border-white/5 flex items-center justify-between gap-2 flex-wrap';

  const dayUnit = tr('j', 'd', 'ي');

  const formattedDepartureTime =
    snapshot.startTimestamp !== null
      ? new Intl.DateTimeFormat(locale, {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }).format(new Date(snapshot.startTimestamp))
      : null;

  if (snapshot.state === 'UPCOMING' || snapshot.state === 'STARTING_SOON') {
    const isSoon = snapshot.state === 'STARTING_SOON';
    const labelColor = isSoon
      ? 'text-amber-700 dark:text-amber-400'
      : 'text-emerald-700 dark:text-emerald-400';
    const timerColor = isSoon
      ? 'text-amber-800 dark:text-amber-300'
      : 'text-slate-900 dark:text-white';

    return (
      <div className={wrapperClass} data-testid="expedition-countdown-row">
        <div className="min-w-0">
          <div className={`flex items-center gap-1.5 text-[11px] font-bold ${labelColor}`}>
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>
              {isSoon
                ? tr('Départ imminent', 'Starting soon', 'ينطلق قريباً')
                : tr('Départ dans', 'Starts in', 'يبدأ خلال')}
            </span>
          </div>
          {variant === 'modal' && formattedDepartureTime && (
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">
              {formattedDepartureTime}
            </span>
          )}
        </div>

        <div
          dir="ltr"
          className={`flex items-baseline gap-1 font-mono tabular-nums text-xs sm:text-sm font-black tracking-tight ${timerColor}`}
          aria-live="off"
        >
          <span>
            {padCountdownUnit(snapshot.days)}
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 ms-0.5">
              {dayUnit}
            </span>
          </span>
          <span className="text-slate-400 dark:text-slate-500 font-normal">:</span>
          <span>
            {padCountdownUnit(snapshot.hours)}
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 ms-0.5">
              h
            </span>
          </span>
          <span className="text-slate-400 dark:text-slate-500 font-normal">:</span>
          <span>
            {padCountdownUnit(snapshot.minutes)}
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 ms-0.5">
              m
            </span>
          </span>
          <span className="text-slate-400 dark:text-slate-500 font-normal">:</span>
          <span>
            {padCountdownUnit(snapshot.seconds)}
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 ms-0.5">
              s
            </span>
          </span>
        </div>
      </div>
    );
  }

  if (snapshot.state === 'IN_PROGRESS') {
    return (
      <div className={wrapperClass} data-testid="expedition-countdown-row">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>{tr('Expédition en cours', 'Happening now', 'الرحلة جارية الآن')}</span>
        </div>
        <span className="font-mono tabular-nums text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
          00{dayUnit} : 00h : 00m : 00s
        </span>
      </div>
    );
  }

  if (snapshot.state === 'COMPLETED') {
    return (
      <div className={wrapperClass} data-testid="expedition-countdown-row">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-400">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>
            {booking.status === 'USED'
              ? tr('Pass utilisé', 'Pass used', 'تم استخدام التذكرة')
              : tr('Expédition terminée', 'Completed', 'انتهت الرحلة')}
          </span>
        </div>
        {formattedDepartureTime && (
          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
            {formattedDepartureTime}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={wrapperClass} data-testid="expedition-countdown-row">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>{tr('Date de départ à confirmer', 'Departure date TBD', 'تاريخ الانطلاق قيد التأكيد')}</span>
      </div>
    </div>
  );
};
