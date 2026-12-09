/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Booking, ExpeditionEvent } from '../types';
import { getLocaleForLang, getStoredLanguage, pickLang } from '../contexts/LanguageContext';
import { localizeEvent } from '../i18n/catalogTranslations';

const LOCAL_AGENDA_AUTO_SYNC_KEY = 'mangorema_local_agenda_auto_sync';
const LOCAL_AGENDA_SYNCED_IDS_KEY = 'mangorema_local_agenda_synced_ids';
const LOCAL_AGENDA_LAST_SYNC_KEY = 'mangorema_local_agenda_last_sync';

/**
 * Parses French date formats like "Samedi 14 Nov 2026", "14 Nov 2026", "2026-11-14"
 */
export function parseEventDate(dateStr: string): { start: Date; end: Date } {
  const monthsAll: { [key: string]: number } = {
    jan: 0, janv: 0, janvier: 0, january: 0, يناير: 0,
    fev: 1, fév: 1, fevr: 1, févr: 1, fevrier: 1, février: 1, feb: 1, february: 1, فبراير: 1,
    mar: 2, mars: 2, march: 2, مارس: 2,
    avr: 3, avril: 3, apr: 3, april: 3, أبريل: 3, ابريل: 3,
    mai: 4, may: 4, مايو: 4,
    juin: 5, jun: 5, june: 5, يونيو: 5,
    juil: 6, juill: 6, juillet: 6, jul: 6, july: 6, يوليو: 6,
    aou: 7, août: 7, aout: 7, aug: 7, august: 7, أغسطس: 7, اغسطس: 7,
    sep: 8, sept: 8, septembre: 8, september: 8, سبتمبر: 8,
    oct: 9, octobre: 9, october: 9, أكتوبر: 9, اكتوبر: 9,
    nov: 10, novembre: 10, november: 10, نوفمبر: 10,
    dec: 11, déc: 11, decembre: 11, décembre: 11, december: 11, ديسمبر: 11,
  };

  const now = new Date();
  let year = now.getFullYear();
  let month = now.getMonth();
  let day = now.getDate();

  const isoEmbedded = dateStr.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  const match = !isoEmbedded ? dateStr.match(/(\d{1,2})\s+([^\d\s.,/]+)\.?\s+(\d{4})/i) : null;
  const enMatch = !isoEmbedded && !match ? dateStr.match(/([a-zA-Z]+)\.?\s+(\d{1,2}),?\s+(\d{4})/i) : null;
  if (isoEmbedded) {
    year = parseInt(isoEmbedded[1], 10);
    month = parseInt(isoEmbedded[2], 10) - 1;
    day = parseInt(isoEmbedded[3], 10);
  } else if (match) {
    day = parseInt(match[1], 10);
    const mStr = match[2].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    for (const [key, val] of Object.entries(monthsAll)) {
      if (mStr.startsWith(key)) {
        month = val;
        break;
      }
    }
    year = parseInt(match[3], 10);
  } else if (enMatch) {
    const mStr = enMatch[1].toLowerCase();
    for (const [key, val] of Object.entries(monthsAll)) {
      if (mStr.startsWith(key)) {
        month = val;
        break;
      }
    }
    day = parseInt(enMatch[2], 10);
    year = parseInt(enMatch[3], 10);
  } else {
    const isoDate = new Date(dateStr);
    if (!isNaN(isoDate.getTime())) {
      day = isoDate.getDate();
      month = isoDate.getMonth();
      year = isoDate.getFullYear();
    }
  }

  // Expedition start: 06:30 in Gabon (UTC+1)
  const start = new Date(year, month, day, 6, 30, 0);
  // Expedition end: Next day or same day evening at 18:30
  const end = new Date(year, month, day, 18, 30, 0);

  return { start, end };
}

/**
 * Formats a Date object to iCalendar UTC format: YYYYMMDDTHHMMSSZ
 */
function formatToICSDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}

