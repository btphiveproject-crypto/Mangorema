import React, { useState } from 'react';
import {
  ExpeditionEvent,
  ExpeditionPhoto,
  ShuttleService,
  EcoChallengeCompletion,
  EcoChallengeDefinition,
  EcoOrgParticipation,
  EcoOrganization,
  SubmittedEcoOrgInput,
  TabType,
  UserProfile,
} from '../../types';
import {
  Bus,
  ShieldAlert,
  Sparkles,
  ArrowRight,
  MapPin,
  Calendar,
  Navigation,
  Leaf,
  Recycle,
  MessageCircle,
  Users,
  Compass,
  Camera,
  SlidersHorizontal,
  ChevronDown,
} from 'lucide-react';
import { WeatherWidget } from '../WeatherWidget';
import { CategoryIcon } from '../CategoryIcon';
import { ShuttleDriverAvatar, VehiclePlateBadge } from '../ShuttleDriverBadge';
import { ECO_CHALLENGES_CATALOG } from '../../data/ecoChallenges';
import { GABON_LANDSCAPES } from '../../data/gabonLandscapes';
import { WeeklyEcoChallengesSection } from '../WeeklyEcoChallengesSection';
import { WildlifeAlertsPanel } from '../WildlifeAlertsPanel';
import { EcoOrganizationsSection } from '../EcoOrganizationsSection';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  localizeEvent,
  localizeGabonLandscape,
  localizePhoto,
  localizeShuttle,
} from '../../i18n/catalogTranslations';
import { SponsoredAdCard } from '../SponsoredAdCard';
import { GabtourFeatureCard } from '../GabtourFeatureCard';
import { TotemMedallion3D } from '../TotemMedallion3D';
import {
  formatActivityPointsLabel,
  getEventActivityPoints,
} from '../../data/activityPoints';
import {
  computeTotemProgression,
  localizeTotemAnimal,
  localizeTotemStage,
} from '../../data/totemAnimals';
import { sanitizeImageUrl } from '../../utils/urlSecurity';
import imgHeroMondah from '../../assets/images/hero_mondah_canopy_1795342713775.jpg';

interface HomeViewProps {
  events: ExpeditionEvent[];
  shuttles: ShuttleService[];
  photos?: ExpeditionPhoto[];
  ecoChallenges?: EcoChallengeCompletion[];
  ecoPoints?: number;
  communityActivitiesCount?: number;
  onSelectEvent: (event: ExpeditionEvent) => void;
  onOpenShuttles: () => void;
  onOpenGPSTracker: () => void;
  onOpenChecklist: () => void;
  onOpenSOS: () => void;
  onNavigateTab: (tab: any) => void;
  onOpenRental?: () => void;
  onOpenNextEcoChallenge?: () => void;
  onOpenChallengeModal?: (challenge: EcoChallengeDefinition) => void;
  onOpenCommunity?: (tab: 'activities' | 'chat') => void;
  onNotifyBanner?: (title: string, body: string) => void;
  onSyncNotificationsCount?: () => void;
  isFreeTier?: boolean;
  dismissedAdIds?: string[];
  onDismissAd?: (adId: string) => void;
  onUpgradeAdFree?: () => void;
  onOpenPresentation?: () => void;
  user?: UserProfile;
  bookingsCount?: number;
  ecoLogsCount?: number;
  contributionsCount?: number;
  onOpenTotem?: () => void;
  userEcoPoints?: number;
  onRedeemAdFreePass?: () => Promise<void> | void;
  ecoOrganizations?: EcoOrganization[];
  ecoOrgParticipations?: EcoOrgParticipation[];
  authUser?: { uid: string; displayName: string | null; photoURL: string | null } | null;
  isAdmin?: boolean;
  onSignInGoogle?: () => void;
  onJoinEcoOrgActivity?: (payload: {
    org: EcoOrganization;
    activity: { id: string; title: string };
    proofPhotoUrl?: string;
    proofStoragePath?: string;
  }) => Promise<void>;
  onLeaveEcoOrgActivity?: (participationId: string) => Promise<void>;
  onSubmitEcoOrganization?: (input: SubmittedEcoOrgInput) => Promise<void>;
  onDeleteEcoOrganization?: (orgId: string) => Promise<void>;
}

