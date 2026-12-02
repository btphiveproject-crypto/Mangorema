/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Compass,
  Store,
  Award,
  ArrowRight,
  LogIn,
  LogOut,
  ShieldCheck,
  Globe,
  Sun,
  Moon,
  Sparkles,
  Loader2,
  MapPin,
  Check,
} from 'lucide-react';
import {
  AccountType,
  AppLanguage,
  ProfessionalProfile,
  ProfessionalSpecialty,
  StoreCategory,
  StoreProfile,
  UserProfile,
} from '../types';
import { ACCOUNT_TYPES_CATALOG } from '../data/accountTypes';
import { PRO_SPECIALTIES, STORE_CATEGORIES_META } from '../data/partnerSpecialties';
import { GABON_SITES_CATALOG } from '../data/gabonSites';
import { LANGUAGE_OPTIONS } from '../i18n/translations';
import { useLanguage } from '../contexts/LanguageContext';
import {
  getLocalizedSpecialtyLabel,
  getLocalizedStoreCategoryMeta,
  localizeGabonSite,
} from '../i18n/catalogTranslations';
import { sanitizeImageUrl } from '../utils/urlSecurity';

export interface IdentificationStarterDraft {
  accountType: AccountType;
  displayName?: string;
  homeCity?: string;
  favoritePark?: string;
  storeType?: StoreCategory;
  proSpecialty?: ProfessionalSpecialty;
  anpnLicense?: string;
}

interface AccessIdentificationScreenProps {
  initialAccountType: AccountType;
  user: UserProfile;
  authUser: {
    uid: string;
    email: string | null;
    displayName: string | null;
    photoURL: string | null;
  } | null;
  isAuthLoading: boolean;
  myProProfile: ProfessionalProfile | null;
  myStoreProfile: StoreProfile | null;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenPresentation: () => void;
  onSignOut: () => Promise<void>;
  onEnterWithGoogle: (draft: IdentificationStarterDraft) => Promise<void>;
  onEnterPreview: (draft: IdentificationStarterDraft) => void;
}

const PROFILE_ICON_MAP: Record<AccountType, React.ComponentType<{ className?: string }>> = {
  PARTICULIER: Compass,
  COMMERCE: Store,
  PROFESSION_GUIDE: Award,
};

