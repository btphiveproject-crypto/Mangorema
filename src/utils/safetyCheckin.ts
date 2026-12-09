/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SafetyCheckinSession, TrustedContact } from '../types';

export function computeDeadlineTimestamp(minutesFromNow: number, nowMs: number = Date.now()): number {
  const safeMinutes = Math.min(24 * 60, Math.max(5, Math.round(Number(minutesFromNow) || 60)));
  return nowMs + safeMinutes * 60 * 1000;
}

export function formatDeadlineClockLabel(deadlineAtMs: number): string {
  try {
    return new Date(deadlineAtMs).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '--:--';
  }
}

export function formatSafetyCountdown(deadlineAtMs: number, nowMs: number = Date.now()): {
  isOverdue: boolean;
  formatted: string;
  remainingMs: number;
} {
  const diff = deadlineAtMs - nowMs;
  const isOverdue = diff <= 0;
  const absSec = Math.floor(Math.abs(diff) / 1000);
  const hours = Math.floor(absSec / 3600);
  const minutes = Math.floor((absSec % 3600) / 60);
  const seconds = absSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  const formatted =
    hours > 0
      ? `${hours}:${pad(minutes)}:${pad(seconds)}`
      : `${pad(minutes)}:${pad(seconds)}`;
  return { isOverdue, formatted, remainingMs: diff };
}

export function isSafetySessionOverdue(
  session: Pick<SafetyCheckinSession, 'status' | 'deadlineAtMs'>,
  nowMs: number = Date.now()
): boolean {
  return session.status === 'ACTIVE' && nowMs >= session.deadlineAtMs;
}

export function buildOverdueAlertPayload(params: {
  session: SafetyCheckinSession;
  explorerName: string;
  lastCoords: [number, number];
}): {
  incidentTitle: string;
  incidentDescription: string;
  mapsUrl: string;
  smsBody: string;
} {
  const { session, explorerName, lastCoords } = params;
  const lat = Number(lastCoords[0]).toFixed(5);
  const lng = Number(lastCoords[1]).toFixed(5);
  const mapsUrl = `https://maps.google.com/?q=${lat},${lng}`;
  const incidentTitle = `Retard check-in sentier : ${session.trailName}`;
  const incidentDescription = `${explorerName} n'a pas confirmé son retour avant ${
    session.deadlineLabel || formatDeadlineClockLabel(session.deadlineAtMs)
  } (${session.parkName}). Dernier point GPS transmis aux proches de confiance et aux écogardes : [${lat}, ${lng}].`;
  const smsBody = `ALERTE MANGOREMA - ${explorerName} n'a pas confirmé son retour sur "${session.trailName}" (${session.parkName}) avant ${
    session.deadlineLabel || formatDeadlineClockLabel(session.deadlineAtMs)
  }. Dernier GPS : ${mapsUrl} · Urgence Écogardes Gabon : 1404.`;
  return {
    incidentTitle,
    incidentDescription,
    mapsUrl,
    smsBody,
  };
}

export function buildTrustedContactDispatchLinks(params: {
  contacts: TrustedContact[];
  smsBody: string;
}): Array<{
  contactId: string;
  name: string;
  smsHref?: string;
  whatsappHref?: string;
  mailtoHref?: string;
}> {
  const encodedMsg = encodeURIComponent(params.smsBody);
  const encodedSubject = encodeURIComponent('Alerte retard check-in sentier - MANGOREMA');
  return params.contacts.map((contact) => {
    const digits = (contact.phoneNumber || '').replace(/[^\d+]/g, '');
    const waDigits = digits.replace(/^\+/, '');
    return {
      contactId: contact.id,
      name: contact.displayName,
      smsHref: digits ? `sms:${digits}?body=${encodedMsg}` : undefined,
      whatsappHref: waDigits ? `https://wa.me/${waDigits}?text=${encodedMsg}` : undefined,
      mailtoHref: contact.email
        ? `mailto:${encodeURIComponent(contact.email)}?subject=${encodedSubject}&body=${encodedMsg}`
        : undefined,
    };
  });
}
