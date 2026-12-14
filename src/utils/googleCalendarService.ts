/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { clearGoogleAccessToken } from '../firebase';
import { AppLanguage, Booking, ExpeditionEvent } from '../types';
import { getLocaleForLang, getStoredLanguage, pickLang } from '../contexts/LanguageContext';
import { localizeEvent } from '../i18n/catalogTranslations';
import { parseEventDate } from './calendar';

const CALENDAR_API_BASE = 'https://www.googleapis.com/calendar/v3';
export const GABON_TIMEZONE = 'Africa/Libreville';

export interface GoogleCalendarListEntry {
  id: string;
  summary: string;
  description?: string;
  primary: boolean;
  accessRole: string;
  timeZone: string;
  backgroundColor?: string;
}

export interface GoogleCalendarAttendee {
  email: string;
  displayName?: string;
  responseStatus?: string;
}

export interface GoogleCalendarEventItem {
  id: string;
  calendarId: string;
  summary: string;
  description: string;
  location: string;
  startIso: string;
  endIso: string;
  allDay: boolean;
  htmlLink?: string;
  status: string;
  attendees: GoogleCalendarAttendee[];
  detectedBookingRef?: string;
  isMangoremaEvent: boolean;
}

export interface GoogleCalendarEventInput {
  summary: string;
  description?: string;
  location?: string;
  startIso: string;
  endIso: string;
  timeZone?: string;
  attendeeEmails?: string[];
  remindersMinutes?: number[];
}

export interface GoogleCalendarFreeBusySlot {
  start: string;
  end: string;
}

const STRICT_EMAIL_RE =
  /^[^\s@<>()[\]\\,;:"'\u0000-\u001F\u007F]+@[^\s@<>()[\]\\,;:"'\u0000-\u001F\u007F]+\.[^\s@<>()[\]\\,;:"'\u0000-\u001F\u007F]{2,}$/;

function cleanPlainText(raw: unknown, maxLen = 500): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function normalizeAttendeeEmails(rawEmails?: string[]): string[] {
  if (!Array.isArray(rawEmails)) return [];
  const seen = new Set<string>();
  const valid: string[] = [];
  for (const item of rawEmails) {
    const clean = typeof item === 'string' ? item.replace(/[\u0000-\u001F\u007F]/g, '').trim() : '';
    if (!clean || clean.length > 254 || !STRICT_EMAIL_RE.test(clean)) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    valid.push(clean);
    if (valid.length >= 20) break;
  }
  return valid;
}

function extractBookingRef(summary: string, description: string): string | undefined {
  const match = `${summary}\n${description}`.match(/\bMANG-[A-Z0-9-]{4,24}\b/i);
  return match ? match[0].toUpperCase() : undefined;
}

async function calendarFetch(
  url: string,
  accessToken: string,
  init: RequestInit = {}
): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers || {}),
    },
  });

  if (res.status === 401 || res.status === 403) {
    clearGoogleAccessToken();
    throw new Error('TOKEN_EXPIRED_OR_DENIED');
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    let apiMessage = '';
    try {
      const parsed = JSON.parse(errText) as { error?: { message?: string } };
      apiMessage = parsed.error?.message || '';
    } catch {
      apiMessage = '';
    }
    const lang = getStoredLanguage();
    throw new Error(
      apiMessage ||
        pickLang(
          lang,
          `Erreur Google Calendar (${res.status}).`,
          `Google Calendar error (${res.status}).`,
          `خطأ في تقويم Google (${res.status}).`
        )
    );
  }

  return res;
}

interface RawCalendarListResponse {
  items?: Array<{
    id?: string;
    summary?: string;
    description?: string;
    primary?: boolean;
    accessRole?: string;
    timeZone?: string;
    backgroundColor?: string;
  }>;
}

export async function fetchGoogleCalendarList(
  accessToken: string
): Promise<GoogleCalendarListEntry[]> {
  const res = await calendarFetch(
    `${CALENDAR_API_BASE}/users/me/calendarList?minAccessRole=reader&maxResults=30`,
    accessToken
  );
  const data = (await res.json()) as RawCalendarListResponse;
  const items = Array.isArray(data.items) ? data.items : [];

  return items
    .filter((item): item is Required<Pick<typeof item, 'id'>> & typeof item => Boolean(item.id))
    .map((item) => ({
      id: item.id,
      summary: item.summary?.trim() || item.id,
      description: item.description?.trim() || undefined,
      primary: Boolean(item.primary),
      accessRole: item.accessRole || 'reader',
      timeZone: item.timeZone || GABON_TIMEZONE,
      backgroundColor: item.backgroundColor,
    }))
    .sort((a, b) => (a.primary === b.primary ? a.summary.localeCompare(b.summary) : a.primary ? -1 : 1));
}

