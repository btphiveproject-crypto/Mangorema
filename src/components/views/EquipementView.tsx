/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  ShoppingBag,
  Tent,
  Search,
  Star,
  Truck,
  Store,
  Check,
  ShieldCheck,
  Calendar,
  Plus,
  Minus,
  Footprints,
  Flashlight,
  CloudRain,
  Flame,
  Binoculars,
  BatteryCharging,
  CupSoda,
  Shirt,
  Mountain,
  Package,
  ClipboardCheck,
  Sparkles,
  Heart,
  Tag,
  Clock,
  MapPin,
  X,
  Gift,
} from 'lucide-react';
import {
  RentalItem,
  StoreOffer,
  StoreProduct,
  StoreProductCategory,
  StoreProfile,
  StoreReview,
  StoreVisitSource,
  TabType,
} from '../../types';
import { ADDITIONAL_RENTALS, INITIAL_STORE_PRODUCTS } from '../../data/marketplaceData';
import {
  doesProductBelongToStore,
  doesRentalBelongToStore,
  getStoreMonogram,
  normalizeShopLogoUrl,
  resolveBrandOrPartnerLogo,
} from '../../data/partnerShops';
import { useCart } from '../../contexts/CartContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { localizeProduct, localizeRental } from '../../i18n/catalogTranslations';
import { SponsoredAdCard } from '../SponsoredAdCard';
import { StoreReviewsPanel } from '../StoreReviewsPanel';
import { sanitizeImageUrl } from '../../utils/urlSecurity';

interface EquipementViewProps {
  rentals: RentalItem[];
  extraProducts?: StoreProduct[];
  extraRentals?: RentalItem[];
  partnerStores?: StoreProfile[];
  liveStockMap?: Record<string, number>;
  myLikedListingIds?: string[];
  myReceivedOffers?: StoreOffer[];
  onToggleProductLike?: (item: {
    id: string;
    title: string;
    kind: 'product' | 'rental';
    price: number;
    image?: string;
    storeId?: string;
    storeName?: string;
    storeOwnerId?: string;
  }) => Promise<void>;
  onVisitStore?: (store: StoreProfile, source?: StoreVisitSource, itemTitle?: string) => void;
  onUseStoreOffer?: (offer: StoreOffer) => void;
  onDeclineStoreOffer?: (offer: StoreOffer) => Promise<void>;
  onOpenRentalChecklistModal?: () => void;
  isFreeTier?: boolean;
  dismissedAdIds?: string[];
  onDismissAd?: (adId: string) => void;
  onUpgradeAdFree?: () => void;
  onNavigateTab?: (tab: TabType) => void;
  userEcoPoints?: number;
  onRedeemAdFreePass?: () => Promise<void> | void;
  storeReviews?: StoreReview[];
  authUser?: {
    uid: string;
    email?: string | null;
    displayName: string | null;
    photoURL: string | null;
  } | null;
  onSignInGoogle?: () => void;
  onAddStoreReview?: (payload: {
    targetId: string;
    targetKind: 'STORE' | 'RENTAL';
    targetName: string;
    rating: number;
    comment: string;
  }) => Promise<void>;
  onDeleteStoreReview?: (reviewId: string) => Promise<void>;
}

const STORE_CATEGORY_IDS: Array<'all' | StoreProductCategory> = [
  'all',
  'randonnee',
  'camping',
  'chaussures_vetements',
  'optique_photo',
  'eclairage_gadgets',
  'lifestyle_mangorema',
];

function renderStudioIcon(iconName: string) {
  const cls = 'w-10 h-10 text-amber-300';
  switch (iconName) {
    case 'footprints':
      return <Footprints className={cls} />;
    case 'flashlight':
      return <Flashlight className={cls} />;
    case 'cloud-rain':
      return <CloudRain className={cls} />;
    case 'flame':
      return <Flame className={cls} />;
    case 'binoculars':
      return <Binoculars className={cls} />;
    case 'battery-charging':
      return <BatteryCharging className={cls} />;
    case 'cup-soda':
      return <CupSoda className={cls} />;
    case 'shirt':
      return <Shirt className={cls} />;
    case 'mountain':
      return <Mountain className={cls} />;
    default:
      return <Package className={cls} />;
  }
}

