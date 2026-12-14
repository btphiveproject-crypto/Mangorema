/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Booking, ExpeditionEvent } from '../src/types';

const clearTokenMock = vi.fn();

vi.mock('../src/firebase', () => ({
  clearGoogleAccessToken: () => clearTokenMock(),
}));

import {
  buildCalendarInputFromBooking,
  buildCalendarInputFromEvent,
  createGoogleCalendarEvent,
  fetchGoogleCalendarEvents,
  GABON_TIMEZONE,
  queryGoogleCalendarFreeBusy,
} from '../src/utils/googleCalendarService';

describe('Google Calendar Workspace Integration', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    clearTokenMock.mockReset();
  });

  it('builds a Libreville-timezone calendar event from a booking and filters invalid attendee emails', () => {
    const booking: Booking = {
      id: 'bk-1',
      refNumber: 'MANG-2026-9911',
      eventId: 'evt-1',
      eventTitle: 'Bivouac & Canopée Mondah',
      eventDate: '2026-12-20',
      location: 'Forêt de la Mondah',
      shuttleIncluded: true,
      shuttleDetail: 'PK8 -> Mondah',
      tentIncluded: true,
      guideIncluded: true,
      totalAmount: 24000,
      paymentMethod: 'AIRTEL',
      payerPhone: '+24107000001',
      status: 'CONFIRMED',
      qrCodeSeed: 'seed-bk-1',
      timestamp: '2026-12-09',
    };

    const payload = buildCalendarInputFromBooking(booking, 'fr', 'fr-FR', [
      'guide@mangorema.ga',
      'invalid-email',
      'guide@mangorema.ga',
      'proche@example.com',
    ]);

    expect(payload.summary).toContain('MANGOREMA');
    expect(payload.summary).toContain('MANG-2026-9911');
    expect(payload.timeZone).toBe(GABON_TIMEZONE);
    expect(payload.location).toContain('Forêt de la Mondah');
    expect(payload.attendeeEmails).toEqual(['guide@mangorema.ga', 'proche@example.com']);
    expect(payload.description).toContain('1488');
  });

  it('builds a calendar payload from an accommodation booking using eventDate', () => {
    const stayBooking: Booking = {
      id: 'bk-stay',
      refNumber: 'MANG-HOTEL-77',
      eventId: 'acc-1',
      eventTitle: 'Écolodge Pointe-Denis',
      eventDate: '2026-12-22',
      location: 'Pongara',
      shuttleIncluded: false,
      tentIncluded: false,
      guideIncluded: false,
      totalAmount: 95000,
      paymentMethod: 'MOOV',
      payerPhone: '+24106000002',
      status: 'CONFIRMED',
      qrCodeSeed: 'seed-bk-stay',
      timestamp: '2026-12-09',
    };

    const payload = buildCalendarInputFromBooking(stayBooking, 'en', 'en-US');
    expect(new Date(payload.endIso).getTime()).toBeGreaterThan(new Date(payload.startIso).getTime());
    expect(payload.summary).toContain('MANG-HOTEL-77');
  });

  it('builds a calendar payload from a catalog ExpeditionEvent', () => {
    const evt: ExpeditionEvent = {
      id: 'evt-1',
      title: 'Trek des Crêtes & Kinguélé',
      category: 'PUBLIC',
      date: '2026-12-28',
      location: 'Kinguélé',
      parkName: 'Monts de Cristal',
      coords: [0.46, 10.28],
      organizer: 'ANPN Guides',
      basePrice: 18000,
      description: 'Randonnée forestière et cascades.',
      duration: '1 journée',
      difficulty: 'Sportif',
      image: '/logo.jpg',
      elevation: '+450m',
      distance: '14 km',
    };

    const payload = buildCalendarInputFromEvent(evt, 'fr', 'fr-FR');
    expect(payload.summary).toContain('Trek des Crêtes');
    expect(payload.location).toContain('Monts de Cristal');
    expect(payload.timeZone).toBe('Africa/Libreville');
  });

  it('sends Bearer token when fetching events, querying FreeBusy, and creating events', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          items: [
            {
              id: 'ev-100',
              summary: '🌿 [MANGOREMA] Mondah (MANG-2026-9911)',
              start: { dateTime: '2026-12-20T06:30:00Z' },
              end: { dateTime: '2026-12-20T18:30:00Z' },
              status: 'confirmed',
            },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          calendars: {
            primary: { busy: [{ start: '2026-12-20T09:00:00Z', end: '2026-12-20T10:00:00Z' }] },
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          id: 'ev-new-1',
          summary: 'Sortie Pongara',
          start: { dateTime: '2026-12-21T07:00:00Z' },
          end: { dateTime: '2026-12-21T16:00:00Z' },
          status: 'confirmed',
        }),
      });

    vi.stubGlobal('fetch', fetchMock);

    const events = await fetchGoogleCalendarEvents('ya29.test-token');
    expect(events).toHaveLength(1);
    expect(events[0].isMangoremaEvent).toBe(true);
    expect(events[0].detectedBookingRef).toBe('MANG-2026-9911');

    const busy = await queryGoogleCalendarFreeBusy('ya29.test-token', {
      calendarId: 'primary',
      timeMinIso: '2026-12-20T00:00:00Z',
      timeMaxIso: '2026-12-20T23:59:59Z',
    });
    expect(busy).toHaveLength(1);

    const created = await createGoogleCalendarEvent('ya29.test-token', 'primary', {
      summary: 'Sortie Pongara',
      startIso: '2026-12-21T07:00:00Z',
      endIso: '2026-12-21T16:00:00Z',
    });
    expect(created.id).toBe('ev-new-1');

    for (const call of fetchMock.mock.calls) {
      expect(call[1].headers.Authorization).toBe('Bearer ya29.test-token');
    }
  });

  it('clears cached Google access token on 401/403 responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce({
        ok: false,
        status: 401,
        text: async () => 'Unauthorized',
      })
    );

    await expect(fetchGoogleCalendarEvents('expired-token')).rejects.toThrow(
      'TOKEN_EXPIRED_OR_DENIED'
    );
    expect(clearTokenMock).toHaveBeenCalledTimes(1);
  });
});
