/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ScheduledNotification, NotificationPermissionStatus, Booking } from '../types';
import {
  X,
  Bell,
  BellRing,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Volume2,
  Trash2,
  Send,
  Bus,
  Compass,
  Sparkles,
  Smartphone,
  Eye,
  MessageCircle,
  ShieldCheck,
  Award,
  ArrowRight,
} from 'lucide-react';
import {
  getNotificationPermission,
  requestNotificationPermission,
  getStoredNotifications,
  toggleNotificationEnabled,
  deleteNotification,
  simulateImmediateH1Alert,
  playForestAlertChime,
} from '../utils/notificationService';
import { useLanguage } from '../contexts/LanguageContext';

export type NotificationQuickAction =
  | 'OPEN_CHAT'
  | 'OPEN_SAFETY'
  | 'OPEN_SHUTTLES'
  | 'OPEN_ECO_ORGS';

interface NotificationCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookings: Booking[];
  onTriggerTestBanner: (title: string, body: string) => void;
  unreadChatsCount?: number;
  latestChatSender?: string | null;
  activeSafetyCheckin?: {
    title: string;
    status: string;
    expectedReturnAtMs?: number;
  } | null;
  upcomingShuttleReminder?: {
    route: string;
    departureTime: string;
    station: string;
  } | null;
  latestVolunteerAction?: {
    orgName: string;
    activityTitle: string;
    pointsAwarded: number;
  } | null;
  onQuickAction?: (action: NotificationQuickAction) => void;
}

