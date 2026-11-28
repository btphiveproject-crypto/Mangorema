/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Clock,
  Bell,
  BellOff,
  CheckCircle2,
  Recycle,
  RefreshCw,
  Send,
  AlertTriangle,
  Camera,
} from 'lucide-react';
import {
  EcoChallengeCompletion,
  EcoChallengeDefinition,
  NotificationPermissionStatus,
} from '../types';
import {
  getActiveWeeklyChallenges,
  formatCountdownParts,
} from '../data/weeklyEcoChallenges';
import {
  getNotificationPermission,
  requestNotificationPermission,
  isWeeklyEcoPushEnabled,
  setWeeklyEcoPushEnabled,
  syncWeeklyChallengeNotifications,
  triggerWeeklyChallengePushTest,
  playForestAlertChime,
} from '../utils/notificationService';
import { useLanguage } from '../contexts/LanguageContext';
import { localizeWeekLabel, localizeWeeklyChallenge } from '../i18n/catalogTranslations';

interface WeeklyEcoChallengesSectionProps {
  completions: EcoChallengeCompletion[];
  onOpenChallengeModal: (challenge: EcoChallengeDefinition) => void;
  onNotifyBanner?: (title: string, body: string) => void;
  onSyncNotificationsCount?: () => void;
  compact?: boolean;
  onOpenProfile?: () => void;
}

