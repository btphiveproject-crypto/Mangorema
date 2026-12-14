/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  BedDouble,
  Bus,
  Calendar,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  ShoppingCart,
  Users,
  X,
} from 'lucide-react';
import { GabonActivitySite, ShuttleService } from '../types';
import { useCart } from '../contexts/CartContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  computeAccommodationNights,
  computeAccommodationTotalXaf,
  computeDefaultStayDates,
  findMatchingShuttlesForSite,
} from '../utils/accommodationBooking';
import { getShuttleStops } from '../utils/shuttleFilters';
import { localizeActivitySite } from '../data/activitySites';

interface AccommodationBookingModalProps {
  site: GabonActivitySite | null;
  shuttles: ShuttleService[];
  onClose: () => void;
  onSuccessGoToCart?: () => void;
}

export const AccommodationBookingModal: React.FC<AccommodationBookingModalProps> = ({
  site,
  shuttles,
  onClose,
  onSuccessGoToCart,
}) => {
  const { lang, locale, tr } = useLanguage();
  const { addAccommodationToCart, addShuttleToCart } = useCart();

  const defaults = useMemo(() => computeDefaultStayDates(), []);
  const [checkInDate, setCheckInDate] = useState(defaults.checkInDate);
  const [checkOutDate, setCheckOutDate] = useState(defaults.checkOutDate);
  const [rooms, setRooms] = useState(1);
  const [guestsCount, setGuestsCount] = useState(2);
  const [includeShuttle, setIncludeShuttle] = useState(false);
  const [selectedShuttleId, setSelectedShuttleId] = useState('');
  const [selectedStopId, setSelectedStopId] = useState('');

  const matchingShuttles = useMemo(() => {
    if (!site) return [];
    return findMatchingShuttlesForSite(site, shuttles);
  }, [shuttles, site]);

  useEffect(() => {
    if (!site) return;
    const nextDefaults = computeDefaultStayDates();
    setCheckInDate(nextDefaults.checkInDate);
    setCheckOutDate(nextDefaults.checkOutDate);
    setRooms(1);
    setGuestsCount(2);
    setIncludeShuttle(false);
    const firstShuttle = matchingShuttles[0];
    setSelectedShuttleId(firstShuttle?.id || '');
    const firstStop = firstShuttle ? getShuttleStops(firstShuttle, lang)[0] : undefined;
    setSelectedStopId(firstStop?.id || '');
  }, [lang, site, matchingShuttles]);

  const selectedShuttle = useMemo(
    () => matchingShuttles.find((s) => s.id === selectedShuttleId) || matchingShuttles[0] || null,
    [matchingShuttles, selectedShuttleId]
  );

  const shuttleStops = useMemo(
    () => (selectedShuttle ? getShuttleStops(selectedShuttle, lang) : []),
    [lang, selectedShuttle]
  );

  const selectedStop = useMemo(
    () => shuttleStops.find((st) => st.id === selectedStopId) || shuttleStops[0],
    [selectedStopId, shuttleStops]
  );

  if (!site) return null;

  const localized = localizeActivitySite(site, lang);
  const nights = computeAccommodationNights(checkInDate, checkOutDate);
  const nightPrice = Math.max(0, Number(site.pricePerNightXaf || 25000));
  const accommodationSubtotal = computeAccommodationTotalXaf(nightPrice, nights, rooms);

  const shuttleUnitFare = selectedShuttle
    ? selectedStop?.segmentPrice ?? selectedShuttle.price
    : 0;
  const shuttleSubtotal = includeShuttle && selectedShuttle ? shuttleUnitFare * guestsCount : 0;
  const grandTotal = accommodationSubtotal + shuttleSubtotal;

  const isDateRangeValid = checkOutDate > checkInDate;

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDateRangeValid) return;

    addAccommodationToCart(site, {
      checkInDate,
      checkOutDate,
      nights,
      rooms,
      guestsCount,
      linkedShuttleId: includeShuttle && selectedShuttle ? selectedShuttle.id : undefined,
    });

    if (includeShuttle && selectedShuttle) {
      addShuttleToCart(selectedShuttle, guestsCount, selectedStop);
    }

    onClose();
    if (onSuccessGoToCart) {
      onSuccessGoToCart();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1000] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto no-scrollbar glass-modal rounded-t-3xl sm:rounded-3xl border border-stone-200/85 dark:border-white/12 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-20 bg-white/95 dark:bg-[#101613]/95 backdrop-blur-md border-b border-stone-200/85 dark:border-white/10 px-4 sm:px-6 pt-2.5 pb-3.5 sm:pt-4">
          <div className="bottom-sheet-handle sm:hidden mb-2.5" aria-hidden="true" />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400 block">
                {localized.categoryEmoji} {localized.categoryLabel} · {localized.touristZoneTypeLabel}
              </span>
              <h3 className="font-serif-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white mt-0.5 truncate">
                {localized.localizedName}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="truncate">
                  {localized.localizedTouristZoneName} · {site.province}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={tr('Fermer', 'Close', 'إغلاق')}
              className="min-h-[44px] min-w-[44px] rounded-full bg-stone-100 dark:bg-white/10 border border-stone-200 dark:border-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleConfirm} className="px-4 sm:px-6 pt-4 pb-0 space-y-4 text-xs">
          {/* Date Selector */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                {tr('Date d’arrivée', 'Check-in date', 'تاريخ الوصول')}
              </label>
              <div className="relative">
                <Calendar className="w-3.5 h-3.5 text-amber-600 absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  value={checkInDate}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => {
                    const nextIn = e.target.value;
                    setCheckInDate(nextIn);
                    if (checkOutDate <= nextIn && nextIn) {
                      const d = new Date(`${nextIn}T00:00:00Z`);
                      d.setUTCDate(d.getUTCDate() + 1);
                      setCheckOutDate(d.toISOString().slice(0, 10));
                    }
                  }}
                  className="w-full min-h-[42px] ps-8 pe-2 py-2 rounded-xl bg-white dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs tabular-nums"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                {tr('Date de départ', 'Check-out date', 'تاريخ المغادرة')}
              </label>
              <div className="relative">
                <Calendar className="w-3.5 h-3.5 text-emerald-600 absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  value={checkOutDate}
                  min={checkInDate}
                  onChange={(e) => setCheckOutDate(e.target.value)}
                  className="w-full min-h-[42px] ps-8 pe-2 py-2 rounded-xl bg-white dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs tabular-nums"
                  required
                />
              </div>
            </div>
          </div>

          <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between tabular-nums">
            <span className="font-semibold text-emerald-800 dark:text-emerald-300">
              {tr('Durée du séjour :', 'Stay duration:', 'مدة الإقامة:')}{' '}
              <strong>
                {nights} {nights > 1 ? tr('nuits', 'nights', 'ليالٍ') : tr('nuit', 'night', 'ليلة')}
              </strong>
            </span>
            <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
              {nightPrice.toLocaleString(locale)} F / {tr('nuit', 'night', 'ليلة')}
            </span>
          </div>

          {/* Rooms & Guests */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-slate-950/70 border border-stone-200 dark:border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <BedDouble className="w-4 h-4 text-amber-600" />
                <span className="font-bold">{tr('Chambres', 'Rooms', 'الغرف')}</span>
              </div>
              <div className="flex items-center gap-1.5 tabular-nums">
                <button
                  type="button"
                  onClick={() => setRooms((r) => Math.max(1, r - 1))}
                  className="w-8 h-8 rounded-lg bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 flex items-center justify-center"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-5 text-center font-bold">{rooms}</span>
                <button
                  type="button"
                  onClick={() => setRooms((r) => Math.min(5, r + 1))}
                  className="w-8 h-8 rounded-lg bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 flex items-center justify-center"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-slate-950/70 border border-stone-200 dark:border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Users className="w-4 h-4 text-emerald-600" />
                <span className="font-bold">{tr('Voyageurs', 'Guests', 'الضيوف')}</span>
              </div>
              <div className="flex items-center gap-1.5 tabular-nums">
                <button
                  type="button"
                  onClick={() => setGuestsCount((g) => Math.max(1, g - 1))}
                  className="w-8 h-8 rounded-lg bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 flex items-center justify-center"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-5 text-center font-bold">{guestsCount}</span>
                <button
                  type="button"
                  onClick={() => setGuestsCount((g) => Math.min(12, g + 1))}
                  className="w-8 h-8 rounded-lg bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 flex items-center justify-center"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Optional Shuttle Pairing */}
          {matchingShuttles.length > 0 && (
            <div className="p-3 rounded-2xl bg-stone-50 dark:bg-slate-950/70 border border-stone-200 dark:border-white/10 space-y-2.5">
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <div className="flex items-center gap-2">
                  <Bus className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div>
                    <strong className="block text-slate-900 dark:text-white">
                      {tr('Lier une navette vers la réserve', 'Pair a shuttle to the reserve', 'ربط حافلة نحو المحمية')}
                    </strong>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                      {tr(
                        `${guestsCount} place(s) ajoutée(s) directement au même panier`,
                        `${guestsCount} seat(s) added in the same cart`,
                        `تضاف ${guestsCount} مقاعد في نفس السلة`
                      )}
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={includeShuttle}
                  onChange={(e) => setIncludeShuttle(e.target.checked)}
                  className="w-5 h-5 accent-emerald-600"
                />
              </label>

              {includeShuttle && selectedShuttle && (
                <div className="space-y-2 pt-2 border-t border-stone-200 dark:border-white/10">
                  <div>
                    <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                      {tr('Navette partenaire', 'Partner shuttle', 'الحافلة')}
                    </label>
                    <select
                      value={selectedShuttle.id}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setSelectedShuttleId(nextId);
                        const nextSh = matchingShuttles.find((s) => s.id === nextId);
                        const nextStop = nextSh ? getShuttleStops(nextSh, lang)[0] : undefined;
                        setSelectedStopId(nextStop?.id || '');
                      }}
                      className="w-full min-h-[40px] px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 text-xs"
                    >
                      {matchingShuttles.map((sh) => {
                        const seatsLeft = Math.max(0, Number(sh.totalSeats || 0) - Number(sh.bookedSeats || 0));
                        return (
                          <option key={sh.id} value={sh.id}>
                            {sh.departureHub || sh.departurePoint} → {sh.destinationHub || sh.destination} · {sh.departureTime} ({seatsLeft} places)
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {shuttleStops.length > 0 && (
                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                        {tr('Arrêt d’embarquement', 'Boarding stop', 'نقطة الصعود')}
                      </label>
                      <select
                        value={selectedStop?.id || ''}
                        onChange={(e) => setSelectedStopId(e.target.value)}
                        className="w-full min-h-[40px] px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 text-xs"
                      >
                        {shuttleStops.map((stop) => (
                          <option key={stop.id} value={stop.id}>
                            {stop.name} ({stop.pickupTime}) — {stop.segmentPrice.toLocaleString(locale)} F
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Total Breakdown */}
          <div className="p-3 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-500/30 space-y-1 tabular-nums">
            <div className="flex justify-between text-[11px] text-slate-700 dark:text-slate-300">
              <span>
                {rooms} {rooms > 1 ? tr('chambres', 'rooms', 'غرف') : tr('chambre', 'room', 'غرفة')} ×{' '}
                {nights} {nights > 1 ? tr('nuits', 'nights', 'ليالٍ') : tr('nuit', 'night', 'ليلة')}
              </span>
              <strong className="font-mono">{accommodationSubtotal.toLocaleString(locale)} F</strong>
            </div>
            {includeShuttle && selectedShuttle && (
              <div className="flex justify-between text-[11px] text-slate-700 dark:text-slate-300">
                <span>
                  {tr('Navette', 'Shuttle', 'حافلة')} ({selectedStop?.name || selectedShuttle.departureHub || selectedShuttle.departurePoint}) ×{' '}
                  {guestsCount}
                </span>
                <strong className="font-mono">{shuttleSubtotal.toLocaleString(locale)} F</strong>
              </div>
            )}
            <div className="flex justify-between text-sm font-black text-slate-900 dark:text-white pt-1.5 border-t border-amber-500/20">
              <span>{tr('Total séjour', 'Stay total', 'إجمالي الإقامة')}</span>
              <span className="font-mono text-amber-700 dark:text-amber-400">
                {grandTotal.toLocaleString(locale)} F
              </span>
            </div>
          </div>

          <div className="sticky bottom-0 z-10 -mx-4 sm:-mx-6 px-4 sm:px-6 pt-3 pb-4 pb-safe bg-white/95 dark:bg-[#101613]/95 backdrop-blur-md border-t border-stone-200/85 dark:border-white/10">
            <button
              type="submit"
              disabled={!isDateRangeValid}
              className="w-full min-h-[48px] px-4 py-3 rounded-2xl copper-gradient text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg active:scale-95 transition disabled:opacity-50"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>
                {tr('Ajouter au panier & Finaliser', 'Add to Cart & Checkout', 'أضف إلى السلة وأكمل')}
              </span>
              <CheckCircle2 className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
