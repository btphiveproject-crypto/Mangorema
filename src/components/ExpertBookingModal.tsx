/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { ExpertGuide, Booking } from '../types';
import { X, Star, Check, AlertCircle, ShieldCheck, ShieldAlert, Footprints, ShoppingBag, Calendar } from 'lucide-react';
import { CategoryIcon } from './CategoryIcon';
import { useLanguage } from '../contexts/LanguageContext';
import { useCart } from '../contexts/CartContext';
import { sanitizeImageUrl } from '../utils/urlSecurity';

interface ExpertBookingModalProps {
  expert: ExpertGuide | null;
  isOpen: boolean;
  onClose: () => void;
  onBookingConfirmed: (booking: Booking) => void;
  initialDate?: string | null;
  onAddedToCart?: () => void;
}

export const ExpertBookingModal: React.FC<ExpertBookingModalProps> = ({
  expert,
  isOpen,
  onClose,
  onBookingConfirmed,
  initialDate = null,
  onAddedToCart,
}) => {
  const { locale, tr } = useLanguage();
  const { addExpertGuideToCart } = useCart();
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [durationDays, setDurationDays] = useState(1);
  const [selectedPark, setSelectedPark] = useState(expert?.parks[0] || 'Parc National de la Mondah');
  const [groupSize, setGroupSize] = useState(2);
  const [specialNotes, setSpecialNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'AIRTEL' | 'MOOV' | 'GHETTOPAY'>('AIRTEL');
  const [phone, setPhone] = useState('+241 74 12 34 56');
  const [isSuccess, setIsSuccess] = useState(false);
  const [confirmedRef, setConfirmedRef] = useState('');
  const [brokenPhoto, setBrokenPhoto] = useState(false);

  useEffect(() => {
    if (expert?.parks?.length) {
      setSelectedPark(expert.parks[0]);
    }
    if (initialDate) {
      setSelectedDate(initialDate);
    } else if (expert?.availableDates && expert.availableDates.length > 0) {
      setSelectedDate(expert.availableDates[0]);
    } else {
      const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
      setSelectedDate(tomorrow);
    }
    setBrokenPhoto(false);
  }, [expert, initialDate]);

  const declaredSlots = useMemo(
    () => (expert?.availableDates || []).slice().sort().slice(0, 12),
    [expert?.availableDates]
  );

  if (!isOpen || !expert) return null;

  const totalAmount = expert.dayRate * durationDays;
  const safePhoto = expert.photo ? sanitizeImageUrl(expert.photo) : '';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const licenseSuffix = expert.anpnLicense ? expert.anpnLicense.split('-').pop() : 'PRO';
    const ref = `EXP-${licenseSuffix || 'GUIDE'}-${Math.floor(100000 + Math.random() * 900000)}`;

    const newBooking: Booking = {
      id: `bk-guide-${Date.now()}`,
      refNumber: ref,
      eventTitle: `${tr('Guide Privé', 'Private Guide', 'مرشد خاص')} : ${expert.name} (${expert.title})`,
      eventDate: selectedDate,
      location: selectedPark,
      shuttleIncluded: false,
      tentIncluded: false,
      guideIncluded: true,
      totalAmount,
      paymentMethod,
      payerPhone: phone,
      timestamp: new Date().toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
      status: 'CONFIRMED',
      qrCodeSeed: `MANGOREMA-EXPERT:${ref}:${expert.id}:${totalAmount}`,
    };

    setConfirmedRef(ref);
    setIsSuccess(true);
    onBookingConfirmed(newBooking);
  };

  const handleClose = () => {
    setIsSuccess(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in">
      <div className="bg-white dark:bg-[#121614] border border-amber-500/40 dark:border-amber-600/40 w-full max-w-lg rounded-3xl p-5 max-h-[92vh] overflow-y-auto no-scrollbar space-y-4 shadow-2xl">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 dark:border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <CategoryIcon category="guides" size="sm" />
            <div>
              <span className="text-[10px] text-amber-700 dark:text-amber-500 font-bold uppercase tracking-wider block">
                {tr('ANNUAIRE DES PROFESSIONNELS', 'PROFESSIONALS DIRECTORY', 'دليل المحترفين')}
              </span>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                {tr('Réserver un Professionnel Terrain', 'Book a Field Professional', 'حجز محترف ميداني')}
              </h3>
            </div>
          </div>
          <button
            onClick={handleClose}
            aria-label={tr('Fermer', 'Close', 'إغلاق')}
            className="w-8 h-8 rounded-full bg-stone-100 dark:bg-white/5 border border-stone-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isSuccess ? (
          <div className="py-6 text-center space-y-4 animate-in zoom-in-95">
            <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-500/20 border-2 border-emerald-500 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto text-2xl shadow-xl">
              ✓
            </div>
            <div>
              <span className="text-xs text-amber-700 dark:text-amber-400 font-mono font-bold block">
                {tr('RÉFÉRENCE', 'REFERENCE', 'المرجع')} : {confirmedRef}
              </span>
              <h4 className="font-serif-display text-xl text-slate-900 dark:text-white font-bold mt-1">
                {tr('Réservation Transmise avec Succès !', 'Booking Submitted Successfully!', 'تم إرسال الحجز بنجاح!')}
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 max-w-sm mx-auto leading-relaxed">
                {expert.anpnCertified
                  ? tr(
                      <>Votre demande avec <strong>{expert.name}</strong> a été enregistrée. Le guide certifié ANPN et le poste de suivi ont reçu votre fiche.</>,
                      <>Your request with <strong>{expert.name}</strong> has been registered. The ANPN certified guide received your expedition sheet.</>,
                      <>تم تسجيل طلبك مع <strong>{expert.name}</strong> واستلم المرشد المعتمد بطاقة رحلتك.</>
                    )
                  : tr(
                      <>Votre demande avec <strong>{expert.name}</strong> a été enregistrée. Ce professionnel indépendant confirmera votre créneau prochainement.</>,
                      <>Your request with <strong>{expert.name}</strong> has been registered. This independent professional will confirm your slot shortly.</>,
                      <>تم تسجيل طلبك مع <strong>{expert.name}</strong> وسيؤكد المحترف المستقل موعدك قريبًا.</>
                    )}
              </p>
            </div>

            <div className="bg-stone-50 dark:bg-slate-950/80 border border-stone-200 dark:border-white/10 rounded-2xl p-3.5 max-w-sm mx-auto text-start text-xs space-y-1.5">
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>{tr('Date & Lieu :', 'Date & Location:', 'التاريخ والمكان:')}</span>
                <strong className="text-slate-900 dark:text-white">{selectedDate} ({selectedPark})</strong>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>{tr('Durée & Groupe :', 'Duration & Group:', 'المدة والمجموعة:')}</span>
                <strong className="text-slate-900 dark:text-white">
                  {durationDays} {tr('jour(s)', durationDays > 1 ? 'days' : 'day', 'يوم/أيام')} · {groupSize} {tr('randonneur(s)', groupSize > 1 ? 'hikers' : 'hiker', 'متجول(ين)')}
                </strong>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>{tr('Total convenu :', 'Agreed total:', 'المجموع المتفق عليه:')}</span>
                <strong className="text-amber-700 dark:text-amber-400 font-mono">{totalAmount.toLocaleString(locale)} FCFA</strong>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-300 pt-1 border-t border-stone-200 dark:border-white/5">
                <span>{tr('Statut ANPN :', 'ANPN status:', 'حالة ANPN:')}</span>
                <strong className={expert.anpnCertified ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-700 dark:text-slate-300'}>
                  {expert.anpnCertified
                    ? expert.anpnLicense || tr('Certifié ANPN', 'ANPN Certified', 'معتمد ANPN')
                    : tr('Non certifié ANPN · Indépendant', 'Not ANPN certified · Independent', 'مستقل · غير معتمد ANPN')}
                </strong>
              </div>
            </div>

            <button
              onClick={handleClose}
              className="px-6 py-2.5 copper-gradient text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider shadow-lg transition active:scale-95"
            >
              {tr('Fermer & Voir dans mes billets', 'Close & View in my passes', 'إغلاق وعرض في تذاكري')}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Guide Card Mini Preview */}
            <div className="bg-stone-50 dark:bg-slate-950/70 border border-stone-200 dark:border-white/10 rounded-2xl p-3 flex items-start gap-3">
              {safePhoto && !brokenPhoto ? (
                <img
                  src={safePhoto}
                  alt={expert.name}
                  referrerPolicy="no-referrer"
                  onError={() => setBrokenPhoto(true)}
                  className="w-14 h-14 rounded-xl object-cover border border-amber-500/50 shrink-0"
                />
              ) : (
                <div className="w-14 h-14 rounded-xl copper-gradient text-slate-950 font-serif-display font-black text-base flex items-center justify-center border border-amber-500/50 shrink-0">
                  {expert.name.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">{expert.name}</h4>
                  {expert.anpnCertified ? (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold">
                      <ShieldCheck className="w-3 h-3" />
                      {tr('Certifié ANPN', 'ANPN', 'معتمد ANPN')}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-stone-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-semibold">
                      <ShieldAlert className="w-3 h-3" />
                      {tr('Non certifié ANPN', 'Independent', 'مستقل')}
                    </span>
                  )}
                </div>
                <p className="text-xs text-amber-700 dark:text-amber-400 font-medium">{expert.title}</p>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
                  <span className="flex items-center gap-0.5 text-amber-600 dark:text-amber-400 font-bold">
                    <Star className="w-3 h-3 fill-current" /> {expert.reviewsCount > 0 ? expert.rating.toFixed(1) : '—'} ({expert.reviewsCount})
                  </span>
                  <span>·</span>
                  <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                    <Footprints className="w-3 h-3" /> {expert.outingsCount} {tr('sorties', 'outings', 'رحلات')}
                  </span>
                  {expert.anpnCertified && expert.anpnLicense && (
                    <>
                      <span>·</span>
                      <span className="font-mono text-emerald-700 dark:text-emerald-400 font-bold">{expert.anpnLicense}</span>
                    </>
                  )}
                </div>
              </div>
              <div className="text-end shrink-0">
                <span className="text-sm font-black text-amber-700 dark:text-amber-400 block font-mono tabular-nums">
                  {expert.dayRate.toLocaleString(locale)} F
                </span>
                <span className="text-[9px] text-slate-500 dark:text-slate-400 block">{tr('/ jour', '/ day', '/ يوم')}</span>
              </div>
            </div>

            {/* Availability Alert note */}
            <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-500/40 rounded-xl p-2.5 flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200">
              <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span className="text-[11px] leading-tight">{expert.availabilityNote}</span>
            </div>

            {/* Availability Calendar Slots */}
            {declaredSlots.length > 0 && (
              <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-500/35 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>
                      {tr(
                        'Créneaux libres déclarés par le guide',
                        'Open slots declared by the guide',
                        'المواعيد المتاحة التي حددها المرشد'
                      )}
                    </span>
                  </span>
                  <span className="font-mono text-[10px] text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {declaredSlots.length} {tr('dates', 'dates', 'تواريخ')}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {declaredSlots.map((iso) => {
                    const active = selectedDate === iso;
                    return (
                      <button
                        key={iso}
                        type="button"
                        onClick={() => setSelectedDate(iso)}
                        className={`min-h-[34px] px-2.5 py-1 rounded-xl font-mono text-[11px] font-bold border transition tabular-nums ${
                          active
                            ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                            : 'bg-white dark:bg-slate-900 border-stone-200 dark:border-white/10 text-slate-800 dark:text-slate-200 hover:border-emerald-500/50'
                        }`}
                      >
                        {iso.slice(5)}
                      </button>
                    );
                  })}
                </div>
                {!declaredSlots.includes(selectedDate) && (
                  <p className="text-[10px] text-amber-700 dark:text-amber-300 font-semibold">
                    {tr(
                      'Date choisie hors créneaux déclarés : confirmation manuelle du guide sous 24h.',
                      'Selected date is outside declared slots: 24h manual guide confirmation.',
                      'التاريخ المختار خارج المواعيد المعلنة: تأكيد يدوي خلال 24 ساعة.'
                    )}
                  </p>
                )}
              </div>
            )}

            {/* Inputs Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-slate-700 dark:text-slate-300 font-semibold block mb-1">
                  {tr('Date de départ :', 'Departure date:', 'تاريخ الانطلاق:')}
                </label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  required
                  className="w-full bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-white/10 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-700 dark:text-slate-300 font-semibold block mb-1">
                  {tr("Durée de l'expédition :", 'Expedition duration:', 'مدة الرحلة:')}
                </label>
                <select
                  value={durationDays}
                  onChange={(e) => setDurationDays(Number(e.target.value))}
                  className="w-full bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-white/10 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                >
                  <option value={1}>{tr('1 Journée (Randonnée)', '1 Day (Hike)', 'يوم واحد (مشي)')}</option>
                  <option value={2}>{tr('2 Jours / 1 Nuit (Bivouac)', '2 Days / 1 Night (Bivouac)', 'يومان / ليلة واحدة (تخييم)')}</option>
                  <option value={3}>{tr('3 Jours (Immersion Forêt)', '3 Days (Forest Immersion)', '3 أيام (انغماس في الغابة)')}</option>
                  <option value={5}>{tr('5 Jours (Grande Expédition)', '5 Days (Grand Expedition)', '5 أيام (رحلة كبرى)')}</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] text-slate-700 dark:text-slate-300 font-semibold block mb-1">
                  {tr('Parc National visé :', 'Target National Park:', 'المنتزه الوطني المستهدف:')}
                </label>
                <select
                  value={selectedPark}
                  onChange={(e) => setSelectedPark(e.target.value)}
                  className="w-full bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-white/10 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                >
                  {expert.parks.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] text-slate-700 dark:text-slate-300 font-semibold block mb-1">
                  {tr('Taille du groupe :', 'Group size:', 'حجم المجموعة:')}
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={groupSize}
                  onChange={(e) => setGroupSize(Number(e.target.value))}
                  required
                  className="w-full bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-white/10 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] text-slate-700 dark:text-slate-300 font-semibold block mb-1">
                {tr('Numéro de contact (WhatsApp / SMS) :', 'Contact number (WhatsApp / SMS):', 'رقم التواصل (واتساب / SMS):')}
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+241 74 XX XX XX"
                required
                className="w-full bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-white/10 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 font-mono"
              />
            </div>

            <div>
              <label className="text-[11px] text-slate-700 dark:text-slate-300 font-semibold block mb-1">
                {tr('Besoins spécifiques & Thématiques (Optionnel) :', 'Specific needs & Themes (Optional):', 'احتياجات خاصة ومواضيع (اختياري):')}
              </label>
              <textarea
                value={specialNotes}
                onChange={(e) => setSpecialNotes(e.target.value)}
                rows={2}
                placeholder={tr(
                  "Ex: Passionnés d'orchidées, matériel photo lourd à transporter, enfants dans le groupe...",
                  'E.g.: Orchid enthusiasts, heavy camera gear to carry, children in the group...',
                  'مثال: شغوفون بالأوركيد، معدات تصوير ثقيلة، أطفال في المجموعة...'
                )}
                className="w-full bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-white/10 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 leading-relaxed"
              />
            </div>

            {/* Payment method */}
            <div>
              <label className="text-[11px] text-slate-700 dark:text-slate-300 font-semibold block mb-1.5">
                {tr('Règlement des honoraires du guide :', 'Guide fee payment:', 'دفع أتعاب المرشد:')}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('AIRTEL')}
                  className={`p-2.5 rounded-xl border flex items-center justify-center gap-2 text-xs font-bold transition ${
                    paymentMethod === 'AIRTEL'
                      ? 'border-red-500 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300 ring-1 ring-red-500'
                      : 'border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <span>🔴 Airtel Money</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('MOOV')}
                  className={`p-2.5 rounded-xl border flex items-center justify-center gap-2 text-xs font-bold transition ${
                    paymentMethod === 'MOOV'
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 ring-1 ring-blue-500'
                      : 'border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <span>🔵 Moov Money</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('GHETTOPAY')}
                  className={`p-2.5 rounded-xl border flex items-center justify-center gap-2 text-xs font-bold transition ${
                    paymentMethod === 'GHETTOPAY'
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 ring-1 ring-emerald-500'
                      : 'border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <span>🟢 GhettoPay</span>
                </button>
              </div>
              {paymentMethod === 'GHETTOPAY' && (
                <p className="text-[10px] text-emerald-700 dark:text-emerald-300 mt-1.5">
                  {tr('Wallet FCFA via', 'FCFA Wallet via', 'محفظة FCFA عبر')}{' '}
                  <a
                    href="https://www.ghettopay.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline font-bold"
                  >
                    ghettopay.com
                  </a>{' '}
                  · {tr('Règlement direct in-app.', 'Direct in-app payment.', 'دفع مباشر داخل التطبيق.')}
                </p>
              )}
            </div>

            {/* Summary & Price */}
            <div className="bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 rounded-2xl p-3 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-600 dark:text-slate-400 block">
                  {tr(
                    `Total Honoraires (${durationDays} jour${durationDays > 1 ? 's' : ''}) :`,
                    `Total Fees (${durationDays} day${durationDays > 1 ? 's' : ''}):`,
                    `إجمالي الأتعاب (${durationDays} يوم):`
                  )}
                </span>
                <strong className="text-base text-amber-700 dark:text-amber-400 font-mono">
                  {totalAmount.toLocaleString(locale)} FCFA
                </strong>
              </div>
              <span
                className={`text-[10px] font-semibold px-2.5 py-1 rounded-lg border ${
                  expert.anpnCertified
                    ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500/40'
                    : 'text-slate-700 dark:text-slate-300 bg-stone-100 dark:bg-slate-900 border-stone-300 dark:border-white/15'
                }`}
              >
                {expert.anpnCertified
                  ? tr('Certifié ANPN', 'ANPN Certified', 'معتمد ANPN')
                  : tr('Professionnel indépendant', 'Independent Pro', 'محترف مستقل')}
              </span>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <button
                type="button"
                onClick={handleClose}
                className="min-h-[44px] px-4 py-2.5 bg-stone-200 dark:bg-slate-800 hover:bg-stone-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-300 font-bold rounded-xl text-xs transition"
              >
                {tr('Annuler', 'Cancel', 'إغلاق')}
              </button>
              <button
                type="button"
                onClick={() => {
                  addExpertGuideToCart(expert, {
                    date: selectedDate,
                    days: durationDays,
                    groupSize,
                    parkName: selectedPark,
                  });
                  onAddedToCart?.();
                  handleClose();
                }}
                className="flex-1 min-h-[44px] px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl text-xs flex items-center justify-center gap-1.5 shadow active:scale-95 transition"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span>{tr('Ajouter au panier', 'Add to cart', 'أضف للسلة')}</span>
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[44px] px-4 py-2.5 copper-gradient text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-1.5 active:scale-95 transition"
              >
                <Check className="w-4 h-4 shrink-0" />
                <span>{tr('Confirmer', 'Confirm', 'تأكيد')}</span>
              </button>
            </div>
          </form>
        )}

      </div>
    </div>
  );
};
