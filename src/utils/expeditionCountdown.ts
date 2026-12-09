/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Booking } from '../types';

export type ExpeditionCountdownState =
  | 'UPCOMING'
  | 'STARTING_SOON'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'DATE_TBD';

export interface ExpeditionCountdownSnapshot {
  state: ExpeditionCountdownState;
  hasValidDate: boolean;
  startTimestamp: number | null;
  endTimestamp: number | null;
  remainingMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

const MONTH_MAP: Record<string, number> = {
  jan: 0,
  janv: 0,
  janvier: 0,
  january: 0,
  يناير: 0,
  fev: 1,
  fevr: 1,
  fevrier: 1,
  feb: 1,
  february: 1,
  فبراير: 1,
  mar: 2,
  mars: 2,
  march: 2,
  مارس: 2,
  avr: 3,
  avril: 3,
  apr: 3,
  april: 3,
  أبريل: 3,
  ابريل: 3,
  mai: 4,
  may: 4,
  مايو: 4,
  juin: 5,
  jun: 5,
  june: 5,
  يونيو: 5,
  juil: 6,
  juill: 6,
  juillet: 6,
  jul: 6,
  july: 6,
  يوليو: 6,
  aou: 7,
  aout: 7,
  aug: 7,
  august: 7,
  أغسطس: 7,
  اغسطس: 7,
  sep: 8,
  sept: 8,
  septembre: 8,
  september: 8,
  سبتمبر: 8,
  oct: 9,
  octobre: 9,
  october: 9,
  أكتوبر: 9,
  اكتوبر: 9,
  nov: 10,
  novembre: 10,
  november: 10,
  نوفمبر: 10,
  dec: 11,
  decembre: 11,
  december: 11,
  ديسمبر: 11,
};

function normalizeMonthToken(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\./g, '')
    .trim();
}

function resolveMonthIndex(token: string): number | null {
  const norm = normalizeMonthToken(token);
  if (!norm) return null;
  if (MONTH_MAP[norm] !== undefined) return MONTH_MAP[norm];
  for (const [key, val] of Object.entries(MONTH_MAP)) {
    if (norm.startsWith(key) || key.startsWith(norm)) {
      return val;
    }
  }
  return null;
}

function extractClockTime(
  sourceText?: string,
  defaultHour = 6,
  defaultMinute = 30
): { hours: number; minutes: number; explicit: boolean } {
  if (!sourceText) {
    return { hours: defaultHour, minutes: defaultMinute, explicit: false };
  }
  const match = sourceText.match(/\b(\d{1,2})\s*[h:]\s*(\d{2})?\b/i);
  if (match) {
    const h = parseInt(match[1], 10);
    const m = match[2] ? parseInt(match[2], 10) : 0;
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
      return { hours: h, minutes: m, explicit: true };
    }
  }
  return { hours: defaultHour, minutes: defaultMinute, explicit: false };
}

function parseCalendarYMD(dateStr: string): { year: number; month: number; day: number } | null {
  const trimmed = (dateStr || '').trim();
  if (!trimmed) return null;

  // 1. ISO date anywhere in string (e.g. "2026-12-12" or "Du 2026-12-12 (3j)")
  const isoMatch = trimmed.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (isoMatch) {
    const y = parseInt(isoMatch[1], 10);
    const m = parseInt(isoMatch[2], 10) - 1;
    const d = parseInt(isoMatch[3], 10);
    if (m >= 0 && m <= 11 && d >= 1 && d <= 31) {
      return { year: y, month: m, day: d };
    }
  }

  // 2. Slash date DD/MM/YYYY
  const slashMatch = trimmed.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/);
  if (slashMatch) {
    const d = parseInt(slashMatch[1], 10);
    const m = parseInt(slashMatch[2], 10) - 1;
    const y = parseInt(slashMatch[3], 10);
    if (m >= 0 && m <= 11 && d >= 1 && d <= 31) {
      return { year: y, month: m, day: d };
    }
  }

  // 3. Day + MonthName + Year (French, English, Arabic)
  const dmyMatch = trimmed.match(/(\d{1,2})\s+([^\d\s.,/]+)\.?\s+(\d{4})/);
  if (dmyMatch) {
    const day = parseInt(dmyMatch[1], 10);
    const month = resolveMonthIndex(dmyMatch[2]);
    const year = parseInt(dmyMatch[3], 10);
    if (month !== null && day >= 1 && day <= 31) {
      return { year, month, day };
    }
  }

  // 4. MonthName + Day, Year (English)
  const mdyMatch = trimmed.match(/([a-zA-Zéûîôàèùç]+)\.?\s+(\d{1,2}),?\s+(\d{4})/);
  if (mdyMatch) {
    const month = resolveMonthIndex(mdyMatch[1]);
    const day = parseInt(mdyMatch[2], 10);
    const year = parseInt(mdyMatch[3], 10);
    if (month !== null && day >= 1 && day <= 31) {
      return { year, month, day };
    }
  }

  // 5. Native Date fallback only when string looks like an ISO/RFC date
  if (/\d{4}/.test(trimmed)) {
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return {
        year: parsed.getFullYear(),
        month: parsed.getMonth(),
        day: parsed.getDate(),
      };
    }
  }

  return null;
}

