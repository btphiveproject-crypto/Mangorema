import React, { useMemo, useState } from 'react';
import { ShuttleLiveLocation, ShuttleService, ShuttleStopOption, TabType } from '../../types';
import {
  Bus,
  Clock,
  MapPin,
  Phone,
  ShieldCheck,
  Users,
  CheckCircle2,
  BellRing,
  AlertTriangle,
  TrendingUp,
  Flame,
  ShoppingBag,
  Ship,
  Car,
  Search,
  X,
  Navigation,
  Radio,
} from 'lucide-react';
import { scheduleShuttleNotification } from '../../utils/notificationService';
import { CategoryIcon } from '../CategoryIcon';
import { SponsoredAdCard } from '../SponsoredAdCard';
import { GabtourFeatureCard } from '../GabtourFeatureCard';
import { GABTOUR_LOGO_IMAGE, GABTOUR_SHUTTLE_SERVICES } from '../../data/gabtourData';
import { ShuttleDriverVehiclePanel, VehiclePlateBadge } from '../ShuttleDriverBadge';
import { useLanguage } from '../../contexts/LanguageContext';
import { localizeShuttle } from '../../i18n/catalogTranslations';
import { useCart } from '../../contexts/CartContext';
import { ACTIVITY_POINT_REWARDS, formatActivityPointsLabel } from '../../data/activityPoints';
import {
  ShuttleVehicleFilter,
  computeShuttleSegmentPrice,
  extractDepartureHubs,
  extractDestinationHubs,
  filterShuttles,
  getShuttleStops,
  resolveShuttleStopOption,
} from '../../utils/shuttleFilters';
import { buildDirectionsUrl } from '../../utils/activityLocation';

interface TransportsViewProps {
  shuttles: ShuttleService[];
  shuttleLiveLocations?: ShuttleLiveLocation[];
  onOpenBookingModal: (shuttle?: ShuttleService) => void;
  onOpenRental?: () => void;
  onAlertScheduled?: (msg: string) => void;
  onShuttleAddedToCart?: (shuttle: ShuttleService, selectedStop?: ShuttleStopOption) => void;
  isFreeTier?: boolean;
  dismissedAdIds?: string[];
  onDismissAd?: (adId: string) => void;
  onUpgradeAdFree?: () => void;
  onNavigateTab?: (tab: TabType) => void;
  userEcoPoints?: number;
  onRedeemAdFreePass?: () => Promise<void> | void;
}

interface OccupancyTheme {
  label: string;
  barClass: string;
  seatFilledClass: string;
  textClass: string;
  surfaceClass: string;
  Icon: React.ComponentType<{ className?: string }>;
}

