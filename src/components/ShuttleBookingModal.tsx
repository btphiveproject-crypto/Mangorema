import React, { useMemo, useState } from 'react';
import { ShuttleLiveLocation, ShuttleService, ShuttleStopOption } from '../types';
import { X, Clock, MapPin, Phone, CheckCircle2, BellRing, Search, Navigation, Radio } from 'lucide-react';
import { scheduleShuttleNotification } from '../utils/notificationService';
import { CategoryIcon } from './CategoryIcon';
import { ShuttleDriverVehiclePanel } from './ShuttleDriverBadge';
import { useLanguage } from '../contexts/LanguageContext';
import { localizeShuttle } from '../i18n/catalogTranslations';
import {
  computeShuttleSegmentPrice,
  extractDestinationHubs,
  filterShuttles,
  getShuttleStops,
  resolveShuttleStopOption,
} from '../utils/shuttleFilters';
import { ACTIVITY_POINT_REWARDS, formatActivityPointsLabel } from '../data/activityPoints';
import { buildDirectionsUrl } from '../utils/activityLocation';

interface ShuttleBookingModalProps {
  shuttles: ShuttleService[];
  shuttleLiveLocations?: ShuttleLiveLocation[];
  isOpen: boolean;
  focusedShuttleId?: string | null;
  onClose: () => void;
  onBookShuttle: (shuttle: ShuttleService, selectedStop?: ShuttleStopOption) => void;
}

