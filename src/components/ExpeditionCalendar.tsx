/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { ExpeditionEvent, EventCategory } from '../types';
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  CalendarPlus,
  CalendarCheck,
  MapPin,
  Clock,
  ArrowRight,
  Sparkles,
  RefreshCw,
  ExternalLink,
  Filter,
  Check,
  X,
} from 'lucide-react';
import { CategoryIcon } from './CategoryIcon';
import {
  generateEventICS,
  generateAllEventsICS,
  downloadICS,
  getEventGoogleCalendarUrl,
  getLocalAgendaAutoSync,
  setLocalAgendaAutoSync,
  getSyncedLocalEventIds,
  markEventsSyncedLocalAgenda,
  getLastLocalAgendaSyncAt,
} from '../utils/calendar';
import { useLanguage } from '../contexts/LanguageContext';
import { localizeEvent } from '../i18n/catalogTranslations';

interface ExpeditionCalendarProps {
  events: ExpeditionEvent[];
  selectedPark: string;
  onSelectEvent: (event: ExpeditionEvent) => void;
}

type DateScopeFilter = 'upcoming' | 'month' | 'weekends' | 'all';
type CategoryFilter = 'ALL' | EventCategory;

const FRENCH_MONTHS = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre',
];

const SHORT_FRENCH_MONTHS = [
  'Jan',
  'Fév',
  'Mar',
  'Avr',
  'Mai',
  'Juin',
  'Juil',
  'Août',
  'Sept',
  'Oct',
  'Nov',
  'Déc',
];

const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

const MONTH_ALIASES: Record<string, number> = {
  jan: 0,
  janv: 0,
  janvier: 0,
  feb: 1,
  fev: 1,
  fevr: 1,
  fevrier: 1,
  mar: 2,
  mars: 2,
  avr: 3,
  avril: 3,
  apr: 3,
  mai: 4,
  may: 4,
  juin: 5,
  jun: 5,
  juil: 6,
  jul: 6,
  juillet: 6,
  aout: 7,
  aou: 7,
  aug: 7,
  sep: 8,
  sept: 8,
  septembre: 8,
  oct: 9,
  octobre: 9,
  nov: 10,
  novembre: 10,
  dec: 11,
  decembre: 11,
};

