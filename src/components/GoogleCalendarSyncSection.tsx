/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Booking, ExpeditionEvent, TrustedContact } from '../types';
import { getGoogleAccessToken, refreshWorkspaceAccessToken } from '../firebase';
import {
  buildCalendarInputFromBooking,
  buildCalendarInputFromEvent,
  createGoogleCalendarEvent,
  createMangoremaCalendar,
  deleteGoogleCalendarEvent,
  fetchGoogleCalendarEvents,
  fetchGoogleCalendarList,
  GABON_TIMEZONE,
  GoogleCalendarEventInput,
  GoogleCalendarEventItem,
  GoogleCalendarFreeBusySlot,
  GoogleCalendarListEntry,
  queryGoogleCalendarFreeBusy,
  updateGoogleCalendarEvent,
} from '../utils/googleCalendarService';
import { parseEventDate } from '../utils/calendar';
import { useLanguage } from '../contexts/LanguageContext';
import { localizeEvent } from '../i18n/catalogTranslations';
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  CalendarCheck,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';

interface GoogleCalendarSyncSectionProps {
  authUser: { uid: string; email: string | null; displayName: string | null; photoURL: string | null } | null;
  isAuthLoading?: boolean;
  onSignInGoogle?: () => void;
  trustedContacts: TrustedContact[];
  bookings: Booking[];
  events: ExpeditionEvent[];
}

type PendingCalendarMutation =
  | {
      kind: 'CREATE_EVENT';
      calendarId: string;
      calendarLabel: string;
      input: GoogleCalendarEventInput;
      sourceLabel: string;
    }
  | {
      kind: 'UPDATE_EVENT';
      calendarId: string;
      calendarLabel: string;
      eventId: string;
      previousSummary: string;
      patch: Partial<GoogleCalendarEventInput>;
    }
  | {
      kind: 'DELETE_EVENT';
      calendarId: string;
      calendarLabel: string;
      event: GoogleCalendarEventItem;
    }
  | {
      kind: 'CREATE_CALENDAR';
      summary: string;
      description: string;
    };

const GoogleSignInButton: React.FC<{
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}> = ({ onClick, disabled, label = 'Sign in with Google' }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className="gsi-material-button min-h-[44px] px-4 py-2 bg-white hover:bg-stone-50 text-[#1f1f1f] border border-[#747775] rounded-full font-medium text-xs inline-flex items-center justify-center gap-2.5 shadow-sm hover:shadow active:scale-[0.98] transition disabled:opacity-60"
  >
    <svg
      version="1.1"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      className="w-[18px] h-[18px] shrink-0 block"
      aria-hidden="true"
    >
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
      <path fill="none" d="M0 0h48v48H0z" />
    </svg>
    <span className="gsi-material-button-contents tracking-[0.01em]">{label}</span>
  </button>
);