function escapeIcsText(raw: string): string {
  return String(raw || '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeIcsUidToken(raw: string): string {
  return String(raw || 'event').replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 80);
}

/**
 * Generates an RFC 5545 compliant .ics string for a single booking
 */
export function generateBookingICS(booking: Booking): string {
  const lang = getStoredLanguage();
  const locale = getLocaleForLang(lang);
  const { start, end } = parseEventDate(booking.eventDate);
  const now = new Date();
  const dtStamp = formatToICSDate(now);
  const dtStart = formatToICSDate(start);
  const dtEnd = formatToICSDate(end);

  const cleanTitle = escapeIcsText(booking.eventTitle);
  const cleanLocation = escapeIcsText(`${booking.location}, Gabon`);
  const cleanUid = `${sanitizeIcsUidToken(booking.refNumber)}-${start.getTime()}@mangorema.ga`;

  const descriptionLines = [
    pickLang(lang, 'EXPÉDITION GABON - MANGOREMA', 'GABON EXPEDITION - MANGOREMA', 'رحلة الغابون - MANGOREMA'),
    `${pickLang(lang, 'Référence Billet :', 'Ticket Reference:', 'مرجع التذكرة:')} ${escapeIcsText(booking.refNumber)}`,
    `${pickLang(lang, 'Date :', 'Date:', 'التاريخ:')} ${escapeIcsText(booking.eventDate)}`,
    `${pickLang(lang, 'Lieu :', 'Location:', 'الموقع:')} ${escapeIcsText(booking.location)}`,
    booking.shuttleIncluded
      ? `${pickLang(lang, 'Navette A/R incluse :', 'Round-trip Shuttle:', 'النقل ذهاباً وإياباً:')} ${escapeIcsText(
          booking.shuttleDetail || pickLang(lang, 'Oui', 'Yes', 'نعم')
        )}`
      : pickLang(lang, 'Navette : Non incluse', 'Shuttle: Not included', 'النقل: غير مشمول'),
    booking.tentIncluded
      ? pickLang(lang, 'Hébergement : Tente bivouac fournie', 'Lodging: Bivouac tent included', 'المبيت: خيمة تخييم متوفرة')
      : pickLang(lang, 'Tente : Équipement personnel', 'Tent: Personal gear', 'الخيمة: معدات شخصية'),
    booking.guideIncluded
      ? pickLang(
          lang,
          'Accompagnement : Écoguide agréé ANPN inclus',
          'Guiding: Certified ANPN Eco-guide included',
          'الإرشاد: مرشد بيئي معتمد من ANPN مشمول'
        )
      : '',
    `${pickLang(lang, 'Montant réglé :', 'Amount paid:', 'المبلغ المدفوع:')} ${booking.totalAmount.toLocaleString(locale)} FCFA (${escapeIcsText(booking.paymentMethod)})`,
    pickLang(lang, 'Contact Sécurité ANPN : 1488 (Libreville)', 'ANPN Safety Contact: 1488 (Libreville)', 'طوارئ ANPN: 1488 (ليبرفيل)'),
    pickLang(lang, "Pass numérique disponible dans l'application MANGOREMA.", 'Digital pass available in MANGOREMA app.', 'التذكرة الرقمية متوفرة في تطبيق MANGOREMA.'),
  ]
    .filter(Boolean)
    .join('\\n');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MANGOREMA Gabon//Expeditions Calendar 1.0//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${pickLang(lang, 'MANGOREMA Expéditions', 'MANGOREMA Expeditions', 'رحلات MANGOREMA')}`,
    'X-WR-TIMEZONE:Africa/Libreville',
    'BEGIN:VEVENT',
    `UID:${cleanUid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:🌿 [MANGOREMA] ${cleanTitle}`,
    `DESCRIPTION:${descriptionLines}`,
    `LOCATION:${cleanLocation}`,
    'STATUS:CONFIRMED',
    'TRANSP:OPAQUE',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${pickLang(
      lang,
      'Rappel départ expédition MANGOREMA demain ! Pensez à votre checklist bivouac.',
      'MANGOREMA expedition departure tomorrow! Check your bivouac gear checklist.',
      'تذكير: انطلاق رحلة MANGOREMA غداً! تحقق من قائمة معدات التخييم.'
    )}`,
    'TRIGGER:-P1D',
    'END:VALARM',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${pickLang(
      lang,
      'Départ navette MANGOREMA dans 2 heures. Contrôlez votre Pass QR.',
      'MANGOREMA shuttle departs in 2 hours. Keep your QR Pass ready.',
      'تغادر حافلة MANGOREMA خلال ساعتين. جهز رمز QR الخاص بتذكرتك.'
    )}`,
    'TRIGGER:-PT2H',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

/**
 * Generates an RFC 5545 compliant .ics string combining multiple bookings
 */
export function generateAllBookingsICS(bookings: Booking[]): string {
  const lang = getStoredLanguage();
  const locale = getLocaleForLang(lang);
  const now = new Date();
  const dtStamp = formatToICSDate(now);

  const eventsICS = bookings.map((b) => {
    const { start, end } = parseEventDate(b.eventDate);
    const dtStart = formatToICSDate(start);
    const dtEnd = formatToICSDate(end);
    const cleanTitle = escapeIcsText(b.eventTitle);
    const cleanLocation = escapeIcsText(`${b.location}, Gabon`);
    const cleanUid = `${sanitizeIcsUidToken(b.refNumber)}-${start.getTime()}@mangorema.ga`;

    const descriptionLines = [
      pickLang(lang, 'EXPÉDITION GABON - MANGOREMA', 'GABON EXPEDITION - MANGOREMA', 'رحلة الغابون - MANGOREMA'),
      `${pickLang(lang, 'Référence Billet :', 'Ticket Reference:', 'مرجع التذكرة:')} ${escapeIcsText(b.refNumber)}`,
      `${pickLang(lang, 'Date :', 'Date:', 'التاريخ:')} ${escapeIcsText(b.eventDate)}`,
      `${pickLang(lang, 'Lieu :', 'Location:', 'الموقع:')} ${escapeIcsText(b.location)}`,
      b.shuttleIncluded
        ? `${pickLang(lang, 'Navette A/R :', 'Round-trip Shuttle:', 'النقل ذهاباً وإياباً:')} ${escapeIcsText(
            b.shuttleDetail || pickLang(lang, 'Incluse', 'Included', 'مشمول')
          )}`
        : '',
      b.tentIncluded ? pickLang(lang, 'Tente bivouac incluse', 'Bivouac tent included', 'خيمة تخييم مشمولة') : '',
      `${pickLang(lang, 'Montant réglé :', 'Amount paid:', 'المبلغ المدفوع:')} ${b.totalAmount.toLocaleString(locale)} FCFA (${escapeIcsText(b.paymentMethod)})`,
      pickLang(lang, "Pass numérique disponible sur l'application MANGOREMA.", 'Digital pass available on MANGOREMA app.', 'التذكرة الرقمية متوفرة على تطبيق MANGOREMA.'),
    ]
      .filter(Boolean)
      .join('\\n');

    return [
      'BEGIN:VEVENT',
      `UID:${cleanUid}`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART:${dtStart}`,
      `DTEND:${dtEnd}`,
      `SUMMARY:🌿 [MANGOREMA] ${cleanTitle}`,
      `DESCRIPTION:${descriptionLines}`,
      `LOCATION:${cleanLocation}`,
      'STATUS:CONFIRMED',
      'TRANSP:OPAQUE',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${pickLang(lang, 'Rappel expédition MANGOREMA demain !', 'MANGOREMA expedition reminder tomorrow!', 'تذكير: رحلة MANGOREMA غداً!')}`,
      'TRIGGER:-P1D',
      'END:VALARM',
      'END:VEVENT',
    ].join('\r\n');
  }).join('\r\n');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MANGOREMA Gabon//Expeditions Calendar 1.0//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${pickLang(lang, 'MANGOREMA Mes Expéditions', 'MANGOREMA My Expeditions', 'رحلاتي مع MANGOREMA')}`,
    'X-WR-TIMEZONE:Africa/Libreville',
    eventsICS,
    'END:VCALENDAR',
  ].join('\r\n');
}