interface RawCalendarEvent {
  id?: string;
  summary?: string;
  description?: string;
  location?: string;
  status?: string;
  htmlLink?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
  attendees?: Array<{
    email?: string;
    displayName?: string;
    responseStatus?: string;
  }>;
}

function mapRawEvent(raw: RawCalendarEvent, calendarId: string): GoogleCalendarEventItem | null {
  if (!raw.id || raw.status === 'cancelled') return null;
  const summary = raw.summary?.trim() || '(Sans titre)';
  const description = raw.description?.trim() || '';
  const location = raw.location?.trim() || '';
  const startIso = raw.start?.dateTime || raw.start?.date || '';
  const endIso = raw.end?.dateTime || raw.end?.date || startIso;
  if (!startIso) return null;

  const detectedBookingRef = extractBookingRef(summary, description);
  const isMangoremaEvent =
    Boolean(detectedBookingRef) ||
    /MANGOREMA/i.test(summary) ||
    /MANGOREMA/i.test(description);

  const attendees: GoogleCalendarAttendee[] = Array.isArray(raw.attendees)
    ? raw.attendees
        .filter((a): a is { email: string; displayName?: string; responseStatus?: string } =>
          Boolean(a.email && STRICT_EMAIL_RE.test(a.email))
        )
        .map((a) => ({
          email: a.email,
          displayName: a.displayName,
          responseStatus: a.responseStatus,
        }))
    : [];

  return {
    id: raw.id,
    calendarId,
    summary,
    description,
    location,
    startIso,
    endIso,
    allDay: Boolean(raw.start?.date && !raw.start?.dateTime),
    htmlLink:
      typeof raw.htmlLink === 'string' && raw.htmlLink.startsWith('https://')
        ? raw.htmlLink
        : undefined,
    status: raw.status || 'confirmed',
    attendees,
    detectedBookingRef,
    isMangoremaEvent,
  };
}

export async function fetchGoogleCalendarEvents(
  accessToken: string,
  options: {
    calendarId?: string;
    timeMinIso?: string;
    timeMaxIso?: string;
    query?: string;
    maxResults?: number;
  } = {}
): Promise<GoogleCalendarEventItem[]> {
  const calendarId = options.calendarId || 'primary';
  const now = new Date();
  const timeMin = options.timeMinIso || new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
  const timeMax =
    options.timeMaxIso || new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000).toISOString();

  const params = new URLSearchParams({
    singleEvents: 'true',
    orderBy: 'startTime',
    timeMin,
    timeMax,
    maxResults: String(Math.min(100, Math.max(5, options.maxResults || 40))),
  });

  const cleanQ = cleanPlainText(options.query, 120);
  if (cleanQ) {
    params.set('q', cleanQ);
  }

  const res = await calendarFetch(
    `${CALENDAR_API_BASE}/calendars/${encodeURIComponent(calendarId)}/events?${params.toString()}`,
    accessToken
  );
  const data = (await res.json()) as { items?: RawCalendarEvent[] };
  const items = Array.isArray(data.items) ? data.items : [];

  return items
    .map((item) => mapRawEvent(item, calendarId))
    .filter((item): item is GoogleCalendarEventItem => Boolean(item));
}

export async function queryGoogleCalendarFreeBusy(
  accessToken: string,
  params: {
    calendarId?: string;
    timeMinIso: string;
    timeMaxIso: string;
    timeZone?: string;
  }
): Promise<GoogleCalendarFreeBusySlot[]> {
  const calendarId = params.calendarId || 'primary';
  const res = await calendarFetch(`${CALENDAR_API_BASE}/freeBusy`, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      timeMin: params.timeMinIso,
      timeMax: params.timeMaxIso,
      timeZone: params.timeZone || GABON_TIMEZONE,
      items: [{ id: calendarId }],
    }),
  });

  const data = (await res.json()) as {
    calendars?: Record<string, { busy?: Array<{ start?: string; end?: string }> }>;
  };
  const busyList = data.calendars?.[calendarId]?.busy || [];
  return busyList
    .filter((slot): slot is { start: string; end: string } => Boolean(slot.start && slot.end))
    .map((slot) => ({ start: slot.start, end: slot.end }));
}

