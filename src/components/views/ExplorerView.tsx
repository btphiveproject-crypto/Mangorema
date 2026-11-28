import React, { useState, useEffect, useCallback } from 'react';
import {
  ExpeditionEvent,
  ExpertGuide,
  ExpeditionPhoto,
  ExpeditionReview,
  OfflineParkMapData,
  SiteContribution,
  TabType,
  UserProfile,
} from '../../types';
import { SponsoredAdCard } from '../SponsoredAdCard';
import { ExplorerMap } from '../ExplorerMap';
import { MapsGroundingPanel } from '../GroundingPanels';
import {
  Compass,
  Navigation,
  TreePine,
  Eye,
  Star,
  Calendar,
  CheckCircle2,
  WifiOff,
  Download,
  HardDrive,
  MapPin,
  Camera,
  ChevronDown,
} from 'lucide-react';
import { CategoryIcon } from '../CategoryIcon';
import { ExpeditionCalendar } from '../ExpeditionCalendar';
import { ExpeditionReviewsSection } from '../ExpeditionReviewsSection';
import { SiteContributionsSection, SiteContributionDraftInput } from '../SiteContributionsSection';
import { ChatRecipientTarget } from '../PrivateChatSection';
import { OfflineMapsModal } from '../OfflineMapsModal';
import { useLanguage } from '../../contexts/LanguageContext';
import { localizeGabonSite, localizeGuide } from '../../i18n/catalogTranslations';
import { resolveGabonSiteByParkNameOrId } from '../../data/gabonSites';
import { sanitizeImageUrl } from '../../utils/urlSecurity';
import {
  OFFLINE_MAP_PACKAGES,
  getStoredOfflineMaps,
  getExplorerOfflineMode,
  setExplorerOfflineMode,
  downloadMapPackage,
  getLocalStorageMapKB,
} from '../../utils/offlineMapStorage';

interface ExplorerViewProps {
  events: ExpeditionEvent[];
  experts?: ExpertGuide[];
  photos?: ExpeditionPhoto[];
  reviews?: ExpeditionReview[];
  showActivityLocations?: boolean;
  onToggleActivityLocations?: () => void;
  userGpsCoords?: [number, number] | null;
  isLocatingUser?: boolean;
  onActivateUserLocation?: () => void;
  focusedEventId?: string | null;
  onClearFocusedEvent?: () => void;
  authUser?: { uid: string; email: string | null; displayName: string | null; photoURL: string | null } | null;
  onSelectEvent: (event: ExpeditionEvent) => void;
  onOpenGPSTracker: () => void;
  onBookExpert?: (expert: ExpertGuide) => void;
  onSignInGoogle?: () => void;
  onAddReview?: (payload: {
    eventId: string;
    rating: number;
    comment: string;
    photoUrl?: string;
  }) => Promise<void>;
  onDeleteReview?: (reviewId: string) => Promise<void>;
  userProfile?: UserProfile;
  siteContributions?: SiteContribution[];
  onPublishSiteContribution?: (input: SiteContributionDraftInput) => Promise<void>;
  onDeleteSiteContribution?: (item: SiteContribution) => Promise<void>;
  onStartPrivateChat?: (target: ChatRecipientTarget) => void;
  onOpenGallery?: () => void;
  isFreeTier?: boolean;
  dismissedAdIds?: string[];
  onDismissAd?: (adId: string) => void;
  onUpgradeAdFree?: () => void;
  onNavigateTab?: (tab: TabType) => void;
}