const ShopLogoAvatar: React.FC<{
  logoUrl?: string;
  name: string;
  sizeClass?: string;
  roundedClass?: string;
  textClass?: string;
}> = ({
  logoUrl,
  name,
  sizeClass = 'w-11 h-11',
  roundedClass = 'rounded-xl',
  textClass = 'text-xs',
}) => {
  const [broken, setBroken] = useState(false);
  const safeSrc = normalizeShopLogoUrl(logoUrl);
  const monogram = getStoreMonogram(name);

  if (!safeSrc || broken) {
    return (
      <div
        className={`${sizeClass} ${roundedClass} bg-gradient-to-br from-emerald-900 via-slate-900 to-amber-900 border border-amber-500/40 text-amber-300 font-serif-display font-bold ${textClass} flex items-center justify-center shrink-0 select-none`}
        aria-hidden="true"
      >
        {monogram}
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} ${roundedClass} overflow-hidden border border-stone-200/80 dark:border-white/15 bg-stone-900 shrink-0 shadow-xs`}
    >
      <img
        src={safeSrc}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
};

export const EquipementView: React.FC<EquipementViewProps> = ({
  rentals,
  extraProducts = [],
  extraRentals = [],
  partnerStores = [],
  liveStockMap,
  myLikedListingIds = [],
  myReceivedOffers = [],
  onToggleProductLike,
  onVisitStore,
  onUseStoreOffer,
  onDeclineStoreOffer,
  onOpenRentalChecklistModal,
  isFreeTier = false,
  dismissedAdIds = [],
  onDismissAd,
  onUpgradeAdFree,
  onNavigateTab,
  userEcoPoints = 0,
  onRedeemAdFreePass,
  storeReviews = [],
  authUser = null,
  onSignInGoogle,
  onAddStoreReview,
  onDeleteStoreReview,
}) => {
  const { addProductToCart, addRentalToCart, totalCount, setIsCartOpen } = useCart();
  const { lang, locale, t, tr } = useLanguage();

  const [mode, setMode] = useState<'shop' | 'rental'>('shop');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStoreId, setSelectedStoreId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<'all' | StoreProductCategory>('all');
  const [productFulfillment, setProductFulfillment] = useState<
    Record<string, 'PICKUP' | 'DELIVERY'>
  >({});
  const [rentalDaysById, setRentalDaysById] = useState<Record<string, number>>({});
  const [rentalStartById, setRentalStartById] = useState<Record<string, string>>({});
  const [openRentalReviewsId, setOpenRentalReviewsId] = useState<string | null>(null);
  const [addedFeedback, setAddedFeedback] = useState<string | null>(null);
  const [brokenProductImgs, setBrokenProductImgs] = useState<Record<string, boolean>>({});
  const [brokenRentalImgs, setBrokenRentalImgs] = useState<Record<string, boolean>>({});
  const [localLikesById, setLocalLikesById] = useState<Record<string, boolean>>({});
  const [likingBusyId, setLikingBusyId] = useState<string | null>(null);
  const [offerBusyId, setOfferBusyId] = useState<string | null>(null);

  const allProducts = useMemo(
    () => [...extraProducts, ...INITIAL_STORE_PRODUCTS].map((p) => localizeProduct(p, lang)),
    [extraProducts, lang]
  );

  const allRentals = useMemo(
    () => [...extraRentals, ...rentals, ...ADDITIONAL_RENTALS].map((r) => localizeRental(r, lang)),
    [extraRentals, rentals, lang]
  );

  const activeSelectedStore = useMemo(
    () => partnerStores.find((st) => st.id === selectedStoreId) || null,
    [partnerStores, selectedStoreId]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allProducts.filter((p) => {
      if (activeSelectedStore && !doesProductBelongToStore(p, activeSelectedStore)) return false;
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [allProducts, activeSelectedStore, selectedCategory, searchQuery]);

  const filteredRentals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allRentals.filter((r) => {
      if (activeSelectedStore && !doesRentalBelongToStore(r, activeSelectedStore)) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.model.toLowerCase().includes(q) ||
        r.partnerName.toLowerCase().includes(q)
      );
    });
  }, [allRentals, activeSelectedStore, searchQuery]);

  const activePersonalizedOffers = useMemo(() => {
    const now = Date.now();
    return myReceivedOffers.filter((o) => o.status === 'ACTIVE' && o.expiresAtMs > now);
  }, [myReceivedOffers]);

  const handleToggleLikeItem = async (item: {
    id: string;
    title: string;
    kind: 'product' | 'rental';
    price: number;
    image?: string;
    storeId?: string;
    storeName?: string;
    storeOwnerId?: string;
  }) => {
    if (likingBusyId === item.id) return;
    if (item.storeOwnerId && onToggleProductLike) {
      setLikingBusyId(item.id);
      try {
        await onToggleProductLike(item);
        const matchedStore = partnerStores.find(
          (st) => st.id === item.storeId || st.ownerUserId === item.storeOwnerId
        );
        if (matchedStore && onVisitStore) {
          onVisitStore(matchedStore, item.kind === 'rental' ? 'RENTAL' : 'PRODUCT', item.title);
        }
      } finally {
        setLikingBusyId(null);
      }
      return;
    }

    setLocalLikesById((prev) => ({ ...prev, [item.id]: !prev[item.id] }));
  };

  const triggerAddedToast = (label: string) => {
    setAddedFeedback(label);
    setTimeout(() => setAddedFeedback(null), 3200);
  };

  return (
    <div className="space-y-4 sm:space-y-6 px-3.5 py-4 sm:p-6 pb-24 lg:pb-12">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
        <div className="min-w-0">
          <h2 className="font-serif-display text-lg sm:text-2xl font-bold text-slate-900 dark:text-white">
            {t.equipement.title}
          </h2>
          <p className="hidden sm:block text-xs text-slate-600 dark:text-slate-400">
            {t.equipement.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCartOpen(true)}
          className="min-h-[44px] px-4 py-2 copper-gradient text-slate-950 font-black rounded-xl text-xs flex items-center gap-2 shadow-sm shrink-0 active:scale-95 transition whitespace-nowrap"
        >
          <ShoppingBag className="w-4 h-4 shrink-0" />
          <span className="font-mono tabular-nums">{t.equipement.cartBtn} ({totalCount})</span>
        </button>
      </div>

      {/* Mode Switcher + Search Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
        <div className="lg:col-span-5 grid grid-cols-2 gap-1.5 p-1 glass-card border border-stone-200/85 dark:border-white/12 rounded-2xl">
          <button
            type="button"
            onClick={() => setMode('shop')}
            className={`min-h-[44px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition whitespace-nowrap ${
              mode === 'shop'
                ? 'copper-gradient text-slate-950 shadow-sm'
                : 'text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span>{t.equipement.shopTab} ({filteredProducts.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('rental')}
            className={`min-h-[44px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition whitespace-nowrap ${
              mode === 'rental'
                ? 'copper-gradient text-slate-950 shadow-sm'
                : 'text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            <Tent className="w-4 h-4 shrink-0" />
            <span>{t.equipement.rentalTab} ({filteredRentals.length})</span>
          </button>
        </div>

        <div className="lg:col-span-7 relative">
          <Search className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute start-3.5 top-3.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              mode === 'shop'
                ? t.equipement.shopSearchPlaceholder
                : t.equipement.rentalSearchPlaceholder
            }
            className="w-full min-h-[44px] glass-card border border-stone-200/85 dark:border-white/12 rounded-2xl py-2.5 ps-10 pe-4 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {/* Added to Cart Feedback */}
      {addedFeedback && (
        <div className="bg-emerald-50 dark:bg-emerald-950/75 border border-emerald-500/45 rounded-2xl p-3 flex items-center justify-between gap-2 text-xs text-emerald-800 dark:text-emerald-200 animate-in fade-in">
          <div className="flex items-center gap-2 min-w-0">
            <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="truncate font-semibold">{addedFeedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="min-h-[36px] px-3 py-1 bg-emerald-600 text-white font-bold rounded-lg text-xs shrink-0 whitespace-nowrap"
          >
            {t.equipement.viewCart}
          </button>
        </div>
      )}

      {/* Native Free-Tier Partner Ad */}
      <SponsoredAdCard
        placement="equipement"
        compact
        isFreeTier={isFreeTier}
        dismissedAdIds={dismissedAdIds}
        onDismiss={onDismissAd}
        onNavigateTab={onNavigateTab}
        onUpgradeAdFree={onUpgradeAdFree}
        userEcoPoints={userEcoPoints}
        onRedeemAdFreePass={onRedeemAdFreePass}
      />

      {/* Partner Stores Directory Strip */}
      {partnerStores.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
            <span className="flex items-center gap-1.5">
              <Store className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>{t.equipement.partnerStores} ({partnerStores.length})</span>
            </span>
            {(searchQuery || selectedStoreId) && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedStoreId(null);
                }}
                className="text-xs text-amber-700 dark:text-amber-400 hover:underline font-semibold"
              >
                {t.equipement.showAll}
              </button>
            )}
          </div>
          <div className="flex gap-2.5 overflow-x-auto no-scrollbar py-0.5">
            {partnerStores.map((st) => {
              const isSelected = selectedStoreId === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    if (isSelected) {
                      setSelectedStoreId(null);
                    } else {
                      setSelectedStoreId(st.id);
                      if (onVisitStore) {
                        onVisitStore(st, 'STOREFRONT');
                      }
                    }
                  }}
                  aria-pressed={isSelected}
                  className={`min-w-[215px] max-w-[255px] p-2.5 sm:p-3 rounded-2xl border text-start transition shrink-0 flex items-center gap-2.5 ${
                    isSelected
                      ? 'copper-gradient text-slate-950 border-amber-400 shadow-sm'
                      : 'glass-card border-stone-200/85 dark:border-white/12 text-slate-800 dark:text-slate-100 hover:border-amber-500/45'
                  }`}
                >
                  <ShopLogoAvatar
                    logoUrl={st.logoUrl}
                    name={st.storeName}
                    sizeClass="w-11 h-11"
                    roundedClass="rounded-xl"
                  />
                  <div className="min-w-0 flex-1">
                    <strong className="text-xs block truncate leading-snug">{st.storeName}</strong>
                    <span
                      className={`text-[11px] block truncate mt-0.5 ${
                        isSelected ? 'text-slate-900/80 font-medium' : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {st.cityZone}
                    </span>
                    <span
                      className={`text-[10px] font-mono tabular-nums block truncate ${
                        isSelected ? 'text-slate-900/75' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {st.openingHours}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {activeSelectedStore && (
            <div className="glass-card border border-amber-500/45 rounded-2xl p-3.5 sm:p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3.5">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <ShopLogoAvatar
                    logoUrl={activeSelectedStore.logoUrl}
                    name={activeSelectedStore.storeName}
                    sizeClass="w-14 h-14"
                    roundedClass="rounded-2xl"
                    textClass="text-sm"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-serif-display font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                        {activeSelectedStore.storeName}
                      </h3>
                      <span className="text-[11px] font-mono tabular-nums text-amber-700 dark:text-amber-400 font-semibold">
                        · {filteredProducts.length} {tr('article(s)', 'item(s)', 'منتج')} · {filteredRentals.length}{' '}
                        {tr('location(s)', 'rental(s)', 'تأجير')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                      {activeSelectedStore.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-amber-600 shrink-0" />
                        <span>{activeSelectedStore.pickupAddress}</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span>{activeSelectedStore.openingHours}</span>
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStoreId(null);
                    setSearchQuery('');
                  }}
                  className="min-h-[40px] px-3 py-1.5 glass-surface border border-stone-200/80 dark:border-white/10 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{tr('Toutes les boutiques', 'All shops', 'كل المتاجر')}</span>
                </button>
              </div>

              <StoreReviewsPanel
                targetId={activeSelectedStore.id}
                targetKind="STORE"
                targetName={activeSelectedStore.storeName}
                reviews={storeReviews}
                authUser={authUser}
                onSignInGoogle={onSignInGoogle}
                onAddStoreReview={onAddStoreReview}
                onDeleteStoreReview={onDeleteStoreReview}
                compact
              />
            </div>
          )}
        </div>
      )}

      {/* Personalized Store Offers for Customer */}
      {activePersonalizedOffers.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Gift className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>
                {tr(
                  'Offres personnalisées pour vous',
                  'Personalized offers for you',
                  'عروض مخصصة لك'
                )}{' '}
                ({activePersonalizedOffers.length})
              </span>
            </h3>
          </div>

          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:overflow-visible">
            {activePersonalizedOffers.map((offer) => {
              const safeImg = sanitizeImageUrl(offer.listingImageUrl, { allowDataImage: true });
              const isBusy = offerBusyId === offer.id;
              return (
                <article
                  key={offer.id}
                  className="min-w-[275px] max-w-[310px] sm:min-w-0 sm:max-w-none glass-card border border-amber-500/45 rounded-2xl p-3.5 flex flex-col justify-between gap-3 shrink-0"
                >
                  <div className="flex gap-3 items-start">
                    {safeImg ? (
                      <img
                        src={safeImg}
                        alt={offer.listingTitle}
                        referrerPolicy="no-referrer"
                        className="w-14 h-14 rounded-xl object-cover border border-amber-500/30 bg-slate-900 shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
                        <Tag className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1 text-[10px] font-bold">
                        <span className="text-amber-700 dark:text-amber-400 truncate">
                          {offer.storeName}
                        </span>
                        <span className="text-emerald-700 dark:text-emerald-400 font-mono shrink-0 tabular-nums">
                          -{offer.discountPercent}%
                        </span>
                      </div>
                      <h4 className="font-bold text-xs text-slate-900 dark:text-white truncate mt-0.5">
                        {offer.listingTitle}
                      </h4>
                      <div className="flex items-baseline gap-2 mt-1 tabular-nums">
                        <strong className="font-mono text-sm font-black text-amber-700 dark:text-amber-400">
                          {offer.offerPrice.toLocaleString(locale)} F
                        </strong>
                        <span className="font-mono text-[11px] text-slate-400 line-through">
                          {offer.originalPrice.toLocaleString(locale)} F
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2 leading-snug">
                    « {offer.message} »
                  </p>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-stone-200/70 dark:border-white/10">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                      {tr('Expire :', 'Expires:', 'تنتهي:')} {offer.expiresAtLabel}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {onDeclineStoreOffer && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={async () => {
                            setOfferBusyId(offer.id);
                            try {
                              await onDeclineStoreOffer(offer);
                            } finally {
                              setOfferBusyId(null);
                            }
                          }}
                          className="min-h-[36px] px-2.5 py-1.5 rounded-xl glass-surface text-[11px] font-semibold text-slate-600 dark:text-slate-300 disabled:opacity-40"
                        >
                          {tr('Décliner', 'Decline', 'رفض')}
                        </button>
                      )}
                      {onUseStoreOffer && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onUseStoreOffer(offer)}
                          className="min-h-[36px] px-3 py-1.5 rounded-xl copper-gradient text-slate-950 font-black text-[11px] flex items-center gap-1 active:scale-95 transition"
                        >
                          <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                          <span>{tr('Profiter', 'Claim offer', 'استفد من العرض')}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* BOUTIQUE ACHAT MODE */}
      {mode === 'shop' && (
        <div className="space-y-4">
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {STORE_CATEGORY_IDS.map((catId) => (
              <button
                key={catId}
                type="button"
                onClick={() => setSelectedCategory(catId)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                  selectedCategory === catId
                    ? 'copper-gradient text-slate-950 font-bold shadow-sm'
                    : 'glass-card border border-stone-200/85 dark:border-white/12 text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {t.equipement.categories[catId]}
              </button>
            ))}
          </div>

          {filteredProducts.length === 0 ? (
            <div className="glass-card border border-stone-200/85 dark:border-white/12 rounded-3xl p-8 text-center text-sm text-slate-700 dark:text-slate-300">
              {t.equipement.emptyProducts}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredProducts.map((product) => {
                const modeChoice = productFulfillment[product.id] || 'PICKUP';
                const effectiveStock =
                  typeof liveStockMap?.[product.id] === 'number'
                    ? liveStockMap[product.id]
                    : product.stock;
                const safeProductImg = sanitizeImageUrl(product.image, { allowDataImage: true });
                const productImgBroken = brokenProductImgs[product.id];
                const isFirestoreProduct = Boolean(product.storeOwnerId);
                const isProductLiked = isFirestoreProduct
                  ? myLikedListingIds.includes(product.id)
                  : Boolean(localLikesById[product.id]);
                const productLikesCount =
                  (product.likesCount || 0) + (!isFirestoreProduct && localLikesById[product.id] ? 1 : 0);
                const brandLogo = resolveBrandOrPartnerLogo({
                  storeId: product.storeId,
                  storeOwnerId: product.storeOwnerId,
                  brandOrPartnerName: product.brand,
                  partnerStores,
                });

                return (
                  <article
                    key={product.id}
                    className="group glass-card border border-stone-200/85 dark:border-white/12 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-amber-500/45 hover:-translate-y-0.5 transition duration-200"
                  >
                    <div>
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-stone-100 dark:bg-slate-900 border-b border-stone-200/75 dark:border-white/10">
                        {!productImgBroken && safeProductImg ? (
                          <img
                            src={safeProductImg}
                            alt={product.name}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setBrokenProductImgs((prev) => ({ ...prev, [product.id]: true }))
                            }
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div
                            className={`w-full h-full bg-gradient-to-br ${product.gradientTheme} flex flex-col items-center justify-center p-4`}
                          >
                            {renderStudioIcon(product.iconName)}
                            {product.isOfficialMerch && (
                              <span className="mt-2 text-[10px] font-bold tracking-wide text-amber-200">
                                {t.equipement.officialBadge}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="p-4 space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <button
                            type="button"
                            onClick={() => {
                              if (brandLogo.matchedStore) {
                                setSelectedStoreId(brandLogo.matchedStore.id);
                              }
                            }}
                            className="flex items-center gap-1.5 min-w-0 text-start group/brand"
                            title={brandLogo.matchedStore?.storeName || product.brand}
                          >
                            <ShopLogoAvatar
                              logoUrl={brandLogo.logoUrl}
                              name={brandLogo.matchedStore?.storeName || product.brand}
                              sizeClass="w-5 h-5"
                              roundedClass="rounded-md"
                              textClass="text-[9px]"
                            />
                            <span className="font-bold text-amber-700 dark:text-amber-400 truncate group-hover/brand:underline">
                              {product.brand}
                            </span>
                          </button>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={likingBusyId === product.id}
                              onClick={() =>
                                void handleToggleLikeItem({
                                  id: product.id,
                                  title: product.name,
                                  kind: 'product',
                                  price: product.price,
                                  image: product.image,
                                  storeId: product.storeId,
                                  storeName: product.brand,
                                  storeOwnerId: product.storeOwnerId,
                                })
                              }
                              aria-label={tr('Aimer ce produit', 'Like this product', 'الإعجاب بهذا المنتج')}
                              className={`min-h-[28px] px-2 py-0.5 rounded-lg border flex items-center gap-1 font-mono text-[11px] font-bold tabular-nums transition active:scale-95 ${
                                isProductLiked
                                  ? 'bg-rose-500/15 border-rose-500/45 text-rose-600 dark:text-rose-400'
                                  : 'glass-surface border-stone-200/80 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-rose-400/50'
                              }`}
                            >
                              <Heart className={`w-3 h-3 ${isProductLiked ? 'fill-current' : ''}`} />
                              <span>{productLikesCount}</span>
                            </button>
                            <span className="flex items-center gap-0.5 font-mono font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                              <Star className="w-3 h-3 text-amber-500 fill-current" />
                              {product.rating.toFixed(1)}
                            </span>
                          </div>
                        </div>

                        <div>
                          <h3 className="font-bold text-[15px] text-slate-900 dark:text-white leading-snug">
                            {product.name}
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 mt-1">
                            {product.description}
                          </p>
                        </div>

                        <div className="flex items-baseline justify-between gap-2 pt-1">
                          <div className="tabular-nums">
                            <span className="text-base font-black text-amber-700 dark:text-amber-400 font-mono">
                              {product.price.toLocaleString(locale)} F
                            </span>
                            {product.originalPrice && (
                              <span className="text-[11px] text-slate-400 line-through ms-1.5 font-mono">
                                {product.originalPrice.toLocaleString(locale)} F
                              </span>
                            )}
                          </div>
                          <span
                            className={`text-[11px] font-semibold font-mono tabular-nums ${
                              effectiveStock <= 0
                                ? 'text-red-600 dark:text-red-400'
                                : 'text-emerald-700 dark:text-emerald-400'
                            }`}
                          >
                            {effectiveStock <= 0 ? t.equipement.outOfStock : `${t.equipement.stockLabel} ${effectiveStock}`}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="px-4 pb-4 pt-3 border-t border-stone-200/80 dark:border-white/10 space-y-3">
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2 leading-snug">
                        {product.specs.slice(0, 3).join(' · ')}
                      </p>

                      <div className="flex items-center gap-2">
                        <div className="flex rounded-xl border border-stone-200 dark:border-white/10 overflow-hidden text-[11px] shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setProductFulfillment((prev) => ({ ...prev, [product.id]: 'PICKUP' }))
                            }
                            className={`min-h-[40px] px-2.5 py-2 font-bold flex items-center gap-1 transition whitespace-nowrap ${
                              modeChoice === 'PICKUP'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-stone-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            <Store className="w-3.5 h-3.5 shrink-0" />
                            <span>{t.equipement.pickup}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setProductFulfillment((prev) => ({
                                ...prev,
                                [product.id]: 'DELIVERY',
                              }))
                            }
                            className={`min-h-[40px] px-2.5 py-2 font-bold flex items-center gap-1 transition whitespace-nowrap ${
                              modeChoice === 'DELIVERY'
                                ? 'bg-amber-600 text-slate-950'
                                : 'bg-stone-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            <Truck className="w-3.5 h-3.5 shrink-0" />
                            <span>{t.equipement.delivery}</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          disabled={effectiveStock <= 0}
                          onClick={() => {
                            addProductToCart({ ...product, stock: effectiveStock }, 1, modeChoice);
                            if (product.storeOwnerId && onVisitStore) {
                              const matchedStore = partnerStores.find(
                                (st) => st.id === product.storeId || st.ownerUserId === product.storeOwnerId
                              );
                              if (matchedStore) onVisitStore(matchedStore, 'PRODUCT', product.name);
                            }
                            triggerAddedToast(`"${product.name}" ${t.equipement.addedProductToast}`);
                          }}
                          className="flex-1 min-h-[40px] py-2 px-3 copper-gradient text-slate-950 font-black rounded-xl text-xs flex items-center justify-center gap-1.5 active:scale-95 transition disabled:opacity-40 whitespace-nowrap"
                        >
                          <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                          <span>{effectiveStock <= 0 ? t.equipement.outOfStockShort : t.equipement.addToCart}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* LOCATION MATÉRIEL MODE */}
      {mode === 'rental' && (
        <div className="space-y-4">
          <div className="glass-card border border-emerald-500/40 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>{t.equipement.cautionBannerTitle}</span>
              </div>
              <p className="text-[11px] text-emerald-800/85 dark:text-emerald-300/85 mt-0.5">
                {t.equipement.cautionBannerDesc}
              </p>
            </div>
            {onOpenRentalChecklistModal && (
              <button
                type="button"
                onClick={onOpenRentalChecklistModal}
                className="min-h-[40px] px-3 py-1.5 glass-surface border border-emerald-500/45 text-emerald-800 dark:text-emerald-300 font-bold text-xs rounded-xl flex items-center gap-1.5 shrink-0 whitespace-nowrap"
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>{t.equipement.checklistBtn}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredRentals.map((item) => {
              const days = rentalDaysById[item.id] || 2;
              const startDate = rentalStartById[item.id] || '2026-11-22';
              const totalRental = item.pricePerDay * days;
              const imgBroken = brokenRentalImgs[item.id];
              const safeImg = sanitizeImageUrl(item.image, { allowDataImage: true });
              const effectiveAvail =
                typeof liveStockMap?.[item.id] === 'number'
                  ? liveStockMap[item.id]
                  : item.availableQuantity;
              const isFirestoreRental = Boolean(item.storeOwnerId);
              const isRentalLiked = isFirestoreRental
                ? myLikedListingIds.includes(item.id)
                : Boolean(localLikesById[item.id]);
              const rentalLikesCount =
                (item.likesCount || 0) + (!isFirestoreRental && localLikesById[item.id] ? 1 : 0);
              const partnerLogo = resolveBrandOrPartnerLogo({
                storeId: item.storeId,
                storeOwnerId: item.storeOwnerId,
                brandOrPartnerName: item.partnerName,
                partnerStores,
              });

              return (
                <article
                  key={item.id}
                  className="group glass-card border border-stone-200/85 dark:border-white/12 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-amber-500/45 hover:-translate-y-0.5 transition duration-200"
                >
                  <div>
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-stone-100 dark:bg-slate-900 border-b border-stone-200/75 dark:border-white/10 flex items-center justify-center">
                      {!imgBroken && safeImg ? (
                        <img
                          src={safeImg}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenRentalImgs((prev) => ({ ...prev, [item.id]: true }))
                          }
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <Tent className="w-10 h-10 text-amber-400" />
                      )}
                    </div>

                    <div className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (partnerLogo.matchedStore) {
                              setSelectedStoreId(partnerLogo.matchedStore.id);
                            }
                          }}
                          className="flex items-center gap-1.5 min-w-0 text-start group/partner"
                          title={partnerLogo.matchedStore?.storeName || item.partnerName}
                        >
                          <ShopLogoAvatar
                            logoUrl={partnerLogo.logoUrl}
                            name={partnerLogo.matchedStore?.storeName || item.partnerName}
                            sizeClass="w-5 h-5"
                            roundedClass="rounded-md"
                            textClass="text-[9px]"
                          />
                          <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 truncate group-hover/partner:underline">
                            {item.partnerName}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={likingBusyId === item.id}
                          onClick={() =>
                            void handleToggleLikeItem({
                              id: item.id,
                              title: item.name,
                              kind: 'rental',
                              price: item.pricePerDay,
                              image: item.image,
                              storeId: item.storeId,
                              storeName: item.partnerName,
                              storeOwnerId: item.storeOwnerId,
                            })
                          }
                          aria-label={tr('Aimer ce matériel', 'Like this gear', 'الإعجاب بهذه المعدات')}
                          className={`min-h-[28px] px-2 py-0.5 rounded-lg border flex items-center gap-1 font-mono text-[11px] font-bold tabular-nums shrink-0 transition active:scale-95 ${
                            isRentalLiked
                              ? 'bg-rose-500/15 border-rose-500/45 text-rose-600 dark:text-rose-400'
                              : 'glass-surface border-stone-200/80 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-rose-400/50'
                          }`}
                        >
                          <Heart className={`w-3 h-3 ${isRentalLiked ? 'fill-current' : ''}`} />
                          <span>{rentalLikesCount}</span>
                        </button>
                      </div>

                      <div>
                        <h3 className="font-bold text-[15px] text-slate-900 dark:text-white leading-snug">
                          {item.name}
                        </h3>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate mt-0.5">
                          {item.model}
                        </p>
                      </div>

                      <div className="flex items-baseline justify-between pt-1 tabular-nums">
                        <div>
                          <strong className="text-sm font-black text-amber-700 dark:text-amber-400 font-mono">
                            {item.pricePerDay.toLocaleString(locale)} F
                          </strong>
                          <span className="text-[11px] text-slate-500"> {t.equipement.perDay}</span>
                        </div>
                        <span
                          className={`text-[11px] font-mono font-semibold ${
                            effectiveAvail <= 0
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {effectiveAvail <= 0 ? t.equipement.full : `${effectiveAvail}/${item.totalQuantity} ${t.equipement.availableSuffix}`}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="px-4 pb-4 pt-3 border-t border-stone-200/80 dark:border-white/10 space-y-3">
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div>
                        <label className="text-[11px] text-slate-600 dark:text-slate-400 flex items-center gap-1 mb-1">
                          <Calendar className="w-3 h-3 text-amber-600" />
                          <span>{t.equipement.pickupLabel}</span>
                        </label>
                        <input
                          type="date"
                          value={startDate}
                          onChange={(e) =>
                            setRentalStartById((prev) => ({
                              ...prev,
                              [item.id]: e.target.value,
                            }))
                          }
                          className="w-full min-h-[40px] glass-surface border border-white/55 dark:border-white/12 rounded-xl px-2.5 py-1.5 text-[11px] font-mono text-slate-900 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] text-slate-600 dark:text-slate-400 block mb-1">
                          {t.equipement.durationLabel}
                        </label>
                        <div className="min-h-[40px] flex items-center justify-between glass-surface border border-white/55 dark:border-white/12 rounded-xl px-2 py-1">
                          <button
                            type="button"
                            onClick={() =>
                              setRentalDaysById((prev) => ({
                                ...prev,
                                [item.id]: Math.max(1, days - 1),
                              }))
                            }
                            aria-label="-"
                            className="w-7 h-7 rounded-lg glass-surface flex items-center justify-center text-slate-800 dark:text-slate-100"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-mono font-bold text-xs tabular-nums text-slate-900 dark:text-white">
                            {days} {t.equipement.daysUnit}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setRentalDaysById((prev) => ({
                                ...prev,
                                [item.id]: Math.min(14, days + 1),
                              }))
                            }
                            aria-label="+"
                            className="w-7 h-7 rounded-lg glass-surface flex items-center justify-center text-slate-800 dark:text-slate-100"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
                      <span>
                        {t.equipement.depositLabel}{' '}
                        <strong className="font-mono text-slate-900 dark:text-slate-200">
                          {item.depositAmount.toLocaleString(locale)} F
                        </strong>
                      </span>
                      <span className="truncate max-w-[140px]">
                        {item.pickupLocation.split('(')[0].trim()}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={effectiveAvail <= 0}
                      onClick={() => {
                        addRentalToCart({ ...item, availableQuantity: effectiveAvail }, {
                          days,
                          quantity: 1,
                          startDate,
                          fulfillmentMode: 'PICKUP',
                        });
                        if (item.storeOwnerId && onVisitStore) {
                          const matchedStore = partnerStores.find(
                            (st) => st.id === item.storeId || st.ownerUserId === item.storeOwnerId
                          );
                          if (matchedStore) onVisitStore(matchedStore, 'RENTAL', item.name);
                        }
                        triggerAddedToast(`"${item.name}" (${days}${t.equipement.daysUnit}) ${t.equipement.addedRentalToast}`);
                      }}
                      className="w-full min-h-[44px] py-2 copper-gradient text-slate-950 font-black rounded-xl text-xs flex items-center justify-center gap-1.5 active:scale-95 transition tabular-nums whitespace-nowrap disabled:opacity-40"
                    >
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {effectiveAvail <= 0
                          ? t.equipement.unavailable
                          : `${t.equipement.rentLabel} · ${totalRental.toLocaleString(locale)} F (${days} ${t.equipement.daysUnit})`}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setOpenRentalReviewsId(openRentalReviewsId === item.id ? null : item.id)
                      }
                      className="w-full min-h-[36px] px-3 py-1.5 rounded-xl glass-surface border border-stone-200/80 dark:border-white/10 text-[11px] font-bold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5"
                    >
                      <Star className="w-3.5 h-3.5 text-amber-500" />
                      <span>
                        {tr('Avis location', 'Rental reviews', 'تقييمات المعدات')} (
                        {storeReviews.filter((r) => r.targetId === item.id && r.targetKind === 'RENTAL').length})
                      </span>
                    </button>

                    {openRentalReviewsId === item.id && (
                      <StoreReviewsPanel
                        targetId={item.id}
                        targetKind="RENTAL"
                        targetName={item.name}
                        reviews={storeReviews}
                        authUser={authUser}
                        onSignInGoogle={onSignInGoogle}
                        onAddStoreReview={onAddStoreReview}
                        onDeleteStoreReview={onDeleteStoreReview}
                        compact
                      />
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