export const ShuttleBookingModal: React.FC<ShuttleBookingModalProps> = ({
  shuttles,
  shuttleLiveLocations = [],
  isOpen,
  focusedShuttleId,
  onClose,
  onBookShuttle,
}) => {
  const { lang, locale, t, tr } = useLanguage();
  const [selectedShuttle, setSelectedShuttle] = useState<ShuttleService | null>(null);
  const [selectedStopNotice, setSelectedStopNotice] = useState<string>('');
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [destinationFilter, setDestinationFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedStopByShuttle, setSelectedStopByShuttle] = useState<Record<string, string>>({});

  const destinationHubs = useMemo(() => extractDestinationHubs(shuttles, lang), [shuttles, lang]);

  const visibleShuttles = useMemo(() => {
    const filtered = filterShuttles(shuttles, {
      destinationHub: destinationFilter,
      searchQuery,
      lang,
    });
    return [...filtered].sort((a, b) => (a.id === focusedShuttleId ? -1 : b.id === focusedShuttleId ? 1 : 0));
  }, [shuttles, destinationFilter, searchQuery, lang, focusedShuttleId]);

  if (!isOpen) return null;

  const handleConfirmSeat = (rawShuttle: ShuttleService, stopOption?: ShuttleStopOption) => {
    const localized = localizeShuttle(rawShuttle, lang);
    setSelectedShuttle(localized);
    setSelectedStopNotice(stopOption ? `${stopOption.name} (${stopOption.pickupTime})` : localized.departurePoint);
    setBookingSuccess(true);
    scheduleShuttleNotification(localized);
    onBookShuttle(rawShuttle, stopOption);
    setTimeout(() => {
      setBookingSuccess(false);
      onClose();
    }, 2200);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-modal border border-stone-200/85 dark:border-white/12 w-full max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[90dvh] overflow-y-auto no-scrollbar shadow-2xl animate-in slide-in-from-bottom duration-200"
      >
        {/* Header */}
        <div className="sticky top-0 bg-white/95 dark:bg-[#101613]/95 backdrop-blur-md border-b border-stone-200/85 dark:border-white/10 px-4 pt-2.5 pb-3.5 sm:pt-4 z-10">
          <div className="bottom-sheet-handle sm:hidden mb-2.5" aria-hidden="true" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <CategoryIcon category="navettes" size="sm" />
              <div className="min-w-0">
                <div className="text-[11px] text-amber-700 dark:text-amber-500 font-bold tracking-wide truncate">
                  {tr('MANGOREMA Logistique Gabon', 'MANGOREMA Logistics Gabon', 'مانغوريما للوجستيات الغابون')}
                </div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white truncate">
                  {tr(
                    'Navettes Multi-Hubs Gabon',
                    'Gabon Multi-Hub Shuttles',
                    'حافلات الغابون متعددة المحاور'
                  )}
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={tr('Fermer', 'Close', 'إغلاق')}
              className="min-h-[44px] min-w-[44px] rounded-full bg-stone-100 dark:bg-white/8 border border-stone-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 pb-6 pb-safe space-y-3">
          <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-500/40 dark:border-amber-600/30 rounded-xl p-3 text-xs text-amber-900 dark:text-amber-200/90 leading-relaxed">
            <strong>{tr('Départs multiples :', 'Multiple departures:', 'انطلاقات متعددة:')}</strong>{' '}
            {tr(
              'Libreville (PK8, Charbonnages, Port-Môle, Léon Mba), Akanda, Owendo, Ntoum et Kango vers Cocobeach, Kango, Mondah, Pongara et les parcs nationaux.',
              'Libreville (PK8, Charbonnages, Port-Môle, Léon Mba), Akanda, Owendo, Ntoum & Kango toward Cocobeach, Kango, Mondah, Pongara & national parks.',
              'ليبرفيل (PK8، شاربوناج، Port-Môle) وأكاندا وأويندو ونتوم وكانغو نحو كوكوبيتش وكانغو وموندا وبونغارا.'
            )}
          </div>

          {/* Search & Destination Quick Filter */}
          <div className="space-y-2">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute start-3 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.transports.searchPlaceholder}
                aria-label={t.transports.searchPlaceholder}
                className="w-full min-h-[44px] ps-9 pe-3 py-2 rounded-xl bg-stone-50 dark:bg-slate-900/70 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              <button
                type="button"
                onClick={() => setDestinationFilter('ALL')}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                  destinationFilter === 'ALL'
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                    : 'bg-stone-100 dark:bg-slate-900/60 border border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                }`}
              >
                {t.transports.allDestinations}
              </button>
              {destinationHubs.map((hub) => (
                <button
                  key={hub}
                  type="button"
                  onClick={() => setDestinationFilter(destinationFilter === hub ? 'ALL' : hub)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                    destinationFilter === hub
                      ? 'bg-emerald-700 dark:bg-emerald-500 text-white dark:text-slate-950 font-bold'
                      : 'bg-stone-100 dark:bg-slate-900/60 border border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {hub}
                </button>
              ))}
            </div>
          </div>

          {bookingSuccess && selectedShuttle && (
            <div className="bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-500 rounded-xl p-3.5 flex items-center gap-3 animate-in fade-in">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
              <div className="text-xs">
                <strong className="text-slate-900 dark:text-white block font-bold">
                  {tr('Siège réservé avec succès', 'Seat successfully booked', 'تم حجز المقعد بنجاح')}
                </strong>
                <span className="text-emerald-800 dark:text-emerald-200 block">
                  {tr(
                    `Navette ${selectedShuttle.type} confirmée · Embarquement ${selectedStopNotice}.`,
                    `Shuttle ${selectedShuttle.type} confirmed · Boarding ${selectedStopNotice}.`,
                    `تم تأكيد الحافلة ${selectedShuttle.type} · الصعود من ${selectedStopNotice}.`
                  )}
                </span>
                <span className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold flex items-center gap-1 mt-1">
                  <BellRing className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                  {tr(
                    'Rappel local H-1 programmé : alerte Web 1h avant le départ.',
                    '1h reminder scheduled: alert 1 hour before departure.',
                    'تم جدولة تذكير قبل ساعة من الانطلاق.'
                  )}
                </span>
              </div>
            </div>
          )}

          {visibleShuttles.length === 0 ? (
            <div className="bg-stone-50 dark:bg-slate-900/70 border border-stone-200 dark:border-white/10 rounded-2xl p-5 text-center space-y-2.5">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t.transports.emptyFilterTitle}
              </p>
              <button
                type="button"
                onClick={() => {
                  setDestinationFilter('ALL');
                  setSearchQuery('');
                }}
                className="min-h-[40px] px-4 py-2 copper-gradient text-slate-950 font-bold rounded-xl text-xs"
              >
                {t.transports.resetFilterBtn}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {visibleShuttles.map((rawShuttle) => {
                const s = localizeShuttle(rawShuttle, lang);
                const stops = getShuttleStops(s);
                const activeStopId = selectedStopByShuttle[rawShuttle.id] || stops[0]?.id;
                const activeStop = resolveShuttleStopOption(s, activeStopId);
                const segmentPrice = computeShuttleSegmentPrice(s, activeStop?.id);
                const hasDiscountVsFull = segmentPrice < s.price;
                const liveDriver = shuttleLiveLocations.find(
                  (loc) => loc.shuttleId === rawShuttle.id && loc.status === 'EN_ROUTE'
                );

                const occupancy = Math.round((s.bookedSeats / Math.max(1, s.totalSeats)) * 100);
                const remaining = Math.max(0, s.totalSeats - s.bookedSeats);
                const isFocused = rawShuttle.id === focusedShuttleId;
                const barColor =
                  remaining <= 0
                    ? 'bg-red-600'
                    : occupancy >= 80
                    ? 'bg-gradient-to-r from-amber-500 to-rose-500'
                    : occupancy >= 55
                    ? 'bg-gradient-to-r from-emerald-500 to-amber-500'
                    : 'bg-emerald-500';

                return (
                  <div
                    key={rawShuttle.id}
                    className={`bg-stone-50 dark:bg-slate-900/70 border rounded-2xl p-3.5 space-y-2.5 transition shadow-sm ${
                      isFocused
                        ? 'border-amber-500 ring-1 ring-amber-500/40'
                        : 'border-stone-200 dark:border-white/5 hover:border-amber-500/40'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-400 truncate">
                            {s.type}
                            {s.departureHub ? ` · ${s.departureHub}` : ''}
                          </span>
                          {liveDriver && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                              <Radio className="w-3 h-3" />
                              {tr('GPS en route', 'Live GPS', 'GPS مباشر')}
                            </span>
                          )}
                        </div>
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white mt-0.5 leading-snug">
                          {s.model}
                        </h4>
                      </div>
                      <div className="text-end shrink-0">
                        <span className="font-black font-mono tabular-nums text-amber-700 dark:text-amber-400 text-sm block">
                          {segmentPrice.toLocaleString(locale)} FCFA
                        </span>
                        {hasDiscountVsFull && (
                          <span className="text-[10px] font-mono line-through text-slate-400 dark:text-slate-500">
                            {s.price.toLocaleString(locale)} F
                          </span>
                        )}
                      </div>
                    </div>

                    <ShuttleDriverVehiclePanel
                      driverName={s.driverName}
                      driverPhoto={rawShuttle.driverPhoto}
                      vehicleType={s.vehicleType || s.type}
                      vehicleModel={s.model}
                      vehiclePlate={rawShuttle.vehiclePlate}
                      compact
                    />

                    <div className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                        <MapPin className="w-3.5 h-3.5 text-amber-600 dark:text-amber-500 flex-shrink-0" />
                        <span className="truncate">
                          {tr('Départ :', 'Departure:', 'الانطلاق:')}{' '}
                          <strong className="text-slate-900 dark:text-slate-200">{s.departurePoint}</strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-500 flex-shrink-0" />
                        <span className="truncate">
                          {tr('Arrivée :', 'Arrival:', 'الوصول:')}{' '}
                          <strong className="text-slate-900 dark:text-slate-200">{s.destination}</strong>
                        </span>
                      </div>
                    </div>

                    {/* Interactive Boarding Stop Picker */}
                    {stops.length > 0 && (
                      <div className="bg-white dark:bg-slate-950/60 border border-stone-200 dark:border-white/10 rounded-xl p-2.5 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold text-slate-800 dark:text-slate-200">
                            {tr('Choisir votre arrêt d’embarquement :', 'Select boarding stop:', 'اختر محطة الصعود:')}
                          </span>
                          {activeStop && (
                            <a
                              href={buildDirectionsUrl(activeStop.coords)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-bold hover:underline shrink-0"
                            >
                              <Navigation className="w-3 h-3" />
                              <span>{tr('Itinéraire', 'Directions', 'الاتجاهات')}</span>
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
                                className={`min-h-[38px] px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition flex items-center gap-1.5 ${
                                  selected
                                    ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold shadow-sm'
                                    : 'bg-stone-50 dark:bg-slate-900 border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-amber-500/50'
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

                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-slate-400 pt-0.5">
                      <span className="flex items-center gap-1 font-mono tabular-nums">
                        <Clock className="w-3 h-3 text-amber-600 dark:text-amber-500" />{' '}
                        {activeStop ? `${activeStop.pickupTime} (${activeStop.name})` : s.departureTime} ·{' '}
                        {tr('Retour', 'Return', 'العودة')} {s.returnTime}
                      </span>
                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {formatActivityPointsLabel(ACTIVITY_POINT_REWARDS.SHUTTLE_RENTAL_BOOKING, lang)}
                      </span>
                    </div>

                    {/* Occupancy bar */}
                    <div className="space-y-1 pt-1">
                      <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400">
                        <span>{tr('Remplissage', 'Occupancy', 'نسبة الامتلاء')} ({occupancy}%)</span>
                        <span className="font-bold font-mono tabular-nums text-amber-700 dark:text-amber-400">
                          {remaining > 0
                            ? `${s.bookedSeats}/${s.totalSeats} ${tr('places', 'seats', 'مقاعد')} (${remaining} ${tr('restantes', 'left', 'متبقية')})`
                            : tr('COMPLET', 'FULL', 'مكتمل')}
                        </span>
                      </div>
                      <div className="w-full h-2 bg-stone-200 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${barColor}`}
                          style={{ width: `${occupancy}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <a
                        href={`tel:${s.driverPhone.replace(/\s+/g, '')}`}
                        className="min-h-[44px] px-3 py-2 bg-stone-200 dark:bg-slate-800 hover:bg-stone-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-300 rounded-xl text-xs font-semibold flex items-center gap-1 transition whitespace-nowrap"
                        title={tr('Contacter le chauffeur', 'Contact driver', 'الاتصال بالسائق')}
                      >
                        <Phone className="w-3.5 h-3.5 text-amber-600 dark:text-amber-500" />
                        <span className="hidden sm:inline">{tr('Chauffeur', 'Driver', 'السائق')}</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleConfirmSeat(rawShuttle, activeStop || undefined)}
                        disabled={remaining <= 0}
                        className="flex-1 min-h-[44px] py-2 px-3 bg-amber-600 hover:bg-amber-500 disabled:bg-stone-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 text-slate-950 font-extrabold rounded-xl text-xs uppercase tracking-wider transition active:scale-95 whitespace-nowrap"
                      >
                        {remaining > 0
                          ? `${tr('Prendre un siège', 'Book a seat', 'حجز مقعد')} (${segmentPrice.toLocaleString(locale)} F)`
                          : tr('Complet', 'Full', 'مكتمل')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