function formatDateTimeRange(startIso: string, endIso: string, allDay: boolean, locale: string): string {
  const start = new Date(startIso);
  if (Number.isNaN(start.getTime())) return startIso;
  if (allDay) {
    return start.toLocaleDateString(locale, {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  const end = new Date(endIso);
  const datePart = start.toLocaleDateString(locale, {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  });
  const startTime = start.toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: GABON_TIMEZONE,
  });
  const endTime = !Number.isNaN(end.getTime())
    ? end.toLocaleTimeString(locale, {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: GABON_TIMEZONE,
      })
    : '';
  return endTime ? `${datePart} · ${startTime}–${endTime}` : `${datePart} · ${startTime}`;
}

export const GoogleCalendarSyncSection: React.FC<GoogleCalendarSyncSectionProps> = ({
  authUser,
  isAuthLoading = false,
  onSignInGoogle,
  trustedContacts,
  bookings,
  events,
}) => {
  const { lang, locale, tr } = useLanguage();
  const [activeTab, setActiveTab] = useState<'bookings' | 'agenda'>('bookings');
  const [needsAuth, setNeedsAuth] = useState<boolean>(() => !authUser || !getGoogleAccessToken());
  const [isAuthorizing, setIsAuthorizing] = useState(false);

  const [calendars, setCalendars] = useState<GoogleCalendarListEntry[]>([]);
  const [selectedCalendarId, setSelectedCalendarId] = useState<string>('primary');
  const [calendarEvents, setCalendarEvents] = useState<GoogleCalendarEventItem[]>([]);
  const [isLoadingEvents, setIsLoadingEvents] = useState(false);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [lastSyncedAtLabel, setLastSyncedAtLabel] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const hasAutoSyncedRef = useRef(false);

  // FreeBusy availability map keyed by booking/event id
  const [freeBusyStatus, setFreeBusyStatus] = useState<
    Record<string, { checking: boolean; busySlots?: GoogleCalendarFreeBusySlot[]; checkedAt?: string }>
  >({});

  // Trusted contact invites for booking sync
  const [selectedInviteEmails, setSelectedInviteEmails] = useState<string[]>([]);

  // Custom event composer & inline edit
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [newStartTime, setNewStartTime] = useState('07:00');
  const [newEndTime, setNewEndTime] = useState('17:00');
  const [newLocation, setNewLocation] = useState('Parc National de Pongara, Gabon');
  const [newDescription, setNewDescription] = useState('');

  const [editingEvent, setEditingEvent] = useState<GoogleCalendarEventItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editDescription, setEditDescription] = useState('');

  // Mandatory explicit confirmation state for all mutations
  const [pendingMutation, setPendingMutation] = useState<PendingCalendarMutation | null>(null);
  const [isExecutingMutation, setIsExecutingMutation] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'warn'; text: string } | null>(null);

  const contactsWithEmail = useMemo(
    () => trustedContacts.filter((c) => Boolean(c.email && c.email.trim())),
    [trustedContacts]
  );

  const selectedCalendarLabel = useMemo(() => {
    const found = calendars.find((c) => c.id === selectedCalendarId);
    if (!found) {
      return tr('Agenda principal Google', 'Primary Google Calendar', 'تقويم Google الأساسي');
    }
    return found.primary
      ? `${found.summary} (${tr('Principal', 'Primary', 'أساسي')})`
      : found.summary;
  }, [calendars, selectedCalendarId, tr]);

  const syncedRefsInCalendar = useMemo(() => {
    const refs = new Set<string>();
    for (const evt of calendarEvents) {
      if (evt.detectedBookingRef) {
        refs.add(evt.detectedBookingRef.toUpperCase());
      }
    }
    return refs;
  }, [calendarEvents]);

  const showFeedback = (type: 'success' | 'warn', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 5000);
  };

  useEffect(() => {
    if (!authUser) {
      setNeedsAuth(true);
      setCalendars([]);
      setCalendarEvents([]);
      setHasLoadedOnce(false);
      hasAutoSyncedRef.current = false;
    } else if (getGoogleAccessToken()) {
      setNeedsAuth(false);
    }
  }, [authUser]);

  const loadCalendarData = useCallback(
    async (explicitToken?: string, calendarIdOverride?: string, queryOverride?: string) => {
      const token = explicitToken || getGoogleAccessToken();
      if (!token) {
        setNeedsAuth(true);
        return;
      }

      setIsLoadingEvents(true);
      try {
        const list = await fetchGoogleCalendarList(token);
        setCalendars(list);
        const targetCalId =
          calendarIdOverride ||
          (list.some((c) => c.id === selectedCalendarId) ? selectedCalendarId : list[0]?.id || 'primary');
        setSelectedCalendarId(targetCalId);

        const evts = await fetchGoogleCalendarEvents(token, {
          calendarId: targetCalId,
          query: queryOverride !== undefined ? queryOverride : searchQuery,
          maxResults: 45,
        });
        setCalendarEvents(evts);
        setHasLoadedOnce(true);
        setNeedsAuth(false);
        setLastSyncedAtLabel(
          new Date().toLocaleTimeString(locale, {
            hour: '2-digit',
            minute: '2-digit',
          })
        );
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg === 'TOKEN_EXPIRED_OR_DENIED') {
          setNeedsAuth(true);
          showFeedback(
            'warn',
            tr(
              'Autorisation Google Calendar expirée ou insuffisante. Reconnectez votre compte Google.',
              'Google Calendar authorization expired or insufficient. Please reconnect with Google.',
              'انتهت صلاحية تفويض تقويم Google أو غير كافية. أعد الاتصال عبر Google.'
            )
          );
        } else {
          showFeedback(
            'warn',
            msg ||
              tr(
                'Impossible de synchroniser Google Agenda pour le moment.',
                'Unable to sync Google Calendar right now.',
                'تعذرت مزامنة تقويم Google حالياً.'
              )
          );
        }
      } finally {
        setIsLoadingEvents(false);
      }
    },
    [locale, searchQuery, selectedCalendarId, tr]
  );

  useEffect(() => {
    if (authUser && !needsAuth && !hasAutoSyncedRef.current && getGoogleAccessToken()) {
      hasAutoSyncedRef.current = true;
      loadCalendarData();
    }
  }, [authUser, needsAuth, loadCalendarData]);

  const handleAuthorizeCalendar = async () => {
    setIsAuthorizing(true);
    setFeedback(null);
    try {
      const token = await refreshWorkspaceAccessToken();
      setNeedsAuth(false);
      await loadCalendarData(token);
      showFeedback(
        'success',
        tr(
          'Google Agenda connecté avec succès.',
          'Google Calendar connected successfully.',
          'تم ربط تقويم Google بنجاح.'
        )
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      showFeedback(
        'warn',
        msg ||
          tr(
            'Connexion à Google Agenda annulée ou refusée.',
            'Google Calendar sign-in was cancelled or denied.',
            'تم إلغاء أو رفض تسجيل الدخول إلى تقويم Google.'
          )
      );
    } finally {
      setIsAuthorizing(false);
    }
  };

  const handleCheckFreeBusy = async (itemId: string, dateStr: string) => {
    const token = getGoogleAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }

    const { start, end } = parseEventDate(dateStr);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return;

    setFreeBusyStatus((prev) => ({ ...prev, [itemId]: { checking: true } }));
    try {
      const slots = await queryGoogleCalendarFreeBusy(token, {
        calendarId: selectedCalendarId,
        timeMinIso: start.toISOString(),
        timeMaxIso: end.toISOString(),
        timeZone: GABON_TIMEZONE,
      });
      setFreeBusyStatus((prev) => ({
        ...prev,
        [itemId]: {
          checking: false,
          busySlots: slots,
          checkedAt: new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }),
        },
      }));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setFreeBusyStatus((prev) => {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      });
      if (msg === 'TOKEN_EXPIRED_OR_DENIED') {
        setNeedsAuth(true);
      }
      showFeedback(
        'warn',
        msg === 'TOKEN_EXPIRED_OR_DENIED'
          ? tr('Session Google expirée. Reconnectez-vous.', 'Google session expired. Sign in again.', 'انتهت جلسة Google.')
          : msg
      );
    }
  };

  const handleRequestCreateBookingEvent = (booking: Booking) => {
    const input = buildCalendarInputFromBooking(booking, lang, locale, selectedInviteEmails);
    setPendingMutation({
      kind: 'CREATE_EVENT',
      calendarId: selectedCalendarId,
      calendarLabel: selectedCalendarLabel,
      input,
      sourceLabel: `${tr('Billet', 'Ticket', 'تذكرة')} ${booking.refNumber}`,
    });
  };

  const handleRequestCreateCatalogEvent = (rawEvent: ExpeditionEvent) => {
    const localized = localizeEvent(rawEvent, lang);
    const input = buildCalendarInputFromEvent(rawEvent, lang, locale, selectedInviteEmails);
    setPendingMutation({
      kind: 'CREATE_EVENT',
      calendarId: selectedCalendarId,
      calendarLabel: selectedCalendarLabel,
      input,
      sourceLabel: localized.title,
    });
  };

  const handleRequestCreateCustomEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDate) {
      showFeedback(
        'warn',
        tr(
          'Renseignez au moins le titre et la date de la sortie.',
          'Please enter at least the title and date.',
          'يرجى إدخال العنوان والتاريخ على الأقل.'
        )
      );
      return;
    }
    const start = new Date(`${newDate}T${newStartTime || '07:00'}:00`);
    const end = new Date(`${newDate}T${newEndTime || '17:00'}:00`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      showFeedback(
        'warn',
        tr(
          'L’heure de fin doit être postérieure à l’heure de début.',
          'End time must be after start time.',
          'يجب أن يكون وقت الانتهاء بعد وقت البدء.'
        )
      );
      return;
    }

    setPendingMutation({
      kind: 'CREATE_EVENT',
      calendarId: selectedCalendarId,
      calendarLabel: selectedCalendarLabel,
      sourceLabel: tr('Événement personnalisé', 'Custom event', 'حدث مخصص'),
      input: {
        summary: `🌿 [MANGOREMA] ${newTitle.trim()}`,
        location: newLocation.trim() || 'Gabon',
        description: newDescription.trim() || 'Sortie planifiée via MANGOREMA Gabon',
        startIso: start.toISOString(),
        endIso: end.toISOString(),
        timeZone: GABON_TIMEZONE,
        attendeeEmails: selectedInviteEmails,
        remindersMinutes: [1440, 120],
      },
    });
  };

  const handleStartEditEvent = (evt: GoogleCalendarEventItem) => {
    setEditingEvent(evt);
    setEditTitle(evt.summary);
    setEditLocation(evt.location);
    setEditDescription(evt.description);
  };

  const handleRequestUpdateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEvent || !editTitle.trim()) return;
    setPendingMutation({
      kind: 'UPDATE_EVENT',
      calendarId: editingEvent.calendarId,
      calendarLabel: selectedCalendarLabel,
      eventId: editingEvent.id,
      previousSummary: editingEvent.summary,
      patch: {
        summary: editTitle.trim(),
        location: editLocation.trim(),
        description: editDescription.trim(),
      },
    });
  };

  const executeConfirmedMutation = async () => {
    if (!pendingMutation) return;
    const token = getGoogleAccessToken();
    if (!token) {
      setNeedsAuth(true);
      setPendingMutation(null);
      return;
    }

    setIsExecutingMutation(true);
    try {
      if (pendingMutation.kind === 'CREATE_EVENT') {
        const created = await createGoogleCalendarEvent(
          token,
          pendingMutation.calendarId,
          pendingMutation.input
        );
        setCalendarEvents((prev) => [created, ...prev]);
        setShowCreateForm(false);
        setNewTitle('');
        setNewDescription('');
        showFeedback(
          'success',
          tr(
            `Événement « ${created.summary} » ajouté à votre Google Agenda.`,
            `Event "${created.summary}" added to your Google Calendar.`,
            `تمت إضافة الحدث "${created.summary}" إلى تقويم Google.`
          )
        );
      } else if (pendingMutation.kind === 'UPDATE_EVENT') {
        const updated = await updateGoogleCalendarEvent(
          token,
          pendingMutation.calendarId,
          pendingMutation.eventId,
          pendingMutation.patch
        );
        setCalendarEvents((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
        setEditingEvent(null);
        showFeedback(
          'success',
          tr(
            `Événement « ${updated.summary} » mis à jour dans Google Agenda.`,
            `Event "${updated.summary}" updated in Google Calendar.`,
            `تم تحديث الحدث "${updated.summary}" في تقويم Google.`
          )
        );
      } else if (pendingMutation.kind === 'DELETE_EVENT') {
        await deleteGoogleCalendarEvent(
          token,
          pendingMutation.calendarId,
          pendingMutation.event.id
        );
        setCalendarEvents((prev) => prev.filter((item) => item.id !== pendingMutation.event.id));
        showFeedback(
          'success',
          tr(
            `Événement « ${pendingMutation.event.summary} » supprimé de Google Agenda.`,
            `Event "${pendingMutation.event.summary}" deleted from Google Calendar.`,
            `تم حذف الحدث "${pendingMutation.event.summary}" من تقويم Google.`
          )
        );
      } else if (pendingMutation.kind === 'CREATE_CALENDAR') {
        const createdCal = await createMangoremaCalendar(
          token,
          pendingMutation.summary,
          pendingMutation.description
        );
        setCalendars((prev) => [...prev, createdCal]);
        setSelectedCalendarId(createdCal.id);
        await loadCalendarData(token, createdCal.id);
        showFeedback(
          'success',
          tr(
            `Agenda dédié « ${createdCal.summary} » créé avec succès.`,
            `Dedicated calendar "${createdCal.summary}" created successfully.`,
            `تم إنشاء التقويم المخصص "${createdCal.summary}" بنجاح.`
          )
        );
      }

      setPendingMutation(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === 'TOKEN_EXPIRED_OR_DENIED') {
        setNeedsAuth(true);
        setPendingMutation(null);
        showFeedback(
          'warn',
          tr(
            'Session Google Agenda expirée. Reconnectez-vous pour confirmer cette action.',
            'Google Calendar session expired. Sign in again to confirm this action.',
            'انتهت صلاحية جلسة تقويم Google. أعد تسجيل الدخول للتأكيد.'
          )
        );
      } else {
        showFeedback(
          'warn',
          msg ||
            tr(
              'Erreur lors de la mise à jour de Google Agenda.',
              'Error while updating Google Calendar.',
              'حدث خطأ أثناء تحديث تقويم Google.'
            )
        );
      }
    } finally {
      setIsExecutingMutation(false);
    }
  };

  const toggleInviteEmail = (email: string) => {
    setSelectedInviteEmails((prev) =>
      prev.includes(email) ? prev.filter((e) => e !== email) : [...prev, email]
    );
  };

  return (
    <div
      id="google-calendar-section"
      className="bg-white dark:bg-slate-900/90 border border-amber-500/35 rounded-3xl p-4 space-y-3.5 shadow-xl"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl copper-gradient text-slate-950 flex items-center justify-center font-black shadow-md shrink-0">
            <Calendar className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-serif-display font-bold text-sm text-slate-900 dark:text-white">
                {tr(
                  'Synchronisation Google Agenda',
                  'Google Calendar Sync',
                  'مزامنة تقويم Google'
                )}
              </h3>
              {hasLoadedOnce && (
                <span className="text-[10px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/35 font-bold px-2 py-0.5 rounded font-mono">
                  {calendarEvents.length}{' '}
                  {tr('événement(s)', 'event(s)', 'حدث')}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              {tr(
                'Planifiez vos expéditions, vérifiez vos disponibilités et synchronisez vos billets MANGOREMA (fuseau Libreville).',
                'Schedule expeditions, check availability, and sync your MANGOREMA passes (Libreville timezone).',
                'خطط رحلاتك، تحقق من التوفر وزامن تذاكر MANGOREMA بتوقيت ليبرفيل.'
              )}
            </p>
            {lastSyncedAtLabel && (
              <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-mono flex items-center gap-1 mt-0.5">
                <Clock className="w-3 h-3" />
                {tr(
                  `Dernière synchro Google Agenda à ${lastSyncedAtLabel}`,
                  `Last Google Calendar sync at ${lastSyncedAtLabel}`,
                  `آخر مزامنة لتقويم Google عند ${lastSyncedAtLabel}`
                )}
              </span>
            )}
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-2.5 rounded-2xl border text-xs flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/75 border-emerald-500/40 text-emerald-800 dark:text-emerald-200'
              : 'bg-amber-50 dark:bg-amber-950/75 border-amber-500/40 text-amber-900 dark:text-amber-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          )}
          <span className="text-[11px] font-medium">{feedback.text}</span>
        </div>
      )}

      {/* Auth Gate */}
      {!authUser || needsAuth ? (
        <div className="bg-stone-50 dark:bg-slate-950/75 border border-stone-200 dark:border-white/10 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <span className="text-xs font-bold text-slate-900 dark:text-white block">
              {!authUser
                ? tr(
                    'Connectez votre compte Google pour accéder à Google Agenda',
                    'Sign in with Google to connect Google Calendar',
                    'سجّل الدخول عبر Google لربط تقويم Google'
                  )
                : tr(
                    'Autorisez Google Agenda pour lire et synchroniser vos sorties',
                    'Authorize Google Calendar to view and sync your expeditions',
                    'امنح الإذن لتقويم Google لعرض ومزامنة رحلاتك'
                  )}
            </span>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              {tr(
                'Le jeton d’accès reste uniquement en mémoire vive et chaque ajout, modification ou suppression demande votre confirmation explicite.',
                'Access tokens stay strictly in memory, and every calendar creation, edit, or deletion requires your explicit confirmation.',
                'يبقى رمز الوصول في الذاكرة فقط، وكل إضافة أو تعديل أو حذف يتطلب تأكيداً صريحاً منك.'
              )}
            </p>
          </div>
          <div className="shrink-0">
            <GoogleSignInButton
              onClick={!authUser && onSignInGoogle ? onSignInGoogle : handleAuthorizeCalendar}
              disabled={isAuthLoading || isAuthorizing}
              label={
                isAuthLoading || isAuthorizing
                  ? tr('Connexion...', 'Connecting...', 'جاري الاتصال...')
                  : tr('Se connecter avec Google', 'Sign in with Google', 'تسجيل الدخول عبر Google')
              }
            />
          </div>
        </div>
      ) : (
        <>
          {/* Calendar Selector & Dedicated Calendar Action */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-stone-50 dark:bg-slate-950/70 border border-stone-200 dark:border-white/10 rounded-2xl p-2.5">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <label
                htmlFor="gcal-select"
                className="text-[11px] font-bold text-slate-700 dark:text-slate-300 shrink-0"
              >
                {tr('Agenda cible :', 'Calendar:', 'التقويم:')}
              </label>
              <select
                id="gcal-select"
                value={selectedCalendarId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setSelectedCalendarId(nextId);
                  loadCalendarData(undefined, nextId);
                }}
                className="min-h-[38px] flex-1 min-w-[160px] bg-white dark:bg-slate-900 border border-stone-300 dark:border-white/15 rounded-xl px-2.5 py-1 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
              >
                {calendars.length === 0 ? (
                  <option value="primary">
                    {tr('Agenda principal', 'Primary Calendar', 'التقويم الأساسي')}
                  </option>
                ) : (
                  calendars.map((cal) => (
                    <option key={cal.id} value={cal.id}>
                      {cal.primary
                        ? `${cal.summary} (${tr('Principal', 'Primary', 'أساسي')})`
                        : cal.summary}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {!calendars.some((c) => /MANGOREMA/i.test(c.summary)) && (
                <button
                  type="button"
                  onClick={() =>
                    setPendingMutation({
                      kind: 'CREATE_CALENDAR',
                      summary: 'MANGOREMA — Expéditions Gabon',
                      description:
                        'Agenda dédié aux expéditions, navettes et hébergements MANGOREMA au Gabon (Africa/Libreville).',
                    })
                  }
                  className="min-h-[38px] px-2.5 py-1.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-800 dark:text-amber-300 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{tr('Créer agenda MANGOREMA', 'Create MANGOREMA calendar', 'إنشاء تقويم MANGOREMA')}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => loadCalendarData()}
                disabled={isLoadingEvents}
                className="min-h-[38px] px-3 py-1.5 copper-gradient text-slate-950 rounded-xl text-[11px] font-black flex items-center gap-1.5 shadow-sm active:scale-95 transition disabled:opacity-60"
              >
                {isLoadingEvents ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>{tr('Synchroniser', 'Sync', 'مزامنة')}</span>
              </button>
            </div>
          </div>

          {/* Sub-navigation Tabs */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-stone-100 dark:bg-slate-950/80 border border-stone-200 dark:border-white/10 rounded-2xl text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('bookings')}
              className={`min-h-[42px] py-2 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 transition ${
                activeTab === 'bookings'
                  ? 'copper-gradient text-slate-950 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <CalendarPlus className="w-3.5 h-3.5" />
              <span>
                {tr('Mes billets & Dispos', 'My Passes & Free/Busy', 'التذاكر والتوفر')} ({bookings.length})
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('agenda')}
              className={`min-h-[42px] py-2 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 transition ${
                activeTab === 'agenda'
                  ? 'copper-gradient text-slate-950 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <CalendarCheck className="w-3.5 h-3.5" />
              <span>
                {tr('Événements Agenda', 'Calendar Events', 'أحداث التقويم')} ({calendarEvents.length})
              </span>
            </button>
          </div>

          {/* TAB 1: BOOKINGS & FREE/BUSY CHECK */}
          {activeTab === 'bookings' && (
            <div className="space-y-3">
              {/* Optional Trusted Contacts Invite Picker */}
              {contactsWithEmail.length > 0 && (
                <div className="bg-stone-50 dark:bg-slate-950/65 border border-stone-200 dark:border-white/10 rounded-2xl p-3 space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-800 dark:text-slate-200">
                    <Users className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>
                      {tr(
                        'Inviter des proches de confiance aux événements ajoutés :',
                        'Invite trusted contacts when adding events:',
                        'دعوة جهات الاتصال الموثوقة عند إضافة الأحداث:'
                      )}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {contactsWithEmail.map((contact) => {
                      const email = contact.email!.trim();
                      const selected = selectedInviteEmails.includes(email);
                      return (
                        <button
                          key={contact.id}
                          type="button"
                          onClick={() => toggleInviteEmail(email)}
                          className={`min-h-[32px] px-2.5 py-1 rounded-xl text-[11px] font-semibold border flex items-center gap-1 transition ${
                            selected
                              ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-800 dark:text-emerald-300'
                              : 'bg-white dark:bg-slate-900 border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {selected && <Check className="w-3 h-3" />}
                          <span>{contact.displayName}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* User Bookings */}
              {bookings.length > 0 ? (
                <div className="space-y-2">
                  {bookings.slice(0, 6).map((b) => {
                    const isSynced = syncedRefsInCalendar.has(b.refNumber.toUpperCase());
                    const fbState = freeBusyStatus[b.id];
                    return (
                      <div
                        key={b.id}
                        className="bg-stone-50 dark:bg-slate-950/70 border border-stone-200 dark:border-white/10 rounded-2xl p-3 space-y-2"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <strong className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                {b.eventTitle}
                              </strong>
                              <span className="text-[10px] font-mono bg-stone-200/70 dark:bg-white/10 text-slate-700 dark:text-slate-300 px-1.5 py-0.5 rounded">
                                {b.refNumber}
                              </span>
                              {isSynced && (
                                <span className="text-[10px] font-bold bg-emerald-500/15 border border-emerald-500/35 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 rounded flex items-center gap-1">
                                  <Check className="w-2.5 h-2.5" />
                                  {tr('Dans Agenda', 'In Calendar', 'في التقويم')}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                              {b.eventDate} · {b.location}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleCheckFreeBusy(b.id, b.eventDate)}
                              disabled={fbState?.checking}
                              className="min-h-[36px] px-2.5 py-1 bg-white dark:bg-slate-900 border border-stone-300 dark:border-white/15 hover:border-amber-500/40 rounded-xl text-[11px] font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1 transition"
                            >
                              {fbState?.checking ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                              )}
                              <span>{tr('Dispo ?', 'Free?', 'متاح؟')}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleRequestCreateBookingEvent(b)}
                              className="min-h-[36px] px-2.5 py-1 copper-gradient text-slate-950 rounded-xl text-[11px] font-black flex items-center gap-1 shadow-sm active:scale-95 transition"
                            >
                              <CalendarPlus className="w-3 h-3" />
                              <span>
                                {isSynced
                                  ? tr('Re-synchroniser', 'Re-sync', 'إعادة المزامنة')
                                  : tr('Ajouter à Google Agenda', 'Add to Google Calendar', 'إضافة للتقويم')}
                              </span>
                            </button>
                          </div>
                        </div>

                        {fbState && !fbState.checking && fbState.busySlots !== undefined && (
                          <div
                            className={`text-[11px] px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 ${
                              fbState.busySlots.length === 0
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500/35 text-emerald-800 dark:text-emerald-300'
                                : 'bg-amber-50 dark:bg-amber-950/60 border-amber-500/35 text-amber-900 dark:text-amber-200'
                            }`}
                          >
                            {fbState.busySlots.length === 0 ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                  {tr(
                                    `Créneau libre dans votre Google Agenda (vérifié à ${fbState.checkedAt}).`,
                                    `Time slot is free in your Google Calendar (checked at ${fbState.checkedAt}).`,
                                    `الوقت متاح في تقويم Google (تم التحقق عند ${fbState.checkedAt}).`
                                  )}
                                </span>
                              </>
                            ) : (
                              <>
                                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                  {tr(
                                    `${fbState.busySlots.length} créneau(x) occupé(s) détecté(s) sur cette date dans Google Agenda.`,
                                    `${fbState.busySlots.length} busy slot(s) found on this date in Google Calendar.`,
                                    `تم العثور على ${fbState.busySlots.length} موعد مشغول في هذا التاريخ.`
                                  )}
                                </span>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-stone-50 dark:bg-slate-950/60 border border-stone-200 dark:border-white/10 rounded-2xl p-3 space-y-2">
                  <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    {tr(
                      'Aucun billet actif pour le moment. Vous pouvez planifier directement une expédition du catalogue :',
                      'No active pass yet. You can add an upcoming catalog expedition directly to Google Calendar:',
                      'لا توجد تذكرة نشطة حالياً. يمكنك إضافة إحدى الرحلات القادمة مباشرة إلى تقويم Google:'
                    )}
                  </p>
                  <div className="space-y-1.5">
                    {events.slice(0, 3).map((evt) => {
                      const locEvt = localizeEvent(evt, lang);
                      return (
                        <div
                          key={evt.id}
                          className="flex items-center justify-between gap-2 bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 rounded-xl px-3 py-2"
                        >
                          <div className="min-w-0">
                            <strong className="text-xs text-slate-900 dark:text-white block truncate">
                              {locEvt.title}
                            </strong>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400">
                              {evt.date} · {evt.parkName}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRequestCreateCatalogEvent(evt)}
                            className="min-h-[34px] px-2.5 py-1 copper-gradient text-slate-950 rounded-xl text-[11px] font-black shrink-0"
                          >
                            {tr('Planifier', 'Schedule', 'جدولة')}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: AGENDA EVENTS + CREATE / EDIT / DELETE */}
          {activeTab === 'agenda' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    loadCalendarData(undefined, selectedCalendarId, searchQuery);
                  }}
                  className="flex-1 min-w-[180px] flex items-center gap-1.5"
                >
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={tr(
                        'Rechercher (Mondah, MANG-, navette...)',
                        'Search (Mondah, MANG-, shuttle...)',
                        'بحث (Mondah، MANG-...)'
                      )}
                      className="w-full min-h-[38px] pl-8 pr-3 py-1.5 bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-[38px] px-3 py-1.5 bg-stone-100 dark:bg-slate-800 border border-stone-200 dark:border-white/10 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-200"
                  >
                    {tr('Filtrer', 'Filter', 'تصفية')}
                  </button>
                </form>

                <button
                  type="button"
                  onClick={() => setShowCreateForm((v) => !v)}
                  className="min-h-[38px] px-3 py-1.5 copper-gradient text-slate-950 rounded-xl text-xs font-black flex items-center gap-1.5 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{tr('Nouvel événement', 'New event', 'حدث جديد')}</span>
                </button>
              </div>

              {/* Create Custom Event Form */}
              {showCreateForm && (
                <form
                  onSubmit={handleRequestCreateCustomEvent}
                  className="bg-stone-50 dark:bg-slate-950/80 border border-amber-500/35 rounded-2xl p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <strong className="text-xs font-bold text-slate-900 dark:text-white">
                      {tr(
                        'Planifier une sortie sur Google Agenda',
                        'Schedule a trip on Google Calendar',
                        'تخطيط رحلة في تقويم Google'
                      )}
                    </strong>
                    <button
                      type="button"
                      onClick={() => setShowCreateForm(false)}
                      className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                      aria-label={tr('Fermer', 'Close', 'إغلاق')}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder={tr('Titre (ex. Rando Cap Estérias)', 'Title (e.g. Cap Esterias Hike)', 'العنوان')}
                      required
                      className="sm:col-span-2 min-h-[38px] px-3 py-1.5 bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white"
                    />
                    <input
                      type="date"
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      required
                      className="min-h-[38px] px-3 py-1.5 bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white"
                    />
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        type="time"
                        value={newStartTime}
                        onChange={(e) => setNewStartTime(e.target.value)}
                        className="min-h-[38px] px-2 py-1.5 bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white"
                      />
                      <input
                        type="time"
                        value={newEndTime}
                        onChange={(e) => setNewEndTime(e.target.value)}
                        className="min-h-[38px] px-2 py-1.5 bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                    <input
                      type="text"
                      value={newLocation}
                      onChange={(e) => setNewLocation(e.target.value)}
                      placeholder={tr('Lieu au Gabon', 'Location in Gabon', 'الموقع')}
                      className="sm:col-span-2 min-h-[38px] px-3 py-1.5 bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white"
                    />
                    <textarea
                      rows={2}
                      value={newDescription}
                      onChange={(e) => setNewDescription(e.target.value)}
                      placeholder={tr('Notes / matériel / point de rendez-vous...', 'Notes / gear / meetup point...', 'ملاحظات...')}
                      className="sm:col-span-2 px-3 py-1.5 bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCreateForm(false)}
                      className="min-h-[36px] px-3 py-1 bg-stone-200 dark:bg-slate-800 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {tr('Annuler', 'Cancel', 'إلغاء')}
                    </button>
                    <button
                      type="submit"
                      className="min-h-[36px] px-3.5 py-1 copper-gradient text-slate-950 rounded-xl text-xs font-black"
                    >
                      {tr('Vérifier & Ajouter', 'Review & Add', 'مراجعة وإضافة')}
                    </button>
                  </div>
                </form>
              )}

              {/* Edit Existing Event Form */}
              {editingEvent && (
                <form
                  onSubmit={handleRequestUpdateEvent}
                  className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-500/45 rounded-2xl p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <strong className="text-xs font-bold text-slate-900 dark:text-white">
                      {tr('Modifier l’événement', 'Edit event', 'تعديل الحدث')}
                    </strong>
                    <button
                      type="button"
                      onClick={() => setEditingEvent(null)}
                      className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    required
                    className="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    placeholder={tr('Lieu', 'Location', 'الموقع')}
                    className="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white"
                  />
                  <textarea
                    rows={2}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingEvent(null)}
                      className="min-h-[36px] px-3 py-1 bg-stone-200 dark:bg-slate-800 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {tr('Annuler', 'Cancel', 'إلغاء')}
                    </button>
                    <button
                      type="submit"
                      className="min-h-[36px] px-3.5 py-1 copper-gradient text-slate-950 rounded-xl text-xs font-black"
                    >
                      {tr('Enregistrer les modifications', 'Review changes', 'مراجعة التعديلات')}
                    </button>
                  </div>
                </form>
              )}

              {/* Events List */}
              {isLoadingEvents && calendarEvents.length === 0 ? (
                <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin text-amber-500" />
                  <span>{tr('Chargement de Google Agenda...', 'Loading Google Calendar...', 'جاري تحميل تقويم Google...')}</span>
                </div>
              ) : calendarEvents.length === 0 ? (
                <div className="py-5 px-4 bg-stone-50 dark:bg-slate-950/60 border border-stone-200 dark:border-white/10 rounded-2xl text-center text-xs text-slate-600 dark:text-slate-400">
                  {tr(
                    'Aucun événement à venir sur les 90 prochains jours pour cet agenda.',
                    'No upcoming events in the next 90 days for this calendar.',
                    'لا توجد أحداث قادمة خلال 90 يوماً في هذا التقويم.'
                  )}
                </div>
              ) : (
                <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                  {calendarEvents.map((evt) => (
                    <div
                      key={evt.id}
                      className={`p-3 rounded-2xl border transition space-y-1.5 ${
                        evt.isMangoremaEvent
                          ? 'bg-amber-50/50 dark:bg-amber-950/20 border-amber-500/40'
                          : 'bg-stone-50 dark:bg-slate-950/70 border-stone-200 dark:border-white/10'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <strong className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {evt.summary}
                            </strong>
                            {evt.detectedBookingRef && (
                              <span className="text-[10px] font-mono font-bold bg-emerald-500/15 border border-emerald-500/35 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 rounded">
                                {evt.detectedBookingRef}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                              {formatDateTimeRange(evt.startIso, evt.endIso, evt.allDay, locale)}
                            </span>
                            {evt.location && (
                              <span className="flex items-center gap-1 truncate max-w-[240px]">
                                <MapPin className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                <span className="truncate">{evt.location}</span>
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {evt.htmlLink && (
                            <a
                              href={evt.htmlLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-amber-500/40"
                              title={tr('Ouvrir dans Google Agenda', 'Open in Google Calendar', 'فتح في تقويم Google')}
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => handleStartEditEvent(evt)}
                            className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-amber-500/40"
                            title={tr('Modifier', 'Edit', 'تعديل')}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingMutation({
                                kind: 'DELETE_EVENT',
                                calendarId: evt.calendarId,
                                calendarLabel: selectedCalendarLabel,
                                event: evt,
                              })
                            }
                            className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            title={tr('Supprimer', 'Delete', 'حذف')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* MANDATORY EXPLICIT CONFIRMATION MODAL FOR ALL MUTATIONS */}
      {pendingMutation && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-amber-500/45 rounded-3xl p-5 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    pendingMutation.kind === 'DELETE_EVENT'
                      ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/35'
                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/35'
                  }`}
                >
                  {pendingMutation.kind === 'DELETE_EVENT' ? (
                    <AlertTriangle className="w-4 h-4" />
                  ) : (
                    <ShieldCheck className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <h4 className="font-serif-display font-bold text-sm text-slate-900 dark:text-white">
                    {pendingMutation.kind === 'CREATE_EVENT'
                      ? tr(
                          'Confirmer l’ajout à Google Agenda',
                          'Confirm adding to Google Calendar',
                          'تأكيد الإضافة إلى تقويم Google'
                        )
                      : pendingMutation.kind === 'UPDATE_EVENT'
                      ? tr(
                          'Confirmer la modification de l’événement',
                          'Confirm event update',
                          'تأكيد تعديل الحدث'
                        )
                      : pendingMutation.kind === 'DELETE_EVENT'
                      ? tr(
                          'Confirmer la suppression définitive',
                          'Confirm permanent deletion',
                          'تأكيد الحذف النهائي'
                        )
                      : tr(
                          'Confirmer la création de l’agenda',
                          'Confirm calendar creation',
                          'تأكيد إنشاء التقويم'
                        )}
                  </h4>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {tr('Action sur votre compte Google', 'Google Calendar action', 'إجراء على تقويم Google')}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !isExecutingMutation && setPendingMutation(null)}
                className="p-1 text-slate-400 hover:text-slate-800 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-stone-50 dark:bg-slate-950/80 border border-stone-200 dark:border-white/10 rounded-2xl p-3 space-y-1.5 text-xs">
              {pendingMutation.kind === 'CREATE_EVENT' && (
                <>
                  <p className="text-slate-700 dark:text-slate-300">
                    <strong>{tr('Agenda :', 'Calendar:', 'التقويم:')}</strong> {pendingMutation.calendarLabel}
                  </p>
                  <p className="text-slate-900 dark:text-white font-semibold">
                    {pendingMutation.input.summary}
                  </p>
                  <p className="text-slate-600 dark:text-slate-400">
                    {formatDateTimeRange(
                      pendingMutation.input.startIso,
                      pendingMutation.input.endIso,
                      false,
                      locale
                    )}{' '}
                    ({GABON_TIMEZONE})
                  </p>
                  {pendingMutation.input.location && (
                    <p className="text-slate-600 dark:text-slate-400">
                      <strong>{tr('Lieu :', 'Location:', 'الموقع:')}</strong> {pendingMutation.input.location}
                    </p>
                  )}
                  {pendingMutation.input.attendeeEmails &&
                    pendingMutation.input.attendeeEmails.length > 0 && (
                      <p className="text-emerald-700 dark:text-emerald-300">
                        <strong>{tr('Invités :', 'Attendees:', 'المدعوون:')}</strong>{' '}
                        {pendingMutation.input.attendeeEmails.join(', ')}
                      </p>
                    )}
                </>
              )}

              {pendingMutation.kind === 'UPDATE_EVENT' && (
                <>
                  <p className="text-slate-600 dark:text-slate-400">
                    <strong>{tr('Événement initial :', 'Original event:', 'الحدث الأصلي:')}</strong>{' '}
                    {pendingMutation.previousSummary}
                  </p>
                  <p className="text-slate-900 dark:text-white">
                    <strong>{tr('Nouveau titre :', 'New title:', 'العنوان الجديد:')}</strong>{' '}
                    {pendingMutation.patch.summary}
                  </p>
                  {pendingMutation.patch.location !== undefined && (
                    <p className="text-slate-600 dark:text-slate-400">
                      <strong>{tr('Lieu :', 'Location:', 'الموقع:')}</strong>{' '}
                      {pendingMutation.patch.location || '—'}
                    </p>
                  )}
                </>
              )}

              {pendingMutation.kind === 'DELETE_EVENT' && (
                <>
                  <p className="text-rose-700 dark:text-rose-300 font-semibold">
                    {tr(
                      `Voulez-vous vraiment supprimer l’événement « ${pendingMutation.event.summary} » de « ${pendingMutation.calendarLabel} » ?`,
                      `Are you sure you want to delete "${pendingMutation.event.summary}" from "${pendingMutation.calendarLabel}"?`,
                      `هل أنت متأكد من حذف "${pendingMutation.event.summary}" من "${pendingMutation.calendarLabel}"؟`
                    )}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    {formatDateTimeRange(
                      pendingMutation.event.startIso,
                      pendingMutation.event.endIso,
                      pendingMutation.event.allDay,
                      locale
                    )}
                  </p>
                </>
              )}

              {pendingMutation.kind === 'CREATE_CALENDAR' && (
                <>
                  <p className="text-slate-900 dark:text-white font-semibold">
                    {pendingMutation.summary}
                  </p>
                  <p className="text-slate-600 dark:text-slate-400">
                    {pendingMutation.description}
                  </p>
                </>
              )}
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingMutation(null)}
                disabled={isExecutingMutation}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-stone-100 dark:bg-slate-800 border border-stone-200 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                {tr('Annuler', 'Cancel', 'إلغاء')}
              </button>
              <button
                type="button"
                onClick={executeConfirmedMutation}
                disabled={isExecutingMutation}
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 shadow-md ${
                  pendingMutation.kind === 'DELETE_EVENT'
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'copper-gradient text-slate-950'
                }`}
              >
                {isExecutingMutation && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {pendingMutation.kind === 'DELETE_EVENT'
                    ? tr('Supprimer', 'Delete', 'حذف')
                    : tr('Confirmer', 'Confirm', 'تأكيد')}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
