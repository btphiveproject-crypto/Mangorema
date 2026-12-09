import React from 'react';
import {
  CommunityTrail,
  MapFieldMarker,
  SafetyCheckinSession,
  SafetyIncident,
  TabType,
  TrustedContact,
  UserProfile,
} from '../../types';
import { SafetyMap } from '../SafetyMap';
import { RangerChatSection } from '../RangerChatSection';
import { TrailSafetyCheckinCard, StartSafetyCheckinInput } from '../TrailSafetyCheckinCard';
import { SearchGroundingPanel } from '../GroundingPanels';
import { WildlifeAlertsPanel } from '../WildlifeAlertsPanel';
import { SponsoredAdCard } from '../SponsoredAdCard';
import { ShieldAlert, AlertTriangle, PhoneCall, CheckCircle } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { localizeIncident } from '../../i18n/catalogTranslations';

interface AuthUserSummary {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

interface SafetyViewProps {
  incidents: SafetyIncident[];
  authUser?: AuthUserSummary | null;
  userProfile?: UserProfile;
  communityTrails?: CommunityTrail[];
  mapFieldMarkers?: MapFieldMarker[];
  onSignInGoogle?: () => void;
  onNotifyToast?: (title: string, desc: string) => void;
  onOpenSOS: () => void;
  onAddIncident: (incident: Omit<SafetyIncident, 'id' | 'reportedAt'>) => void;
  onNotifyBanner?: (title: string, body: string) => void;
  onSyncNotificationsCount?: () => void;
  isFreeTier?: boolean;
  dismissedAdIds?: string[];
  onDismissAd?: (adId: string) => void;
  onUpgradeAdFree?: () => void;
  onNavigateTab?: (tab: TabType) => void;
  userEcoPoints?: number;
  onRedeemAdFreePass?: () => Promise<void> | void;
  activeSafetyCheckin?: SafetyCheckinSession | null;
  recentSafetyCheckins?: SafetyCheckinSession[];
  trustedContacts?: TrustedContact[];
  userLastCoords?: [number, number];
  onStartSafetyCheckin?: (input: StartSafetyCheckinInput) => Promise<void>;
  onConfirmSafeReturn?: (session: SafetyCheckinSession) => Promise<void>;
  onCancelSafetyCheckin?: (session: SafetyCheckinSession) => Promise<void>;
}

export const SafetyView: React.FC<SafetyViewProps> = ({
  incidents,
  authUser = null,
  userProfile,
  communityTrails = [],
  mapFieldMarkers = [],
  onSignInGoogle,
  onNotifyToast,
  onOpenSOS,
  onAddIncident,
  onNotifyBanner,
  onSyncNotificationsCount,
  isFreeTier = false,
  dismissedAdIds = [],
  onDismissAd,
  onUpgradeAdFree,
  onNavigateTab,
  userEcoPoints,
  onRedeemAdFreePass,
  activeSafetyCheckin = null,
  recentSafetyCheckins = [],
  trustedContacts = [],
  userLastCoords = [0.4162, 9.4673],
  onStartSafetyCheckin,
  onConfirmSafeReturn,
  onCancelSafetyCheckin,
}) => {
  const { lang, t, tr } = useLanguage();
  return (
    <div className="space-y-4 sm:space-y-6 px-3.5 py-4 sm:p-6 pb-24 lg:pb-12">
      {/* Title */}
      <div>
        <h2 className="font-serif-display text-xl sm:text-3xl text-slate-900 dark:text-white font-bold flex items-center gap-2 tracking-tight">
          <ShieldAlert className="w-5 h-5 sm:w-6 sm:h-6 text-red-600 dark:text-red-500 shrink-0" />
          <span>{t.safety.title}</span>
        </h2>
        <p className="hidden sm:block text-sm text-slate-600 dark:text-slate-400 mt-0.5">
          {t.safety.subtitle}
        </p>
      </div>

      {/* Main 12-Column Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Safety Map + Real-Time Park Ranger Chat + Incidents Feed */}
        <div className="lg:col-span-7 space-y-5">
          {/* Safety Map with real-time hazard markers */}
          <SafetyMap incidents={incidents} onAddIncident={onAddIncident} />

          {/* Real-Time Messaging with ANPN Park Rangers & Support Agent */}
          <RangerChatSection
            authUser={authUser}
            userProfile={userProfile}
            incidents={incidents}
            communityTrails={communityTrails}
            mapFieldMarkers={mapFieldMarkers}
            onSignInGoogle={onSignInGoogle}
            onNotifyToast={onNotifyToast}
          />

          {/* Current Active Incidents Feed */}
          <div className="space-y-3 pt-1">
            <h3 className="font-serif-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-500" />
              {t.safety.activeIncidentsTitle} ({incidents.length})
            </h3>

            <div className="space-y-3">
              {incidents.map((rawInc) => {
                const inc = localizeIncident(rawInc, lang);
                const severityLabel =
                  inc.severity === 'high'
                    ? tr('Élevé', 'High', 'عالي')
                    : inc.severity === 'medium'
                    ? tr('Moyen', 'Medium', 'متوسط')
                    : tr('Faible', 'Low', 'منخفض');
                return (
                  <div
                    key={inc.id}
                    className={`glass-card rounded-2xl p-4 border transition ${
                      inc.severity === 'high'
                        ? 'border-red-500/50'
                        : inc.severity === 'medium'
                        ? 'border-amber-500/45'
                        : 'border-white/60 dark:border-white/12'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`text-[10px] font-black uppercase tracking-wider shrink-0 ${
                            inc.severity === 'high'
                              ? 'text-red-600 dark:text-red-400'
                              : inc.severity === 'medium'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          ● {severityLabel}
                        </span>
                        <span className="text-sm font-bold text-slate-900 dark:text-white truncate">{inc.title}</span>
                      </div>
                      {inc.verifiedByANPN ? (
                        <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-bold flex items-center gap-1 shrink-0">
                          <CheckCircle className="w-3.5 h-3.5" /> {t.safety.verifiedAnpn}
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-600 dark:text-slate-400 shrink-0">{t.safety.userReport}</span>
                      )}
                    </div>

                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{inc.description}</p>

                    <div className="flex justify-between items-center text-[11px] text-slate-500 dark:text-slate-400 pt-2.5 border-t border-stone-200 dark:border-white/5 mt-2.5">
                      <span>{t.safety.reportedAt} {inc.reportedAt}</span>
                      <span className="font-mono tabular-nums text-amber-700 dark:text-amber-500">
                        [{inc.coords[0].toFixed(4)}, {inc.coords[1].toFixed(4)}]
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Safety Check-In + SOS Trigger + Emergency Numbers + Veille ANPN + Wildlife Alerts */}
        <div className="lg:col-span-5 space-y-5">
          {onStartSafetyCheckin && onConfirmSafeReturn && onCancelSafetyCheckin && (
            <TrailSafetyCheckinCard
              activeSession={activeSafetyCheckin}
              recentSessions={recentSafetyCheckins}
              trustedContacts={trustedContacts}
              currentCoords={userLastCoords}
              explorerName={userProfile?.name || authUser?.displayName || 'Explorateur MANGOREMA'}
              defaultParkName={userProfile?.favoritePark || 'Parc National de Pongara'}
              onStartSession={onStartSafetyCheckin}
              onConfirmSafeReturn={onConfirmSafeReturn}
              onCancelSession={onCancelSafetyCheckin}
            />
          )}

          {/* SOS Big Emergency Trigger Banner */}
          <button
            type="button"
            onClick={onOpenSOS}
            className="w-full rounded-3xl bg-gradient-to-br from-red-50 via-red-100/70 to-red-50 dark:from-red-950/75 dark:via-red-900/50 dark:to-red-950/75 border-2 border-red-500/75 p-4 sm:p-6 text-center cursor-pointer shadow-lg hover:border-red-400 transition active:scale-[0.98]"
          >
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-red-600 text-white flex items-center justify-center mx-auto mb-2.5 sm:mb-3 shadow-md">
              <ShieldAlert className="w-7 h-7 sm:w-8 sm:h-8" />
            </div>
            <span className="text-[10px] text-red-700 dark:text-red-400 font-extrabold uppercase tracking-widest block">
              {t.safety.beaconKicker}
            </span>
            <h3 className="font-serif-display text-2xl font-black text-red-950 dark:text-white mt-0.5">
              {t.safety.beaconTitle}
            </h3>
            <p className="text-xs text-red-800 dark:text-red-200/90 mt-1.5 max-w-xs mx-auto leading-relaxed">
              {t.safety.beaconDesc}
            </p>
            <div className="mt-4 inline-flex min-h-[44px] items-center gap-2 bg-red-600 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl shadow-sm uppercase tracking-wider">
              <span>{t.safety.beaconBtn}</span>
            </div>
          </button>

          {/* Emergency Phone Contacts */}
          <div className="space-y-2.5">
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-200 flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              {tr("Numéros d'Urgence Gabon (Gratuits)", 'Gabon Emergency Numbers (Free)', 'أرقام الطوارئ في الغابون (مجانية)')}
            </h3>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <a
                href="tel:1404"
                className="min-h-[84px] p-3.5 rounded-2xl glass-card border border-white/60 dark:border-white/12 hover:border-red-500/55 flex flex-col justify-between transition"
              >
                <div>
                  <span className="text-[10px] text-red-600 dark:text-red-400 font-bold uppercase tracking-wider block">
                    {tr('Écogardes', 'Eco-Rangers', 'حراس البيئة')}
                  </span>
                  <strong className="text-slate-900 dark:text-white text-xl font-mono tabular-nums">1404</strong>
                </div>
                <span className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
                  {tr('Ligne de garde ANPN', 'ANPN Duty Hotline', 'خط طوارئ ANPN')}
                </span>
              </a>

              <a
                href="tel:1300"
                className="min-h-[84px] p-3.5 rounded-2xl glass-card border border-white/60 dark:border-white/12 hover:border-amber-500/55 flex flex-col justify-between transition"
              >
                <div>
                  <span className="text-[10px] text-amber-700 dark:text-amber-400 font-bold uppercase tracking-wider block">
                    {tr('SAMU Gabon', 'Gabon EMS', 'الإسعاف الغابوني')}
                  </span>
                  <strong className="text-slate-900 dark:text-white text-xl font-mono tabular-nums">1300</strong>
                </div>
                <span className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
                  {tr('Urgences Médicales', 'Medical Emergencies', 'الطوارئ الطبية')}
                </span>
              </a>
            </div>
          </div>

          {/* Google Search Grounding (Veille ANPN & Conditions Terrain en direct) */}
          <SearchGroundingPanel />

          {/* Seasonal Wildlife, Marine, Birds & Flora Alerts */}
          <WildlifeAlertsPanel
            onNotifyBanner={onNotifyBanner}
            onSyncNotificationsCount={onSyncNotificationsCount}
          />

          {/* Native Free-Tier Partner Ad */}
          <SponsoredAdCard
            placement="safety"
            compact
            isFreeTier={isFreeTier}
            dismissedAdIds={dismissedAdIds}
            onDismiss={onDismissAd}
            onNavigateTab={onNavigateTab}
            onUpgradeAdFree={onUpgradeAdFree}
            userEcoPoints={userEcoPoints ?? userProfile?.ecoPoints ?? 0}
            onRedeemAdFreePass={onRedeemAdFreePass}
          />
        </div>
      </div>
    </div>
  );
};