export const HomeView: React.FC<HomeViewProps> = ({
  events,
  shuttles,
  photos = [],
  ecoChallenges = [],
  ecoPoints = 0,
  communityActivitiesCount = 0,
  onSelectEvent,
  onOpenShuttles,
  onOpenGPSTracker,
  onOpenChecklist,
  onOpenSOS,
  onNavigateTab,
  onOpenRental,
  onOpenNextEcoChallenge,
  onOpenChallengeModal,
  onOpenCommunity,
  onNotifyBanner,
  onSyncNotificationsCount,
  isFreeTier = false,
  dismissedAdIds = [],
  onDismissAd,
  onUpgradeAdFree,
  onOpenPresentation,
  user,
  bookingsCount = 0,
  ecoLogsCount = 0,
  contributionsCount = 0,
  onOpenTotem,
  userEcoPoints,
  onRedeemAdFreePass,
  ecoOrganizations,
  ecoOrgParticipations,
  authUser,
  isAdmin,
  onSignInGoogle,
  onJoinEcoOrgActivity,
  onLeaveEcoOrgActivity,
  onSubmitEcoOrganization,
  onDeleteEcoOrganization,
}) => {
  const { lang, locale, t, tr } = useLanguage();
  const [brokenEventImages, setBrokenEventImages] = useState<Record<string, boolean>>({});
  const [isFeaturedFilterOpen, setIsFeaturedFilterOpen] = useState(false);
  const [selectedParkFilter, setSelectedParkFilter] = useState<string>('all');
  const [selectedDifficultyFilter, setSelectedDifficultyFilter] = useState<string>('all');
  const completedCount = new Set(ecoChallenges.map((c) => c.eventId)).size;
  const totalChallenges = ECO_CHALLENGES_CATALOG.length;

  const parkFilterOptions = [
    { id: 'all', label: tr('Tous les parcs', 'All parks', 'كل المنتزهات') },
    { id: 'mondah', label: 'Mondah' },
    { id: 'ivindo', label: 'Ivindo' },
    { id: 'pongara', label: 'Pongara' },
    { id: 'cristal', label: 'Cristal' },
    { id: 'loango', label: 'Loango' },
    { id: 'lope', label: 'Lopé' },
  ];

  const normalizeParkToken = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

  const filteredFeaturedEvents = events.filter((evt) => {
    const parkMatch =
      selectedParkFilter === 'all' ||
      normalizeParkToken(evt.parkName).includes(selectedParkFilter);
    const diffMatch =
      selectedDifficultyFilter === 'all' || evt.difficulty === selectedDifficultyFilter;
    return parkMatch && diffMatch;
  });
  const activeHomeFiltersCount =
    (selectedParkFilter !== 'all' ? 1 : 0) + (selectedDifficultyFilter !== 'all' ? 1 : 0);

  return (
    <div className="space-y-7 sm:space-y-9 px-3.5 py-4 sm:p-6 pb-24 lg:pb-12">
      {/* Top Architectural Row: Photographic Hero + Live Park Weather */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        {/* Cinematic Photographic Hero (7 cols on desktop) */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-3.5 sm:gap-4">
          <div className="relative rounded-3xl overflow-hidden border border-stone-200/80 dark:border-white/10 shadow-sm min-h-[260px] sm:min-h-[340px] flex flex-col justify-end flex-1 bg-[#080B09]">
            <img
              src={imgHeroMondah}
              alt={tr('Canopée du Parc National de la Mondah, Gabon', 'Mondah National Park Canopy, Gabon', 'ظلة محمية موندا الوطنية، الغابون')}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#080B09] via-[#080B09]/60 to-[#080B09]/20" />

            <div className="relative z-10 p-5 sm:p-7 space-y-3.5 sm:space-y-4">
              {/* Quiet unboxed kicker + Brand emblem */}
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold text-amber-300 tracking-wide truncate">
                  {t.home.heroBadge} <span aria-hidden="true">·</span> {t.header.tagline}
                </p>
                <div className="w-10 h-10 rounded-xl overflow-hidden border border-amber-400/45 bg-[#080B09] shrink-0 hidden sm:flex items-center justify-center">
                  <img
                    src="/assets/aistudio/Gemini_Generated_Image_vn51dfvn51dfvn51__1__8a19ee16.jpeg"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = '/logo-badge.png';
                    }}
                    alt={tr('Emblème MANGOREMA', 'MANGOREMA Emblem', 'شعار MANGOREMA')}
                    className="w-full h-full object-cover scale-110"
                  />
                </div>
              </div>

              <div className="space-y-1.5 sm:space-y-2 max-w-xl">
                <h1 className="font-serif-display text-2xl sm:text-4xl font-normal leading-[1.12] text-white text-balance">
                  {t.home.heroTitle}
                </h1>
                <p className="text-xs sm:text-sm text-stone-200 leading-relaxed max-w-lg line-clamp-2 sm:line-clamp-none">
                  {t.home.heroSubtitle}
                </p>
              </div>

              {/* Primary Hero Actions */}
              <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => onNavigateTab('sorties')}
                  className="min-h-[44px] px-5 py-2.5 copper-gradient text-slate-950 font-extrabold text-xs rounded-xl flex items-center gap-2 shadow-sm hover:brightness-105 active:scale-95 transition whitespace-nowrap"
                >
                  <Compass className="w-4 h-4 shrink-0" />
                  <span>{t.home.poleExpeditions}</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0 rtl:rotate-180" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('explorer')}
                  className="min-h-[44px] px-4 py-2.5 bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white font-bold text-xs rounded-xl flex items-center gap-2 active:scale-95 transition whitespace-nowrap"
                >
                  <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>{t.nav.explorer}</span>
                </button>
              </div>

              {/* Tabular Live Metrics Strip */}
              <div className="hidden sm:grid grid-cols-3 gap-4 pt-3.5 border-t border-white/15 text-white">
                <div>
                  <span className="font-mono font-bold text-base sm:text-lg text-amber-300 block tabular-nums">
                    {events.length}
                  </span>
                  <span className="text-xs text-stone-300">
                    {tr('Expéditions actives', 'Active trips', 'رحلات نشطة')}
                  </span>
                </div>
                <div>
                  <span className="font-mono font-bold text-base sm:text-lg text-white block tabular-nums">
                    {shuttles.length}
                  </span>
                  <span className="text-xs text-stone-300">
                    {tr('Lignes navettes', 'Shuttle lines', 'خطوط نقل')}
                  </span>
                </div>
                <div>
                  <span className="font-mono font-bold text-base sm:text-lg text-emerald-300 block tabular-nums">
                    100%
                  </span>
                  <span className="text-xs text-stone-300">{t.home.statMobileMoney}</span>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Action Field Quick Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={onOpenGPSTracker}
              className="min-h-[46px] glass-card border border-stone-200/80 dark:border-white/12 hover:border-amber-500/60 rounded-2xl px-3 py-2 flex items-center justify-center gap-2 text-center transition active:scale-95"
            >
              <Navigation className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap truncate">
                {t.home.quickGps}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenShuttles}
              className="min-h-[46px] glass-card border border-stone-200/80 dark:border-white/12 hover:border-emerald-500/60 rounded-2xl px-3 py-2 flex items-center justify-center gap-2 text-center transition active:scale-95"
            >
              <Bus className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap truncate">
                {t.home.quickShuttles}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenChecklist}
              className="min-h-[46px] glass-card border border-stone-200/80 dark:border-white/12 hover:border-amber-500/60 rounded-2xl px-3 py-2 flex items-center justify-center gap-2 text-center transition active:scale-95"
            >
              <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap truncate">
                {t.home.quickChecklist}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenSOS}
              className="min-h-[46px] bg-red-50/95 dark:bg-red-950/40 border border-red-200 dark:border-red-500/40 hover:border-red-500 rounded-2xl px-3 py-2 flex items-center justify-center gap-2 text-center transition active:scale-95"
            >
              <ShieldAlert className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
              <span className="text-xs font-bold text-red-700 dark:text-red-300 whitespace-nowrap truncate">
                {t.home.quickSos}
              </span>
            </button>
          </div>
        </div>

        {/* Live Park Weather (5 cols on desktop) */}
        <div className="lg:col-span-5 flex flex-col">
          <WeatherWidget />
        </div>
      </div>

      {/* Ecosystem 3-Profile Architecture Showcase (Single-elevation cards directly on canvas — no cards-within-cards) */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="space-y-0.5 min-w-0">
            <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
              {t.home.universeTitle} <span aria-hidden="true">·</span> {t.home.universeSubtitle}
            </p>
            <h2 className="font-serif-display text-lg sm:text-2xl font-bold text-slate-900 dark:text-white">
              {tr(
                'Trois espaces complémentaires pour le terrain gabonais',
                'Three dedicated spaces built for Gabon’s outdoors',
                'ثلاث مساحات متكاملة للطبيعة في الغابون'
              )}
            </h2>
          </div>
          {onOpenPresentation && (
            <button
              type="button"
              onClick={onOpenPresentation}
              className="min-h-[40px] px-3 text-xs font-bold text-amber-700 dark:text-amber-400 hover:underline flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <span>{tr('Visite guidée', 'Guided tour', 'جولة تعريفية')}</span>
              <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => onNavigateTab('social')}
            className="text-start p-4 sm:p-5 rounded-2xl glass-card border border-stone-200/80 dark:border-white/10 hover:border-amber-500/60 transition space-y-2"
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-mono font-extrabold text-amber-700 dark:text-amber-400 tabular-nums">
                01
              </span>
              <span className="font-semibold text-slate-600 dark:text-slate-400">
                {tr('Particuliers & Social', 'Explorers & Social', 'الأفراد والشبكة')}
              </span>
            </div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              {tr('Sorties, cartes GPS & fil communautaire', 'Expeditions, GPS tracks & social feed', 'الرحلات والخرائط والمنشورات')}
            </h3>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {tr(
                'Partagez vos photos de terrain, échangez dans les salons par parc et réservez vos billets QR Mobile Money.',
                'Share field stories, chat in park rooms, and book QR Mobile Money passes.',
                'شارك صورك الميدانية وتواصل في غرف المحميات واحجز عبر Mobile Money.'
              )}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('equipement')}
            className="text-start p-4 sm:p-5 rounded-2xl glass-card border border-stone-200/80 dark:border-white/10 hover:border-amber-500/60 transition space-y-2"
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-mono font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                02
              </span>
              <span className="font-semibold text-slate-600 dark:text-slate-400">
                {tr('Commerces vérifiés', 'Verified Stores', 'المتاجر الموثقة')}
              </span>
            </div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              {tr('Boutiques outdoor & location contrôlée', 'Outdoor gear & moderated storefronts', 'معدات خارجية ومتاجر خاضعة للرقابة')}
            </h3>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {tr(
                'Fiches produits avec photos réelles validées par modérateurs, stocks en direct et offres personnalisées.',
                'Moderator-reviewed product photos, real-time stock quantities, and custom offers.',
                'صور منتجات حقيقية معتمدة من المشرفين ومخزون مباشر وعروض مخصصة.'
              )}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('explorer')}
            className="text-start p-4 sm:p-5 rounded-2xl glass-card border border-stone-200/80 dark:border-white/10 hover:border-amber-500/60 transition space-y-2"
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-mono font-extrabold text-amber-700 dark:text-amber-400 tabular-nums">
                03
              </span>
              <span className="font-semibold text-slate-600 dark:text-slate-400">
                {tr('Guides ANPN & Pro', 'ANPN Guides & Pro', 'مرشدو ANPN والمحترفون')}
              </span>
            </div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              {tr('Encadrement certifié & sécurité 24/7', 'Certified guiding & 24/7 park safety', 'إرشاد معتمد وسلامة ميدانية')}
            </h3>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {tr(
                'Pisteurs, écoguides ANPN, navettes groupées et alertes faune ou crues directement reliés à la carte.',
                'ANPN trackers, shared shuttles, and live wildlife or flood alerts connected to maps.',
                'مرشدون معتمدون ونقل مشترك وتنبيهات الفيضانات والحياة البرية على الخريطة.'
              )}
            </p>
          </button>
        </div>
      </section>

      {/* Native Free-Tier Partner Ad */}
      <SponsoredAdCard
        placement="home"
        isFreeTier={isFreeTier}
        dismissedAdIds={dismissedAdIds}
        onDismiss={onDismissAd}
        onNavigateTab={(tab: TabType) => onNavigateTab(tab)}
        onUpgradeAdFree={onUpgradeAdFree}
        userEcoPoints={userEcoPoints ?? ecoPoints}
        onRedeemAdFreePass={onRedeemAdFreePass}
      />

      {/* Living Animal Totem Companion Strip */}
      {user && (() => {
        const homeTotem = computeTotemProgression({
          user,
          bookingsCount,
          ecoChallengesCount: ecoChallenges.length,
          ecoLogsCount,
          contributionsCount,
        });
        const locTotem = localizeTotemAnimal(homeTotem.animal, lang);
        const locStage = localizeTotemStage(homeTotem.stageInfo, lang);
        const totemHeading = user.totemNickname?.trim()
          ? `${user.totemNickname.trim()} · ${locTotem.name}`
          : locTotem.name;

        return (
          <section
            aria-label={tr('Mon Animal Totem', 'My Spirit Totem', 'حيوان الطوطم')}
            className={`rounded-3xl bg-gradient-to-r ${homeTotem.animal.bgGradient} border border-amber-500/35 p-3.5 sm:p-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-sm`}
          >
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <TotemMedallion3D
                animalId={homeTotem.animal.id}
                stage={homeTotem.stageInfo.stage}
                size="sm"
                dormant={homeTotem.vitality.state === 'dormant'}
              />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="font-bold text-amber-300">
                    {tr('Animal Totem', 'Spirit Totem', 'حيوان الطوطم')}
                  </span>
                  <span aria-hidden="true" className="text-white/40">·</span>
                  <span className="font-mono font-bold text-emerald-300 tabular-nums">
                    {homeTotem.xp.toLocaleString(locale)} XP · {tr('Niv.', 'Lv.', 'مستوى')} {homeTotem.stageInfo.stage}/5
                  </span>
                  <span aria-hidden="true" className="text-white/40 hidden sm:inline">·</span>
                  <span className="font-mono text-[10px] text-amber-200 tabular-nums hidden sm:inline">
                    {tr('Vitalité', 'Vitality', 'الحيوية')} {homeTotem.vitality.vitalityPercent}%
                  </span>
                </div>
                <h2 className="font-serif-display font-bold text-sm sm:text-base text-white truncate">
                  {totemHeading}
                </h2>
                <div className="flex items-center gap-2.5">
                  <div className="flex-1 max-w-xs h-1.5 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(8, homeTotem.progressPercent)}%`,
                        background: `linear-gradient(90deg, ${homeTotem.animal.primaryColor}, ${homeTotem.animal.accentColor})`,
                      }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-300 truncate hidden sm:inline">
                    {locStage.label}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => (onOpenTotem ? onOpenTotem() : onNavigateTab('profil'))}
              className="min-h-[42px] px-4 py-2 rounded-xl copper-gradient text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shrink-0 shadow-sm active:scale-95 transition whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{tr('Voir mon Totem 3D', 'View 3D Totem', 'عرض الطوطم 3D')}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0 rtl:rotate-180" />
            </button>
          </section>
        );
      })()}

      {/* Featured Expeditions Carousel on mobile / 3 columns on desktop */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="font-serif-display text-base sm:text-xl font-bold text-slate-900 dark:text-white">
            {t.home.featuredTitle}
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsFeaturedFilterOpen((prev) => !prev)}
              aria-expanded={isFeaturedFilterOpen}
              className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition whitespace-nowrap ${
                isFeaturedFilterOpen || activeHomeFiltersCount > 0
                  ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-800 dark:text-emerald-300'
                  : 'glass-card border-stone-200/85 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:border-amber-500/45'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span>{tr('Filtres', 'Filters', 'فلاتر')}</span>
              {activeHomeFiltersCount > 0 && (
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-md bg-emerald-600 text-white tabular-nums">
                  {activeHomeFiltersCount}
                </span>
              )}
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  isFeaturedFilterOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('sorties')}
              className="min-h-[40px] px-2.5 text-xs text-amber-700 dark:text-amber-400 hover:text-amber-600 dark:hover:text-amber-300 font-bold flex items-center gap-1 whitespace-nowrap"
            >
              <span>{t.common.seeAll}</span>
              <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
            </button>
          </div>
        </div>

        {isFeaturedFilterOpen && (
          <div className="glass-card border border-stone-200/85 dark:border-white/12 rounded-2xl p-3 space-y-2.5 animate-in fade-in">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                {tr('Filtrer par parc & niveau', 'Filter by park & level', 'تصفية حسب المنتزه والمستوى')}
              </span>
              {activeHomeFiltersCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedParkFilter('all');
                    setSelectedDifficultyFilter('all');
                  }}
                  className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 hover:underline"
                >
                  {tr('Réinitialiser', 'Reset', 'إعادة تعيين')}
                </button>
              )}
            </div>

            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {parkFilterOptions.map((opt) => {
                const active = selectedParkFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedParkFilter(opt.id)}
                    className={`min-h-[36px] px-3 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap border transition ${
                      active
                        ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                        : 'glass-surface border-stone-200/80 dark:border-white/10 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {(
                [
                  { id: 'all', label: tr('Tous niveaux', 'All levels', 'كل المستويات') },
                  { id: 'Facile', label: tr('Facile', 'Easy', 'سهل') },
                  { id: 'Modéré', label: tr('Modéré', 'Moderate', 'متوسط') },
                  { id: 'Sportif', label: tr('Sportif', 'Sporty', 'رياضي') },
                ] as const
              ).map((lvl) => {
                const active = selectedDifficultyFilter === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setSelectedDifficultyFilter(lvl.id)}
                    className={`min-h-[34px] px-2.5 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap border transition ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-500 font-bold'
                        : 'glass-surface border-stone-200/80 dark:border-white/10 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {lvl.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {filteredFeaturedEvents.length === 0 ? (
          <div className="glass-card border border-dashed border-stone-300 dark:border-white/15 rounded-2xl p-4 text-center text-xs text-slate-600 dark:text-slate-400">
            {tr(
              'Aucune sortie à la une pour cette combinaison de filtres.',
              'No featured outing matches this filter combination.',
              'لا توجد رحلات مطابقة لهذه الفلاتر.'
            )}
          </div>
        ) : (
        <div className="flex md:grid md:grid-cols-3 gap-3.5 sm:gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-1">
          {filteredFeaturedEvents.slice(0, 3).map((rawEvt) => {
            const evt = localizeEvent(rawEvt, lang);
            const safeImg = sanitizeImageUrl(evt.image, { allowDataImage: true });
            const isBroken = brokenEventImages[evt.id];

            return (
              <article
                key={evt.id}
                className="w-[80vw] max-w-[300px] md:w-auto md:max-w-none shrink-0 snap-start glass-card border border-white/60 dark:border-white/12 rounded-2xl overflow-hidden hover:border-amber-500/50 transition flex flex-col"
              >
                <div className="relative aspect-[16/10] bg-slate-900 overflow-hidden">
                  {safeImg && !isBroken ? (
                    <img
                      src={safeImg}
                      alt={evt.title}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenEventImages((prev) => ({ ...prev, [evt.id]: true }))
                      }
                      className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-emerald-950 via-slate-900 to-amber-950 flex flex-col items-center justify-center p-4 text-center">
                      <Compass className="w-7 h-7 text-amber-400 mb-1.5" />
                      <span className="text-xs text-stone-200 font-semibold">{evt.parkName}</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />

                  <div className="absolute bottom-3 left-3.5 right-3.5 flex justify-between items-end gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-amber-300 truncate">
                        {evt.parkName} <span aria-hidden="true">·</span> {evt.difficulty}
                      </p>
                      <h3 className="font-bold text-sm text-white leading-snug line-clamp-1 mt-0.5">
                        {evt.title}
                      </h3>
                    </div>
                    <span className="font-mono font-extrabold text-sm text-amber-300 shrink-0 tabular-nums">
                      {evt.basePrice === 0
                        ? t.common.free
                        : `${evt.basePrice.toLocaleString(locale)} F`}
                    </span>
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                        {evt.date}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        {evt.location}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                        {formatActivityPointsLabel(getEventActivityPoints(rawEvt), lang)}
                      </span>
                    </div>

                  <div className="pt-3 border-t border-stone-200/80 dark:border-white/10 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                      {t.home.organizerPrefix}{' '}
                      <strong className="text-slate-900 dark:text-slate-200">{evt.organizer}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectEvent(rawEvt)}
                      className="min-h-[40px] px-3.5 py-2 copper-gradient text-slate-950 font-extrabold text-xs rounded-xl active:scale-95 transition whitespace-nowrap shrink-0"
                    >
                      {t.home.bookCartBtn}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        )}
      </section>

      {/* Dual Band: Marketplace Équipement + Navettes Libreville */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Equipment & Rental Marketplace Banner */}
        <section className="glass-card border border-white/60 dark:border-white/12 rounded-3xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                {t.home.rentalBadge} <span aria-hidden="true">·</span>{' '}
                <span className="text-emerald-700 dark:text-emerald-400">{t.home.rentalVerified}</span>
              </p>
              <h3 className="font-serif-display font-bold text-lg text-slate-900 dark:text-white">
                {t.home.rentalTitle}
              </h3>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed max-w-md">
                {t.home.rentalDesc}
              </p>
            </div>
            <CategoryIcon category="location" size="md" />
          </div>

          <div className="pt-3 border-t border-slate-900/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-slate-600 dark:text-slate-400">
              {t.home.rentalPickup}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              {onOpenRental && (
                <button
                  type="button"
                  onClick={onOpenRental}
                  className="min-h-[40px] px-3 py-1.5 glass-surface border border-white/60 dark:border-white/12 text-slate-800 dark:text-slate-100 font-bold rounded-xl text-xs whitespace-nowrap"
                >
                  {t.home.rentalChecklistBtn}
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigateTab('equipement')}
                className="min-h-[40px] px-3.5 py-1.5 copper-gradient text-slate-950 font-black rounded-xl text-xs flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap"
              >
                <span>{t.home.rentalStoreCta}</span>
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </button>
            </div>
          </div>
        </section>

        {/* Shuttle Highlights Card (clean hairline rows, zero nested cards) */}
        <section className="glass-card border border-white/60 dark:border-white/12 rounded-3xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <CategoryIcon category="navettes" size="sm" />
              <div className="min-w-0">
                <h3 className="font-serif-display font-bold text-base text-slate-900 dark:text-white truncate">
                  {t.home.shuttlesBannerTitle}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                  {t.home.shuttlesBannerDesc}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenShuttles}
              className="min-h-[40px] px-2.5 text-xs font-bold text-amber-700 dark:text-amber-400 hover:underline whitespace-nowrap shrink-0"
            >
              {t.home.allRoutesBtn}
            </button>
          </div>

          <div className="divide-y divide-slate-900/10 dark:divide-white/10">
            {shuttles.slice(0, 2).map((rawShuttle) => {
              const s = localizeShuttle(rawShuttle, lang);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={onOpenShuttles}
                  className="w-full py-2.5 flex items-center justify-between gap-3 text-start hover:opacity-85 transition"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ShuttleDriverAvatar
                      driverName={s.driverName}
                      driverPhoto={rawShuttle.driverPhoto}
                      vehicleType={s.vehicleType || s.type}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <span className="font-semibold text-xs text-slate-900 dark:text-slate-100 block truncate">
                        {s.departurePoint} → {s.destination}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                        <span className="font-mono tabular-nums">
                          {s.departureTime} · {s.vehicleType || s.type} · {s.bookedSeats}/{s.totalSeats} {t.home.seatsUnit}
                        </span>
                        <VehiclePlateBadge plate={rawShuttle.vehiclePlate} compact />
                      </div>
                    </div>
                  </div>
                  <strong className="font-mono font-bold text-amber-700 dark:text-amber-400 text-xs shrink-0 tabular-nums">
                    {s.price.toLocaleString(locale)} F
                  </strong>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* GABTOUR INTERNATIONAL — Tourist Promotion & Cocobeach Circuit */}
      <GabtourFeatureCard
        variant="compact"
        onOpenTransports={() => onNavigateTab('transports')}
      />

      {/* Dual Band: Eco Zero-Waste Action + Community Explorers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="glass-card border border-white/60 dark:border-white/12 rounded-3xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Leaf className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-serif-display font-bold text-base text-slate-900 dark:text-white">
                  {t.home.ecoTitle}
                </h3>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed mt-0.5">
                  {t.home.ecoDesc}
                </p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
              {completedCount}/{totalChallenges}
            </span>
          </div>

          <div className="pt-3 border-t border-slate-900/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
              <strong className="text-emerald-700 dark:text-emerald-400 font-mono">
                {ecoPoints} {t.home.ecoPointsUnit}
              </strong>{' '}
              · {completedCount}/{totalChallenges} {t.home.ecoCleanParks}
            </span>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigateTab('profil')}
                className="min-h-[44px] px-3 py-2 rounded-xl glass-surface hover:bg-white/75 dark:hover:bg-white/12 border border-white/60 dark:border-white/10 text-slate-800 dark:text-slate-100 font-bold text-xs transition whitespace-nowrap"
              >
                {t.home.ecoBadgesBtn}
              </button>
              {onOpenNextEcoChallenge && (
                <button
                  type="button"
                  onClick={onOpenNextEcoChallenge}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap"
                >
                  <Recycle className="w-3.5 h-3.5" />
                  <span>{t.home.ecoJoinBtn}</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {onOpenCommunity && (
          <section className="glass-card border border-white/60 dark:border-white/12 rounded-3xl p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/35 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-serif-display font-bold text-base text-slate-900 dark:text-white">
                    {t.home.communityTitle}
                  </h3>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed mt-0.5">
                    {t.home.communityDesc}
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-amber-700 dark:text-amber-400 tabular-nums shrink-0">
                {communityActivitiesCount} {t.home.communityPostsUnit}
              </span>
            </div>

            <div className="pt-3 border-t border-slate-900/10 dark:border-white/10 grid grid-cols-2 gap-2.5 text-xs">
              <button
                type="button"
                onClick={() => onNavigateTab('social')}
                className="min-h-[44px] px-3 py-2 rounded-xl copper-gradient text-slate-950 font-black flex items-center justify-center gap-1.5 active:scale-95 transition whitespace-nowrap"
              >
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t.nav.social}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenCommunity('chat')}
                className="min-h-[44px] px-3 py-2 rounded-xl glass-surface hover:bg-white/75 dark:hover:bg-white/12 border border-white/60 dark:border-white/10 text-slate-800 dark:text-slate-100 font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="truncate">{t.home.communityChatBtn}</span>
              </button>
            </div>
          </section>
        )}
      </div>

      {/* Gabon Photo Gallery Showcase Strip */}
      <section className="glass-card border border-white/60 dark:border-white/12 rounded-3xl p-4 sm:p-5 space-y-3.5 sm:space-y-4">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Camera className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif-display text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                {t.home.galleryTitle}
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 truncate">
                {t.home.gallerySubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('galerie')}
            className="min-h-[38px] sm:min-h-[40px] px-3 sm:px-4 py-1.5 sm:py-2 copper-gradient text-slate-950 font-black text-xs rounded-xl flex items-center gap-1.5 shadow-sm active:scale-95 transition whitespace-nowrap shrink-0"
          >
            <span>{t.home.galleryCta}</span>
            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </button>
        </div>

        <div className="flex sm:grid sm:grid-cols-4 gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-0.5">
          {(photos.length > 0
            ? photos.slice(0, 4).map((rawPhoto) => {
                const p = localizePhoto(rawPhoto, lang);
                return {
                  id: p.id,
                  url: sanitizeImageUrl(p.url, { allowDataImage: true }),
                  title: p.title,
                  park: p.parkName,
                };
              })
            : GABON_LANDSCAPES.slice(0, 4).map((rawLandscape) => {
                const l = localizeGabonLandscape(rawLandscape, lang);
                return {
                  id: l.id,
                  url: sanitizeImageUrl(l.image),
                  title: l.name,
                  park: l.province,
                };
              })
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigateTab('galerie')}
              className="group relative w-[56vw] max-w-[200px] sm:w-auto sm:max-w-none shrink-0 snap-start aspect-[4/3] rounded-2xl overflow-hidden border border-white/50 dark:border-white/12 bg-slate-900 text-start"
            >
              {item.url && (
                <img
                  src={item.url}
                  alt={item.title}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
              <div className="absolute bottom-2.5 inset-x-2.5">
                <p className="text-[10px] font-semibold text-amber-300 truncate">{item.park}</p>
                <p className="text-xs font-bold text-white truncate">{item.title}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* NGOs & Associations: Species Protection, Preservation, Cleanup & Tourism */}
      <EcoOrganizationsSection
        compact
        organizations={ecoOrganizations}
        participations={ecoOrgParticipations}
        authUser={authUser}
        isAdmin={isAdmin}
        onSignInGoogle={onSignInGoogle}
        onJoinActivity={onJoinEcoOrgActivity}
        onLeaveActivity={onLeaveEcoOrgActivity}
        onSubmitOrganization={onSubmitEcoOrganization}
        onDeleteOrganization={onDeleteEcoOrganization}
        onNavigateTab={(tab) => onNavigateTab(tab)}
        onOpenNextEcoChallenge={onOpenNextEcoChallenge}
      />

      {/* Dual Band: Weekly Eco Challenges & Wildlife Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {onOpenChallengeModal && (
          <WeeklyEcoChallengesSection
            completions={ecoChallenges}
            onOpenChallengeModal={onOpenChallengeModal}
            onNotifyBanner={onNotifyBanner}
            onSyncNotificationsCount={onSyncNotificationsCount}
            compact
            onOpenProfile={() => onNavigateTab('profil')}
          />
        )}

        <WildlifeAlertsPanel
          compact
          onNavigateToSafety={() => onNavigateTab('safety')}
          onNotifyBanner={onNotifyBanner}
          onSyncNotificationsCount={onSyncNotificationsCount}
        />
      </div>
    </div>
  );
};