export const WeeklyEcoChallengesSection: React.FC<WeeklyEcoChallengesSectionProps> = ({
  completions,
  onOpenChallengeModal,
  onNotifyBanner,
  onSyncNotificationsCount,
  compact = false,
  onOpenProfile,
}) => {
  const { lang, tr } = useLanguage();
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [pushEnabled, setPushEnabled] = useState<boolean>(() => isWeeklyEcoPushEnabled());
  const [permission, setPermission] = useState<NotificationPermissionStatus>(() =>
    getNotificationPermission()
  );
  const [pushFeedback, setPushFeedback] = useState<string | null>(null);

  // Live 1-second countdown ticker & automatic Monday renewal
  useEffect(() => {
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const { weekWindow, challenges: rawChallenges } = getActiveWeeklyChallenges(new Date(nowMs));
  const challenges = rawChallenges.map((c) => localizeWeeklyChallenge(c, lang));
  const weekLabel = localizeWeekLabel(weekWindow, lang);
  const countdown = formatCountdownParts(weekWindow.endsAtMs, nowMs);

  const completionById = new Map<string, EcoChallengeCompletion>(
    completions.map((c) => [c.id, c])
  );
  const completedIds = new Set(completions.map((c) => c.id));
  const completedWeeklyCount = challenges.filter((c) =>
    completedIds.has(c.challengeId)
  ).length;
  const pendingWeeklyCount = challenges.length - completedWeeklyCount;

  // Keep scheduled reminder in sync whenever week changes or push preference is active
  useEffect(() => {
    const result = syncWeeklyChallengeNotifications({
      weekKey: weekWindow.weekKey,
      weekLabel,
      endsAtMs: weekWindow.endsAtMs,
      pendingCount: pendingWeeklyCount,
      enabled: pushEnabled,
    });

    if (result.newWeekAlert && onNotifyBanner) {
      onNotifyBanner(result.newWeekAlert.title, result.newWeekAlert.body);
    }
    onSyncNotificationsCount?.();
  }, [weekWindow.weekKey, weekWindow.endsAtMs, weekLabel, pendingWeeklyCount, pushEnabled]);

  const showTimedFeedback = (msg: string) => {
    setPushFeedback(msg);
    setTimeout(() => setPushFeedback(null), 4500);
  };

  const handleToggleWeeklyPush = async () => {
    if (!pushEnabled) {
      let currentPerm = getNotificationPermission();
      if (currentPerm === 'default') {
        currentPerm = await requestNotificationPermission();
      }
      setPermission(currentPerm);
      setWeeklyEcoPushEnabled(true);
      setPushEnabled(true);

      syncWeeklyChallengeNotifications({
        weekKey: weekWindow.weekKey,
        weekLabel,
        endsAtMs: weekWindow.endsAtMs,
        pendingCount: pendingWeeklyCount,
        enabled: true,
      });
      onSyncNotificationsCount?.();

      const testResult = triggerWeeklyChallengePushTest(weekLabel, pendingWeeklyCount);
      if (currentPerm === 'granted' && testResult.nativeSent) {
        showTimedFeedback(
          tr(
            'Notifications push activées : alerte de renouvellement hebdomadaire et rappel H-24 configurés.',
            'Push notifications enabled: weekly renewal alert and 24h reminder configured.',
            'تم تفعيل إشعارات الدفع: تم ضبط تنبيه التجديد الأسبوعي وتذكير قبل 24 ساعة.'
          )
        );
      } else if (currentPerm === 'denied') {
        showTimedFeedback(
          tr(
            'Rappels activés dans l’application (autorisez les notifications dans votre navigateur pour les recevoir en arrière-plan).',
            'In-app reminders enabled (allow browser notifications to receive them in the background).',
            'تم تفعيل التذكيرات داخل التطبيق (اسمح بإشعارات المتصفح لتلقيها في الخلفية).'
          )
        );
      } else {
        showTimedFeedback(
          tr(
            'Alertes hebdomadaires activées pour vos défis écologiques temporaires.',
            'Weekly alerts enabled for your temporary eco-challenges.',
            'تم تفعيل التنبيهات الأسبوعية لتحدياتك البيئية المؤقتة.'
          )
        );
      }
    } else {
      setWeeklyEcoPushEnabled(false);
      setPushEnabled(false);
      syncWeeklyChallengeNotifications({
        weekKey: weekWindow.weekKey,
        weekLabel,
        endsAtMs: weekWindow.endsAtMs,
        pendingCount: pendingWeeklyCount,
        enabled: false,
      });
      onSyncNotificationsCount?.();
      showTimedFeedback(
        tr(
          'Notifications push pour les défis temporaires désactivées.',
          'Push notifications for temporary challenges disabled.',
          'تم إيقاف إشعارات الدفع للتحديات المؤقتة.'
        )
      );
    }
  };

  const handleSendPushPreview = async () => {
    let currentPerm = getNotificationPermission();
    if (currentPerm === 'default') {
      currentPerm = await requestNotificationPermission();
      setPermission(currentPerm);
    }
    playForestAlertChime();
    const res = triggerWeeklyChallengePushTest(weekLabel, pendingWeeklyCount);
    onNotifyBanner?.(res.title, res.body);
    showTimedFeedback(
      res.nativeSent
        ? tr(
            'Notification push envoyée sur votre appareil !',
            'Push notification sent to your device!',
            'تم إرسال إشعار الدفع إلى جهازك!'
          )
        : tr(
            'Alerte affichée dans l’application (permission push navigateur requise pour le système).',
            'Alert shown in-app (browser push permission required for OS alerts).',
            'تم عرض التنبيه داخل التطبيق (يلزم إذن المتصفح لإشعارات النظام).'
          )
    );
  };

  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <section className="glass-card border border-amber-500/40 dark:border-amber-400/25 rounded-3xl p-4 space-y-3.5">
      {/* Header */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl copper-gradient text-slate-950 flex items-center justify-center shrink-0 shadow-sm">
            <RefreshCw className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="font-serif-display font-bold text-sm text-slate-900 dark:text-white truncate">
              {tr('Défis Écologiques Temporaires', 'Weekly Eco-Challenges', 'التحديات البيئية الأسبوعية')}
            </h3>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
              {tr(`Renouvellement chaque lundi · ${weekLabel}`, `Refreshes every Monday · ${weekLabel}`, `يتجدد كل إثنين · ${weekLabel}`)}
            </p>
          </div>
        </div>

        <span className="text-[11px] font-mono font-bold text-amber-800 dark:text-amber-300 tabular-nums shrink-0">
          {completedWeeklyCount}/{challenges.length}
        </span>
      </div>

      {/* Live Countdown Box */}
      <div
        className={`rounded-2xl border p-3.5 space-y-2.5 ${
          countdown.isExpiringSoon
            ? 'bg-amber-50/75 dark:bg-amber-950/35 border-amber-500/50'
            : 'glass-surface border-white/55 dark:border-white/12'
        }`}
      >
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              {countdown.isExpiringSoon
                ? tr('Dernières heures avant renouvellement', 'Final hours before reset', 'الساعات الأخيرة قبل التجدد')
                : tr('Temps restant cette semaine', 'Time left this week', 'الوقت المتبقي هذا الأسبوع')}
            </span>
          </span>
          <span className="text-[10px] text-slate-600 dark:text-slate-400 font-mono tabular-nums">
            {tr(`Cycle ${weekWindow.progressPercent} %`, `Cycle ${weekWindow.progressPercent}%`, `الدورة ${weekWindow.progressPercent}%`)}
          </span>
        </div>

        {/* 4-Unit Live Countdown */}
        <div className="grid grid-cols-4 gap-1.5 text-center">
          {[
            { value: pad(countdown.days), label: tr('Jours', 'Days', 'أيام') },
            { value: pad(countdown.hours), label: tr('Heures', 'Hours', 'ساعات') },
            { value: pad(countdown.minutes), label: tr('Min', 'Min', 'دقائق') },
            { value: pad(countdown.seconds), label: tr('Sec', 'Sec', 'ثوان') },
          ].map((unit) => (
            <div
              key={unit.label}
              className="rounded-xl glass-surface border border-white/60 dark:border-white/12 py-2 px-1"
            >
              <span className="text-base font-black text-slate-900 dark:text-white font-mono tabular-nums block leading-none">
                {unit.value}
              </span>
              <span className="text-[9px] text-slate-600 dark:text-slate-400 block mt-1">
                {unit.label}
              </span>
            </div>
          ))}
        </div>

        <div className="h-1.5 rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-amber-500 transition-all duration-500"
            style={{ width: `${weekWindow.progressPercent}%` }}
          />
        </div>
      </div>

      {/* Push Notifications Opt-in Bar */}
      <div className="rounded-2xl glass-surface border border-white/55 dark:border-white/12 p-3 space-y-2">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${
                pushEnabled
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-400'
                  : 'glass-surface border-white/55 dark:border-white/12 text-slate-600 dark:text-slate-400'
              }`}
            >
              {pushEnabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
            </div>
            <div className="min-w-0">
              <span className="text-xs font-bold text-slate-900 dark:text-white block truncate">
                {tr('Notifications push hebdomadaires', 'Weekly push notifications', 'إشعارات الدفع الأسبوعية')}
              </span>
              <span className="text-[10px] text-slate-600 dark:text-slate-400 block truncate">
                {pushEnabled
                  ? permission === 'granted'
                    ? tr('Push actif · Alerte nouveaux défis & rappel H-24', 'Push active · New challenge alerts & 24h reminder', 'مفعل · تنبيهات التحديات الجديدة وتذكير قبل 24 ساعة')
                    : permission === 'denied'
                    ? tr('Rappel app actif (push bloqué par navigateur)', 'In-app reminder active (browser push blocked)', 'تذكير التطبيق مفعل (الدفع محظور بالمتصفح)')
                    : tr('Alertes programmées · Cliquez Tester pour autoriser', 'Alerts scheduled · Tap Test to authorize', 'تنبيهات مجدولة · اضغط تجربة للسماح')
                  : tr('Recevez une alerte chaque lundi et 24h avant expiration', 'Get an alert every Monday and 24h before expiry', 'استلم تنبيهًا كل إثنين وقبل الانتهاء بـ 24 ساعة')}
              </span>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={pushEnabled}
            onClick={handleToggleWeeklyPush}
            className={`min-h-[44px] px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 shrink-0 transition active:scale-95 ${
              pushEnabled
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                : 'copper-gradient text-slate-950'
            }`}
          >
            {pushEnabled ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{tr('Activées', 'Enabled', 'مفعلة')}</span>
              </>
            ) : (
              <>
                <Bell className="w-3.5 h-3.5" />
                <span>{tr('Activer', 'Enable', 'تفعيل')}</span>
              </>
            )}
          </button>
        </div>

        {pushEnabled && (
          <div className="pt-2 border-t border-stone-200 dark:border-white/5 flex items-center justify-between gap-2 text-[11px]">
            <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1 min-w-0 truncate">
              {permission === 'denied' && (
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              )}
              <span className="truncate">
                {tr(
                  'Prochain rappel : dimanche (H-24 avant renouvellement)',
                  'Next reminder: Sunday (24h before reset)',
                  'التذكير القادم: الأحد (قبل 24 ساعة من التجديد)'
                )}
              </span>
            </span>
            <button
              type="button"
              onClick={handleSendPushPreview}
              className="min-h-[40px] px-2.5 py-1 rounded-xl glass-surface border border-white/55 dark:border-white/12 hover:border-amber-500/45 text-amber-700 dark:text-amber-300 font-bold flex items-center gap-1 shrink-0 transition"
            >
              <Send className="w-3 h-3" />
              <span>{tr('Tester push', 'Test push', 'تجربة الإشعار')}</span>
            </button>
          </div>
        )}

        {pushFeedback && (
          <p className="text-[11px] text-emerald-700 dark:text-emerald-300 font-medium pt-1">
            {pushFeedback}
          </p>
        )}
      </div>

      {/* Active Weekly Challenges Cards */}
      <div className="space-y-2.5">
        {challenges.map((challenge) => {
          const completion = completionById.get(challenge.challengeId);
          const isCompleted = Boolean(completion);

          return (
            <div
              key={challenge.challengeId}
              className={`rounded-2xl border p-3.5 space-y-2.5 transition ${
                isCompleted
                  ? 'bg-emerald-500/10 border-emerald-500/40'
                  : 'glass-surface border-white/55 dark:border-white/12'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <div className="w-10 h-10 rounded-xl glass-surface border border-white/60 dark:border-white/12 flex items-center justify-center text-xl shrink-0">
                  {challenge.badge.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span className="font-bold text-amber-700 dark:text-amber-400 truncate">
                      {challenge.parkName} · +{challenge.ecoPoints} {tr('pts', 'pts', 'نقطة')}
                    </span>
                    <span className="font-mono text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
                      {countdown.days > 0
                        ? tr(
                            `Fin dans ${countdown.days}j ${pad(countdown.hours)}h`,
                            `Ends in ${countdown.days}d ${pad(countdown.hours)}h`,
                            `ينتهي خلال ${countdown.days}ي ${pad(countdown.hours)}س`
                          )
                        : tr(
                            `Fin dans ${pad(countdown.hours)}h ${pad(countdown.minutes)}m`,
                            `Ends in ${pad(countdown.hours)}h ${pad(countdown.minutes)}m`,
                            `ينتهي خلال ${pad(countdown.hours)}س ${pad(countdown.minutes)}د`
                          )}
                    </span>
                  </div>
                  <h4 className="font-bold text-xs text-slate-900 dark:text-white leading-snug mt-0.5">
                    {challenge.challengeTitle}
                  </h4>
                  {!compact && (
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                      {challenge.challengeRules}
                    </p>
                  )}
                </div>

                {completion?.proofPhotoUrl && (
                  <button
                    type="button"
                    onClick={() => onOpenChallengeModal(challenge)}
                    title={tr('Voir la preuve photo', 'View proof photo', 'عرض صورة الإثبات')}
                    className="w-11 h-11 rounded-xl overflow-hidden border border-emerald-500/40 shrink-0"
                  >
                    <img
                      src={completion.proofPhotoUrl}
                      alt={tr(`Preuve ${challenge.parkName}`, `Proof ${challenge.parkName}`, `إثبات ${challenge.parkName}`)}
                      className="w-full h-full object-cover"
                    />
                  </button>
                )}
              </div>

              <div className="pt-2 border-t border-stone-200/80 dark:border-white/5 flex items-center justify-between gap-2 text-[11px]">
                <span className="text-slate-700 dark:text-slate-300 font-medium truncate flex items-center gap-1">
                  <span className="truncate">
                    {tr('Objectif :', 'Goal:', 'الهدف:')} <strong>{challenge.targetAction}</strong>
                  </span>
                  {completion?.proofPhotoUrl && (
                    <span className="inline-flex items-center gap-0.5 text-emerald-700 dark:text-emerald-400 font-bold shrink-0">
                      · <Camera className="w-3 h-3" /> {tr('Photo', 'Photo', 'صورة')}
                    </span>
                  )}
                </span>

                <button
                  type="button"
                  onClick={() => onOpenChallengeModal(challenge)}
                  className={`min-h-[44px] px-3 py-1.5 rounded-xl font-bold text-[11px] flex items-center gap-1.5 shrink-0 transition active:scale-95 ${
                    isCompleted
                      ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                      : 'copper-gradient text-slate-950 hover:brightness-110'
                  }`}
                >
                  {isCompleted ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{tr('Validé · Détails', 'Validated · Details', 'موثق · التفاصيل')}</span>
                    </>
                  ) : (
                    <>
                      <Recycle className="w-3.5 h-3.5" />
                      <span>{tr('Valider', 'Validate', 'توثيق')}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {compact && onOpenProfile && (
        <button
          type="button"
          onClick={onOpenProfile}
          className="w-full min-h-[44px] py-2 rounded-xl glass-surface hover:bg-white/75 dark:hover:bg-white/12 border border-white/55 dark:border-white/10 text-xs font-bold text-slate-800 dark:text-slate-100 transition"
        >
          {tr('Voir tous mes badges & défis dans mon Profil →', 'View all my badges & challenges in Profile →', 'عرض جميع شاراتي وتحدياتي في الملف الشخصي ←')}
        </button>
      )}
    </section>
  );
};