export const ExplorerView: React.FC<ExplorerViewProps> = ({
  events,
  experts = [],
  photos = [],
  reviews = [],
  showActivityLocations = true,
  onToggleActivityLocations,
  userGpsCoords = null,
  focusedEventId = null,
  onClearFocusedEvent,
  authUser,
  onSelectEvent,
  onOpenGPSTracker,
  onBookExpert,
  onSignInGoogle,
  onAddReview,
  onDeleteReview,
  userProfile,
  siteContributions = [],
  onPublishSiteContribution,
  onDeleteSiteContribution,
  onStartPrivateChat,
  onOpenGallery,
  isFreeTier = true,
  dismissedAdIds = [],
  onDismissAd,
  onUpgradeAdFree,
  onNavigateTab,
}) => {
  const { lang, locale, t, tr } = useLanguage();
  const [selectedPark, setSelectedPark] = useState<string>('all');
  const [selectedExpertDomain, setSelectedExpertDomain] = useState<string>('all');

  const [offlineMode, setOfflineMode] = useState<boolean>(() => getExplorerOfflineMode());
  const [offlineMaps, setOfflineMaps] = useState<Record<string, OfflineParkMapData>>(() =>
    getStoredOfflineMaps()
  );
  const [isOfflineModalOpen, setIsOfflineModalOpen] = useState<boolean>(false);
  const [isDownloadingPark, setIsDownloadingPark] = useState<boolean>(false);
  const [offlineFeedback, setOfflineFeedback] = useState<string | null>(null);
  const [localStorageKB, setLocalStorageKB] = useState<number>(() => getLocalStorageMapKB());
  const [brokenExpertPhotos, setBrokenExpertPhotos] = useState<Record<string, boolean>>({});
  const [showMobileOfflineDetails, setShowMobileOfflineDetails] = useState<boolean>(false);

  const refreshOfflineState = useCallback(() => {
    setOfflineMaps(getStoredOfflineMaps());
    setLocalStorageKB(getLocalStorageMapKB());
  }, []);

  useEffect(() => {
    refreshOfflineState();
  }, [refreshOfflineState]);

  const handleToggleOfflineMode = () => {
    const next = !offlineMode;
    setOfflineMode(next);
    setExplorerOfflineMode(next);
    refreshOfflineState();
  };

  const handleQuickDownloadPark = async (parkId: string) => {
    const pkg =
      OFFLINE_MAP_PACKAGES.find((p) => p.parkId === parkId) || OFFLINE_MAP_PACKAGES[0];
    if (!pkg) return;

    setIsDownloadingPark(true);
    try {
      await downloadMapPackage(pkg);
      refreshOfflineState();
      setOfflineFeedback(
        tr(
          `✓ ${pkg.name} enregistré dans LocalStorage.`,
          `✓ ${pkg.name} saved to LocalStorage.`,
          `✓ تم حفظ ${pkg.name} في التخزين المحلي.`
        )
      );
      setTimeout(() => setOfflineFeedback(null), 3500);
    } finally {
      setIsDownloadingPark(false);
    }
  };

  const downloadedCount = Object.keys(offlineMaps).length;

  const parksFilter = [
    { id: 'all', label: t.explorer.filterAll },
    { id: 'mondah', label: t.explorer.filterMondah },
    { id: 'ivindo', label: t.explorer.filterIvindo },
    { id: 'denis', label: t.explorer.filterDenis },
    { id: 'cristal', label: t.explorer.filterCristal },
    { id: 'loango', label: t.explorer.filterLoango },
    { id: 'lope', label: t.explorer.filterLope },
  ];

  const expertDomains = [
    { id: 'all', label: tr('Tous les experts', 'All experts', 'جميع الخبراء') },
    { id: 'Guide', label: tr('🧭 Guides ANPN', '🧭 ANPN Guides', '🧭 مرشدو ANPN') },
    { id: 'Ornithologie', label: tr('🦅 Ornithologie', '🦅 Ornithology', '🦅 علم الطيور') },
    { id: 'Botanique', label: tr('🌿 Botanique', '🌿 Botany', '🌿 علم النبات') },
    { id: 'Pistage', label: tr('🐘 Pistage', '🐘 Tracking', '🐘 تتبع الأثر') },
    { id: 'Photo', label: tr('📷 Safari Photo', '📷 Photo Safari', '📷 سفاري التصوير') },
  ];

  const filteredExperts = experts.filter((exp) => {
    if (selectedExpertDomain === 'all') return true;
    const q = selectedExpertDomain.toLowerCase();
    return (
      exp.title.toLowerCase().includes(q) ||
      exp.expertiseTags.some((tag) => tag.toLowerCase().includes(q))
    );
  });

  const protectedSites = [
    {
      title: tr('Parc National de la Mondah', 'Mondah National Park', 'محمية موندا الوطنية'),
      region: tr('Estuaire · Cap Estérias', 'Estuaire · Cap Estérias', 'إستوير · كاب إستيرياس'),
      desc: tr(
        'Forêt littorale ancienne abritant des okoumés centenaires, essences rares (Ozigo, Bilinga) et sentier botanique équipé de balises ANPN.',
        'Ancient coastal rainforest home to century-old okoumé trees, rare timber species (Ozigo, Bilinga), and an ANPN-marked botanical trail.',
        'غابة ساحلية عريقة تضم أشجار أوكومي معمرة وأنواعًا نادرة (أوزيغو وبيلينغا) ومسارًا نباتيًا مجهزًا بعلامات ANPN.'
      ),
      fauna: tr(
        'Pangolin géant, cercopithèques, calaos à casque jaune',
        'Giant pangolin, guenon monkeys, yellow-casqued hornbills',
        'آكل النمل الحرشفي العملاق، قرود السركوبيثيك، أبو قرن ذو الخوذة الصفراء'
      ),
      parkId: 'mondah',
    },
    {
      title: tr("Parc National de l'Ivindo", 'Ivindo National Park', 'محمية إيفيندو الوطنية'),
      region: tr('Ogooué-Ivindo · Makokou', 'Ogooué-Ivindo · Makokou', 'أوغوي-إيفيندو · ماكوكو'),
      desc: tr(
        "Joyau du patrimoine mondial de l'UNESCO avec les chutes de Kongou et Djidji. Forêt primaire équatoriale vierge traversée par des baïs sauvages.",
        'UNESCO World Heritage jewel featuring Kongou and Djidji Waterfalls. Pristine equatorial primary forest dotted with wild forest baïs.',
        'جوهرة التراث العالمي لليونسكو مع شلالات كونغو ودجيدجي. غابة استوائية بكر تتخللها فسحات برية.'
      ),
      fauna: tr(
        "Éléphants de forêt d'Afrique, gorilles des plaines de l'Ouest, chimpanzés",
        'African forest elephants, western lowland gorillas, chimpanzees',
        'أفيال الغابات الأفريقية، غوريلا السهول الغربية، الشمبانزي'
      ),
      parkId: 'ivindo',
    },
    {
      title: tr('Parc National de Pongara & Nyonié', 'Pongara & Nyonié National Park', 'محمية بونغارا ونيوني الوطنية'),
      region: tr('Komo-Océan · Rive Sud', 'Komo-Océan · South Shore', 'كومو-المحيط · الضفة الجنوبية'),
      desc: tr(
        'Plages sauvages atlantiques, mangroves côtières et savanes herbeuses où les éléphants viennent se promener sur le sable fin.',
        'Wild Atlantic beaches, coastal mangroves, and grassy savannas where forest elephants roam right onto the fine sand.',
        'شواطئ أطلسية برية وغابات مانغروف وسافانا عشبية تتجول فيها أفيال الغابات على الرمال الناعمة.'
      ),
      fauna: tr(
        'Tortues luth géantes en nidification, buffles de forêt, dauphins à bosse',
        'Nesting giant leatherback turtles, forest buffaloes, humpback dolphins',
        'سلاحف جلدية الظهر العملاقة أثناء التعشيش، جاموس الغابات، الدلافين الحدباء'
      ),
      parkId: 'denis',
    },
  ];

  const downloadedList = Object.values(offlineMaps);

  return (
    <div className="space-y-4 sm:space-y-6 px-3.5 py-4 sm:p-6 pb-24 lg:pb-12">
      {/* Header + Mode Hors-Ligne & Tracker Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
        <div className="min-w-0">
          <h2 className="font-serif-display text-xl sm:text-3xl text-slate-900 dark:text-white font-bold flex items-center gap-2 tracking-tight">
            <Compass className="w-5 h-5 sm:w-6 sm:h-6 text-amber-600 dark:text-amber-500 shrink-0" />
            <span className="truncate">{t.explorer.title}</span>
          </h2>
          <p className="hidden sm:block text-sm text-slate-600 dark:text-slate-400 mt-0.5">{t.explorer.subtitle}</p>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap sm:pb-0">
          {onToggleActivityLocations && (
            <button
              type="button"
              onClick={onToggleActivityLocations}
              aria-pressed={showActivityLocations}
              className={`min-h-[40px] sm:min-h-[44px] px-3 sm:px-3.5 py-1.5 sm:py-2 font-bold text-xs rounded-xl flex items-center gap-1.5 sm:gap-2 border active:scale-95 transition whitespace-nowrap shrink-0 ${
                showActivityLocations
                  ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/50 shadow-sm'
                  : 'glass-card text-slate-800 dark:text-slate-200 border-white/60 dark:border-white/12 hover:border-amber-500/45'
              }`}
            >
              <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>
                {showActivityLocations
                  ? `${tr('Repères', 'Markers', 'المعالم')} (${events.filter((e) => e.locationEnabled !== false).length})`
                  : tr('Repères OFF', 'Markers OFF', 'المعالم متوقفة')}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={handleToggleOfflineMode}
            aria-pressed={offlineMode}
            className={`min-h-[40px] sm:min-h-[44px] px-3 sm:px-3.5 py-1.5 sm:py-2 font-bold text-xs rounded-xl flex items-center gap-1.5 sm:gap-2 border active:scale-95 transition whitespace-nowrap shrink-0 ${
              offlineMode
                ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                : 'glass-card text-slate-800 dark:text-slate-100 border-white/60 dark:border-white/12 hover:border-emerald-500/50'
            }`}
          >
            <WifiOff className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>{offlineMode ? t.explorer.offlineModeActive : t.explorer.offlineModeBtn}</span>
            <span
              className={`font-mono tabular-nums text-[11px] ${
                offlineMode ? 'text-emerald-100' : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              ({downloadedCount}/{OFFLINE_MAP_PACKAGES.length})
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenGPSTracker}
            className="min-h-[40px] sm:min-h-[44px] px-3.5 sm:px-4 py-1.5 sm:py-2 copper-gradient text-slate-950 font-extrabold text-xs rounded-xl flex items-center gap-1.5 shadow-sm active:scale-95 transition whitespace-nowrap shrink-0"
          >
            <Navigation className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current shrink-0" />
            <span>{t.explorer.trackerBtn}</span>
          </button>
        </div>
      </div>

      {/* Offline Park Maps Quick Control & LocalStorage Consultation Bar */}
      <div
        className={`rounded-2xl p-3 sm:p-4 border transition space-y-2.5 sm:space-y-3 glass-card ${
          offlineMode
            ? 'border-emerald-500/50'
            : 'border-white/60 dark:border-white/12'
        }`}
      >
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div
              className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 ${
                offlineMode
                  ? 'bg-emerald-600 text-white'
                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
              }`}
            >
              <HardDrive className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                  {t.explorer.offlineBarTitle}
                </h3>
                <span className="text-[11px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold">
                  · {downloadedCount}/{OFFLINE_MAP_PACKAGES.length}
                  <span className="hidden sm:inline"> {t.explorer.offlineSavedCount} · {localStorageKB} {tr('Ko', 'KB', 'ك.ب')}</span>
                </span>
              </div>
              <p className="hidden sm:block text-xs text-slate-600 dark:text-slate-400">
                {t.explorer.offlineBarHint}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {downloadedList.length > 0 && (
              <button
                type="button"
                onClick={() => setShowMobileOfflineDetails((v) => !v)}
                aria-expanded={showMobileOfflineDetails}
                aria-label={tr('Afficher les cartes hors-ligne', 'Show offline maps', 'عرض الخرائط دون اتصال')}
                className="sm:hidden min-h-[38px] w-9 rounded-xl glass-surface border border-white/50 dark:border-white/12 flex items-center justify-center text-slate-700 dark:text-slate-200"
              >
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    showMobileOfflineDetails ? 'rotate-180' : ''
                  }`}
                />
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsOfflineModalOpen(true)}
              className="min-h-[38px] sm:min-h-[44px] px-3 sm:px-3.5 py-1.5 sm:py-2 copper-gradient text-slate-950 font-black rounded-xl text-xs flex items-center gap-1.5 shadow-sm active:scale-95 transition shrink-0"
            >
              <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>{t.explorer.offlineManageBtn}</span>
            </button>
          </div>
        </div>

        {offlineFeedback && (
          <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3.5 py-2">
            {offlineFeedback}
          </div>
        )}

        {/* Quick Offline Consult Chips for Cached Parks */}
        {downloadedList.length > 0 && (
          <div
            className={`${
              showMobileOfflineDetails ? 'flex' : 'hidden sm:flex'
            } gap-2 overflow-x-auto no-scrollbar pt-0.5`}
          >
            {downloadedList.map((parkMap) => {
              const siteLabel = localizeGabonSite(
                resolveGabonSiteByParkNameOrId(parkMap.parkId || parkMap.name),
                lang
              ).shortName;
              return (
                <button
                  key={parkMap.packageId}
                  type="button"
                  onClick={() => {
                    setSelectedPark(parkMap.parkId);
                    if (!offlineMode) {
                      setOfflineMode(true);
                      setExplorerOfflineMode(true);
                    }
                  }}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap flex items-center gap-1.5 transition shrink-0 ${
                    selectedPark === parkMap.parkId && offlineMode
                      ? 'bg-emerald-600 text-white border-emerald-400 shadow-sm'
                      : 'glass-surface border-white/55 dark:border-white/12 text-slate-800 dark:text-slate-200 hover:border-emerald-500/40'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>
                    {t.explorer.offlineConsultBtn} : {siteLabel}
                  </span>
                  <span className="font-mono tabular-nums text-[10px] opacity-80">
                    ({parkMap.trails.length} GPS)
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Responsive Map & Planning Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 space-y-4">
          {/* Park Filter Tabs */}
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {parksFilter.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSelectedPark(f.id)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                  selectedPark === f.id
                    ? 'bg-amber-600 text-slate-950 font-bold shadow-sm'
                    : 'glass-card border border-white/60 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Interactive Leaflet Map (supports Live OSM & LocalStorage Offline Topo Mode) */}
          <ExplorerMap
            events={events}
            selectedPark={selectedPark}
            onSelectEvent={onSelectEvent}
            showActivityLocations={showActivityLocations}
            onToggleActivityLocations={onToggleActivityLocations}
            userGpsCoords={userGpsCoords}
            focusedEventId={focusedEventId}
            onClearFocusedEvent={onClearFocusedEvent}
            offlineMode={offlineMode}
            onToggleOfflineMode={handleToggleOfflineMode}
            offlineMaps={offlineMaps}
            onDownloadParkOffline={handleQuickDownloadPark}
            isDownloadingPark={isDownloadingPark}
          />

          {/* Google Maps Grounding Assistant */}
          <MapsGroundingPanel selectedPark={selectedPark} />
        </div>

        <div className="lg:col-span-4 space-y-4">
          {/* Live GPS Trail Tracking Card */}
          <div className="glass-card border border-white/60 dark:border-white/12 rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Navigation className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-xs text-slate-900 dark:text-white truncate">
                  {tr('Chronomètre & Ordinateur Sentier', 'Trail Stopwatch & Computer', 'ساعة التوقيت وحاسوب المسار')}
                </h4>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                  {tr(
                    'Mesure distance, dénivelé et allure en forêt',
                    'Tracks distance, elevation gain, and forest pace',
                    'يقيس المسافة والارتفاع والسرعة داخل الغابة'
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenGPSTracker}
              className="min-h-[44px] px-3.5 py-2 glass-surface hover:bg-white/75 dark:hover:bg-white/12 text-amber-700 dark:text-amber-400 font-bold text-xs rounded-xl border border-amber-500/40 transition active:scale-95 shrink-0"
            >
              {tr('Ouvrir', 'Open', 'فتح')}
            </button>
          </div>

          {/* Monthly Interactive Expedition Availability Calendar */}
          <ExpeditionCalendar
            events={events}
            selectedPark={selectedPark}
            onSelectEvent={onSelectEvent}
          />
        </div>
      </div>

      {/* SECTION 3.5 : ANNUAIRE DES EXPERTS & ÉCOGUIDES VÉRIFIÉS ANPN */}
      <div className="space-y-4 pt-2 border-t border-stone-200 dark:border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <CategoryIcon category="guides" size="md" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-serif-display font-bold text-lg text-slate-900 dark:text-white truncate">
                  {tr('Experts & Guides Naturalistes ANPN', 'ANPN Naturalist Guides & Experts', 'الخبراء والمرشدون الطبيعيون ANPN')} ({filteredExperts.length})
                </h3>
                <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-bold">
                  {tr('✓ 100% Agréés ANPN', '✓ 100% ANPN Certified', '✓ معتمدون 100% من ANPN')}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {tr(
                  "Pisteurs d'élite, ornithologues, botanistes et photographes animaliers pour expéditions privées",
                  'Elite trackers, ornithologists, botanists, and wildlife photographers for private expeditions',
                  'خبراء تتبع الأثر وعلماء الطيور والنبات ومصورو الحياة البرية للرحلات الخاصة'
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Domain filter tags */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {expertDomains.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setSelectedExpertDomain(d.id)}
              className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                selectedExpertDomain === d.id
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                  : 'glass-card border border-white/60 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>

        {/* Experts Carousel on mobile / Grid on md+ */}
        <div className="flex md:grid md:grid-cols-2 gap-3.5 sm:gap-4 overflow-x-auto md:overflow-visible snap-x snap-mandatory md:snap-none no-scrollbar pb-1 md:pb-0">
          {filteredExperts.map((rawExpert) => {
            const expert = localizeGuide(rawExpert, lang);
            return (
              <div
                key={expert.id}
                className="w-[84vw] max-w-[330px] md:w-auto md:max-w-none shrink-0 snap-start glass-card border border-white/60 dark:border-white/12 hover:border-amber-500/50 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3.5 transition"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="relative shrink-0">
                        {(() => {
                          const safePhoto = expert.photo ? sanitizeImageUrl(expert.photo) : '';
                          if (safePhoto && !brokenExpertPhotos[expert.id]) {
                            return (
                              <img
                                src={safePhoto}
                                alt={expert.name}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setBrokenExpertPhotos((prev) => ({ ...prev, [expert.id]: true }))
                                }
                                className="w-16 h-16 rounded-2xl object-cover border-2 border-amber-500/60 shadow-sm"
                              />
                            );
                          }
                          return (
                            <div className="w-16 h-16 rounded-2xl copper-gradient text-slate-950 font-serif-display font-black text-lg flex items-center justify-center border-2 border-amber-500/60 shadow-sm">
                              {expert.name.slice(0, 2).toUpperCase()}
                            </div>
                          );
                        })()}
                        <span className="absolute -bottom-1 -end-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900 text-slate-950 flex items-center justify-center text-[10px] font-black shadow">
                          ✓
                        </span>
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-bold text-sm text-slate-900 dark:text-white">{expert.name}</h4>
                          <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-mono font-bold">
                            · {expert.anpnLicense}
                          </span>
                        </div>
                        <p className="text-xs text-amber-700 dark:text-amber-400 font-semibold mt-0.5">{expert.title}</p>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                          <span className="flex items-center gap-0.5 text-amber-600 dark:text-amber-400 font-bold tabular-nums">
                            <Star className="w-3.5 h-3.5 fill-current" /> {expert.rating}
                          </span>
                          <span className="tabular-nums">({expert.reviewsCount} {tr('avis', 'reviews', 'تقييمات')})</span>
                          <span>·</span>
                          <span className="text-slate-700 dark:text-slate-300 truncate">
                            {expert.languages.join(', ')}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-end shrink-0">
                      <span className="text-base font-black text-amber-700 dark:text-amber-400 font-mono tabular-nums block">
                        {expert.dayRate.toLocaleString(locale)} F
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                        {tr('/ jour', '/ day', '/ يوم')}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {expert.bio}
                  </p>

                  <p className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
                    {expert.expertiseTags.join(' · ')}
                  </p>
                </div>

                <div className="pt-3 border-t border-stone-200 dark:border-white/5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="font-semibold">{expert.availabilityNote}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onBookExpert && onBookExpert(expert)}
                    className="min-h-[44px] px-4 py-2 copper-gradient text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-sm active:scale-95 transition shrink-0"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{tr('Réserver ce Guide', 'Book this Guide', 'احجز هذا المرشد')}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Avis & Photos par Expédition (Firestore) */}
      {onAddReview && onDeleteReview && (
        <ExpeditionReviewsSection
          events={events}
          photos={photos}
          reviews={reviews}
          selectedPark={selectedPark}
          authUser={authUser}
          onSignInGoogle={onSignInGoogle}
          onAddReview={onAddReview}
          onDeleteReview={onDeleteReview}
        />
      )}

      {/* Contributions Terrain & Galerie Photo des Sites du Gabon */}
      {userProfile && onPublishSiteContribution && onDeleteSiteContribution && (
        <SiteContributionsSection
          contributions={siteContributions}
          authUser={authUser ?? null}
          userProfile={userProfile}
          activeParkFilter={selectedPark === 'denis' ? 'pongara' : selectedPark}
          onParkFilterChange={(nextSiteId) =>
            setSelectedPark(nextSiteId === 'pongara' ? 'denis' : nextSiteId)
          }
          onSignInGoogle={() => onSignInGoogle?.()}
          onPublishContribution={onPublishSiteContribution}
          onDeleteContribution={onDeleteSiteContribution}
          onStartPrivateChat={onStartPrivateChat}
        />
      )}

      {/* Native Free-Tier Partner Ad */}
      <SponsoredAdCard
        placement="explorer"
        isFreeTier={isFreeTier}
        isDismissed={dismissedAdIds.includes('ad-explorer-setrag')}
        onDismiss={onDismissAd}
        onNavigateTab={onNavigateTab}
        onUpgradeAdFree={onUpgradeAdFree}
      />

      {/* Protected Sites Guide */}
      <div className="space-y-3 pt-2 border-t border-stone-200 dark:border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <TreePine className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            {tr('Fiches Biodiversité & Réglementation ANPN', 'Biodiversity Sheets & ANPN Regulations', 'بطاقات التنوع البيولوجي ولوائح ANPN')}
          </h3>
          {onOpenGallery && (
            <button
              type="button"
              onClick={onOpenGallery}
              className="min-h-[38px] px-3.5 py-1.5 glass-surface border border-white/60 dark:border-white/12 hover:border-amber-500/50 text-amber-700 dark:text-amber-300 font-bold text-xs rounded-xl flex items-center gap-1.5 transition whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{t.home.galleryCta}</span>
            </button>
          )}
        </div>

        <div className="flex md:grid md:grid-cols-3 gap-3.5 sm:gap-4 overflow-x-auto md:overflow-visible snap-x snap-mandatory md:snap-none no-scrollbar pb-1 md:pb-0">
          {protectedSites.map((site, index) => (
            <div
              key={index}
              className="w-[80vw] max-w-[300px] md:w-auto md:max-w-none shrink-0 snap-start glass-card border border-white/60 dark:border-white/12 rounded-2xl p-4 flex flex-col justify-between gap-3 hover:border-amber-500/50 transition"
            >
              <div className="space-y-2">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <span className="text-[10px] text-amber-700 dark:text-amber-400 font-bold uppercase tracking-wider block">
                      {site.region}
                    </span>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white mt-0.5">
                      {site.title}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPark(site.parkId)}
                    className="min-h-[36px] text-xs text-amber-700 dark:text-amber-400 hover:text-amber-600 dark:hover:text-amber-300 font-semibold flex items-center gap-1 shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5" /> {tr('Carte', 'Map', 'الخريطة')}
                  </button>
                </div>

                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {site.desc}
                </p>
              </div>

              <div className="pt-2.5 border-t border-stone-200 dark:border-white/5 text-[11px] text-slate-600 dark:text-slate-400">
                <span>
                  🐘 <strong>{tr('Faune :', 'Wildlife:', 'الحياة البرية:')}</strong> {site.fauna}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Offline Maps Download & Consultation Modal directly inside ExplorerView */}
      <OfflineMapsModal
        isOpen={isOfflineModalOpen}
        onClose={() => {
          setIsOfflineModalOpen(false);
          refreshOfflineState();
        }}
        onMapsUpdated={refreshOfflineState}
        onViewOfflineMap={(parkId) => {
          setSelectedPark(parkId);
          setOfflineMode(true);
          setExplorerOfflineMode(true);
          refreshOfflineState();
        }}
      />
    </div>
  );
};