/**
 * Triggers a browser download of the .ics file
 */
export function downloadICS(filename: string, icsContent: string): void {
  const safeBase = filename.replace(/[^a-zA-Z0-9_.-]/g, '_');
  const safeName = safeBase.endsWith('.ics') ? safeBase : `${safeBase}.ics`;
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', safeName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Builds a direct Google Calendar Web URL for 1-click addition
 */
export function getGoogleCalendarUrl(booking: Booking): string {
  const lang = getStoredLanguage();
  const locale = getLocaleForLang(lang);
  const { start, end } = parseEventDate(booking.eventDate);
  const dtStart = formatToICSDate(start);
  const dtEnd = formatToICSDate(end);
  const yes = pickLang(lang, 'Oui', 'Yes', 'نعم');
  const no = pickLang(lang, 'Non', 'No', 'لا');
  const text = encodeURIComponent(`🌿 [MANGOREMA] ${booking.eventTitle}`);
  const details = encodeURIComponent(
    `${pickLang(lang, 'Billet MANGOREMA :', 'MANGOREMA Ticket:', 'تذكرة MANGOREMA:')} ${booking.refNumber}\n${pickLang(lang, 'Lieu :', 'Location:', 'الموقع:')} ${booking.location}\n${pickLang(lang, 'Date :', 'Date:', 'التاريخ:')} ${booking.eventDate}\n${pickLang(lang, 'Navette :', 'Shuttle:', 'النقل:')} ${booking.shuttleIncluded ? yes : no}\n${pickLang(lang, 'Tente :', 'Tent:', 'الخيمة:')} ${booking.tentIncluded ? yes : no}\n${pickLang(lang, 'Montant :', 'Amount:', 'المبلغ:')} ${booking.totalAmount.toLocaleString(locale)} FCFA\nApp MANGOREMA Gabon`
  );
  const location = encodeURIComponent(`${booking.location}, Gabon`);

  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&dates=${dtStart}/${dtEnd}&details=${details}&location=${location}`;
}

/**
 * Generates an RFC 5545 compliant .ics string for a single upcoming ExpeditionEvent
 */
export function generateEventICS(rawEvent: ExpeditionEvent): string {
  const lang = getStoredLanguage();
  const locale = getLocaleForLang(lang);
  const event = localizeEvent(rawEvent, lang);
  const { start, end } = parseEventDate(rawEvent.date);
  const dtStamp = formatToICSDate(new Date());
  const dtStart = formatToICSDate(start);
  const dtEnd = formatToICSDate(end);

  const cleanTitle = escapeIcsText(event.title);
  const cleanLocation = escapeIcsText(`${event.parkName}, ${event.location}, Gabon`);
  const cleanUid = `evt-${sanitizeIcsUidToken(event.id)}-${start.getTime()}@mangorema.ga`;

  const descriptionLines = [
    pickLang(lang, 'EXPÉDITION MANGOREMA GABON', 'MANGOREMA GABON EXPEDITION', 'رحلة MANGOREMA الغابون'),
    `${pickLang(lang, 'Parc / Zone :', 'Park / Zone:', 'المنتزه / المنطقة:')} ${escapeIcsText(event.parkName)}`,
    `${pickLang(lang, 'Date :', 'Date:', 'التاريخ:')} ${escapeIcsText(event.date)}`,
    `${pickLang(lang, 'Durée :', 'Duration:', 'المدة:')} ${escapeIcsText(event.duration)} · ${pickLang(lang, 'Difficulté :', 'Difficulty:', 'الصعوبة:')} ${escapeIcsText(event.difficulty)} (${escapeIcsText(event.distance)})`,
    `${pickLang(lang, 'Organisateur :', 'Organizer:', 'المنظم:')} ${escapeIcsText(event.organizer)}`,
    `${pickLang(lang, 'Tarif :', 'Price:', 'التعريفة:')} ${
      event.basePrice === 0
        ? pickLang(lang, 'Gratuit (Éco-volontariat)', 'Free (Eco-volunteering)', 'مجاني (تطوع بيئي)')
        : `${event.basePrice.toLocaleString(locale)} FCFA`
    }`,
    escapeIcsText(event.description),
  ]
    .filter(Boolean)
    .join('\\n');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MANGOREMA Gabon//Expeditions Explorer Calendar 1.0//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${pickLang(lang, 'MANGOREMA Expéditions À Venir', 'MANGOREMA Upcoming Expeditions', 'رحلات MANGOREMA القادمة')}`,
    'X-WR-TIMEZONE:Africa/Libreville',
    'BEGIN:VEVENT',
    `UID:${cleanUid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:🌿 [MANGOREMA] ${cleanTitle}`,
    `DESCRIPTION:${descriptionLines}`,
    `LOCATION:${cleanLocation}`,
    'STATUS:CONFIRMED',
    'TRANSP:OPAQUE',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${pickLang(
      lang,
      `Départ expédition ${cleanTitle} demain ! Préparez votre sac et checklist.`,
      `Expedition ${cleanTitle} departs tomorrow! Prepare your pack and checklist.`,
      `انطلاق رحلة ${cleanTitle} غداً! جهز حقيبتك وقائمة المعدات.`
    )}`,
    'TRIGGER:-P1D',
    'END:VALARM',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${pickLang(
      lang,
      `Rappel H-2 : ${cleanTitle} (${escapeIcsText(event.location)}).`,
      `2h Reminder: ${cleanTitle} (${escapeIcsText(event.location)}).`,
      `تذكير قبل ساعتين: ${cleanTitle} (${escapeIcsText(event.location)}).`
    )}`,
    'TRIGGER:-PT2H',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

/**
 * Generates an RFC 5545 compliant .ics file combining multiple upcoming expeditions
 */
export function generateAllEventsICS(events: ExpeditionEvent[]): string {
  const lang = getStoredLanguage();
  const locale = getLocaleForLang(lang);
  const dtStamp = formatToICSDate(new Date());

  const vEvents = events
    .map((rawEvt) => {
      const evt = localizeEvent(rawEvt, lang);
      const { start, end } = parseEventDate(rawEvt.date);
      const dtStart = formatToICSDate(start);
      const dtEnd = formatToICSDate(end);
      const cleanTitle = escapeIcsText(evt.title);
      const cleanLocation = escapeIcsText(`${evt.parkName}, ${evt.location}, Gabon`);
      const cleanUid = `evt-${sanitizeIcsUidToken(evt.id)}-${start.getTime()}@mangorema.ga`;

      const descriptionLines = [
        pickLang(lang, 'EXPÉDITION MANGOREMA GABON', 'MANGOREMA GABON EXPEDITION', 'رحلة MANGOREMA الغابون'),
        `${pickLang(lang, 'Parc :', 'Park:', 'المنتزه:')} ${escapeIcsText(evt.parkName)}`,
        `${pickLang(lang, 'Date :', 'Date:', 'التاريخ:')} ${escapeIcsText(evt.date)}`,
        `${pickLang(lang, 'Durée :', 'Duration:', 'المدة:')} ${escapeIcsText(evt.duration)} · ${pickLang(lang, 'Difficulté :', 'Difficulty:', 'الصعوبة:')} ${escapeIcsText(evt.difficulty)}`,
        `${pickLang(lang, 'Tarif :', 'Price:', 'التعريفة:')} ${
          evt.basePrice === 0
            ? pickLang(lang, 'Gratuit', 'Free', 'مجاني')
            : `${evt.basePrice.toLocaleString(locale)} FCFA`
        }`,
      ].join('\\n');

      return [
        'BEGIN:VEVENT',
        `UID:${cleanUid}`,
        `DTSTAMP:${dtStamp}`,
        `DTSTART:${dtStart}`,
        `DTEND:${dtEnd}`,
        `SUMMARY:🌿 [MANGOREMA] ${cleanTitle}`,
        `DESCRIPTION:${descriptionLines}`,
        `LOCATION:${cleanLocation}`,
        'STATUS:CONFIRMED',
        'TRANSP:OPAQUE',
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        `DESCRIPTION:${pickLang(
          lang,
          `Rappel expédition MANGOREMA demain : ${cleanTitle}`,
          `MANGOREMA expedition tomorrow: ${cleanTitle}`,
          `تذكير رحلة MANGOREMA غداً: ${cleanTitle}`
        )}`,
        'TRIGGER:-P1D',
        'END:VALARM',
        'END:VEVENT',
      ].join('\r\n');
    })
    .join('\r\n');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MANGOREMA Gabon//Expeditions Explorer Calendar 1.0//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${pickLang(lang, 'MANGOREMA Expéditions À Venir', 'MANGOREMA Upcoming Expeditions', 'رحلات MANGOREMA القادمة')}`,
    'X-WR-TIMEZONE:Africa/Libreville',
    vEvents,
    'END:VCALENDAR',
  ].join('\r\n');
}

/**
 * Builds a direct Google Calendar Web URL for 1-click addition of an ExpeditionEvent
 */
export function getEventGoogleCalendarUrl(rawEvent: ExpeditionEvent): string {
  const lang = getStoredLanguage();
  const locale = getLocaleForLang(lang);
  const event = localizeEvent(rawEvent, lang);
  const { start, end } = parseEventDate(rawEvent.date);
  const dtStart = formatToICSDate(start);
  const dtEnd = formatToICSDate(end);
  const text = encodeURIComponent(`🌿 [MANGOREMA] ${event.title}`);
  const details = encodeURIComponent(
    `${event.description}\n\n${pickLang(lang, 'Parc :', 'Park:', 'المنتزه:')} ${event.parkName}\n${pickLang(lang, 'Durée :', 'Duration:', 'المدة:')} ${event.duration} · ${pickLang(lang, 'Difficulté :', 'Difficulty:', 'الصعوبة:')} ${event.difficulty} (${event.distance})\n${pickLang(lang, 'Tarif :', 'Price:', 'التعريفة:')} ${
      event.basePrice === 0
        ? pickLang(lang, 'Gratuit', 'Free', 'مجاني')
        : `${event.basePrice.toLocaleString(locale)} FCFA`
    }\nApp MANGOREMA Gabon`
  );
  const location = encodeURIComponent(`${event.parkName}, ${event.location}, Gabon`);

  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&dates=${dtStart}/${dtEnd}&details=${details}&location=${location}`;
}

export function getLocalAgendaAutoSync(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(LOCAL_AGENDA_AUTO_SYNC_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setLocalAgendaAutoSync(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_AGENDA_AUTO_SYNC_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

export function getSyncedLocalEventIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_AGENDA_SYNCED_IDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function markEventsSyncedLocalAgenda(eventIds: string[]): string[] {
  const merged = Array.from(new Set([...getSyncedLocalEventIds(), ...eventIds]));
  if (typeof window !== 'undefined') {
    try {
      const locale = getLocaleForLang(getStoredLanguage());
      localStorage.setItem(LOCAL_AGENDA_SYNCED_IDS_KEY, JSON.stringify(merged));
      const nowLabel = new Date().toLocaleTimeString(locale, {
        hour: '2-digit',
        minute: '2-digit',
      });
      localStorage.setItem(LOCAL_AGENDA_LAST_SYNC_KEY, nowLabel);
    } catch {
      // ignore storage errors
    }
  }
  return merged;
}

export function getLastLocalAgendaSyncAt(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(LOCAL_AGENDA_LAST_SYNC_KEY);
  } catch {
    return null;
  }
}