export async function createGoogleCalendarEvent(
  accessToken: string,
  calendarId: string,
  input: GoogleCalendarEventInput
): Promise<GoogleCalendarEventItem> {
  const summary = cleanPlainText(input.summary, 200);
  if (!summary) {
    throw new Error('Le titre de l’événement est requis.');
  }
  const timeZone = input.timeZone || GABON_TIMEZONE;
  const attendees = normalizeAttendeeEmails(input.attendeeEmails);
  const remindersMinutes = Array.isArray(input.remindersMinutes)
    ? input.remindersMinutes.filter((m) => Number.isFinite(m) && m >= 0 && m <= 40320)
    : [1440, 120];

  const payload = {
    summary,
    location: cleanPlainText(input.location, 300) || undefined,
    description: cleanPlainText(input.description, 4000) || undefined,
    start: {
      dateTime: input.startIso,
      timeZone,
    },
    end: {
      dateTime: input.endIso,
      timeZone,
    },
    ...(attendees.length > 0
      ? { attendees: attendees.map((email) => ({ email })) }
      : {}),
    reminders: {
      useDefault: false,
      overrides: remindersMinutes.slice(0, 5).map((minutes) => ({
        method: 'popup',
        minutes,
      })),
    },
  };

  const sendUpdates = attendees.length > 0 ? 'all' : 'none';
  const res = await calendarFetch(
    `${CALENDAR_API_BASE}/calendars/${encodeURIComponent(calendarId)}/events?sendUpdates=${sendUpdates}`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  const created = (await res.json()) as RawCalendarEvent;
  const mapped = mapRawEvent(created, calendarId);
  if (!mapped) {
    throw new Error('Réponse Google Calendar invalide après création.');
  }
  return mapped;
}

export async function updateGoogleCalendarEvent(
  accessToken: string,
  calendarId: string,
  eventId: string,
  patch: Partial<GoogleCalendarEventInput>
): Promise<GoogleCalendarEventItem> {
  const timeZone = patch.timeZone || GABON_TIMEZONE;
  const body: Record<string, unknown> = {};
  if (patch.summary !== undefined) {
    const clean = cleanPlainText(patch.summary, 200);
    if (!clean) throw new Error('Le titre de l’événement ne peut pas être vide.');
    body.summary = clean;
  }
  if (patch.location !== undefined) {
    body.location = cleanPlainText(patch.location, 300);
  }
  if (patch.description !== undefined) {
    body.description = cleanPlainText(patch.description, 4000);
  }
  if (patch.startIso) {
    body.start = { dateTime: patch.startIso, timeZone };
  }
  if (patch.endIso) {
    body.end = { dateTime: patch.endIso, timeZone };
  }
  if (patch.attendeeEmails !== undefined) {
    const attendees = normalizeAttendeeEmails(patch.attendeeEmails);
    body.attendees = attendees.map((email) => ({ email }));
  }

  const res = await calendarFetch(
    `${CALENDAR_API_BASE}/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`,
    accessToken,
    {
      method: 'PATCH',
      body: JSON.stringify(body),
    }
  );
  const updated = (await res.json()) as RawCalendarEvent;
  const mapped = mapRawEvent(updated, calendarId);
  if (!mapped) {
    throw new Error('Réponse Google Calendar invalide après mise à jour.');
  }
  return mapped;
}

export async function deleteGoogleCalendarEvent(
  accessToken: string,
  calendarId: string,
  eventId: string
): Promise<void> {
  await calendarFetch(
    `${CALENDAR_API_BASE}/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`,
    accessToken,
    { method: 'DELETE' }
  );
}

export async function createMangoremaCalendar(
  accessToken: string,
  summary = 'MANGOREMA — Expéditions Gabon',
  description = 'Agenda dédié aux expéditions, navettes et séjours écotouristiques MANGOREMA au Gabon.'
): Promise<GoogleCalendarListEntry> {
  const res = await calendarFetch(`${CALENDAR_API_BASE}/calendars`, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      summary: cleanPlainText(summary, 140) || 'MANGOREMA — Expéditions Gabon',
      description: cleanPlainText(description, 500),
      timeZone: GABON_TIMEZONE,
    }),
  });
  const created = (await res.json()) as {
    id?: string;
    summary?: string;
    description?: string;
    timeZone?: string;
  };
  if (!created.id) {
    throw new Error('Impossible de créer l’agenda Google secondaire.');
  }
  return {
    id: created.id,
    summary: created.summary || summary,
    description: created.description || description,
    primary: false,
    accessRole: 'owner',
    timeZone: created.timeZone || GABON_TIMEZONE,
  };
}