export const TransportsView: React.FC<TransportsViewProps> = ({
  shuttles,
  shuttleLiveLocations = [],
  onOpenBookingModal,
  onOpenRental,
  onAlertScheduled,
  onShuttleAddedToCart,
  isFreeTier = false,
  dismissedAdIds = [],
  onDismissAd,
  onUpgradeAdFree,
  onNavigateTab,
  userEcoPoints = 0,
  onRedeemAdFreePass,
}) => {
  const { lang, locale, t, tr } = useLanguage();
  const { addShuttleToCart } = useCart();
  const [filterType, setFilterType] = useState<ShuttleVehicleFilter>('ALL');
  const [departureHub, setDepartureHub] = useState<string>('ALL');
  const [destinationHub, setDestinationHub] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedStopByShuttle, setSelectedStopByShuttle] = useState<Record<string, string>>({});

  const allShuttles = useMemo(() => {
    const existingIds = new Set(shuttles.map((s) => s.id));
    const additions = GABTOUR_SHUTTLE_SERVICES.filter((g) => !existingIds.has(g.id));
    return [...additions, ...shuttles];
  }, [shuttles]);

  const departureHubs = useMemo(() => extractDepartureHubs(allShuttles, lang), [allShuttles, lang]);
  const destinationHubs = useMemo(() => extractDestinationHubs(allShuttles, lang), [allShuttles, lang]);

  const filteredShuttles = useMemo(() => {
    return filterShuttles(allShuttles, {
      vehicleType: filterType,
      departureHub,
      destinationHub,
      searchQuery,
      lang,
    });
  }, [allShuttles, filterType, departureHub, destinationHub, searchQuery, lang]);

  const hasActiveFilters =
    filterType !== 'ALL' ||
    departureHub !== 'ALL' ||
    destinationHub !== 'ALL' ||
    searchQuery.trim().length > 0;

  const resetAllFilters = () => {
    setFilterType('ALL');
    setDepartureHub('ALL');
    setDestinationHub('ALL');
    setSearchQuery('');
  };

  const fleetStats = useMemo(() => {
    const totalSeats = filteredShuttles.reduce((sum, s) => sum + s.totalSeats, 0);
    const bookedSeats = filteredShuttles.reduce((sum, s) => sum + s.bookedSeats, 0);
    const openSeats = Math.max(0, totalSeats - bookedSeats);
    const avgOccupancy = totalSeats > 0 ? Math.round((bookedSeats / totalSeats) * 100) : 0;
    return { totalSeats, bookedSeats, openSeats, avgOccupancy };
  }, [filteredShuttles]);

  const getOccupancyTheme = (occupancy: number, remaining: number): OccupancyTheme => {
    if (remaining <= 0 || occupancy >= 100) {
      return {
        label: t.transports.statusFull,
        barClass: 'bg-red-600 dark:bg-red-500',
        seatFilledClass: 'bg-red-600 dark:bg-red-500',
        textClass: 'text-red-700 dark:text-red-400',
        surfaceClass: 'bg-red-50/80 dark:bg-red-950/30 border-red-200 dark:border-red-500/25',
        Icon: AlertTriangle,
      };
    }
    if (occupancy >= 80) {
      return {
        label: t.transports.statusLastSeats,
        barClass: 'bg-gradient-to-r from-amber-500 to-rose-500',
        seatFilledClass: 'bg-rose-500 dark:bg-rose-400',
        textClass: 'text-rose-700 dark:text-rose-400',
        surfaceClass: 'bg-rose-50/70 dark:bg-rose-950/25 border-rose-200 dark:border-rose-500/25',
        Icon: Flame,
      };
    }
    if (occupancy >= 55) {
      return {
        label: t.transports.statusFillingFast,
        barClass: 'bg-gradient-to-r from-emerald-500 to-amber-500',
        seatFilledClass: 'bg-amber-500 dark:bg-amber-400',
        textClass: 'text-amber-700 dark:text-amber-400',
        surfaceClass: 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-200 dark:border-amber-500/25',
        Icon: TrendingUp,
      };
    }
    return {
      label: t.transports.statusAvailable,
      barClass: 'bg-emerald-500 dark:bg-emerald-400',
      seatFilledClass: 'bg-emerald-500 dark:bg-emerald-400',
      textClass: 'text-emerald-700 dark:text-emerald-400',
      surfaceClass: 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-500/25',
      Icon: CheckCircle2,
    };
  };

  const getVehicleIcon = (type: string) => {
    if (type.includes('Bateau') || type.includes('Pirogue')) {
      return <Ship className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />;
    }
    if (type.includes('4x4')) {
      return <Car className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />;
    }
    return <Bus className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />;
  };

  const fleetTheme = getOccupancyTheme(fleetStats.avgOccupancy, fleetStats.openSeats);
  const FleetIcon = fleetTheme.Icon;

  return (
    <div className="space-y-4 sm:space-y-5 px-3.5 py-4 sm:p-6 pb-24 lg:pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
        <div className="inline-flex items-center self-start rounded-2xl bg-white border border-stone-200/80 dark:border-white/15 px-3 py-1.5 shadow-sm shrink-0">
          <img
            src={GABTOUR_LOGO_IMAGE}
            alt="GABTOUR INTERNATIONAL"
            className="h-9 sm:h-11 w-auto object-contain"
          />
        </div>
        <h2 className="sr-only">{t.transports.title}</h2>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-snug">
          {t.transports.subtitle}
        </p>
      </div>

      {/* GABTOUR INTERNATIONAL — Official Cocobeach Tour & Coach Transport Partner */}
      <GabtourFeatureCard
        variant="full"
        onAddRouteToCart={(shuttle) => {
          addShuttleToCart(shuttle, 1);
          onShuttleAddedToCart?.(shuttle);
        }}
        onReserveRoute={(shuttle) => onOpenBookingModal(shuttle)}
      />

      {/* Multi-Hub Search, Hub Selectors & Vehicle Filter Controls */}
      <div className="glass-card border border-white/60 dark:border-white/12 rounded-2xl p-3.5 sm:p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          {/* Search input */}
          <div className="md:col-span-5 relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute start-3.5 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.transports.searchPlaceholder}
              aria-label={t.transports.searchPlaceholder}
              className="w-full min-h-[44px] ps-9 pe-9 py-2 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={tr('Effacer la recherche', 'Clear search', 'مسح البحث')}
                className="absolute end-1.5 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Departure hub selector */}
          <div className="md:col-span-4">
            <select
              value={departureHub}
              onChange={(e) => setDepartureHub(e.target.value)}
              aria-label={t.transports.departureHubLabel}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-stone-200 dark:border-white/10 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
            >
              <option value="ALL">{t.transports.allDepartures}</option>
              {departureHubs.map((hub) => (
                <option key={hub} value={hub}>
                  {hub}
                </option>
              ))}
            </select>
          </div>

          {/* Destination hub selector */}
          <div className="md:col-span-3">
            <select
              value={destinationHub}
              onChange={(e) => setDestinationHub(e.target.value)}
              aria-label={t.transports.destinationHubLabel}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-stone-200 dark:border-white/10 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
            >
              <option value="ALL">{t.transports.allDestinations}</option>
              {destinationHubs.map((hub) => (
                <option key={hub} value={hub}>
                  {hub}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Destination Quick-Filter Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          <button
            type="button"
            onClick={() => setDestinationHub('ALL')}
            className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition ${
              destinationHub === 'ALL'
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                : 'bg-stone-100 dark:bg-slate-900/60 border border-stone-200/80 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-amber-500/40'
            }`}
          >
            {t.transports.allDestinations}
          </button>
          {destinationHubs.map((hub) => (
            <button
              key={hub}
              type="button"
              onClick={() => setDestinationHub(destinationHub === hub ? 'ALL' : hub)}
              className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                destinationHub === hub
                  ? 'bg-emerald-700 dark:bg-emerald-500 text-white dark:text-slate-950 font-bold'
                  : 'bg-stone-100 dark:bg-slate-900/60 border border-stone-200/80 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-emerald-500/40'
              }`}
            >
              {hub}
            </button>
          ))}
        </div>

        {/* Vehicle Type Filter Tabs */}
        <div className="flex items-center justify-between gap-2 pt-1 border-t border-stone-200/70 dark:border-white/10">
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {(
              [
                { id: 'ALL', label: t.transports.filterAll },
                { id: 'BUS', label: t.transports.filterBus },
                { id: '4X4', label: t.transports.filter4x4 },
                { id: 'BOAT', label: t.transports.filterBoat },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterType(f.id)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                  filterType === f.id
                    ? 'copper-gradient text-slate-950 font-bold shadow-sm'
                    : 'bg-stone-100 dark:bg-slate-900/60 border border-stone-200/80 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline whitespace-nowrap shrink-0"
            >
              {t.transports.resetFilterBtn}
            </button>
          )}
        </div>
      </div>

      {/* Live Fleet Occupancy + Rental Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <section className="lg:col-span-7 glass-card border border-white/60 dark:border-white/12 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {t.transports.fleetTitle}
            </span>
            <span className={`font-semibold flex items-center gap-1.5 tabular-nums ${fleetTheme.textClass}`}>
              <FleetIcon className="w-3.5 h-3.5" />
              <span>{fleetStats.avgOccupancy}% {t.transports.seatsBookedLabel}</span>
            </span>
          </div>

          <div className="grid grid-cols-3 divide-x divide-stone-200 dark:divide-white/10">
            <div className="pr-3">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                {t.transports.filterAll}
              </span>
              <strong className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {filteredShuttles.length}
              </strong>
            </div>
            <div className="px-3">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                {t.transports.openSeatsLabel}
              </span>
              <strong className="text-lg font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                {fleetStats.openSeats}
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  /{fleetStats.totalSeats}
                </span>
              </strong>
            </div>
            <div className="pl-3">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                {t.transports.avgOccupancyLabel}
              </span>
              <strong className={`text-lg font-bold font-mono tabular-nums ${fleetTheme.textClass}`}>
                {fleetStats.avgOccupancy}%
              </strong>
            </div>
          </div>

          <div
            role="progressbar"
            aria-label={t.transports.fleetTitle}
            aria-valuenow={fleetStats.avgOccupancy}
            aria-valuemin={0}
            aria-valuemax={100}
            className="w-full h-2.5 bg-stone-200 dark:bg-slate-800 rounded-full overflow-hidden"
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${fleetTheme.barClass}`}
              style={{ width: `${Math.min(100, fleetStats.avgOccupancy)}%` }}
            />
          </div>

          <div className="pt-2 border-t border-stone-200/80 dark:border-white/10 flex items-center gap-2.5 text-xs">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
              <strong className="text-slate-900 dark:text-white">{t.transports.safetyTitle}</strong>
              {' · '}
              {t.transports.safetyDesc}
            </p>
          </div>
        </section>

        {/* MANGOREMA LOCATION Banner */}
        <div className="lg:col-span-5 glass-card border border-white/60 dark:border-white/12 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <CategoryIcon category="location" size="md" />
            <div className="min-w-0 space-y-1">
              <h4 className="font-serif-display font-bold text-base text-slate-900 dark:text-white">
                {t.transports.rentalTitle}
              </h4>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                {t.transports.rentalDesc}
              </p>
            </div>
          </div>
          {onOpenRental && (
            <button
              type="button"
              onClick={onOpenRental}
              className="w-full min-h-[44px] px-4 py-2.5 copper-gradient text-slate-950 font-black rounded-xl text-xs whitespace-nowrap active:scale-95 transition"
            >
              {t.transports.rentBtn}
            </button>
          )}
        </div>
      </div>

      {/* Shuttle Cards */}
      {filteredShuttles.length === 0 ? (
        <div className="glass-card border border-white/60 dark:border-white/12 rounded-2xl p-6 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            {t.transports.emptyFilterTitle}
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="min-h-[44px] px-4 py-2 copper-gradient text-slate-950 font-bold rounded-xl text-xs whitespace-nowrap"
          >
            {t.transports.resetFilterBtn}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredShuttles.map((rawShuttle) => {
            const shuttle = localizeShuttle(rawShuttle, lang);
            const stops = getShuttleStops(shuttle);
            const activeStopId = selectedStopByShuttle[rawShuttle.id] || stops[0]?.id;
            const activeStop = resolveShuttleStopOption(shuttle, activeStopId);
            const segmentPrice = computeShuttleSegmentPrice(shuttle, activeStop?.id);
            const hasDiscountVsFull = segmentPrice < shuttle.price;
            const liveDriver = shuttleLiveLocations.find(
              (loc) => loc.shuttleId === rawShuttle.id && loc.status === 'EN_ROUTE'
            );

            const safeTotal = Math.max(1, shuttle.totalSeats);
            const safeBooked = Math.min(safeTotal, Math.max(0, shuttle.bookedSeats));
            const remaining = Math.max(0, safeTotal - safeBooked);
            const occupancy = Math.round((safeBooked / safeTotal) * 100);
            const theme = getOccupancyTheme(occupancy, remaining);
            const StatusIcon = theme.Icon;

            return (
              <article
                key={shuttle.id}
                className="glass-card border border-white/60 dark:border-white/12 hover:border-amber-500/55 rounded-2xl p-4 space-y-3.5 transition"
              >
                {/* Header (Unboxed metadata kicker + model + price) */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                      {getVehicleIcon(rawShuttle.type)}
                      <span className="font-medium text-slate-700 dark:text-slate-300 truncate">
                        {shuttle.type}
                      </span>
                      {shuttle.departureHub && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-amber-800 dark:text-amber-400 truncate">
                            {shuttle.departureHub}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums whitespace-nowrap">
                        {shuttle.departureTime} → {shuttle.returnTime}
                      </span>
                      {liveDriver && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                          <Radio className="w-3 h-3" />
                          {tr('Chauffeur GPS en direct', 'Driver Live GPS', 'تتبع السائق مباشر')}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <h3 className="font-bold text-base text-slate-900 dark:text-white leading-snug">
                        {shuttle.model}
                      </h3>
                      <VehiclePlateBadge plate={rawShuttle.vehiclePlate} compact />
                      {rawShuttle.partnerName && rawShuttle.partnerName !== 'MANGOREMA Transports' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-[10.5px] font-bold">
                          {rawShuttle.partnerName}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-end shrink-0">
                    <span className="text-base font-extrabold font-mono tabular-nums text-amber-700 dark:text-amber-400 block">
                      {segmentPrice.toLocaleString(locale)} FCFA
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      {hasDiscountVsFull ? (
                        <span className="line-through font-mono">
                          {shuttle.price.toLocaleString(locale)} F
                        </span>
                      ) : (
                        t.transports.perPerson
                      )}
                    </span>
                  </div>
                </div>

                {/* Hairline Route Timeline */}
                <div className="border-t border-stone-200/80 dark:border-white/10 pt-3 space-y-2 text-xs">
                  <div className="flex items-start gap-2.5">
                    <div className="flex flex-col items-center pt-0.5 shrink-0">
                      <MapPin className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      <div className="w-px h-3.5 bg-stone-300 dark:bg-slate-700 my-0.5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                        {t.transports.meetingPoint} ·{' '}
                        {activeStop
                          ? `${activeStop.name} (${activeStop.pickupTime})`
                          : `${t.transports.departureLabel} ${shuttle.departureTime}`}
                      </span>
                      <strong className="text-slate-900 dark:text-slate-100 font-semibold block truncate">
                        {shuttle.departurePoint}
                      </strong>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                        {t.transports.destinationLabel} · {t.transports.returnLabel} {shuttle.returnTime}
                      </span>
                      <strong className="text-slate-900 dark:text-slate-100 font-semibold block truncate">
                        {shuttle.destination}
                      </strong>
                    </div>
                  </div>

                  {/* Interactive Boarding Stop Picker */}
                  {stops.length > 0 && (
                    <div className="pt-2 border-t border-stone-200/60 dark:border-white/10 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-slate-700 dark:text-slate-300 font-bold">
                          {tr('Arrêt d’embarquement :', 'Boarding stop:', 'محطة الصعود:')}
                        </span>
                        {activeStop && (
                          <a
                            href={buildDirectionsUrl(activeStop.coords)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-bold hover:underline shrink-0"
                          >
                            <Navigation className="w-3 h-3" />
                            <span>{tr('Itinéraire arrêt', 'Stop GPS', 'اتجاهات المحطة')}</span>
                          </a>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {stops.map((stop) => {
                          const selected = activeStop?.id === stop.id;
                          return (
                            <button
                              key={stop.id}
                              type="button"
                              onClick={() =>
                                setSelectedStopByShuttle((prev) => ({
                                  ...prev,
                                  [rawShuttle.id]: stop.id,
                                }))
                              }
                              className={`min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition flex items-center gap-1 ${
                                selected
                                  ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold shadow-sm'
                                  : 'bg-white/75 dark:bg-slate-900/70 border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-amber-500/45'
                              }`}
                            >
                              <span>{stop.name}</span>
                              <span className="font-mono opacity-80">· {stop.pickupTime}</span>
                              <span className="font-mono font-bold">
                                · {stop.segmentPrice.toLocaleString(locale)} F
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Real-Time Occupancy Visual Indicator */}
                <div className={`rounded-xl border p-3 space-y-2.5 ${theme.surfaceClass}`}>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={`font-bold flex items-center gap-1.5 ${theme.textClass}`}>
                      <StatusIcon className="w-4 h-4 shrink-0" />
                      <span>{theme.label}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{occupancy}%</span>
                    </span>

                    <span className="font-mono tabular-nums text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                      {safeBooked}/{safeTotal} {t.transports.seatsBookedLabel}
                      <span className="text-slate-400 dark:text-slate-500"> · </span>
                      <span className={theme.textClass}>
                        {remaining} {t.transports.seatsFreeLabel}
                      </span>
                    </span>
                  </div>

                  {/* Colored Progress Bar with Quartile Reference Ticks */}
                  <div
                    role="progressbar"
                    aria-label={`${t.transports.liveOccupancy} ${shuttle.model}`}
                    aria-valuenow={occupancy}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="relative w-full h-3 bg-stone-200/90 dark:bg-slate-800 rounded-full overflow-hidden"
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${theme.barClass}`}
                      style={{ width: `${occupancy}%` }}
                    />
                    <div
                      className="pointer-events-none absolute inset-y-0 left-1/4 w-px bg-white/40 dark:bg-slate-950/50"
                      aria-hidden="true"
                    />
                    <div
                      className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-white/40 dark:bg-slate-950/50"
                      aria-hidden="true"
                    />
                    <div
                      className="pointer-events-none absolute inset-y-0 left-3/4 w-px bg-white/40 dark:bg-slate-950/50"
                      aria-hidden="true"
                    />
                  </div>

                  {/* Individual Seat Occupancy Blocks */}
                  <div
                    className="flex items-center gap-1 pt-0.5"
                    aria-hidden="true"
                    title={`${safeBooked} ${t.transports.seatsBookedLabel} / ${remaining} ${t.transports.seatsFreeLabel}`}
                  >
                    {Array.from({ length: safeTotal }).map((_, idx) => {
                      const isOccupied = idx < safeBooked;
                      return (
                        <span
                          key={idx}
                          className={`h-2 flex-1 rounded-sm transition-colors ${
                            isOccupied
                              ? theme.seatFilledClass
                              : 'glass-surface border border-slate-900/15 dark:border-white/15'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Driver Photo, Vehicle Plate & Thumb-Friendly Actions */}
                <div className="border-t border-slate-900/10 dark:border-white/10 pt-3 space-y-2.5">
                  <ShuttleDriverVehiclePanel
                    driverName={shuttle.driverName}
                    driverPhoto={rawShuttle.driverPhoto}
                    vehicleType={shuttle.vehicleType || shuttle.type}
                    vehicleModel={shuttle.model}
                    vehiclePlate={rawShuttle.vehiclePlate}
                  />

                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 px-0.5">
                    <span className="flex items-center gap-1.5 font-mono tabular-nums text-[11px]">
                      <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      <span>
                        {t.transports.departureLabel} {shuttle.departureTime} · {t.transports.returnLabel} {shuttle.returnTime}
                      </span>
                    </span>
                    <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums text-[11px] shrink-0">
                      {formatActivityPointsLabel(ACTIVITY_POINT_REWARDS.SHUTTLE_RENTAL_BOOKING, lang)}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <a
                      href={`tel:${shuttle.driverPhone.replace(/\s+/g, '')}`}
                      className="min-h-[44px] px-2.5 py-2 glass-surface hover:bg-white/75 dark:hover:bg-white/12 text-slate-800 dark:text-slate-100 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition border border-white/60 dark:border-white/12 whitespace-nowrap"
                      title={tr(
                        `Appeler ${shuttle.driverName} (${shuttle.driverPhone})`,
                        `Call ${shuttle.driverName} (${shuttle.driverPhone})`,
                        `اتصل بـ ${shuttle.driverName} (${shuttle.driverPhone})`
                      )}
                    >
                      <Phone className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span className="truncate">{t.transports.driverLabel}</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => {
                        const notif = scheduleShuttleNotification(shuttle);
                        if (onAlertScheduled) {
                          onAlertScheduled(
                            tr(
                              `Alerte H-1 programmée : Rappel à ${notif.alertTimeFormatted} (1h avant départ de ${shuttle.departureTime}).`,
                              `T-1h alert scheduled: Reminder at ${notif.alertTimeFormatted} (1h before ${shuttle.departureTime} departure).`,
                              `تم جدولة تنبيه قبل ساعة: تذكير الساعة ${notif.alertTimeFormatted} (قبل ساعة من موعد المغادرة ${shuttle.departureTime}).`
                            )
                          );
                        }
                      }}
                      className="min-h-[44px] px-2.5 py-2 glass-surface border border-white/60 dark:border-white/12 hover:border-amber-500/45 text-amber-800 dark:text-amber-300 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition active:scale-95 whitespace-nowrap"
                      title={tr(
                        'Programmer une alerte Web Notification 1h avant le départ de cette navette',
                        'Schedule a browser notification 1 hour before this shuttle departs',
                        'جدولة إشعار متصفح قبل ساعة من انطلاق هذه الحافلة'
                      )}
                    >
                      <BellRing className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span className="truncate">{t.transports.alertH1}</span>
                    </button>

                    <button
                      type="button"
                      disabled={remaining <= 0}
                      onClick={() => {
                        addShuttleToCart(rawShuttle, 1, activeStop || undefined);
                        if (onShuttleAddedToCart) {
                          onShuttleAddedToCart(shuttle, activeStop || undefined);
                        }
                      }}
                      className="min-h-[44px] px-2.5 py-2 bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 disabled:opacity-45 text-slate-900 dark:text-white border border-stone-200 dark:border-white/10 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition active:scale-95 whitespace-nowrap"
                      title={tr('Ajouter 1 place au panier unifié', 'Add 1 seat to unified cart', 'إضافة مقعد واحد للسلة الموحدة')}
                    >
                      <ShoppingBag className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span className="truncate">{t.transports.addCartBtn}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenBookingModal(rawShuttle)}
                    disabled={remaining <= 0}
                    className="w-full min-h-[44px] px-4 py-2.5 copper-gradient disabled:bg-stone-300 dark:disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow active:scale-95 transition whitespace-nowrap"
                  >
                    {remaining > 0
                      ? `${t.transports.reserveBtn} · ${segmentPrice.toLocaleString(locale)} FCFA`
                      : t.transports.statusFull}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Native Free-Tier Partner Ad */}
      <SponsoredAdCard
        placement="transports"
        compact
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
