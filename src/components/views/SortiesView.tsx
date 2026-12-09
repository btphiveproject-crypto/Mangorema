import React, { useMemo, useState } from 'react';
import { ExpeditionEvent, EcoChallengeCompletion, ActivityDiscipline, TabType } from '../../types';
import {
  Calendar,
  Users,
  ArrowUpRight,
  Leaf,
  CheckCircle2,
  MessageCircle,
  Search,
  Heart,
  Star,
  ShoppingBag,
  Eye,
  Bus,
  Compass,
  MapPin,
  Locate,
  Navigation,
  SlidersHorizontal,
  ChevronDown,
  Radio,
} from 'lucide-react';
import { CategoryIcon } from '../CategoryIcon';
import { getEcoChallengeByEventId } from '../../data/ecoChallenges';
import { formatActivityPointsLabel, getEventActivityPoints } from '../../data/activityPoints';
import { ACTIVITY_COLLECTIONS, enrichEvent } from '../../data/marketplaceData';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  localizeCollection,
  localizeEcoChallenge,
  localizeEvent,
} from '../../i18n/catalogTranslations';
import { SponsoredAdCard } from '../SponsoredAdCard';
import { sanitizeImageUrl } from '../../utils/urlSecurity';
import {
  calculateDistanceKm,
  formatCoordsPair,
  formatDistanceKm,
} from '../../utils/activityLocation';

interface SortiesViewProps {
  events: ExpeditionEvent[];
  ecoChallenges?: EcoChallengeCompletion[];
  favoriteEventIds?: string[];
  liveStockMap?: Record<string, number>;
  showActivityLocations?: boolean;
  onToggleActivityLocations?: () => void;
  userGpsCoords?: [number, number] | null;
  isLocatingUser?: boolean;
  onActivateUserLocation?: () => void;
  onLocateOnMap?: (event: ExpeditionEvent) => void;
  onToggleFavorite?: (eventId: string) => void;
  onOpenDetail?: (event: ExpeditionEvent) => void;
  onSelectEvent: (event: ExpeditionEvent) => void;
  onQuickAddToCart?: (event: ExpeditionEvent) => void;
  onOpenEcoChallenge?: (event: ExpeditionEvent) => void;
  onOpenCommunity?: (tab: 'activities' | 'chat') => void;
  onNavigateShuttles?: () => void;
  isFreeTier?: boolean;
  dismissedAdIds?: string[];
  onDismissAd?: (adId: string) => void;
  onUpgradeAdFree?: () => void;
  onNavigateTab?: (tab: TabType) => void;
  isAdmin?: boolean;
  liveTrackingCount?: number;
  liveSosCount?: number;
  onOpenSuperadminLiveTracking?: () => void;
  activeLiveActivityId?: string | null;
  onStartLiveShare?: (event: ExpeditionEvent) => void;
  onStopLiveShare?: () => void;
  userEcoPoints?: number;
  onRedeemAdFreePass?: () => Promise<void> | void;
}

const BUDGET_OPTIONS: Array<{ id: string; max: number }> = [
  { id: 'ALL', max: Infinity },
  { id: '15K', max: 15000 },
  { id: '25K', max: 25000 },
  { id: '40K', max: 40000 },
];