export function buildCalendarInputFromBooking(
  booking: Booking,
  lang?: AppLanguage,
  locale?: string,
  attendeeEmails?: string[]
): GoogleCalendarEventInput {
  const activeLang = lang || getStoredLanguage();
  const activeLocale = locale || getLocaleForLang(activeLang);
  const { start, end } = parseEventDate(booking.eventDate);

  const lines = [
    pickLang(activeLang, 'EXPÉDITION & PASS MANGOREMA GABON', 'MANGOREMA GABON PASS & EXPEDITION', 'تذكرة ورحلة MANGOREMA الغابون'),
    `${pickLang(activeLang, 'Référence :', 'Reference:', 'المرجع:')} ${booking.refNumber}`,
    `${pickLang(activeLang, 'Date :', 'Date:', 'التاريخ:')} ${booking.eventDate}`,
    `${pickLang(activeLang, 'Lieu :', 'Location:', 'الموقع:')} ${booking.location}`,
    booking.shuttleIncluded
      ? `${pickLang(activeLang, 'Navette :', 'Shuttle:', 'النقل:')} ${booking.shuttleDetail || pickLang(activeLang, 'Incluse', 'Included', 'مشمول')}`
      : '',
    booking.guideIncluded
      ? pickLang(activeLang, 'Écoguide agréé ANPN inclus', 'Certified ANPN eco-guide included', 'مرشد بيئي معتمد من ANPN مشمول')
      : '',
    `${pickLang(activeLang, 'Montant :', 'Amount:', 'المبلغ:')} ${booking.totalAmount.toLocaleString(activeLocale)} FCFA (${booking.paymentMethod})`,
    pickLang(activeLang, 'Urgences Écogardes ANPN : 1488', 'ANPN Ranger Emergency: 1488', 'طوارئ حراس ANPN: 1488'),
  ].filter(Boolean);

  return {
    summary: `🌿 [MANGOREMA] ${booking.eventTitle} (${booking.refNumber})`,
    location: `${booking.location}, Gabon`,
    description: lines.join('\n'),
    startIso: start.toISOString(),
    endIso: end.toISOString(),
    timeZone: GABON_TIMEZONE,
    attendeeEmails: normalizeAttendeeEmails(attendeeEmails),
    remindersMinutes: [1440, 120],
  };
}

export function buildCalendarInputFromEvent(
  rawEvent: ExpeditionEvent,
  lang?: AppLanguage,
  locale?: string,
  attendeeEmails?: string[]
): GoogleCalendarEventInput {
  const activeLang = lang || getStoredLanguage();
  const activeLocale = locale || getLocaleForLang(activeLang);
  const event = localizeEvent(rawEvent, activeLang);
  const { start, end } = parseEventDate(rawEvent.date);

  const lines = [
    event.description,
    '',
    `${pickLang(activeLang, 'Parc / Zone :', 'Park / Zone:', 'المنتزه:')} ${event.parkName}`,
    `${pickLang(activeLang, 'Durée :', 'Duration:', 'المدة:')} ${event.duration} · ${event.difficulty} (${event.distance})`,
    `${pickLang(activeLang, 'Organisateur :', 'Organizer:', 'المنظم:')} ${event.organizer}`,
    `${pickLang(activeLang, 'Tarif :', 'Price:', 'التعريفة:')} ${
      event.basePrice === 0
        ? pickLang(activeLang, 'Gratuit (Éco-volontariat)', 'Free (Eco-volunteering)', 'مجاني (تطوع بيئي)')
        : `${event.basePrice.toLocaleString(activeLocale)} FCFA`
    }`,
    'App MANGOREMA Gabon',
  ].filter(Boolean);

  return {
    summary: `🌿 [MANGOREMA] ${event.title}`,
    location: `${event.parkName}, ${event.location}, Gabon`,
    description: lines.join('\n'),
    startIso: start.toISOString(),
    endIso: end.toISOString(),
    timeZone: GABON_TIMEZONE,
    attendeeEmails: normalizeAttendeeEmails(attendeeEmails),
    remindersMinutes: [1440, 120],
  };
}