export interface BookingCountdownInput {
  eventDate: string;
  shuttleDetail?: string;
  timestamp?: string;
  status?: Booking['status'];
}

export function parseBookingStartEnd(
  booking: BookingCountdownInput,
  nowMs = Date.now()
): { startTimestamp: number | null; endTimestamp: number | null; hasValidDate: boolean } {
  const timeFromShuttle = extractClockTime(booking.shuttleDetail, 6, 30);
  const timeFromEventDate = extractClockTime(booking.eventDate, 6, 30);
  const resolvedTime = timeFromShuttle.explicit
    ? timeFromShuttle
    : timeFromEventDate.explicit
    ? timeFromEventDate
    : { hours: 6, minutes: 30, explicit: false };

  const explicitYmd = parseCalendarYMD(booking.eventDate);
  if (explicitYmd) {
    const start = new Date(
      explicitYmd.year,
      explicitYmd.month,
      explicitYmd.day,
      resolvedTime.hours,
      resolvedTime.minutes,
      0,
      0
    );
    const end = new Date(
      explicitYmd.year,
      explicitYmd.month,
      explicitYmd.day,
      Math.max(18, resolvedTime.hours + 4),
      30,
      0,
      0
    );
    return {
      startTimestamp: start.getTime(),
      endTimestamp: end.getTime(),
      hasValidDate: true,
    };
  }

  // Shuttle-style date string with only departure time (e.g. "Départ 07h30")
  if (resolvedTime.explicit) {
    const refDate = parseCalendarYMD(booking.timestamp || '');
    const base = refDate
      ? new Date(refDate.year, refDate.month, refDate.day, resolvedTime.hours, resolvedTime.minutes, 0, 0)
      : new Date(nowMs);
    if (!refDate) {
      base.setHours(resolvedTime.hours, resolvedTime.minutes, 0, 0);
      if (base.getTime() < nowMs - 12 * 60 * 60 * 1000) {
        base.setDate(base.getDate() + 1);
      }
    }
    const startMs = base.getTime();
    return {
      startTimestamp: startMs,
      endTimestamp: startMs + 10 * 60 * 60 * 1000,
      hasValidDate: true,
    };
  }

  return { startTimestamp: null, endTimestamp: null, hasValidDate: false };
}

export function getExpeditionCountdownSnapshot(
  booking: BookingCountdownInput,
  nowMs = Date.now()
): ExpeditionCountdownSnapshot {
  const { startTimestamp, endTimestamp, hasValidDate } = parseBookingStartEnd(booking, nowMs);

  if (booking.status === 'USED') {
    return {
      state: 'COMPLETED',
      hasValidDate,
      startTimestamp,
      endTimestamp,
      remainingMs: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    };
  }

  if (!hasValidDate || startTimestamp === null) {
    return {
      state: 'DATE_TBD',
      hasValidDate: false,
      startTimestamp: null,
      endTimestamp: null,
      remainingMs: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    };
  }

  const diffMs = startTimestamp - nowMs;

  if (diffMs > 0) {
    const totalSeconds = Math.floor(diffMs / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return {
      state: diffMs <= 24 * 60 * 60 * 1000 ? 'STARTING_SOON' : 'UPCOMING',
      hasValidDate: true,
      startTimestamp,
      endTimestamp,
      remainingMs: diffMs,
      days,
      hours,
      minutes,
      seconds,
    };
  }

  if (endTimestamp !== null && nowMs <= endTimestamp) {
    return {
      state: 'IN_PROGRESS',
      hasValidDate: true,
      startTimestamp,
      endTimestamp,
      remainingMs: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    };
  }

  return {
    state: 'COMPLETED',
    hasValidDate: true,
    startTimestamp,
    endTimestamp,
    remainingMs: 0,
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  };
}

export function padCountdownUnit(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, '0');
}