export const AccessIdentificationScreen: React.FC<AccessIdentificationScreenProps> = ({
  initialAccountType,
  user,
  authUser,
  isAuthLoading,
  myProProfile,
  myStoreProfile,
  isDarkMode,
  onToggleDarkMode,
  onOpenPresentation,
  onSignOut,
  onEnterWithGoogle,
  onEnterPreview,
}) => {
  const { lang, setLang, tr } = useLanguage();
  const isEn = lang === 'en';
  const isAr = lang === 'ar';

  const [selectedType, setSelectedType] = useState<AccountType>(initialAccountType);
  const [displayName, setDisplayName] = useState<string>(
    authUser?.displayName || user.name || ''
  );
  const [homeCity, setHomeCity] = useState<string>(user.homeCity || 'Libreville, Gabon');
  const [favoritePark, setFavoritePark] = useState<string>(
    user.favoritePark || GABON_SITES_CATALOG[0]?.name || 'Parc National de la Mondah'
  );
  const [storeType, setStoreType] = useState<StoreCategory>(
    myStoreProfile?.storeType || 'outdoor_shop'
  );
  const [proSpecialty, setProSpecialty] = useState<ProfessionalSpecialty>(
    myProProfile?.specialty || 'guide_anpn'
  );
  const [anpnLicense, setAnpnLicense] = useState<string>(myProProfile?.anpnLicense || '');
  const [langOpen, setLangOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setSelectedType(initialAccountType);
  }, [initialAccountType]);

  useEffect(() => {
    if (authUser?.displayName) {
      setDisplayName(authUser.displayName);
    } else if (user.name && user.name !== 'Explorateur MANGOREMA') {
      setDisplayName(user.name);
    }
  }, [authUser?.displayName, user.name]);

  const selectedMeta =
    ACCOUNT_TYPES_CATALOG.find((item) => item.id === selectedType) || ACCOUNT_TYPES_CATALOG[0];

  const getLabel = (item: (typeof ACCOUNT_TYPES_CATALOG)[number]) =>
    isEn ? item.labelEn : isAr ? item.labelAr : item.labelFr;

  const getShortLabel = (item: (typeof ACCOUNT_TYPES_CATALOG)[number]) =>
    isEn ? item.shortLabelEn : isAr ? item.shortLabelAr : item.shortLabelFr;

  const getSummary = (item: (typeof ACCOUNT_TYPES_CATALOG)[number]) =>
    isEn ? item.summaryEn : isAr ? item.summaryAr : item.summaryFr;

  const currentLangOption =
    LANGUAGE_OPTIONS.find((opt) => opt.code === lang) || LANGUAGE_OPTIONS[0];

  const buildDraft = (): IdentificationStarterDraft => ({
    accountType: selectedType,
    displayName: displayName.trim() || undefined,
    homeCity: homeCity.trim() || undefined,
    favoritePark: selectedType === 'PARTICULIER' ? favoritePark : undefined,
    storeType: selectedType === 'COMMERCE' ? storeType : undefined,
    proSpecialty: selectedType === 'PROFESSION_GUIDE' ? proSpecialty : undefined,
    anpnLicense:
      selectedType === 'PROFESSION_GUIDE' && anpnLicense.trim()
        ? anpnLicense.trim()
        : undefined,
  });

  const handleGoogleAction = async () => {
    setIsSubmitting(true);
    try {
      await onEnterWithGoogle(buildDraft());
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePreviewAction = () => {
    onEnterPreview(buildDraft());
  };

  const nameFieldLabel =
    selectedType === 'COMMERCE'
      ? isEn
        ? 'Store or business name'
        : isAr
        ? 'اسم المتجر أو النشاط'
        : 'Nom du commerce / boutique'
      : selectedType === 'PROFESSION_GUIDE'
      ? isEn
        ? 'Professional / Guide name'
        : isAr
        ? 'اسم المرشد أو الخبير'
        : 'Nom professionnel / du guide'
      : isEn
      ? 'Full name or nickname'
      : isAr
      ? 'الاسم الكامل'
      : 'Nom complet ou pseudo';

  const namePlaceholder =
    selectedType === 'COMMERCE'
      ? 'Ex: Libreville Outdoor Shop'
      : selectedType === 'PROFESSION_GUIDE'
      ? 'Ex: Guide Éric Moussavou'
      : 'Ex: Stéphane Akagah';

  return (
    <div className="fixed inset-0 z-[105] min-h-[100dvh] overflow-y-auto no-scrollbar bg-[#F4F1EA] dark:bg-[#09120e] text-slate-900 dark:text-slate-100 flex flex-col justify-between px-4 sm:px-6 pt-[calc(0.85rem+var(--safe-top))] pb-[calc(1.25rem+var(--safe-bottom))] px-safe animate-in fade-in">
      {/* Top Bar: Brand + Utilities */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between gap-3 py-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full overflow-hidden border border-amber-600 dark:border-amber-500 bg-[#F4F1EA] shrink-0 flex items-center justify-center shadow-sm">
            <img
              src="/logo-badge.png"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/icon.svg';
              }}
              alt="MANGOREMA"
              className="w-full h-full object-contain"
            />
          </div>
          <span className="font-serif-display text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-amber-400 whitespace-nowrap">
            MANGOREMA
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenPresentation}
            className="min-h-[40px] px-2.5 sm:px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-amber-500 shadow-xs flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              {isEn ? 'Overview' : isAr ? 'العرض' : 'Présentation'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={
              isDarkMode
                ? tr('Passer en mode jour', 'Switch to light mode', 'التبديل إلى الوضع الفاتح')
                : tr('Passer en mode nuit', 'Switch to dark mode', 'التبديل إلى الوضع الداكن')
            }
            className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-amber-500 shadow-xs flex items-center justify-center transition"
          >
            {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setLangOpen((v) => !v)}
              aria-expanded={langOpen}
              className="min-h-[40px] px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-amber-500 shadow-xs flex items-center gap-1.5 whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              <span className="font-mono">{currentLangOption.shortCode}</span>
            </button>
            {langOpen && (
              <div className="absolute top-full mt-1.5 end-0 w-40 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl rounded-2xl p-1.5 z-50 space-y-1">
                {LANGUAGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => {
                      setLang(opt.code as AppLanguage);
                      setLangOpen(false);
                    }}
                    className={`w-full px-2.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 ${
                      lang === opt.code
                        ? 'bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 font-bold'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{opt.nativeName}</span>
                    {lang === opt.code && <Check className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="w-full max-w-5xl mx-auto my-auto py-4 sm:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-stretch">
          {/* Left Column: Profile Type Separation */}
          <section className="lg:col-span-6 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 tracking-wide">
                {isEn
                  ? 'Gabon Ecotourism & Outdoor Network'
                  : isAr
                  ? 'شبكة السياحة البيئية في الغابون'
                  : 'Accès MANGOREMA · Gabon'}
              </p>
              <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white leading-tight">
                {isEn
                  ? 'Identify your profile to enter'
                  : isAr
                  ? 'حدد نوع ملفك الشخصي للدخول'
                  : 'Identifiez votre profil pour accéder'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-lg">
                {isEn
                  ? 'Individual explorers, outdoor stores, and certified guides each operate in their own dedicated workspace.'
                  : isAr
                  ? 'يتم فصل مساحات المستكشفين الأفراد والمتاجر والمرشدين المعتمدين لتجربة مخصصة.'
                  : 'Particuliers, commerces outdoor et guides professionnels disposent chacun d’un profil et d’un espace dédiés.'}
              </p>
            </div>

            <div
              role="radiogroup"
              aria-label={tr('Type de profil', 'Profile type', 'نوع الملف الشخصي')}
              className="space-y-2.5"
            >
              {ACCOUNT_TYPES_CATALOG.map((item) => {
                const Icon = PROFILE_ICON_MAP[item.id];
                const isSelected = selectedType === item.id;
                const hasExistingWorkspace =
                  (item.id === 'COMMERCE' && Boolean(myStoreProfile)) ||
                  (item.id === 'PROFESSION_GUIDE' && Boolean(myProProfile));

                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setSelectedType(item.id)}
                    className={`w-full min-h-[72px] p-3.5 sm:p-4 rounded-2xl border text-start flex items-start gap-3.5 transition-all active:scale-[0.99] ${
                      isSelected
                        ? 'bg-white dark:bg-slate-900 border-amber-500 ring-1 ring-amber-500 shadow-md'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-amber-500 shadow-xs'
                    }`}
                  >
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? 'copper-gradient text-slate-950 shadow-sm'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                          {getLabel(item)}
                        </span>
                        <span
                          className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'border-amber-600 bg-amber-500 text-slate-950'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
                        {getSummary(item)}
                      </p>

                      {hasExistingWorkspace && (
                        <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 pt-0.5">
                          {item.id === 'COMMERCE'
                            ? `${myStoreProfile?.storeName} · ${tr('Configuré', 'Configured', 'تم الإعداد')}`
                            : `${myProProfile?.displayName} · ${tr('Configuré', 'Configured', 'تم الإعداد')}`}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Right Column: Identification & Contextual Entry */}
          <section className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-lg flex flex-col justify-between space-y-5">
            {authUser ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={sanitizeImageUrl(authUser.photoURL || user.avatar, {
                        fallback: '/logo-badge.png',
                      })}
                      alt={authUser.displayName || user.name}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-full object-cover border-2 border-emerald-500 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <strong className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                          {user.name || authUser.displayName}
                        </strong>
                        {user.identityVerified && (
                          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate font-mono">
                        {authUser.email}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void onSignOut()}
                    className="min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-rose-500 flex items-center gap-1.5 shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">
                      {tr('Changer de compte', 'Switch account', 'تبديل الحساب')}
                    </span>
                  </button>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
                    {tr('Espace sélectionné pour cette session', 'Selected profile space', 'المساحة المختارة لهذه الجلسة')}
                  </span>
                  <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-slate-800 border border-amber-300 dark:border-amber-600 space-y-1">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
                      {React.createElement(PROFILE_ICON_MAP[selectedType], {
                        className: 'w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0',
                      })}
                      <span>{getLabel(selectedMeta)}</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {getSummary(selectedMeta)}
                    </p>
                    {user.accountType && user.accountType !== selectedType && (
                      <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 pt-1">
                        {tr(
                          'Votre type de profil sera mis à jour sur votre compte dès l’entrée.',
                          'Your account type will be updated cleanly in Firestore upon entry.',
                          'سيتم تحديث نوع ملفك الشخصي تلقائيًا عند الدخول.'
                        )}
                      </p>
                    )}
                  </div>
                </div>

                {selectedType === 'COMMERCE' && !myStoreProfile && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {tr('Type de commerce', 'Store category', 'فئة المتجر')}
                      </label>
                      <select
                        value={storeType}
                        onChange={(e) => setStoreType(e.target.value as StoreCategory)}
                        className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                      >
                        {STORE_CATEGORIES_META.map((cat) => (
                          <option key={cat.id} value={cat.id} className="bg-white dark:bg-slate-900">
                            {getLocalizedStoreCategoryMeta(cat, lang).label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {tr('Ville / Zone', 'City / Zone', 'المدينة / المنطقة')}
                      </label>
                      <input
                        type="text"
                        maxLength={80}
                        value={homeCity}
                        onChange={(e) => setHomeCity(e.target.value)}
                        className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>
                )}

                {selectedType === 'PROFESSION_GUIDE' && !myProProfile && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {tr('Spécialité professionnelle', 'Specialty', 'التخصص المهني')}
                      </label>
                      <select
                        value={proSpecialty}
                        onChange={(e) => setProSpecialty(e.target.value as ProfessionalSpecialty)}
                        className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                      >
                        {PRO_SPECIALTIES.map((sp) => (
                          <option key={sp.id} value={sp.id} className="bg-white dark:bg-slate-900">
                            {getLocalizedSpecialtyLabel(sp.id, lang)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {tr('Agrément ANPN (optionnel)', 'ANPN License (optional)', 'ترخيص ANPN (اختياري)')}
                      </label>
                      <input
                        type="text"
                        maxLength={60}
                        value={anpnLicense}
                        onChange={(e) => setAnpnLicense(e.target.value)}
                        placeholder="Ex: ANPN-2026-041"
                        className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>
                )}

                <div className="pt-2 space-y-2.5">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => void handleGoogleAction()}
                    className="w-full min-h-[48px] px-5 py-3 rounded-2xl copper-gradient text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <span>
                          {tr(
                            `Accéder à mon espace ${getShortLabel(selectedMeta)}`,
                            `Continue as ${getShortLabel(selectedMeta)}`,
                            `الدخول بصفتي ${getShortLabel(selectedMeta)}`
                          )}
                        </span>
                        <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-1">
                  <h2 className="font-serif-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                    {tr(
                      `Identification · ${getShortLabel(selectedMeta)}`,
                      `Sign in · ${getShortLabel(selectedMeta)}`,
                      `تسجيل الدخول · ${getShortLabel(selectedMeta)}`
                    )}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {selectedType === 'COMMERCE'
                      ? tr(
                          'Configurez votre vitrine boutique ou agence de location et synchronisez vos commandes.',
                          'Set up your outdoor storefront or rental agency and sync your orders.',
                          'أنشئ واجهة متجرك أو وكالة التأجير وزامن طلباتك.'
                        )
                      : selectedType === 'PROFESSION_GUIDE'
                      ? tr(
                          'Identifiez votre activité de guide ANPN, pisteur ou spécialiste pour recevoir des réservations.',
                          'Set up your ANPN guide, tracker, or specialist profile to receive bookings.',
                          'عرّف نشاطك كمرشد ANPN أو متتبع أو خبير لاستقبال الحجوزات.'
                        )
                      : tr(
                          'Connectez votre compte pour sauvegarder vos sorties, billets Mobile Money et badges éco.',
                          'Sign in to save your expeditions, Mobile Money passes, and eco badges.',
                          'سجّل الدخول لحفظ رحلاتك وتذاكر Mobile Money وشاراتك البيئية.'
                        )}
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                      {nameFieldLabel}
                    </label>
                    <input
                      type="text"
                      maxLength={100}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder={namePlaceholder}
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {tr('Ville / Zone Gabon', 'City / Zone in Gabon', 'المدينة / المنطقة في الغابون')}
                      </label>
                      <div className="relative">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          maxLength={80}
                          value={homeCity}
                          onChange={(e) => setHomeCity(e.target.value)}
                          placeholder="Libreville, Gabon"
                          className="w-full min-h-[44px] ps-8 pe-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                        />
                      </div>
                    </div>

                    {selectedType === 'PARTICULIER' && (
                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                          {tr('Parc favori', 'Favorite park', 'المحمية المفضلة')}
                        </label>
                        <select
                          value={favoritePark}
                          onChange={(e) => setFavoritePark(e.target.value)}
                          className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                        >
                          {GABON_SITES_CATALOG.map((site) => (
                            <option key={site.id} value={site.name} className="bg-white dark:bg-slate-900">
                              {localizeGabonSite(site, lang).shortName}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {selectedType === 'COMMERCE' && (
                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                          {tr('Catégorie de commerce', 'Business category', 'فئة النشاط التجاري')}
                        </label>
                        <select
                          value={storeType}
                          onChange={(e) => setStoreType(e.target.value as StoreCategory)}
                          className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                        >
                          {STORE_CATEGORIES_META.map((cat) => (
                            <option key={cat.id} value={cat.id} className="bg-white dark:bg-slate-900">
                              {getLocalizedStoreCategoryMeta(cat, lang).label}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {selectedType === 'PROFESSION_GUIDE' && (
                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                          {tr('Spécialité', 'Specialty', 'التخصص')}
                        </label>
                        <select
                          value={proSpecialty}
                          onChange={(e) => setProSpecialty(e.target.value as ProfessionalSpecialty)}
                          className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                        >
                          {PRO_SPECIALTIES.map((sp) => (
                            <option key={sp.id} value={sp.id} className="bg-white dark:bg-slate-900">
                              {getLocalizedSpecialtyLabel(sp.id, lang)}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  {selectedType === 'PROFESSION_GUIDE' && (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {tr(
                          'Numéro de carte / Agrément ANPN (optionnel)',
                          'ANPN / Guide license (optional)',
                          'رقم الترخيص المهني / ANPN (اختياري)'
                        )}
                      </label>
                      <input
                        type="text"
                        maxLength={60}
                        value={anpnLicense}
                        onChange={(e) => setAnpnLicense(e.target.value)}
                        placeholder="Ex: ANPN-GUIDE-241"
                        className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  )}
                </div>

                <div className="pt-1 space-y-2.5">
                  <button
                    type="button"
                    disabled={isAuthLoading || isSubmitting}
                    onClick={() => void handleGoogleAction()}
                    className="w-full min-h-[48px] px-5 py-3 rounded-2xl copper-gradient text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition disabled:opacity-60"
                  >
                    {isAuthLoading || isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <LogIn className="w-4 h-4" />
                    )}
                    <span>
                      {tr(
                        `S’identifier avec Google (${getShortLabel(selectedMeta)})`,
                        `Sign in with Google · ${getShortLabel(selectedMeta)}`,
                        `تسجيل الدخول عبر Google (${getShortLabel(selectedMeta)})`
                      )}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePreviewAction}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 hover:border-amber-500 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-2 transition"
                  >
                    <span>
                      {tr(
                        `Accéder sans compte (${getShortLabel(selectedMeta)})`,
                        `Enter preview mode (${getShortLabel(selectedMeta)})`,
                        `الدخول دون حساب (${getShortLabel(selectedMeta)})`
                      )}
                    </span>
                    <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                  </button>
                </div>
              </div>
            )}

            <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800 leading-relaxed">
              {tr(
                'Vous pourrez modifier votre catégorie de profil ou vérifier votre identité à tout moment depuis votre espace Profil.',
                'You can update your profile category or verify your phone & ID anytime from your Profile tab.',
                'يمكنك تغيير نوع ملفك الشخصي أو توثيق هويتك ورقم هاتفك في أي وقت من علامة تبويب الملف الشخصي.'
              )}
            </p>
          </section>
        </div>
      </main>

      <footer className="w-full max-w-5xl mx-auto text-center text-[11px] text-slate-500 dark:text-slate-400 pt-2">
        MANGOREMA · {tr('Connaître pour mieux protéger', 'Know to better protect', 'اعرف لتُحسن الحماية')}
      </footer>
    </div>
  );
};
