/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import {
  getExpeditionCountdownSnapshot,
  padCountdownUnit,
  parseBookingStartEnd,
} from '../src/utils/expeditionCountdown';

describe('Expedition Countdown Utility', () => {
  it('parses French, English, Arabic, slash, and embedded ISO booking dates', () => {
    const fr = parseBookingStartEnd({ eventDate: 'Samedi 12 Déc 2026' });
    const en = parseBookingStartEnd({ eventDate: 'Sat, Dec 12, 2026' });
    const ar = parseBookingStartEnd({ eventDate: 'السبت 12 ديسمبر 2026' });
    const isoRange = parseBookingStartEnd({ eventDate: 'Du 2026-12-12 (3j)' });
    const slash = parseBookingStartEnd({ eventDate: '12/12/2026' });

    expect(fr.hasValidDate).toBe(true);
    expect(fr.startTimestamp).toBe(new Date(2026, 11, 12, 6, 30, 0, 0).getTime());
    expect(en.startTimestamp).toBe(fr.startTimestamp);
    expect(ar.startTimestamp).toBe(fr.startTimestamp);
    expect(isoRange.startTimestamp).toBe(fr.startTimestamp);
    expect(slash.startTimestamp).toBe(fr.startTimestamp);
  });

  it('uses explicit shuttle departure clock time when available', () => {
    const parsed = parseBookingStartEnd({
      eventDate: 'Ven 18 Déc 2026',
      shuttleDetail: 'Navette Charbonnages 07h45',
    });

    expect(parsed.hasValidDate).toBe(true);
    expect(parsed.startTimestamp).toBe(new Date(2026, 11, 18, 7, 45, 0, 0).getTime());
  });

  it('computes exact UPCOMING days, hours, minutes, and seconds', () => {
    const targetStart = new Date(2026, 11, 12, 6, 30, 0, 0).getTime();
    const nowMs = targetStart - ((5 * 86400 + 3 * 3600 + 27 * 60 + 42) * 1000);

    const snapshot = getExpeditionCountdownSnapshot(
      { eventDate: 'Samedi 12 Déc 2026', status: 'CONFIRMED' },
      nowMs
    );

    expect(snapshot.state).toBe('UPCOMING');
    expect(snapshot.days).toBe(5);
    expect(snapshot.hours).toBe(3);
    expect(snapshot.minutes).toBe(27);
    expect(snapshot.seconds).toBe(42);
    expect(padCountdownUnit(snapshot.days)).toBe('05');
    expect(padCountdownUnit(snapshot.hours)).toBe('03');
  });

  it('switches to STARTING_SOON within 24 hours of departure', () => {
    const targetStart = new Date(2026, 11, 12, 6, 30, 0, 0).getTime();
    const nowMs = targetStart - ((12 * 3600 + 15 * 60 + 9) * 1000);

    const snapshot = getExpeditionCountdownSnapshot(
      { eventDate: 'Samedi 12 Déc 2026', status: 'CONFIRMED' },
      nowMs
    );

    expect(snapshot.state).toBe('STARTING_SOON');
    expect(snapshot.days).toBe(0);
    expect(snapshot.hours).toBe(12);
    expect(snapshot.minutes).toBe(15);
    expect(snapshot.seconds).toBe(9);
  });

  it('detects IN_PROGRESS during the expedition window and COMPLETED after', () => {
    const targetStart = new Date(2026, 11, 12, 6, 30, 0, 0).getTime();

    const during = getExpeditionCountdownSnapshot(
      { eventDate: 'Samedi 12 Déc 2026', status: 'CONFIRMED' },
      targetStart + 2 * 3600 * 1000
    );
    expect(during.state).toBe('IN_PROGRESS');
    expect(during.remainingMs).toBe(0);

    const after = getExpeditionCountdownSnapshot(
      { eventDate: 'Samedi 12 Déc 2026', status: 'CONFIRMED' },
      targetStart + 20 * 3600 * 1000
    );
    expect(after.state).toBe('COMPLETED');
  });

  it('treats USED passes as COMPLETED and unscheduled dates as DATE_TBD', () => {
    const targetStart = new Date(2026, 11, 12, 6, 30, 0, 0).getTime();

    const used = getExpeditionCountdownSnapshot(
      { eventDate: 'Samedi 12 Déc 2026', status: 'USED' },
      targetStart - 48 * 3600 * 1000
    );
    expect(used.state).toBe('COMPLETED');

    const tbd = getExpeditionCountdownSnapshot(
      { eventDate: 'À confirmer', status: 'CONFIRMED' },
      targetStart
    );
    expect(tbd.state).toBe('DATE_TBD');
    expect(tbd.hasValidDate).toBe(false);
  });
});