function normalizeStr(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Parses French expedition date strings ("Samedi 14 Nov 2026", "Samedi 05 Déc 2026")
 * or ISO dates ("2026-11-14") into a YYYY-MM-DD key.
 */
export function parseExpeditionDateKey(dateStr: string): string | null {
  if (!dateStr) return null;

  const isoMatch = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }

  const normalized = normalizeStr(dateStr).replace(/\./g, ' ');
  const tokens = normalized.split(/\s+/).filter(Boolean);

  let day: number | null = null;
  let monthIdx: number | null = null;
  let year: number | null = null;

  for (const token of tokens) {
    if (/^\d{4}$/.test(token)) {
      year = parseInt(token, 10);
    } else if (/^\d{1,2}$/.test(token) && day === null) {
      const parsedDay = parseInt(token, 10);
      if (parsedDay >= 1 && parsedDay <= 31) {
        day = parsedDay;
      }
    } else if (MONTH_ALIASES[token] !== undefined) {
      monthIdx = MONTH_ALIASES[token];
    }
  }

  if (day !== null && monthIdx !== null) {
    const resolvedYear = year ?? 2026;
    const mm = String(monthIdx + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    return `${resolvedYear}-${mm}-${dd}`;
  }

  return null;
}

function isWeekendDateKey(dateKey: string): boolean {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return false;
  const dayOfWeek = new Date(y, m - 1, d).getDay();
  return dayOfWeek === 0 || dayOfWeek === 6;
}

function formatShortChipDate(dateKey: string, locale: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  return new Date(y, m - 1, d).toLocaleDateString(locale, {
    day: '2-digit',
    month: 'short',
  });
}

function matchesParkFilter(evt: ExpeditionEvent, selectedPark: string): boolean {
  if (selectedPark === 'all') return true;
  const target = `${evt.parkName} ${evt.location}`.toLowerCase();
  if (selectedPark === 'mondah') return target.includes('mondah');
  if (selectedPark === 'ivindo') return target.includes('ivindo');
  if (selectedPark === 'denis') return target.includes('pongara') || target.includes('nyoni');
  return true;
}

export const ExpeditionCalendar: React.FC<ExpeditionCalendarProps> = ({
  events,
  selectedPark,
  onSelectEvent,
}) => {
  const { lang, locale, tr } = useLanguage();
  const monthNames = useMemo(
    () =>
      Array.from({ length: 12 }, (_, m) => {
        const name = new Intl.DateTimeFormat(locale, { month: 'long' }).format(new Date(2026, m, 1));
        return name.charAt(0).toUpperCase() + name.slice(1);
      }),
    [locale]
  );
  const shortMonthNames = useMemo(
    () =>
      Array.from({ length: 12 }, (_, m) => {
        const name = new Intl.DateTimeFormat(locale, { month: 'short' }).format(new Date(2026, m, 1));
        return name.charAt(0).toUpperCase() + name.slice(1);
      }),
    [locale]
  );
  const weekdays = useMemo(
    () => [
      tr('Lun', 'Mon', 'إث'),
      tr('Mar', 'Tue', 'ثل'),
      tr('Mer', 'Wed', 'أر'),
      tr('Jeu', 'Thu', 'خم'),
      tr('Ven', 'Fri', 'جم'),
      tr('Sam', 'Sat', 'سب'),
      tr('Dim', 'Sun', 'أح'),
    ],
    [tr]
  );
  const today = useMemo(() => new Date(), []);
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;

  const [viewYear, setViewYear] = useState<number>(2026);
  const [viewMonth, setViewMonth] = useState<number>(10); // Novembre 2026 (0-indexed)
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [dateScope, setDateScope] = useState<DateScopeFilter>('upcoming');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('ALL');

  // Local Agenda Sync State
  const [autoSyncEnabled, setAutoSyncEnabled] = useState<boolean>(() => getLocalAgendaAutoSync());
  const [syncedEventIds, setSyncedEventIds] = useState<string[]>(() => getSyncedLocalEventIds());
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(() => getLastLocalAgendaSyncAt());
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);

  const showSyncToast = useCallback((msg: string) => {
    setSyncFeedback(msg);
    setTimeout(() => setSyncFeedback(null), 4500);
  }, []);

  // Filter by selected park + category
  const categoryParkEvents = useMemo(() => {
    return events.filter((e) => {
      if (!matchesParkFilter(e, selectedPark)) return false;
      if (categoryFilter !== 'ALL' && e.category !== categoryFilter) return false;
      return true;
    });
  }, [events, selectedPark, categoryFilter]);

  // All upcoming events (>= todayKey) independent of month/grid cell click
  const allUpcomingEvents = useMemo(() => {
    return categoryParkEvents
      .map((evt) => ({ evt, dateKey: parseExpeditionDateKey(evt.date) }))
      .filter((item): item is { evt: ExpeditionEvent; dateKey: string } =>
        Boolean(item.dateKey && item.dateKey >= todayKey)
      )
      .sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  }, [categoryParkEvents, todayKey]);

  // Filter events matching both calendar period scope and category/park
  const scopeFilteredEntries = useMemo(() => {
    const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-`;
    return categoryParkEvents
      .map((evt) => ({ evt, dateKey: parseExpeditionDateKey(evt.date) }))
      .filter((item): item is { evt: ExpeditionEvent; dateKey: string } => {
        if (!item.dateKey) return false;
        if (dateScope === 'upcoming') return item.dateKey >= todayKey;
        if (dateScope === 'month') return item.dateKey.startsWith(monthPrefix);
        if (dateScope === 'weekends') {
          return item.dateKey >= todayKey && isWeekendDateKey(item.dateKey);
        }
        return true;
      })
      .sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  }, [categoryParkEvents, dateScope, viewYear, viewMonth, todayKey]);

  // Map YYYY-MM-DD -> ExpeditionEvent[] for calendar grid markers
  const eventsByDate = useMemo(() => {
    const map = new Map<string, ExpeditionEvent[]>();
    for (const evt of categoryParkEvents) {
      const key = parseExpeditionDateKey(evt.date);
      if (!key) continue;
      if (dateScope === 'weekends' && !isWeekendDateKey(key)) continue;
      if (dateScope === 'upcoming' && key < todayKey) continue;
      const existing = map.get(key) || [];
      existing.push(evt);
      map.set(key, existing);
    }
    return map;
  }, [categoryParkEvents, dateScope, todayKey]);

  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-`;
  const monthEventDates = useMemo(() => {
    return Array.from(eventsByDate.keys())
      .filter((k) => k.startsWith(monthPrefix))
      .sort();
  }, [eventsByDate, monthPrefix]);

  // Automatically sync newly appearing upcoming expeditions when auto-sync is active
  useEffect(() => {
    if (!autoSyncEnabled || allUpcomingEvents.length === 0) return;

    const unsynced = allUpcomingEvents
      .map((item) => item.evt)
      .filter((evt) => !syncedEventIds.includes(evt.id));

    if (unsynced.length === 0) return;

    const ics = generateAllEventsICS(unsynced);
    downloadICS('MANGOREMA_Agenda_Expeditions_A_Venir.ics', ics);
    const updatedIds = markEventsSyncedLocalAgenda(unsynced.map((e) => e.id));
    setSyncedEventIds(updatedIds);
    setLastSyncedAt(getLastLocalAgendaSyncAt());
    showSyncToast(
      tr(
        `Synchro automatique effectuée : ${unsynced.length} nouvelle(s) expédition(s) exportée(s) vers votre agenda local (.ics).`,
        `Auto-sync completed: ${unsynced.length} new expedition(s) exported to your local calendar (.ics).`,
        `تمت المزامنة التلقائية: تصدير ${unsynced.length} رحلة جديدة إلى تقويمك المحلي (.ics).`
      )
    );
  }, [autoSyncEnabled, allUpcomingEvents, syncedEventIds, showSyncToast, tr]);

  const handleToggleAutoSync = () => {
    const nextEnabled = !autoSyncEnabled;
    setAutoSyncEnabled(nextEnabled);
    setLocalAgendaAutoSync(nextEnabled);

    if (nextEnabled) {
      const upcomingList = allUpcomingEvents.map((i) => i.evt);
      const targets = upcomingList.length > 0 ? upcomingList : categoryParkEvents;
      if (targets.length > 0) {
        downloadICS('MANGOREMA_Agenda_Expeditions_A_Venir.ics', generateAllEventsICS(targets));
        const updated = markEventsSyncedLocalAgenda(targets.map((e) => e.id));
        setSyncedEventIds(updated);
        setLastSyncedAt(getLastLocalAgendaSyncAt());
        showSyncToast(
          tr(
            `Synchronisation automatique activée : ${targets.length} expédition(s) exportée(s) (.ics) vers votre agenda local.`,
            `Auto-sync enabled: ${targets.length} expedition(s) exported (.ics) to your local calendar.`,
            `تم تفعيل المزامنة التلقائية: تصدير ${targets.length} رحلة (.ics) إلى تقويمك المحلي.`
          )
        );
      } else {
        showSyncToast(
          tr(
            'Synchronisation automatique agenda local activée.',
            'Local calendar auto-sync enabled.',
            'تم تفعيل المزامنة التلقائية للتقويم المحلي.'
          )
        );
      }
    } else {
      showSyncToast(
        tr(
          'Synchronisation automatique mise en pause (export manuel toujours actif).',
          'Auto-sync paused (manual export remains available).',
          'تم إيقاف المزامنة التلقائية مؤقتًا (التصدير اليدوي متاح دائمًا).'
        )
      );
    }
  };

  const handleSyncSingleEventICS = (evt: ExpeditionEvent) => {
    const localized = localizeEvent(evt, lang);
    const safeSlug = evt.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .slice(0, 32);
    downloadICS(`MANGOREMA_${safeSlug}.ics`, generateEventICS(evt));
    const updated = markEventsSyncedLocalAgenda([evt.id]);
    setSyncedEventIds(updated);
    setLastSyncedAt(getLastLocalAgendaSyncAt());
    showSyncToast(
      tr(
        `« ${localized.title} » synchronisée vers votre agenda local (.ics).`,
        `"${localized.title}" synced to your local calendar (.ics).`,
        `تمت مزامنة « ${localized.title} » مع تقويمك المحلي (.ics).`
      )
    );
  };

  const handleSyncAllVisibleICS = () => {
    const targets = visibleExpeditions;
    if (targets.length === 0) return;
    downloadICS('MANGOREMA_Expeditions_Filtrees.ics', generateAllEventsICS(targets));
    const updated = markEventsSyncedLocalAgenda(targets.map((e) => e.id));
    setSyncedEventIds(updated);
    setLastSyncedAt(getLastLocalAgendaSyncAt());
    showSyncToast(
      tr(
        `${targets.length} expédition(s) exportée(s) vers votre agenda local (.ics).`,
        `${targets.length} expedition(s) exported to your local calendar (.ics).`,
        `تم تصدير ${targets.length} رحلة إلى تقويمك المحلي (.ics).`
      )
    );
  };

  const handleSelectDateChip = (dateKey: string) => {
    const [y, m] = dateKey.split('-').map(Number);
    if (y && m) {
      setViewYear(y);
      setViewMonth(m - 1);
    }
    setSelectedDateKey((prev) => (prev === dateKey ? null : dateKey));
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleResetMonth = () => {
    setViewYear(2026);
    setViewMonth(10);
  };

  // Build Monday-first calendar cells for (viewYear, viewMonth)
  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7;

    const cells: Array<{ day: number | null; dateKey: string | null }> = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ day: null, dateKey: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateKey = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(
        2,
        '0'
      )}`;
      cells.push({ day: d, dateKey });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ day: null, dateKey: null });
    }
    return cells;
  }, [viewYear, viewMonth]);

  // Visible expeditions list: if a calendar day is clicked, filter to that day; otherwise show scopeFilteredEntries
  const visibleExpeditions = useMemo(() => {
    if (selectedDateKey) {
      return categoryParkEvents.filter((e) => parseExpeditionDateKey(e.date) === selectedDateKey);
    }
    return scopeFilteredEntries.map((item) => item.evt);
  }, [selectedDateKey, categoryParkEvents, scopeFilteredEntries]);

  const syncedUpcomingCount = useMemo(
    () => allUpcomingEvents.filter((item) => syncedEventIds.includes(item.evt.id)).length,
    [allUpcomingEvents, syncedEventIds]
  );

  const totalMonthExpeditions = monthEventDates.reduce(
    (sum, k) => sum + (eventsByDate.get(k)?.length || 0),
    0
  );

  return (
    <section
      aria-label={tr(
        'Calendrier visuel des expéditions à venir et synchronisation agenda local',
        'Visual calendar of upcoming expeditions and local agenda sync',
        'التقويم المرئي للرحلات القادمة ومزامنة التقويم المحلي'
      )}
      className="bg-white dark:bg-slate-900/90 border border-amber-500/35 dark:border-amber-500/25 rounded-3xl p-4 space-y-3.5 shadow-lg dark:shadow-xl"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <CategoryIcon category="expeditions" size="sm" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 className="font-serif-display font-bold text-sm text-slate-900 dark:text-white truncate">
                {tr('Calendrier des Expéditions À Venir', 'Upcoming Expeditions Calendar', 'تقويم الرحلات القادمة')}
              </h3>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                {tr(`${allUpcomingEvents.length} à venir`, `${allUpcomingEvents.length} upcoming`, `${allUpcomingEvents.length} قادمة`)}
              </span>
            </div>
            <p className="text-[10px] text-slate-600 dark:text-slate-400">
              {totalMonthExpeditions > 0
                ? tr(
                    `${totalMonthExpeditions} départ(s) en ${monthNames[viewMonth]} · Filtrez par date & synchronisez`,
                    `${totalMonthExpeditions} departure(s) in ${monthNames[viewMonth]} · Filter by date & sync`,
                    `${totalMonthExpeditions} رحلات في ${monthNames[viewMonth]} · صفِّ حسب التاريخ وزامن`
                  )
                : tr(
                    `Aucun départ en ${monthNames[viewMonth]} · Naviguez vers ${shortMonthNames[11]} 2026`,
                    `No departures in ${monthNames[viewMonth]} · Browse to ${shortMonthNames[11]} 2026`,
                    `لا توجد رحلات في ${monthNames[viewMonth]} · انتقل إلى ${shortMonthNames[11]} 2026`
                  )}
            </p>
          </div>
        </div>

        {(viewYear !== 2026 || viewMonth !== 10) && (
          <button
            type="button"
            onClick={handleResetMonth}
            className="px-2.5 py-1 rounded-lg bg-stone-100 dark:bg-slate-950 border border-stone-200 dark:border-white/10 hover:border-amber-500/40 text-[10px] font-semibold text-amber-700 dark:text-amber-400 transition shrink-0"
          >
            {shortMonthNames[10]} 2026
          </button>
        )}
      </div>

      {/* Automatic Local Agenda Sync Control Strip */}
      <div className="bg-stone-50 dark:bg-slate-950/80 border border-amber-500/30 rounded-2xl p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                autoSyncEnabled
                  ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/40'
                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30'
              }`}
            >
              <CalendarCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-bold text-slate-900 dark:text-white block truncate">
                {tr('Synchro auto agenda local (.ics)', 'Local calendar auto-sync (.ics)', 'مزامنة تلقائية للتقويم (.ics)')}
              </span>
              <span className="text-[10px] text-slate-600 dark:text-slate-400 block truncate">
                {tr(
                  `${syncedUpcomingCount}/${allUpcomingEvents.length} à venir synchronisée(s)`,
                  `${syncedUpcomingCount}/${allUpcomingEvents.length} upcoming synced`,
                  `${syncedUpcomingCount}/${allUpcomingEvents.length} قادمة متزامنة`
                )}
                {lastSyncedAt ? tr(` · Dernière synchro ${lastSyncedAt}`, ` · Last sync ${lastSyncedAt}`, ` · آخر مزامنة ${lastSyncedAt}`) : ''}
              </span>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={autoSyncEnabled}
            onClick={handleToggleAutoSync}
            className={`w-11 h-6 rounded-full p-0.5 transition flex items-center shrink-0 ${
              autoSyncEnabled
                ? 'bg-emerald-500 justify-end shadow-sm'
                : 'bg-stone-300 dark:bg-slate-700 justify-start'
            }`}
            title={
              autoSyncEnabled
                ? tr('Désactiver la synchronisation automatique', 'Disable auto-sync', 'إيقاف المزامنة التلقائية')
                : tr('Activer la synchronisation automatique vers votre agenda local', 'Enable local calendar auto-sync', 'تفعيل المزامنة التلقائية للتقويم المحلي')
            }
          >
            <span className="w-5 h-5 rounded-full bg-white shadow" />
          </button>
        </div>

        {syncFeedback && (
          <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/75 border border-emerald-500/40 text-[10px] font-semibold text-emerald-800 dark:text-emerald-200 flex items-center gap-1.5 animate-in fade-in">
            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{syncFeedback}</span>
          </div>
        )}
      </div>

      {/* Period & Category Filter Controls */}
      <div className="space-y-2">
        {/* Date Period Filter Chips */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {[
            { id: 'upcoming', label: tr('🗓️ À venir', '🗓️ Upcoming', '🗓️ القادمة') },
            { id: 'weekends', label: tr('🏕️ Week-ends', '🏕️ Weekends', '🏕️ عطلة نهاية الأسبوع') },
            { id: 'month', label: `📅 ${shortMonthNames[viewMonth]}` },
            { id: 'all', label: tr('Toutes dates', 'All dates', 'جميع التواريخ') },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setDateScope(item.id as DateScopeFilter);
                setSelectedDateKey(null);
              }}
              className={`min-h-[36px] px-2.5 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap transition ${
                dateScope === item.id && !selectedDateKey
                  ? 'copper-gradient text-slate-950 font-bold shadow-sm'
                  : 'bg-stone-100 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-amber-500/40'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Category Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          <Filter className="w-3 h-3 text-slate-400 shrink-0" />
          {[
            { id: 'ALL', label: tr('Toutes catégories', 'All categories', 'كل الفئات') },
            { id: 'PUBLIC', label: tr('Sorties Publiques', 'Public Trips', 'رحلات عامة') },
            { id: 'PRIVATE', label: tr('Privées', 'Private', 'خاصة') },
            { id: 'INSTITUTIONAL', label: tr('Éco-volontariat', 'Eco-volunteering', 'تطوع بيئي') },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id as CategoryFilter)}
              className={`px-2 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap transition ${
                categoryFilter === cat.id
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'bg-stone-50 dark:bg-slate-950/70 border border-stone-200 dark:border-white/5 text-slate-600 dark:text-slate-400'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Month Switcher */}
      <div className="flex items-center justify-between bg-stone-50 dark:bg-slate-950/70 border border-stone-200 dark:border-white/5 rounded-2xl px-2 py-1.5">
        <button
          type="button"
          onClick={handlePrevMonth}
          aria-label={tr('Mois précédent', 'Previous month', 'الشهر السابق')}
          className="w-8 h-8 rounded-xl bg-white dark:bg-slate-900 hover:bg-stone-100 dark:hover:bg-slate-800 border border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-amber-600 dark:hover:text-amber-400 flex items-center justify-center transition active:scale-95"
        >
          <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
        </button>

        <div className="text-center">
          <span className="font-serif-display font-bold text-sm text-slate-900 dark:text-white tracking-wide">
            {monthNames[viewMonth]} {viewYear}
          </span>
        </div>

        <button
          type="button"
          onClick={handleNextMonth}
          aria-label={tr('Mois suivant', 'Next month', 'الشهر التالي')}
          className="w-8 h-8 rounded-xl bg-white dark:bg-slate-900 hover:bg-stone-100 dark:hover:bg-slate-800 border border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-amber-600 dark:hover:text-amber-400 flex items-center justify-center transition active:scale-95"
        >
          <ChevronRight className="w-4 h-4 rtl:rotate-180" />
        </button>
      </div>

      {/* Weekday Header */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {weekdays.map((dayName) => (
          <span
            key={dayName}
            className="text-[10px] font-bold text-slate-500 uppercase tracking-wider py-1"
          >
            {dayName}
          </span>
        ))}
      </div>

      {/* Visual Calendar Grid */}
      <div className="grid grid-cols-7 gap-1.5">
        {calendarCells.map((cell, idx) => {
          if (!cell.day || !cell.dateKey) {
            return <div key={`empty-${idx}`} className="aspect-square rounded-xl bg-stone-100/60 dark:bg-slate-950/25" />;
          }

          const dayEvents = eventsByDate.get(cell.dateKey) || [];
          const hasExpedition = dayEvents.length > 0;
          const isSelected = selectedDateKey === cell.dateKey;
          const isToday = cell.dateKey === todayKey;
          const isFree = dayEvents.some((e) => e.basePrice === 0);
          const hasSyncedOnDay = dayEvents.some((e) => syncedEventIds.includes(e.id));

          return (
            <button
              key={cell.dateKey}
              type="button"
              onClick={() =>
                setSelectedDateKey((prev) => (prev === cell.dateKey ? null : cell.dateKey))
              }
              aria-label={`${cell.day} ${monthNames[viewMonth]} ${viewYear}${
                hasExpedition
                  ? tr(
                      ` - ${dayEvents.length} expédition disponible`,
                      ` - ${dayEvents.length} expedition available`,
                      ` - ${dayEvents.length} رحلة متاحة`
                    )
                  : ''
              }`}
              className={`aspect-square rounded-xl flex flex-col items-center justify-center relative transition-all text-xs tabular-nums ${
                isSelected
                  ? 'copper-gradient text-slate-950 font-black shadow-lg scale-[1.03]'
                  : hasExpedition
                  ? 'bg-amber-50 dark:bg-amber-950/40 border border-amber-500/60 text-amber-800 dark:text-amber-200 font-bold hover:border-amber-500 dark:hover:border-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/50 cursor-pointer'
                  : isToday
                  ? 'bg-emerald-50 dark:bg-slate-800/80 border border-emerald-500/50 text-emerald-900 dark:text-white font-semibold hover:border-emerald-600 dark:hover:border-white/30'
                  : 'bg-stone-50 dark:bg-slate-950/60 border border-stone-200 dark:border-white/5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:border-stone-300 dark:hover:border-white/15'
              }`}
            >
              <span>{cell.day}</span>
              {hasExpedition && (
                <div className="flex items-center gap-0.5 mt-0.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isSelected
                        ? 'bg-slate-950'
                        : isFree
                        ? 'bg-emerald-600 dark:bg-emerald-400'
                        : 'bg-amber-600 dark:bg-amber-400'
                    }`}
                  />
                  {hasSyncedOnDay && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isSelected ? 'bg-emerald-950' : 'bg-emerald-500'
                      }`}
                      title={tr("Synchronisé dans l'agenda local", 'Synced to local calendar', 'متزامن مع التقويم المحلي')}
                    />
                  )}
                </div>
              )}
              {isToday && !hasExpedition && !isSelected && (
                <span className="w-1 h-1 rounded-full bg-emerald-600 dark:bg-emerald-400 mt-0.5" />
              )}
            </button>
          );
        })}
      </div>

      {/* Quick Upcoming Date Chips Strip */}
      {allUpcomingEvents.length > 0 && (
        <div className="space-y-1.5 pt-1 border-t border-stone-200 dark:border-white/5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
              {tr('Prochaines dates au calendrier :', 'Next calendar dates:', 'التواريخ القادمة في التقويم:')}
            </span>
            {selectedDateKey && (
              <button
                type="button"
                onClick={() => setSelectedDateKey(null)}
                className="text-[10px] font-bold text-amber-700 dark:text-amber-400 flex items-center gap-0.5"
              >
                <X className="w-3 h-3" />
                <span>{tr('Réinitialiser le jour', 'Reset day', 'إعادة ضبط اليوم')}</span>
              </button>
            )}
          </div>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {allUpcomingEvents.map(({ evt: rawEvt, dateKey }) => {
              const evt = localizeEvent(rawEvt, lang);
              const isChipSelected = selectedDateKey === dateKey;
              return (
                <button
                  key={`${evt.id}-${dateKey}`}
                  type="button"
                  onClick={() => handleSelectDateChip(dateKey)}
                  className={`px-2.5 py-1.5 rounded-xl text-[10px] font-semibold whitespace-nowrap border flex items-center gap-1 transition ${
                    isChipSelected
                      ? 'copper-gradient text-slate-950 border-amber-500 font-bold shadow-sm'
                      : 'bg-stone-50 dark:bg-slate-950/75 border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-amber-500/40'
                  }`}
                >
                  <Calendar className="w-3 h-3 shrink-0" />
                  <span>{formatShortChipDate(dateKey, locale)}</span>
                  <span className="opacity-75">· {evt.location.split(',')[0]}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Compact Legend + Export All Filtered Button */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-600 dark:text-slate-400 pt-1 border-t border-stone-200 dark:border-white/5">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500 dark:bg-amber-400" />
            <span>{tr('Expédition', 'Expedition', 'رحلة')}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
            <span>{tr('Éco-volontariat / Synchro', 'Eco-volunteering / Synced', 'تطوع بيئي / متزامن')}</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {monthEventDates.length === 0 && (
            <button
              type="button"
              onClick={() => {
                if (viewYear === 2026 && viewMonth === 10) {
                  setViewMonth(11);
                } else {
                  handleResetMonth();
                }
              }}
              className="text-amber-700 dark:text-amber-400 hover:text-amber-600 dark:hover:text-amber-300 font-semibold flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3" />
              <span>{tr('Mois avec départs', 'Month with departures', 'شهر به رحلات')}</span>
            </button>
          )}

          {visibleExpeditions.length > 0 && (
            <button
              type="button"
              onClick={handleSyncAllVisibleICS}
              className="px-2.5 py-1 rounded-xl bg-stone-100 dark:bg-slate-950 hover:bg-stone-200 dark:hover:bg-slate-800 border border-stone-200 dark:border-white/10 text-amber-700 dark:text-amber-300 font-bold text-[10px] flex items-center gap-1 transition active:scale-95"
              title={tr(
                'Exporter toutes les expéditions affichées vers votre agenda local (.ics)',
                'Export all displayed expeditions to your local calendar (.ics)',
                'تصدير جميع الرحلات المعروضة إلى تقويمك المحلي (.ics)'
              )}
            >
              <RefreshCw className="w-3 h-3" />
              <span>{tr(`Exporter (${visibleExpeditions.length}) .ics`, `Export (${visibleExpeditions.length}) .ics`, `تصدير (${visibleExpeditions.length}) .ics`)}</span>
            </button>
          )}
        </div>
      </div>

      {/* Filtered Upcoming Expeditions List with Local Agenda Sync */}
      <div className="pt-1 space-y-2.5">
        {visibleExpeditions.length > 0 ? (
          visibleExpeditions.map((rawEvt) => {
            const evt = localizeEvent(rawEvt, lang);
            const isSynced = syncedEventIds.includes(evt.id);

            return (
              <div
                key={evt.id}
                className="bg-stone-50 dark:bg-slate-950/85 border border-amber-500/40 dark:border-amber-500/35 rounded-2xl p-3 space-y-2.5 animate-in fade-in"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 truncate">
                        {evt.date} · {evt.parkName}
                      </span>
                      {isSynced && (
                        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/35">
                          ✓ {tr('Agenda local', 'Local calendar', 'التقويم المحلي')}
                        </span>
                      )}
                    </div>
                    <h4 className="font-bold text-xs text-slate-900 dark:text-white truncate mt-0.5">
                      {evt.title}
                    </h4>
                  </div>
                  <span className="text-xs font-black font-mono text-amber-700 dark:text-amber-400 shrink-0 tabular-nums">
                    {evt.basePrice === 0
                      ? tr('Gratuit', 'Free', 'مجاني')
                      : `${evt.basePrice.toLocaleString(locale)} ${tr('F', 'XAF', 'ف')}`}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-[10px] text-slate-600 dark:text-slate-400 truncate">
                  <span className="flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 text-amber-600 dark:text-amber-500 shrink-0" />
                    {evt.location}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="flex items-center gap-1 shrink-0">
                    <Clock className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    {evt.duration}
                  </span>
                </div>

                <div className="pt-2 border-t border-stone-200 dark:border-white/5 flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSyncSingleEventICS(rawEvt)}
                      className={`min-h-[36px] px-2.5 py-1 rounded-xl font-bold text-[10px] flex items-center gap-1 border transition ${
                        isSynced
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500/40 text-emerald-800 dark:text-emerald-300'
                          : 'bg-white dark:bg-slate-900 border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-amber-500/40'
                      }`}
                    >
                      {isSynced ? (
                        <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <CalendarPlus className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                      )}
                      <span>
                        {isSynced
                          ? tr('Synchronisé (.ics)', 'Synced (.ics)', 'تمت المزامنة (.ics)')
                          : tr('Agenda (.ics)', 'Calendar (.ics)', 'التقويم (.ics)')}
                      </span>
                    </button>

                    <a
                      href={getEventGoogleCalendarUrl(rawEvt)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[36px] px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 hover:border-amber-500/40 text-slate-700 dark:text-slate-200 font-semibold text-[10px] flex items-center gap-1 transition"
                    >
                      <ExternalLink className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                      <span>{tr('Google Agenda', 'Google Calendar', 'تقويم غوغل')}</span>
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectEvent(rawEvt)}
                    className="min-h-[36px] px-3 py-1 copper-gradient text-slate-950 font-black rounded-xl text-[11px] flex items-center gap-1 shrink-0 shadow active:scale-95 transition whitespace-nowrap"
                  >
                    <span>{tr('Réserver', 'Book', 'احجز')}</span>
                    <ArrowRight className="w-3 h-3 rtl:rotate-180" />
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="bg-stone-50 dark:bg-slate-950/60 border border-stone-200 dark:border-white/5 rounded-2xl p-3 flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-2 min-w-0">
              <Calendar className="w-4 h-4 text-slate-500 shrink-0" />
              <span className="text-[11px] truncate">
                {selectedDateKey
                  ? tr(
                      `Aucune expédition prévue le ${selectedDateKey.split('-').reverse().join('/')}.`,
                      `No expedition scheduled on ${selectedDateKey}.`,
                      `لا توجد رحلة مجدولة في ${selectedDateKey}.`
                    )
                  : tr(
                      'Aucune expédition correspondante pour ce filtre.',
                      'No matching expeditions for this filter.',
                      'لا توجد رحلات مطابقة لهذا الفلتر.'
                    )}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedDateKey(null);
                setDateScope('upcoming');
                setCategoryFilter('ALL');
              }}
              className="text-[11px] text-amber-700 dark:text-amber-400 hover:text-amber-600 dark:hover:text-amber-300 font-bold shrink-0 whitespace-nowrap"
            >
              {tr('Voir à venir →', 'See upcoming →', 'عرض القادمة ←')}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