export const NotificationCenterModal: React.FC<NotificationCenterModalProps> = ({
  isOpen,
  onClose,
  onTriggerTestBanner,
  unreadChatsCount = 0,
  latestChatSender = null,
  activeSafetyCheckin = null,
  upcomingShuttleReminder = null,
  latestVolunteerAction = null,
  onQuickAction,
}) => {
  const { tr } = useLanguage();
  const [permission, setPermission] = useState<NotificationPermissionStatus>('default');
  const [notifications, setNotifications] = useState<ScheduledNotification[]>([]);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'warn'; text: string } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPermission(getNotificationPermission());
      setNotifications(getStoredNotifications());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const showFeedback = (type: 'success' | 'warn', text: string) => {
    setFeedbackMsg({ type, text });
    setTimeout(() => setFeedbackMsg(null), 4000);
  };

  const handleRequestPermission = async () => {
    const perm = await requestNotificationPermission();
    setPermission(perm);
    if (perm === 'granted') {
      showFeedback(
        'success',
        tr(
          "Permission accordée ! Vos alertes H-1 s'afficheront en temps réel sur cet appareil.",
          'Permission granted! Your T-1h alerts will appear in real time on this device.',
          'تم منح الإذن! ستظهر تنبيهاتك قبل ساعة بالوقت الفعلي على هذا الجهاز.'
        )
      );
      playForestAlertChime();
    } else if (perm === 'denied') {
      showFeedback(
        'warn',
        tr(
          'Notifications bloquées dans les paramètres de votre navigateur.',
          'Notifications are blocked in your browser settings.',
          'تم حظر الإشعارات في إعدادات المتصفح.'
        )
      );
    }
  };

  const handleToggle = (id: string) => {
    const updated = toggleNotificationEnabled(id);
    setNotifications(updated);
  };

  const handleDelete = (id: string) => {
    const updated = deleteNotification(id);
    setNotifications(updated);
    showFeedback('success', tr('Rappel supprimé.', 'Reminder deleted.', 'تم حذف التذكير.'));
  };

  const handleTestChime = () => {
    playForestAlertChime();
    showFeedback('success', tr("Carillon sonore d'expédition joué.", 'Expedition chime played.', 'تم تشغيل نغمة تنبيه الرحلة.'));
  };

  const handleTriggerTestAlert = (targetNotif?: ScheduledNotification) => {
    const title = targetNotif
      ? targetNotif.title
      : tr('⏰ [H-1] Départ dans 1h !', '⏰ [T-1h] Departure in 1h!', '⏰ [قبل ساعة] الانطلاق خلال ساعة!');
    const body = targetNotif
      ? targetNotif.body
      : tr(
          'Votre navette pour Bivouac & Canopée Mondah part à 06h30 au Rond-Point Charbonnages. Préparez votre sac !',
          'Your shuttle for Bivouac & Canopy Mondah departs at 06:30 from Charbonnages Roundabout. Pack your bag!',
          'تنطلق حافلتك لرحلة التخييم والمظلة في موندا الساعة 06:30 من دوار شاربوناج. جهز حقيبتك!'
        );

    const result = simulateImmediateH1Alert(title, body);
    onTriggerTestBanner(title, body);

    if (result.nativeSent) {
      showFeedback(
        'success',
        tr(
          'Notification Web native affichée sur votre écran avec succès !',
          'Native web notification displayed on your screen!',
          'تم عرض إشعار الويب الأصلي على شاشتك بنجاح!'
        )
      );
    } else {
      showFeedback(
        'warn',
        tr(
          "Alerte simulée à l'écran (Autorisez les notifications système pour l'alerte en arrière-plan).",
          'Alert simulated on screen (Allow system notifications for background alerts).',
          'تمت محاكاة التنبيه على الشاشة (اسمح بإشعارات النظام للتنبيهات في الخلفية).'
        )
      );
    }
  };

  const activeCount = notifications.filter((n) => n.enabled).length;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-md p-0 sm:p-4">
      <div className="bg-white dark:bg-[#121614] border border-amber-500/40 dark:border-amber-500/30 w-full max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto no-scrollbar shadow-2xl animate-in slide-in-from-bottom duration-200">
        
        {/* Sticky Header */}
        <div className="sticky top-0 bg-white/95 dark:bg-[#121614]/95 backdrop-blur-md border-b border-stone-200 dark:border-white/10 p-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl copper-gradient text-slate-950 flex items-center justify-center font-bold shadow-md">
              <BellRing className="w-5 h-5 fill-current" />
            </div>
            <div>
              <div className="text-[10px] text-amber-700 dark:text-amber-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
                <span>{tr('Centre unifié d’alertes', 'Unified Alert Center', 'مركز التنبيهات الموحد')}</span>
              </div>
              <h3 className="font-serif-display font-bold text-base text-slate-900 dark:text-white">
                {tr('Notifications & Actions Rapides', 'Notifications & Quick Actions', 'الإشعارات والإجراءات السريعة')}
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={tr('Fermer', 'Close', 'إغلاق')}
            className="w-8 h-8 rounded-full bg-stone-100 dark:bg-white/5 border border-stone-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 space-y-4">
          
          {/* Feedback Toast */}
          {feedbackMsg && (
            <div
              className={`p-3 rounded-2xl border text-xs flex items-center gap-2.5 animate-in fade-in ${
                feedbackMsg.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/80 border-emerald-500/50 text-emerald-800 dark:text-emerald-200'
                  : 'bg-amber-50 dark:bg-amber-950/80 border-amber-500/50 text-amber-900 dark:text-amber-200'
              }`}
            >
              {feedbackMsg.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              )}
              <span className="font-medium text-[11px]">{feedbackMsg.text}</span>
            </div>
          )}

          {/* Unified Contextual Alerts with 1-click actions */}
          {(unreadChatsCount > 0 ||
            activeSafetyCheckin ||
            upcomingShuttleReminder ||
            latestVolunteerAction) && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-serif-display font-bold text-sm text-slate-900 dark:text-white">
                  {tr(
                    'Alertes contextuelles · Actions en 1 clic',
                    'Contextual alerts · 1-tap actions',
                    'تنبيهات سياقية · إجراءات بنقرة واحدة'
                  )}
                </h4>
              </div>

              {unreadChatsCount > 0 && (
                <div className="p-3 rounded-2xl border border-sky-500/35 bg-sky-50/75 dark:bg-sky-950/35 flex items-center justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <MessageCircle className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {tr(
                          `${unreadChatsCount} message(s) privé(s) en attente`,
                          `${unreadChatsCount} unread private message(s)`,
                          `${unreadChatsCount} رسالة خاصة جديدة`
                        )}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                        {latestChatSender
                          ? `${tr('Dernier message de', 'Latest message from', 'آخر رسالة من')} ${latestChatSender}`
                          : tr('Conversation directe active', 'Active direct thread', 'محادثة مباشرة نشطة')}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onQuickAction?.('OPEN_CHAT');
                      onClose();
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-sky-600 text-white text-[11px] font-bold flex items-center gap-1 shrink-0 active:scale-95 transition whitespace-nowrap"
                  >
                    <span>{tr('Ouvrir le chat', 'Open chat', 'فتح الدردشة')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {activeSafetyCheckin && (
                <div
                  className={`p-3 rounded-2xl border flex items-center justify-between gap-2.5 ${
                    activeSafetyCheckin.status === 'OVERDUE_ALERTED'
                      ? 'border-red-500/45 bg-red-50/80 dark:bg-red-950/40'
                      : 'border-emerald-500/35 bg-emerald-50/75 dark:bg-emerald-950/35'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <ShieldCheck
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        activeSafetyCheckin.status === 'OVERDUE_ALERTED'
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {activeSafetyCheckin.status === 'OVERDUE_ALERTED'
                          ? tr('Check-in sécurité en retard', 'Safety check-in overdue', 'تأخر تسجيل العودة')
                          : tr('Rappel check-in sécurité actif', 'Active safety check-in reminder', 'تذكير تسجيل السلامة النشط')}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                        {activeSafetyCheckin.title}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onQuickAction?.('OPEN_SAFETY');
                      onClose();
                    }}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-white text-[11px] font-bold flex items-center gap-1 shrink-0 active:scale-95 transition whitespace-nowrap ${
                      activeSafetyCheckin.status === 'OVERDUE_ALERTED'
                        ? 'bg-red-600'
                        : 'bg-emerald-600'
                    }`}
                  >
                    <span>{tr('Confirmer retour', 'Confirm return', 'تأكيد العودة')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {upcomingShuttleReminder && (
                <div className="p-3 rounded-2xl border border-amber-500/35 bg-amber-50/75 dark:bg-amber-950/30 flex items-center justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Bus className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {tr('Rappel navette H-30', 'T-30 shuttle reminder', 'تذكير الحافلة قبل 30 د')} ·{' '}
                        <span className="font-mono tabular-nums">{upcomingShuttleReminder.departureTime}</span>
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                        {upcomingShuttleReminder.route} · {upcomingShuttleReminder.station}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onQuickAction?.('OPEN_SHUTTLES');
                      onClose();
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl copper-gradient text-slate-950 text-[11px] font-extrabold flex items-center gap-1 shrink-0 active:scale-95 transition whitespace-nowrap"
                  >
                    <span>{tr('Voir navette', 'View shuttle', 'عرض الحافلة')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {latestVolunteerAction && (
                <div className="p-3 rounded-2xl border border-emerald-500/35 bg-emerald-50/75 dark:bg-emerald-950/30 flex items-center justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {tr('Points Éco bénévolat validés', 'Volunteer Eco-Points awarded', 'تم اعتماد نقاط التطوع البيئي')}{' '}
                        <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                          +{latestVolunteerAction.pointsAwarded}
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                        {latestVolunteerAction.orgName} · {latestVolunteerAction.activityTitle}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onQuickAction?.('OPEN_ECO_ORGS');
                      onClose();
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-[11px] font-bold flex items-center gap-1 shrink-0 active:scale-95 transition whitespace-nowrap"
                  >
                    <span>{tr('Voir classement', 'Leaderboard', 'الترتيب')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* System Permission Card */}
          <div className="bg-gradient-to-r from-stone-50 via-amber-50/60 to-stone-50 dark:from-slate-900/90 dark:via-amber-950/20 dark:to-slate-900/90 border border-stone-200 dark:border-white/10 rounded-2xl p-3.5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-mono block">
                  {tr('Statut Navigateur & OS', 'Browser & OS Status', 'حالة المتصفح والنظام')}
                </span>
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-0.5 rounded-full ${
                      permission === 'granted'
                        ? 'bg-emerald-50 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-500/40'
                        : permission === 'denied'
                        ? 'bg-red-50 dark:bg-red-950/80 text-red-800 dark:text-red-300 border border-red-500/40'
                        : 'bg-amber-50 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-500/40'
                    }`}
                  >
                    {permission === 'granted' && tr('✓ Notifications Autorisées', '✓ Notifications Allowed', '✓ الإشعارات مفعلة')}
                    {permission === 'denied' && tr('✕ Notifications Bloquées', '✕ Notifications Blocked', '✕ الإشعارات محظورة')}
                    {permission === 'default' && tr("⏳ En attente d'autorisation", '⏳ Awaiting permission', '⏳ في انتظار الإذن')}
                    {permission === 'unsupported' && tr('⚠ API Non Supportée', '⚠ Unsupported API', '⚠ واجهة غير مدعومة')}
                  </span>
                </div>
                <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed pt-1">
                  {tr(
                    <>Les alertes sont déclenchées automatiquement <strong>60 minutes avant le départ</strong> de la navette ou le début du trek, même hors-ligne.</>,
                    <>Alerts trigger automatically <strong>60 minutes before</strong> shuttle departure or trek start, even offline.</>,
                    <>يتم تفعيل التنبيهات تلقائيًا <strong>قبل 60 دقيقة من انطلاق</strong> الحافلة أو بداية الرحلة، حتى بدون إنترنت.</>
                  )}
                </p>
              </div>

              {permission !== 'granted' && (
                <button
                  onClick={handleRequestPermission}
                  className="px-3 py-1.5 copper-gradient text-slate-950 font-black rounded-xl text-xs shrink-0 shadow-md active:scale-95 transition"
                >
                  {tr('Activer', 'Enable', 'تفعيل')}
                </button>
              )}
            </div>

            {/* Quick Test Actions */}
            <div className="pt-2 border-t border-stone-200 dark:border-white/5 flex items-center justify-between gap-2">
              <button
                onClick={handleTestChime}
                className="px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-stone-200 dark:border-white/10 hover:border-amber-500/40 text-slate-700 dark:text-slate-300 rounded-xl text-[11px] font-semibold flex items-center gap-1.5 transition"
                title={tr('Tester le carillon audio équatorial', 'Test the equatorial audio chime', 'اختبار الجرس الصوتي الاستوائي')}
              >
                <Volume2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>{tr('Tester le carillon', 'Test chime', 'اختبار الجرس')}</span>
              </button>

              <button
                onClick={() => handleTriggerTestAlert()}
                className="px-3 py-1.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-800 dark:text-amber-300 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition active:scale-95 shadow-sm"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{tr("Tester l'alerte H-1 en direct", 'Test live T-1h alert', 'اختبار تنبيه قبل ساعة مباشرة')}</span>
              </button>
            </div>
          </div>

          {/* List of Scheduled H-1 Alerts */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-serif-display font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-600 dark:text-amber-500" />
                {tr(`Rappels Programmés (${activeCount}/${notifications.length})`, `Scheduled Reminders (${activeCount}/${notifications.length})`, `التذكيرات المجدولة (${activeCount}/${notifications.length})`)}
              </h4>
              <span className="text-[10px] text-slate-600 dark:text-slate-400 font-mono">
                {tr('Déclenchement à H-60 min', 'Triggers at T-60 min', 'التشغيل قبل 60 د')}
              </span>
            </div>

            {notifications.length === 0 ? (
              <div className="bg-stone-50 dark:bg-slate-900/60 border border-stone-200 dark:border-white/5 rounded-2xl p-5 text-center text-xs text-slate-600 dark:text-slate-400 space-y-2">
                <Bell className="w-8 h-8 text-slate-400 dark:text-slate-600 mx-auto" />
                <p>{tr('Aucun rappel de départ programmé pour le moment.', 'No departure reminders scheduled yet.', 'لا توجد تذكيرات انطلاق مجدولة حاليًا.')}</p>
                <p className="text-[11px] text-slate-500">
                  {tr(
                    "Réservez une expédition ou une navette pour activer automatiquement l'alerte 1h avant le départ.",
                    'Book an expedition or shuttle to automatically enable the alert 1h before departure.',
                    'احجز رحلة استكشافية أو حافلة لتفعيل التنبيه تلقائيًا قبل الانطلاق بساعة.'
                  )}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {notifications.map((n) => {
                  return (
                    <div
                      key={n.id}
                      className={`p-3.5 rounded-2xl border transition relative overflow-hidden ${
                        n.enabled
                          ? 'bg-stone-50 dark:bg-slate-900/90 border-amber-500/40 dark:border-amber-500/30 shadow-md'
                          : 'bg-stone-100/70 dark:bg-slate-950/60 border-stone-200 dark:border-white/5 opacity-65'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            {n.targetType === 'SHUTTLE' ? (
                              <span className="text-[9px] bg-amber-500/15 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/35 dark:border-amber-500/30 px-2 py-0.5 rounded-md font-bold uppercase flex items-center gap-1">
                                <Bus className="w-2.5 h-2.5" /> {tr('Navette', 'Shuttle', 'حافلة')}
                              </span>
                            ) : n.targetType === 'ECO_CHALLENGE' ? (
                              <span className="text-[9px] bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-500/35 dark:border-emerald-500/30 px-2 py-0.5 rounded-md font-bold uppercase flex items-center gap-1">
                                <Sparkles className="w-2.5 h-2.5" /> {tr('Défi Éco Hebdo', 'Weekly Eco Challenge', 'تحدي بيئي أسبوعي')}
                              </span>
                            ) : n.targetType === 'WILDLIFE_ALERT' ? (
                              <span className="text-[9px] bg-amber-500/15 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/35 dark:border-amber-500/30 px-2 py-0.5 rounded-md font-bold uppercase flex items-center gap-1">
                                <Eye className="w-2.5 h-2.5" /> {tr('Faune & Flore', 'Wildlife & Flora', 'الحياة البرية')}
                              </span>
                            ) : (
                              <span className="text-[9px] bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-500/35 dark:border-emerald-500/30 px-2 py-0.5 rounded-md font-bold uppercase flex items-center gap-1">
                                <Compass className="w-2.5 h-2.5" /> {tr('Expédition', 'Expedition', 'رحلة استكشافية')}
                              </span>
                            )}
                            <span
                              className={`text-[9px] font-mono px-1.5 py-0.2 rounded ${
                                n.status === 'TRIGGERED'
                                  ? 'bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-500/30'
                                  : 'bg-stone-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {n.status === 'TRIGGERED' ? tr('Déclenché', 'Triggered', 'تم التشغيل') : tr('En veille', 'Scheduled', 'مجدول')}
                            </span>
                          </div>

                          <h5 className="font-bold text-xs text-slate-900 dark:text-white truncate">{n.eventTitle}</h5>
                          <p className="text-[10px] text-slate-600 dark:text-slate-300 truncate">{n.location}</p>

                          <div className="pt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-600 dark:text-slate-400">
                            <span>
                              {tr('Départ :', 'Departure:', 'الانطلاق:')} <strong className="text-slate-900 dark:text-white font-mono">{n.departureTimeFormatted}</strong>
                            </span>
                            <span className="text-amber-700 dark:text-amber-400 font-bold">
                              ⏰ {tr('Alerte H-1 :', 'T-1h Alert:', 'تنبيه قبل ساعة:')} <strong className="font-mono">{n.alertTimeFormatted}</strong>
                            </span>
                          </div>
                        </div>

                        {/* Enable/Disable Switch & Delete */}
                        <div className="flex flex-col items-end gap-2 shrink-0">
                          <button
                            onClick={() => handleToggle(n.id)}
                            className={`w-9 h-5 rounded-full transition p-0.5 flex items-center ${
                              n.enabled ? 'bg-amber-500 justify-end' : 'bg-stone-300 dark:bg-slate-700 justify-start'
                            }`}
                            title={n.enabled ? tr('Désactiver le rappel', 'Disable reminder', 'تعطيل التذكير') : tr('Activer le rappel', 'Enable reminder', 'تفعيل التذكير')}
                          >
                            <span className="w-4 h-4 rounded-full bg-white dark:bg-slate-950 shadow-md" />
                          </button>

                          <button
                            onClick={() => handleDelete(n.id)}
                            className="p-1 text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 transition"
                            title={tr('Supprimer ce rappel', 'Delete this reminder', 'حذف هذا التذكير')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Immediate Trigger Button for this item */}
                      <div className="pt-2 mt-2 border-t border-stone-200 dark:border-white/5 flex items-center justify-between text-xs">
                        <span className="text-[9px] text-slate-600 dark:text-slate-400">
                          {n.enabled ? tr('🟢 Surveillance active', '🟢 Monitoring active', '🟢 المراقبة نشطة') : tr('⚪ Surveillance en pause', '⚪ Monitoring paused', '⚪ المراقبة متوقفة')}
                        </span>
                        <button
                          onClick={() => handleTriggerTestAlert(n)}
                          className="px-2.5 py-1 bg-white dark:bg-slate-950 hover:bg-stone-100 dark:hover:bg-slate-800 border border-stone-200 dark:border-white/10 hover:border-amber-500/40 text-amber-700 dark:text-amber-300 rounded-lg text-[10px] font-semibold flex items-center gap-1 transition active:scale-95"
                        >
                          <Send className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                          <span>{tr('Simuler cette alerte maintenant', 'Simulate this alert now', 'محاكاة هذا التنبيه الآن')}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Educational Note for Gabon & Mobile */}
          <div className="bg-stone-50 dark:bg-slate-950/70 border border-stone-200 dark:border-white/5 rounded-2xl p-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-1.5 text-slate-900 dark:text-white font-bold text-[11px]">
              <Smartphone className="w-3.5 h-3.5 text-amber-600 dark:text-amber-500" />
              <span>{tr('Fonctionnement hors-ligne & mobile', 'Offline & mobile operation', 'العمل دون إنترنت وعلى الجوال')}</span>
            </div>
            <p className="text-[10px] text-slate-600 dark:text-slate-400 leading-relaxed">
              {tr(
                "L'API Web Notification fonctionne directement sur votre appareil (Android Chrome, PWA installée, PC/Mac). Aucun forfait internet n'est requis au moment de la sonnerie : l'heure de départ est calculée et gardée en mémoire dans votre navigateur.",
                'The Web Notification API runs directly on your device (Android Chrome, installed PWA, PC/Mac). No internet data plan is required when the alert rings: departure time is calculated and stored in your browser.',
                'تعمل واجهة إشعارات الويب مباشرة على جهازك (Android Chrome، تطبيق PWA، الكمبيوتر). لا يلزم وجود باقة إنترنت وقت التنبيه: يتم حساب وقت الانطلاق وحفظه في متصفحك.'
              )}
            </p>
          </div>

        </div>

      </div>
    </div>
  );
};