export const SortiesView: React.FC<SortiesViewProps> = ({
  events,
  ecoChallenges = [],
  favoriteEventIds = [],
  liveStockMap,
  showActivityLocations = true,
  onToggleActivityLocations,
  userGpsCoords = null,
  isLocatingUser = false,
  onActivateUserLocation,
  onLocateOnMap,
  onToggleFavorite,
  onOpenDetail,
  onSelectEvent,
  onQuickAddToCart,
  onOpenEcoChallenge,
  onOpenCommunity,
  onNavigateShuttles,
  isFreeTier = false,
  dismissedAdIds = [],
  onDismissAd,
  onUpgradeAdFree,
  onNavigateTab,
  isAdmin = false,
  liveTrackingCount = 0,
  liveSosCount = 0,
  onOpenSuperadminLiveTracking,
  activeLiveActivityId = null,
  onStartLiveShare,
  onStopLiveShare,
  userEcoPoints = 0,
  onRedeemAdFreePass,
}) => {
  const { lang, locale, t, tr } = useLanguage();
  const disciplines: Array<{ id: 'ALL' | ActivityDiscipline; label: string }> = [
    { id: 'ALL', label: tr('Toutes', 'All', 'الكل') },
    { id: 'RANDONNEE', label: tr('Randonnée', 'Hiking', 'مشي') },
    { id: 'CAMPING', label: tr('Camping', 'Camping', 'تخييم') },
    { id: 'PLAGES', label: tr('Plages', 'Beaches', 'شواطئ') },
    { id: 'ECOTOURISME', label: tr('Écotourisme', 'Ecotourism', 'سياحة بيئية') },
    { id: 'AVENTURE', label: tr('Aventure', 'Adventure', 'مغامرة') },
  ];
  const budgetOptions = [
    { id: 'ALL', label: tr('Tout budget', 'Any budget', 'كل الميزانيات'), max: Infinity },
    { id: '15K', label: '≤ 15 000 F', max: 15000 },
    { id: '25K', label: '≤ 25 000 F', max: 25000 },
    { id: '40K', label: '≤ 40 000 F', max: 40000 },
  ];
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedDiscipline, setSelectedDiscipline] = useState<'ALL' | ActivityDiscipline>('ALL');
  const [selectedCollection, setSelectedCollection] = useState<string>('ALL');
  const [maxBudgetId, setMaxBudgetId] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sortByProximity, setSortByProximity] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const activeExtraFiltersCount =
    (selectedDiscipline !== 'ALL' ? 1 : 0) +
    (maxBudgetId !== 'ALL' ? 1 : 0) +
    (sortByProximity && userGpsCoords ? 1 : 0);

  const enrichedEvents = useMemo(
    () => events.map((evt) => localizeEvent(enrichEvent(evt), lang)),
    [events, lang]
  );

  const localizedCount = useMemo(
    () => enrichedEvents.filter((e) => e.locationEnabled !== false).length,
    [enrichedEvents]
  );

  const categories = [
    { id: 'ALL', label: t.sorties.catAll },
    { id: 'PUBLIC', label: t.sorties.catPublic },
    { id: 'PRIVATE', label: t.sorties.catPrivate },
    { id: 'INSTITUTIONAL', label: t.sorties.catInstitutional },
  ];

  const maxBudget = BUDGET_OPTIONS.find((b) => b.id === maxBudgetId)?.max ?? Infinity;

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = enrichedEvents.filter((e) => {
      if (selectedCategory !== 'ALL' && e.category !== selectedCategory) return false;
      if (selectedDiscipline !== 'ALL' && e.discipline !== selectedDiscipline) return false;
      if (selectedCollection !== 'ALL' && e.featuredCollection !== selectedCollection) return false;
      if (e.basePrice > maxBudget) return false;
      if (favoritesOnly && !favoriteEventIds.includes(e.id)) return false;
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        e.parkName.toLowerCase().includes(q) ||
        e.location.toLowerCase().includes(q) ||
        e.organizer.toLowerCase().includes(q)
      );
    });

    if (sortByProximity && userGpsCoords && showActivityLocations) {
      return [...list].sort((a, b) => {
        const aEnabled = a.locationEnabled !== false;
        const bEnabled = b.locationEnabled !== false;
        if (aEnabled !== bEnabled) return aEnabled ? -1 : 1;
        return calculateDistanceKm(userGpsCoords, a.coords) - calculateDistanceKm(userGpsCoords, b.coords);
      });
    }
    return list;
  }, [
    enrichedEvents,
    selectedCategory,
    selectedDiscipline,
    selectedCollection,
    maxBudget,
    favoritesOnly,
    favoriteEventIds,
    searchQuery,
    sortByProximity,
    userGpsCoords,
    showActivityLocations,
  ]);

  return (
    <div className="space-y-4 sm:space-y-6 px-3.5 py-4 sm:p-6 pb-24 lg:pb-12">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <CategoryIcon category="expeditions" size="md" />
          <div className="min-w-0">
            <h2 className="font-serif-display text-lg sm:text-2xl text-slate-900 dark:text-white font-bold truncate">
              {t.sorties.title}
            </h2>
            <p className="hidden sm:block text-xs text-slate-600 dark:text-slate-400">{t.sorties.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {isAdmin && onOpenSuperadminLiveTracking && (
            <button
              type="button"
              onClick={onOpenSuperadminLiveTracking}
              className={`min-h-[40px] sm:min-h-[44px] px-3 py-1.5 sm:py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition active:scale-95 whitespace-nowrap border ${
                liveSosCount > 0
                  ? 'bg-rose-600 text-white border-rose-400 animate-pulse'
                  : 'glass-card border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              <Radio className="w-3.5 h-3.5 shrink-0" />
              <span>
                {liveSosCount > 0
                  ? `${tr('SOS Live', 'SOS Live', 'طوارئ مباشر')} (${liveSosCount})`
                  : `${tr('Suivi GPS', 'Live GPS', 'تتبع GPS')} (${liveTrackingCount})`}
              </span>
            </button>
          )}
          {onNavigateShuttles && (
            <button
              type="button"
              onClick={onNavigateShuttles}
              title={tr('Navettes mutualisées', 'Shared shuttles', 'النقل الجماعي')}
              className="min-h-[40px] sm:min-h-[44px] px-3 py-1.5 sm:py-2 rounded-xl glass-card border border-white/60 dark:border-white/12 text-amber-700 dark:text-amber-400 text-xs font-bold flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap"
            >
              <Bus className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">{t.home.poleShuttles}</span>
            </button>
          )}
          {onOpenCommunity && (
            <button
              type="button"
              onClick={() => onOpenCommunity('activities')}
              className="min-h-[40px] sm:min-h-[44px] px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition active:scale-95 whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{t.sorties.communityBtn}</span>
            </button>
          )}
        </div>
      </div>

      {/* Search & Favorites Row */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute start-3.5 top-3.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr('Parc, randonnée, bivouac, guide...', 'Park, hike, bivouac, guide...', 'محمية، مسار مشي، تخييم، مرشد...')}
            className="w-full min-h-[42px] sm:min-h-[44px] glass-card border border-white/60 dark:border-white/12 rounded-2xl py-2 sm:py-2.5 ps-10 pe-4 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:border-amber-500"
          />
        </div>
        {onToggleFavorite && (
          <button
            type="button"
            onClick={() => setFavoritesOnly((v) => !v)}
            className={`min-h-[42px] sm:min-h-[44px] px-3 sm:px-3.5 py-2 rounded-2xl border text-xs font-bold flex items-center gap-1.5 shrink-0 transition whitespace-nowrap ${
              favoritesOnly
                ? 'bg-red-600 text-white border-red-600'
                : 'glass-card border-white/60 dark:border-white/12 text-slate-800 dark:text-slate-200'
            }`}
          >
            <Heart className={`w-4 h-4 ${favoritesOnly ? 'fill-current' : ''}`} />
            <span className="font-mono tabular-nums">{favoriteEventIds.length}</span>
          </button>
        )}
      </div>

      {/* Activity GPS Localization Control Bar (Always shown on sm+, toggleable on mobile) */}
      {(onToggleActivityLocations || onActivateUserLocation) && (
        <div
          className={`${
            showMobileFilters ? 'flex' : 'hidden sm:flex'
          } rounded-2xl p-3 sm:p-3.5 border transition flex-wrap items-center justify-between gap-2.5 glass-card ${
            showActivityLocations
              ? 'border-emerald-500/45'
              : 'border-white/60 dark:border-white/12'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                showActivityLocations
                  ? 'bg-emerald-600 text-white'
                  : 'bg-stone-100 dark:bg-slate-900 text-slate-500'
              }`}
            >
              <MapPin className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <strong className="text-xs text-slate-900 dark:text-white block truncate">
                {showActivityLocations
                  ? tr(
                      `Localisations des activités activées (${localizedCount})`,
                      `Activity locations enabled (${localizedCount})`,
                      `مواقع الأنشطة مفعّلة (${localizedCount})`
                    )
                  : tr('Localisations des activités désactivées', 'Activity locations disabled', 'مواقع الأنشطة معطّلة')}
              </strong>
              <span className="text-[11px] text-slate-600 dark:text-slate-400 block truncate">
                {userGpsCoords
                  ? `${tr('GPS actif', 'GPS active', 'GPS نشط')} · ${formatCoordsPair(userGpsCoords)}`
                  : tr(
                      'Activez le GPS pour calculer les distances et trier autour de vous.',
                      'Enable GPS to calculate distances and sort nearby.',
                      'فعّل GPS لحساب المسافات والترتيب بالقرب منك.'
                    )}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {onToggleActivityLocations && (
              <button
                type="button"
                role="switch"
                aria-checked={showActivityLocations}
                onClick={onToggleActivityLocations}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition active:scale-95 ${
                  showActivityLocations
                    ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                    : 'glass-surface text-slate-800 dark:text-slate-100 border-white/60 dark:border-white/12'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>
                  {showActivityLocations
                    ? tr('Localisations ON', 'Locations ON', 'المواقع مفعّلة')
                    : tr('Activer localisations', 'Enable locations', 'تفعيل المواقع')}
                </span>
              </button>
            )}

            {onActivateUserLocation && (
              <button
                type="button"
                disabled={isLocatingUser}
                onClick={() => {
                  if (!userGpsCoords) {
                    onActivateUserLocation();
                    setSortByProximity(true);
                  } else {
                    setSortByProximity((v) => !v);
                  }
                }}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition active:scale-95 disabled:opacity-50 ${
                  sortByProximity && userGpsCoords
                    ? 'copper-gradient text-slate-950 border-amber-500 font-black shadow-sm'
                    : 'glass-surface text-amber-800 dark:text-amber-300 border-amber-500/40 hover:border-amber-500'
                }`}
              >
                <Locate className={`w-3.5 h-3.5 ${isLocatingUser ? 'animate-spin' : ''}`} />
                <span>
                  {isLocatingUser
                    ? tr('Localisation...', 'Locating...', 'جارٍ تحديد الموقع...')
                    : userGpsCoords
                    ? sortByProximity
                      ? tr('Tri : Autour de moi', 'Sort: Near me', 'الترتيب: بالقرب مني')
                      : tr('Trier autour de moi', 'Sort near me', 'الترتيب بالقرب مني')
                    : tr('Activer mon GPS', 'Enable my GPS', 'تفعيل GPS الخاص بي')}
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Thematic Collections (Horizontal snap rail on mobile, 3-col grid on sm+) */}
      <div className="flex sm:grid sm:grid-cols-3 gap-2.5 overflow-x-auto sm:overflow-visible snap-x snap-mandatory sm:snap-none no-scrollbar pb-0.5 sm:pb-0">
        {ACTIVITY_COLLECTIONS.map((rawCol) => {
          const col = localizeCollection(rawCol, lang);
          const active = selectedCollection === col.id;
          return (
            <button
              key={col.id}
              type="button"
              onClick={() => setSelectedCollection(active ? 'ALL' : col.id)}
              className={`min-w-[210px] sm:min-w-0 shrink-0 snap-start min-h-[44px] text-start p-3 sm:p-3.5 rounded-2xl border transition ${
                active
                  ? 'glass-card border-amber-500/75 ring-1 ring-amber-500/35'
                  : 'glass-card border-white/60 dark:border-white/12 hover:border-amber-500/45'
              }`}
            >
              <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 block">
                {col.badge}
              </span>
              <strong className="text-xs sm:text-sm text-slate-900 dark:text-white block truncate mt-0.5">
                {col.title}
              </strong>
              <span className="hidden sm:block text-[11px] text-slate-600 dark:text-slate-400 truncate mt-0.5">
                {col.subtitle}
              </span>
            </button>
          );
        })}
      </div>

      {/* Interactive Filter Controls */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          <button
            type="button"
            onClick={() => setShowMobileFilters((v) => !v)}
            aria-expanded={showMobileFilters}
            className={`sm:hidden min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 border transition ${
              showMobileFilters || activeExtraFiltersCount > 0
                ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                : 'glass-card border-white/60 dark:border-white/12 text-slate-800 dark:text-slate-200'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{tr('Filtres & GPS', 'Filters & GPS', 'التصفية و GPS')}</span>
            {activeExtraFiltersCount > 0 && (
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-full bg-black/20">
                {activeExtraFiltersCount}
              </span>
            )}
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${showMobileFilters ? 'rotate-180' : ''}`}
            />
          </button>

          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedCategory(c.id)}
              className={`min-h-[38px] sm:min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                selectedCategory === c.id
                  ? 'copper-gradient text-slate-950 font-bold shadow-sm'
                  : 'glass-card border border-white/60 dark:border-white/12 text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div
          className={`${
            showMobileFilters ? 'flex' : 'hidden sm:flex'
          } gap-1.5 overflow-x-auto no-scrollbar py-0.5`}
        >
          {disciplines.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setSelectedDiscipline(d.id)}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                selectedDiscipline === d.id
                  ? 'bg-emerald-600 text-white font-bold'
                  : 'glass-card border border-white/55 dark:border-white/10 text-slate-800 dark:text-slate-200'
              }`}
            >
              {d.label}
            </button>
          ))}
          {budgetOptions.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setMaxBudgetId(b.id)}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-mono font-semibold whitespace-nowrap shrink-0 transition tabular-nums ${
                maxBudgetId === b.id
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-bold'
                  : 'glass-card border border-white/55 dark:border-white/10 text-slate-800 dark:text-slate-200'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>

      {/* Events Catalog Grid */}
      {filteredEvents.length === 0 ? (
        <div className="glass-card border border-white/60 dark:border-white/12 rounded-3xl p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            {tr(
              'Aucune activité ne correspond à ces critères.',
              'No activities match these filters.',
              'لا توجد أنشطة تطابق هذه المعايير.'
            )}
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('ALL');
              setSelectedDiscipline('ALL');
              setSelectedCollection('ALL');
              setMaxBudgetId('ALL');
              setFavoritesOnly(false);
              setSearchQuery('');
            }}
            className="min-h-[44px] px-4 py-2 copper-gradient text-slate-950 font-bold text-xs rounded-xl whitespace-nowrap"
          >
            {tr('Réinitialiser les filtres', 'Reset filters', 'إعادة ضبط التصفيات')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredEvents.map((evt) => {
            const isFav = favoriteEventIds.includes(evt.id);
            const safeImg = sanitizeImageUrl(evt.image, { allowDataImage: true });
            const isBroken = brokenImages[evt.id];
            const spotsRemaining =
              typeof liveStockMap?.[evt.id] === 'number' ? liveStockMap[evt.id] : evt.spotsLeft;

            return (
              <article
                key={evt.id}
                className="glass-card border border-white/60 dark:border-white/12 rounded-2xl overflow-hidden hover:border-amber-500/50 transition flex flex-col"
              >
                {/* Header Photography */}
                <div
                  className="relative aspect-[16/10] cursor-pointer bg-slate-900 overflow-hidden"
                  onClick={() => (onOpenDetail ? onOpenDetail(evt) : onSelectEvent(evt))}
                >
                  {safeImg && !isBroken ? (
                    <img
                      src={safeImg}
                      alt={evt.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [evt.id]: true }))
                      }
                      className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-emerald-950 via-slate-900 to-amber-950 flex flex-col items-center justify-center p-4 text-center">
                      <Compass className="w-7 h-7 text-amber-400 mb-1" />
                      <span className="text-xs text-stone-200 font-semibold">{evt.parkName}</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />

                  {onToggleFavorite && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(evt.id);
                      }}
                      aria-label={tr('Ajouter aux favoris', 'Add to favorites', 'إضافة إلى المفضلة')}
                      className={`absolute top-3 end-3 w-10 h-10 rounded-full flex items-center justify-center backdrop-blur-md border transition ${
                        isFav
                          ? 'bg-red-600 text-white border-red-400'
                          : 'bg-black/45 text-white border-white/25 hover:bg-black/65'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                    </button>
                  )}

                  <div className="absolute bottom-3 left-3.5 right-3.5 flex justify-between items-end gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-amber-300 truncate">
                        {evt.parkName} <span aria-hidden="true">·</span> {evt.difficulty}
                      </p>
                      <h3 className="font-bold text-base text-white leading-snug line-clamp-1 mt-0.5">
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

                {/* Body */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-3">
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                      {evt.description}
                    </p>

                    {/* Specs Hairline Strip */}
                    <div className="grid grid-cols-3 divide-x divide-stone-200 dark:divide-white/10 py-2 border-y border-stone-200/80 dark:border-white/10 text-center">
                      <div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                          {t.sorties.distance}
                        </span>
                        <strong className="text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100">
                          {evt.distance}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                          {t.sorties.elevation}
                        </span>
                        <strong className="text-xs font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                          {evt.elevation}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                          {t.sorties.duration}
                        </span>
                        <strong className="text-xs font-mono tabular-nums text-amber-700 dark:text-amber-400">
                          {evt.duration}
                        </strong>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
                      <span className="flex items-center gap-1.5 truncate">
                        <Users className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span className="truncate">{evt.organizer}</span>
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums whitespace-nowrap">
                          {formatActivityPointsLabel(getEventActivityPoints(evt), lang)}
                        </span>
                        {evt.rating && (
                          <span className="flex items-center gap-0.5 text-xs font-mono font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                            <Star className="w-3.5 h-3.5 text-amber-500 fill-current" />
                            {evt.rating.toFixed(1)}
                          </span>
                        )}
                        <span className="flex items-center gap-1 text-[11px] font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          <Calendar className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                          {evt.date}
                        </span>
                      </div>
                    </div>

                    {/* GPS Coordinates & Distance Row */}
                    {showActivityLocations && (
                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-stone-200/70 dark:border-white/5 text-[11px]">
                        {evt.locationEnabled !== false ? (
                          <>
                            <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium truncate">
                              <MapPin className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">{evt.location}</span>
                              {userGpsCoords && (
                                <strong className="font-mono tabular-nums text-slate-900 dark:text-white shrink-0">
                                  · {tr('À', 'At', 'على بُعد')} {formatDistanceKm(calculateDistanceKm(userGpsCoords, evt.coords))}
                                </strong>
                              )}
                            </span>
                            {onLocateOnMap && (
                              <button
                                type="button"
                                onClick={() => onLocateOnMap(evt)}
                                className="px-2 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold flex items-center gap-1 shrink-0 transition"
                              >
                                <Navigation className="w-3 h-3" />
                                <span>{tr('Carte', 'Map', 'الخريطة')}</span>
                              </button>
                            )}
                          </>
                        ) : (
                          <span className="text-slate-500 dark:text-slate-400 italic">
                            {tr(
                              'Localisation GPS communiquée après réservation',
                              'GPS location shared after booking',
                              'يتم إرسال موقع GPS بعد الحجز'
                            )}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="space-y-2 pt-1">
                    <div className="grid grid-cols-5 gap-2">
                      <button
                        type="button"
                        onClick={() => (onOpenDetail ? onOpenDetail(evt) : onSelectEvent(evt))}
                        className="col-span-2 min-h-[44px] py-2 px-2 bg-stone-100 dark:bg-slate-900 border border-stone-200 dark:border-white/10 hover:border-amber-500/40 text-slate-800 dark:text-slate-200 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span>{tr('Détails', 'Details', 'التفاصيل')}</span>
                      </button>

                      <button
                        type="button"
                        disabled={typeof spotsRemaining === 'number' && spotsRemaining <= 0}
                        onClick={() =>
                          onQuickAddToCart ? onQuickAddToCart(evt) : onSelectEvent(evt)
                        }
                        className="col-span-3 min-h-[44px] py-2 px-3 copper-gradient hover:brightness-105 text-slate-950 font-black rounded-xl text-xs flex items-center justify-center gap-1.5 active:scale-95 transition whitespace-nowrap disabled:opacity-40"
                      >
                        <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {typeof spotsRemaining === 'number' && spotsRemaining <= 0
                            ? tr('Complet', 'Full', 'مكتمل')
                            : typeof spotsRemaining === 'number' && spotsRemaining <= 5
                            ? tr(
                                `Panier (${spotsRemaining} pl.)`,
                                `Cart (${spotsRemaining} left)`,
                                `السلة (${spotsRemaining} متبقية)`
                              )
                            : tr('Ajouter Panier', 'Add to Cart', 'أضف للسلة')}
                        </span>
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0 rtl:-scale-x-100" />
                      </button>
                    </div>

                    {onStartLiveShare && (
                      <button
                        type="button"
                        onClick={() => {
                          if (activeLiveActivityId === evt.id) {
                            onStopLiveShare?.();
                          } else {
                            onStartLiveShare(evt);
                          }
                        }}
                        className={`w-full min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 transition active:scale-95 ${
                          activeLiveActivityId === evt.id
                            ? 'bg-emerald-600 text-white border-emerald-400 shadow-sm'
                            : 'bg-stone-50 dark:bg-slate-950/70 border-stone-200 dark:border-white/10 hover:border-emerald-500/45 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <Radio className={`w-3.5 h-3.5 shrink-0 ${activeLiveActivityId === evt.id ? 'animate-pulse' : ''}`} />
                          <span className="truncate">
                            {activeLiveActivityId === evt.id
                              ? tr('GPS Live actif · Arrêter le partage', 'Live GPS active · Stop sharing', 'مشاركة GPS مباشرة نشطة · إيقاف')
                              : tr('Partager GPS en direct (supervision)', 'Share live GPS (supervision)', 'مشاركة GPS مباشر (إشراف)')}
                          </span>
                        </span>
                        {activeLiveActivityId === evt.id && (
                          <span className="px-1.5 py-0.5 rounded bg-black/25 text-[10px] font-mono shrink-0">
                            LIVE
                          </span>
                        )}
                      </button>
                    )}

                    {(() => {
                      const rawChallenge = getEcoChallengeByEventId(evt.id);
                      if (!rawChallenge || !onOpenEcoChallenge) return null;
                      const ecoChallenge = localizeEcoChallenge(rawChallenge, lang);
                      const isDone = ecoChallenges.some((c) => c.eventId === evt.id);

                      return (
                        <button
                          type="button"
                          onClick={() => onOpenEcoChallenge(evt)}
                          className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 transition active:scale-95 ${
                            isDone
                              ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-500/40 text-emerald-800 dark:text-emerald-300'
                              : 'bg-stone-50 dark:bg-slate-950/70 border-stone-200 dark:border-white/10 hover:border-emerald-500/50 text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span className="text-sm shrink-0">{ecoChallenge.badge.icon}</span>
                            <span className="truncate">
                              {isDone
                                ? `${tr('Badge :', 'Badge:', 'الشارة:')} ${ecoChallenge.badge.name}`
                                : `${tr('Défi Zéro Déchet ·', 'Zero-Waste Challenge ·', 'تحدي صفر نفايات ·')} ${ecoChallenge.badge.name}`}
                            </span>
                          </span>
                          <span className="flex items-center gap-1 text-[11px] font-mono shrink-0 tabular-nums font-bold">
                            {isDone ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                <span>{tr('Validé', 'Verified', 'معتمد')}</span>
                              </>
                            ) : (
                              <>
                                <Leaf className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                <span>+{ecoChallenge.ecoPoints} {tr('pts', 'pts', 'نقطة')}</span>
                              </>
                            )}
                          </span>
                        </button>
                      );
                    })()}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <SponsoredAdCard
        placement="sorties"
        isFreeTier={isFreeTier}
        dismissedAdIds={dismissedAdIds}
        onDismiss={onDismissAd}
        onNavigateTab={onNavigateTab}
        onUpgradeAdFree={onUpgradeAdFree}
        userEcoPoints={userEcoPoints}
        onRedeemAdFreePass={onRedeemAdFreePass}
      />
    </div>
  );
};
