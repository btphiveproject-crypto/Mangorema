import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  Gift,
  Heart,
  LogIn,
  MapPin,
  Package,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Store,
  Tag,
  Tent,
  Trash2,
  Truck,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import {
  BusinessSettlementSettings,
  FulfillmentStatus,
  ListingLike,
  MarketplaceOrder,
  PublicExplorerProfile,
  RentalConditionInspection,
  RentalItem,
  StoreCategory,
  StoreOffer,
  StoreProductCategory,
  StoreProfile,
  StoreTabType,
  StoreVisit,
  VendorListing,
  VendorListingKind,
  VendorOrderFulfillment,
} from '../../types';
import { STORE_CATEGORIES_META } from '../../data/partnerSpecialties';
import { PRESET_SHOP_LOGOS, normalizeShopLogoUrl } from '../../data/partnerShops';
import { sanitizeImageUrl } from '../../utils/urlSecurity';
import { MediaCaptureBox } from '../MediaCaptureBox';
import {
  RentalInspectionPanel,
  ResolveRentalDepositInput,
  SaveRentalInspectionPhotoInput,
} from '../RentalInspectionPanel';
import { useLanguage } from '../../contexts/LanguageContext';
import { getLocalizedStoreCategoryMeta } from '../../i18n/catalogTranslations';

interface StoreWorkspaceProps {
  activeTab: StoreTabType;
  onChangeTab: (tab: StoreTabType) => void;
  onSwitchToEquipement: () => void;
  authUser: {
    uid: string;
    email: string | null;
    displayName: string | null;
  } | null;
  onSignInGoogle: () => void;
  storeProfile: StoreProfile | null;
  settlementSettings: BusinessSettlementSettings | null;
  myListings: VendorListing[];
  orders: MarketplaceOrder[];
  onSaveStoreProfile: (store: Omit<StoreProfile, 'ownerUserId' | 'createdAtMs'>) => Promise<void>;
  onSaveSettlementSettings: (settings: Omit<BusinessSettlementSettings, 'userId'>) => Promise<void>;
  onCreateListing: (payload: {
    listingKind: VendorListingKind;
    ownerRole: 'store';
    productCategory?: StoreProductCategory;
    rentalCategory?: RentalItem['category'];
    storeId?: string;
    storeName?: string;
    deliveryAvailable?: boolean;
    title: string;
    category: string;
    location: string;
    price: number;
    depositAmount?: number;
    stockOrCapacity: number;
    description: string;
    specs?: string[];
    imageUrl?: string;
    photoBlob?: Blob | null;
    onPhotoProgress?: (pct: number) => void;
  }) => Promise<void>;
  onUpdateListing: (
    listing: VendorListing,
    options?: {
      photoBlob?: Blob | null;
      onPhotoProgress?: (pct: number) => void;
      stockOrStatusOnly?: boolean;
    }
  ) => Promise<void>;
  onDeleteListing: (listingId: string, imageStoragePath?: string) => Promise<void>;
  onUpdateOrderFulfillment: (order: MarketplaceOrder, nextStatus: FulfillmentStatus) => Promise<void>;
  onRefundOrder: (order: MarketplaceOrder, reason: string) => Promise<void>;
  vendorOrders?: VendorOrderFulfillment[];
  onUpdateVendorOrderStatus?: (orderId: string, nextStatus: FulfillmentStatus) => Promise<void>;
  pendingModerationCount?: number;
  onOpenModerationModal?: () => void;
  storeVisits?: StoreVisit[];
  listingLikes?: ListingLike[];
  storeOffers?: StoreOffer[];
  publicProfiles?: PublicExplorerProfile[];
  onCreateStoreOffer?: (payload: {
    recipientUserId: string;
    recipientName: string;
    recipientAvatar?: string;
    listing: VendorListing;
    discountPercent: number;
    offerPrice: number;
    validDays: number;
    message: string;
    storeProfile?: StoreProfile | null;
  }) => Promise<void>;
  onCancelStoreOffer?: (offerId: string) => Promise<void>;
  rentalInspections?: RentalConditionInspection[];
  onSaveRentalInspectionPhoto?: (input: SaveRentalInspectionPhotoInput) => Promise<void>;
  onResolveRentalDeposit?: (input: ResolveRentalDepositInput) => Promise<void>;
}

export const StoreWorkspace: React.FC<StoreWorkspaceProps> = ({
  activeTab,
  onChangeTab,
  onSwitchToEquipement,
  authUser,
  onSignInGoogle,
  storeProfile,
  settlementSettings,
  myListings,
  orders,
  onSaveStoreProfile,
  onSaveSettlementSettings,
  onCreateListing,
  onUpdateListing,
  onDeleteListing,
  onUpdateOrderFulfillment,
  onRefundOrder,
  vendorOrders = [],
  onUpdateVendorOrderStatus,
  pendingModerationCount = 0,
  onOpenModerationModal,
  storeVisits = [],
  listingLikes = [],
  storeOffers = [],
  publicProfiles = [],
  onCreateStoreOffer,
  onCancelStoreOffer,
  rentalInspections = [],
  onSaveRentalInspectionPhoto,
  onResolveRentalDeposit,
}) => {
  const { lang, locale, tr } = useLanguage();
  const isAdmin = authUser?.email === 'stephaneakagah@gmail.com';
  const [dashboardSubTab, setDashboardSubTab] = useState<'overview' | 'likes' | 'offers'>('overview');

  const productCategories = useMemo(
    () => [
      { id: 'randonnee' as StoreProductCategory, label: tr('Randonnée', 'Hiking', 'المشي') },
      { id: 'camping' as StoreProductCategory, label: tr('Camping', 'Camping', 'التخييم') },
      {
        id: 'chaussures_vetements' as StoreProductCategory,
        label: tr('Tenues & Chaussures', 'Apparel & Footwear', 'الملابس والأحذية'),
      },
      {
        id: 'optique_photo' as StoreProductCategory,
        label: tr('Optique & Photo', 'Optics & Photo', 'البصريات والتصوير'),
      },
      {
        id: 'eclairage_gadgets' as StoreProductCategory,
        label: tr('Éclairage & Tech', 'Lighting & Tech', 'الإضاءة والتقنية'),
      },
      {
        id: 'lifestyle_mangorema' as StoreProductCategory,
        label: tr('Lifestyle & Goodies', 'Lifestyle & Goodies', 'أسلوب الحياة والهدايا'),
      },
    ],
    [tr]
  );

  const rentalCategories = useMemo(
    () => [
      { id: 'tente' as RentalItem['category'], label: tr('Tente étanche', 'Waterproof Tent', 'خيمة مقاومة للماء') },
      { id: 'sac_a_dos' as RentalItem['category'], label: tr('Sac à dos trek', 'Trekking Backpack', 'حقيبة ظهر للرحلات') },
      { id: 'vtt' as RentalItem['category'], label: tr('VTT Expédition', 'Expedition MTB', 'دراجة جبلية') },
      { id: 'balise_gps' as RentalItem['category'], label: tr('Balise GPS / Sat', 'GPS / Sat Beacon', 'جهاز GPS / فضائي') },
      { id: 'bivouac' as RentalItem['category'], label: tr('Kit Bivouac complet', 'Full Bivouac Kit', 'عدة تخييم كاملة') },
    ],
    [tr]
  );

  const fulfillmentFlow = useMemo(
    () => [
      { status: 'CONFIRMED' as FulfillmentStatus, label: tr('Confirmée', 'Confirmed', 'مؤكد') },
      { status: 'PREPARING' as FulfillmentStatus, label: tr('En préparation', 'Preparing', 'قيد التحضير') },
      { status: 'READY_PICKUP' as FulfillmentStatus, label: tr('Prête retrait', 'Ready for pickup', 'جاهز للاستلام') },
      { status: 'IN_DELIVERY' as FulfillmentStatus, label: tr('En livraison', 'Out for delivery', 'قيد التوصيل') },
      { status: 'COMPLETED' as FulfillmentStatus, label: tr('Remise / Clôturée', 'Delivered / Closed', 'تم التسليم / مغلق') },
    ],
    [tr]
  );

  const formatPaymentStatus = (status: string) => {
    if (status === 'PAID_ESCROW') return tr('Payée (séquestre)', 'Paid (escrow)', 'مدفوع (ضمان)');
    if (status === 'PAID') return tr('Payée', 'Paid', 'مدفوع');
    if (status === 'REFUNDED') return tr('Remboursée', 'Refunded', 'مسترد');
    if (status === 'PENDING') return tr('En attente', 'Pending', 'قيد الانتظار');
    return status;
  };

  // Store Profile State
  const [storeName, setStoreName] = useState(
    storeProfile?.storeName ||
      (authUser?.displayName
        ? tr(`Boutique ${authUser.displayName}`, `${authUser.displayName} Store`, `متجر ${authUser.displayName}`)
        : 'Libreville Outdoor Shop')
  );
  const [storeType, setStoreType] = useState<StoreCategory>(
    storeProfile?.storeType || 'outdoor_shop'
  );
  const [cityZone, setCityZone] = useState(storeProfile?.cityZone || 'Libreville · Charbonnages');
  const [pickupAddress, setPickupAddress] = useState(
    storeProfile?.pickupAddress || 'Carrefour Charbonnages, Immeuble Kévazingo RDC'
  );
  const [openingHours, setOpeningHours] = useState(
    storeProfile?.openingHours || tr('Lun–Sam 08h30–18h30 · Dim 09h–13h', 'Mon–Sat 08:30–18:30 · Sun 09:00–13:00', 'الإثنين–السبت 08:30–18:30 · الأحد 09:00–13:00')
  );
  const [deliveryAvailable, setDeliveryAvailable] = useState(
    storeProfile?.deliveryAvailable ?? true
  );
  const [deliveryFee, setDeliveryFee] = useState(String(storeProfile?.deliveryFee ?? 3000));
  const [deliveryZones, setDeliveryZones] = useState(
    storeProfile?.deliveryZones || 'Grand Libreville, Akanda, Owendo'
  );
  const [storeDescription, setStoreDescription] = useState(
    storeProfile?.description ||
      tr(
        'Magasin spécialisé en équipements de randonnée tropicale, bivouac étanche et optique nature au Gabon.',
        'Store specialized in tropical hiking gear, waterproof bivouac equipment, and nature optics in Gabon.',
        'متجر متخصص في معدات المشي الاستوائي والتخييم المقاوم للماء وبصريات الطبيعة في الغابون.'
      )
  );
  const [logoUrl, setLogoUrl] = useState(storeProfile?.logoUrl || '');
  const [storeStatus, setStoreStatus] = useState<'ACTIVE' | 'PAUSED'>(
    storeProfile?.status || 'ACTIVE'
  );

  // Private Settlement Form State
  const [payoutOperator, setPayoutOperator] = useState<'AIRTEL' | 'MOOV' | 'GHETTOPAY' | 'BANK'>(
    settlementSettings?.payoutOperator || 'AIRTEL'
  );
  const [payoutPhone, setPayoutPhone] = useState(settlementSettings?.payoutAccountPhone || '');
  const [regNumber, setRegNumber] = useState(settlementSettings?.businessRegNumber || '');
  const [emergencyContact, setEmergencyContact] = useState(settlementSettings?.emergencyContact || '');
  const [autoAccept, setAutoAccept] = useState(settlementSettings?.autoAcceptBookings ?? true);

  // New / Edit Product Form State
  const [editingProduct, setEditingProduct] = useState<VendorListing | null>(null);
  const [prodTitle, setProdTitle] = useState('');
  const [prodCategory, setProdCategory] = useState<StoreProductCategory>('randonnee');
  const [prodPrice, setProdPrice] = useState('28000');
  const [prodStock, setProdStock] = useState('12');
  const [prodSpecsInput, setProdSpecsInput] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodPhotoBlob, setProdPhotoBlob] = useState<Blob | null>(null);
  const [prodExistingImageUrl, setProdExistingImageUrl] = useState('');
  const [prodUploadProgress, setProdUploadProgress] = useState<number | null>(null);

  // New / Edit Rental Form State
  const [editingRental, setEditingRental] = useState<VendorListing | null>(null);
  const [rentTitle, setRentTitle] = useState('');
  const [rentCategory, setRentCategory] = useState<RentalItem['category']>('tente');
  const [rentPricePerDay, setRentPricePerDay] = useState('6500');
  const [rentDeposit, setRentDeposit] = useState('30000');
  const [rentQty, setRentQty] = useState('5');
  const [rentSpecsInput, setRentSpecsInput] = useState('');
  const [rentDesc, setRentDesc] = useState('');
  const [rentPhotoBlob, setRentPhotoBlob] = useState<Blob | null>(null);
  const [rentExistingImageUrl, setRentExistingImageUrl] = useState('');
  const [rentUploadProgress, setRentUploadProgress] = useState<number | null>(null);

  const [refundOrderId, setRefundOrderId] = useState<string | null>(null);
  const [refundReasonInput, setRefundReasonInput] = useState(
    tr('Rupture de stock / Annulation magasin', 'Out of stock / Store cancellation', 'نفاد المخزون / إلغاء المتجر')
  );
  const [isSavingStore, setIsSavingStore] = useState(false);
  const [isPublishingItem, setIsPublishingItem] = useState(false);
  const [logoBroken, setLogoBroken] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Personalized Customer Offer Composer State
  const [offerRecipientUid, setOfferRecipientUid] = useState('');
  const [offerListingId, setOfferListingId] = useState('');
  const [offerDiscountPercent, setOfferDiscountPercent] = useState(15);
  const [offerValidDays, setOfferValidDays] = useState(7);
  const [offerMessage, setOfferMessage] = useState(
    tr(
      'Offre privilège sur votre article favori : profitez de cette remise personnalisée !',
      'Special offer on your favorite item: enjoy this personalized discount!',
      'عرض خاص على منتجك المفضل: استمتع بهذا الخصم الشخصي!'
    )
  );
  const [isSendingOffer, setIsSendingOffer] = useState(false);

  useEffect(() => {
    if (!storeProfile) return;
    setStoreName(storeProfile.storeName);
    setStoreType(storeProfile.storeType);
    setCityZone(storeProfile.cityZone);
    setPickupAddress(storeProfile.pickupAddress);
    setOpeningHours(storeProfile.openingHours);
    setDeliveryAvailable(storeProfile.deliveryAvailable);
    setDeliveryFee(String(storeProfile.deliveryFee));
    setDeliveryZones(storeProfile.deliveryZones || '');
    setStoreDescription(storeProfile.description);
    setLogoUrl(storeProfile.logoUrl || '');
    setStoreStatus(storeProfile.status);
    setLogoBroken(false);
  }, [storeProfile]);

  useEffect(() => {
    if (!settlementSettings) return;
    setPayoutOperator(settlementSettings.payoutOperator);
    setPayoutPhone(settlementSettings.payoutAccountPhone);
    setRegNumber(settlementSettings.businessRegNumber || '');
    setEmergencyContact(settlementSettings.emergencyContact || '');
    setAutoAccept(settlementSettings.autoAcceptBookings);
  }, [settlementSettings]);

  const ownStoreListings = useMemo(() => {
    if (!authUser) return myListings;
    return myListings.filter((l) => l.ownerUserId === authUser.uid);
  }, [myListings, authUser]);

  const storeProducts = useMemo(
    () => ownStoreListings.filter((l) => l.listingKind === 'product'),
    [ownStoreListings]
  );

  const storeRentals = useMemo(
    () => ownStoreListings.filter((l) => l.listingKind === 'rental'),
    [ownStoreListings]
  );

  const lowStockItems = useMemo(
    () => [...storeProducts, ...storeRentals].filter((l) => l.stockOrCapacity <= 2),
    [storeProducts, storeRentals]
  );

  const approvedOfferableListings = useMemo(
    () =>
      [...storeProducts, ...storeRentals].filter(
        (l) => l.status === 'ACTIVE' && (l.moderationStatus === 'APPROVED' || isAdmin)
      ),
    [storeProducts, storeRentals, isAdmin]
  );

  const visitStats = useMemo(() => {
    const todayKey = new Date().toISOString().slice(0, 10);
    const totalVisits = storeVisits.reduce((sum, v) => sum + (v.visitCount || 1), 0);
    const uniqueVisitors = new Set(storeVisits.map((v) => v.visitorUid)).size;
    const todayVisits = storeVisits
      .filter((v) => v.dayKey === todayKey)
      .reduce((sum, v) => sum + (v.visitCount || 1), 0);
    return { totalVisits, uniqueVisitors, todayVisits };
  }, [storeVisits]);

  const likeStats = useMemo(() => {
    const uniqueLikers = new Set(listingLikes.map((l) => l.userId)).size;
    return { totalLikes: listingLikes.length, uniqueLikers };
  }, [listingLikes]);

  const offerTargetClients = useMemo(() => {
    const map = new Map<
      string,
      { uid: string; name: string; avatar?: string; badge: string }
    >();
    for (const like of listingLikes) {
      if (!like.userId || like.userId === authUser?.uid) continue;
      if (!map.has(like.userId)) {
        map.set(like.userId, {
          uid: like.userId,
          name: like.userName,
          avatar: like.userAvatar,
          badge: tr(`A liké ${like.listingTitle}`, `Liked ${like.listingTitle}`, `أعجب بـ ${like.listingTitle}`),
        });
      }
    }
    for (const visit of storeVisits) {
      if (!visit.visitorUid || visit.visitorUid === authUser?.uid) continue;
      if (!map.has(visit.visitorUid)) {
        map.set(visit.visitorUid, {
          uid: visit.visitorUid,
          name: visit.visitorName,
          avatar: visit.visitorAvatar,
          badge: tr(`Visiteur (${visit.visitCount}x)`, `Visitor (${visit.visitCount}x)`, `زائر (${visit.visitCount}x)`),
        });
      }
    }
    for (const pub of publicProfiles) {
      if (!pub.uid || pub.uid === authUser?.uid || !pub.isDiscoverable) continue;
      if (!map.has(pub.uid)) {
        map.set(pub.uid, {
          uid: pub.uid,
          name: pub.displayName,
          avatar: pub.avatarUrl,
          badge: pub.homeCity || tr('Membre MANGOREMA', 'MANGOREMA Member', 'عضو MANGOREMA'),
        });
      }
    }
    return Array.from(map.values());
  }, [listingLikes, storeVisits, publicProfiles, authUser?.uid, tr]);

  useEffect(() => {
    if (!offerListingId && approvedOfferableListings.length > 0) {
      setOfferListingId(approvedOfferableListings[0].id);
    }
  }, [offerListingId, approvedOfferableListings]);

  useEffect(() => {
    if (!offerRecipientUid && offerTargetClients.length > 0) {
      setOfferRecipientUid(offerTargetClients[0].uid);
    }
  }, [offerRecipientUid, offerTargetClients]);

  const routedStoreOrders = useMemo(
    () =>
      vendorOrders.filter((vo) =>
        vo.items.some((it) => it.kind === 'product' || it.kind === 'rental')
      ),
    [vendorOrders]
  );

  const routedOrderIds = useMemo(
    () => new Set(routedStoreOrders.map((vo) => vo.orderId)),
    [routedStoreOrders]
  );

  const storeOrders = useMemo(() => {
    return orders.filter((o) =>
      o.items.some((item) => item.kind === 'product' || item.kind === 'rental')
    );
  }, [orders]);

  const nonDuplicateStoreOrders = useMemo(
    () => storeOrders.filter((o) => !routedOrderIds.has(o.id)),
    [storeOrders, routedOrderIds]
  );

  const financials = useMemo(() => {
    const activeRouted = routedStoreOrders.filter((vo) => vo.paymentStatus !== 'REFUNDED');
    const activeLocal = nonDuplicateStoreOrders.filter((o) => o.paymentStatus !== 'REFUNDED');

    const routedGross = activeRouted.reduce((s, vo) => s + vo.grossSubtotal, 0);
    const localGross = activeLocal.reduce((s, o) => s + o.itemsSubtotal + o.deliveryFee, 0);
    const grossGMV = routedGross + localGross;

    const depositsHeld =
      activeRouted.reduce((s, vo) => s + vo.depositHeld, 0) +
      activeLocal.reduce((s, o) => s + o.depositTotal, 0);

    const routedCommission = activeRouted.reduce((s, vo) => s + vo.commissionAmount, 0);
    const localCommission = Math.round(localGross * 0.1);
    const commission = routedCommission + localCommission;

    const routedNet = activeRouted.reduce((s, vo) => s + vo.netAmount, 0);
    const localNet = localGross - localCommission;
    const netStore = routedNet + localNet;

    const pendingPrepCount =
      activeRouted.filter((vo) =>
        ['PENDING_VENDOR', 'CONFIRMED', 'PREPARING'].includes(vo.fulfillmentStatus)
      ).length +
      activeLocal.filter((o) =>
        ['PENDING_VENDOR', 'CONFIRMED', 'PREPARING'].includes(o.fulfillmentStatus)
      ).length;

    return {
      grossGMV,
      depositsHeld,
      commission,
      netStore,
      pendingPrepCount,
      totalCount: activeRouted.length + nonDuplicateStoreOrders.length,
    };
  }, [routedStoreOrders, nonDuplicateStoreOrders]);

  const safeLogoUrl = normalizeShopLogoUrl(logoUrl) || (logoUrl ? sanitizeImageUrl(logoUrl) : '');
  const activeStoreTypeMeta = getLocalizedStoreCategoryMeta(
    STORE_CATEGORIES_META.find((c) => c.id === storeType) || STORE_CATEGORIES_META[0],
    lang
  );

  const showNotice = (ok: boolean, msg: string) => {
    setFeedback({ ok, msg });
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleSaveStoreForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (storeName.trim().length < 2 || pickupAddress.trim().length < 3 || storeDescription.trim().length < 5) {
      showNotice(
        false,
        tr(
          'Nom du magasin (>= 2 car.), adresse (>= 3 car.) et description (>= 5 car.) requis.',
          'Store name (>= 2 chars), address (>= 3 chars), and description (>= 5 chars) required.',
          'اسم المتجر (حرفان على الأقل) والعنوان (3 أحرف) والوصف (5 أحرف) مطلوبة.'
        )
      );
      return;
    }

    setIsSavingStore(true);
    try {
      const id = storeProfile?.id || (authUser ? `store_${authUser.uid}` : 'store_preview_local');
      await onSaveStoreProfile({
        id,
        storeName: storeName.trim(),
        storeType,
        cityZone: cityZone.trim() || 'Libreville, Gabon',
        pickupAddress: pickupAddress.trim(),
        openingHours: openingHours.trim() || '08:30–18:30',
        deliveryAvailable,
        deliveryFee: Math.max(0, Number(deliveryFee) || 0),
        deliveryZones: deliveryZones.trim() || undefined,
        description: storeDescription.trim(),
        logoUrl: logoUrl.trim() || undefined,
        status: storeStatus,
        createdAtLabel: storeProfile?.createdAtLabel || tr("Aujourd'hui", 'Today', 'اليوم'),
      });

      await onSaveSettlementSettings({
        id: 'store',
        payoutOperator,
        payoutAccountPhone: payoutPhone.trim(),
        businessRegNumber: regNumber.trim() || undefined,
        emergencyContact: emergencyContact.trim() || undefined,
        autoAcceptBookings: autoAccept,
        updatedAtLabel: tr("Aujourd'hui", 'Today', 'اليوم'),
      });

      showNotice(
        true,
        authUser
          ? tr(
              'Vitrine Magasin publiée et reliée à la Marketplace Équipement !',
              'Storefront published and linked to the Gear Marketplace!',
              'تم نشر واجهة المتجر وربطها بسوق المعدات!'
            )
          : tr(
              'Brouillon Magasin sauvegardé localement. Connectez Google pour publier en direct.',
              'Store draft saved locally. Sign in with Google to publish live.',
              'تم حفظ مسودة المتجر محليًا. سجل الدخول عبر Google للنشر المباشر.'
            )
      );
    } catch (err) {
      showNotice(
        false,
        err instanceof Error
          ? err.message
          : tr('Erreur sauvegarde magasin.', 'Error saving store.', 'خطأ في حفظ المتجر.')
      );
    } finally {
      setIsSavingStore(false);
    }
  };

  const parseSpecsInput = (raw: string): string[] | undefined => {
    const list = raw
      .split(/[,\n;]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
      .slice(0, 8);
    return list.length > 0 ? list : undefined;
  };

  const resetProductForm = () => {
    setEditingProduct(null);
    setProdTitle('');
    setProdCategory('randonnee');
    setProdPrice('28000');
    setProdStock('12');
    setProdSpecsInput('');
    setProdDesc('');
    setProdPhotoBlob(null);
    setProdExistingImageUrl('');
    setProdUploadProgress(null);
  };

  const resetRentalForm = () => {
    setEditingRental(null);
    setRentTitle('');
    setRentCategory('tente');
    setRentPricePerDay('6500');
    setRentDeposit('30000');
    setRentQty('5');
    setRentSpecsInput('');
    setRentDesc('');
    setRentPhotoBlob(null);
    setRentExistingImageUrl('');
    setRentUploadProgress(null);
  };

  const startEditingProduct = (item: VendorListing) => {
    setEditingProduct(item);
    setProdTitle(item.title);
    setProdCategory(item.productCategory || 'randonnee');
    setProdPrice(String(item.price));
    setProdStock(String(item.stockOrCapacity));
    setProdSpecsInput((item.specs || []).join(', '));
    setProdDesc(item.description);
    setProdPhotoBlob(null);
    setProdExistingImageUrl(item.imageUrl || '');
    setProdUploadProgress(null);
  };

  const startEditingRental = (item: VendorListing) => {
    setEditingRental(item);
    setRentTitle(item.title);
    setRentCategory(item.rentalCategory || 'tente');
    setRentPricePerDay(String(item.price));
    setRentDeposit(String(item.depositAmount ?? 20000));
    setRentQty(String(item.stockOrCapacity));
    setRentSpecsInput((item.specs || []).join(', '));
    setRentDesc(item.description);
    setRentPhotoBlob(null);
    setRentExistingImageUrl(item.imageUrl || '');
    setRentUploadProgress(null);
  };

  const handlePublishProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (prodTitle.trim().length < 3 || prodDesc.trim().length < 5) {
      showNotice(
        false,
        tr(
          'Nom du produit (>= 3 car.) et description (>= 5 car.) requis.',
          'Product name (>= 3 chars) and description (>= 5 chars) required.',
          'اسم المنتج (3 أحرف على الأقل) والوصف (5 أحرف) مطلوبان.'
        )
      );
      return;
    }
    const cleanExistingUrl = prodExistingImageUrl.trim()
      ? sanitizeImageUrl(prodExistingImageUrl.trim())
      : '';
    if (!prodPhotoBlob && !cleanExistingUrl) {
      showNotice(
        false,
        tr(
          'Veuillez prendre ou importer une photo réelle du produit avant de soumettre aux modérateurs.',
          'Please capture or upload a real product photo before submitting to moderators.',
          'يرجى التقاط أو رفع صورة حقيقية للمنتج قبل الإرسال للمراجعة.'
        )
      );
      return;
    }

    setIsPublishingItem(true);
    setProdUploadProgress(null);
    try {
      const catLabel =
        productCategories.find((c) => c.id === prodCategory)?.label ||
        tr('Équipement', 'Gear', 'معدات');
      const specs = parseSpecsInput(prodSpecsInput);
      const parsedPrice = Math.max(0, Math.round(Number(prodPrice) || 0));
      const parsedStock = Math.max(0, Math.floor(Number(prodStock) || 0));

      if (editingProduct) {
        await onUpdateListing(
          {
            ...editingProduct,
            ownerRole: 'store',
            productCategory: prodCategory,
            storeId: storeProfile?.id || editingProduct.storeId,
            storeName: storeProfile?.storeName || storeName.trim(),
            deliveryAvailable,
            title: prodTitle.trim(),
            category: catLabel,
            location: `${cityZone.trim()} · ${pickupAddress.trim()}`.slice(0, 120),
            price: parsedPrice,
            stockOrCapacity: parsedStock,
            description: prodDesc.trim(),
            specs,
            imageUrl: cleanExistingUrl || editingProduct.imageUrl,
          },
          {
            photoBlob: prodPhotoBlob,
            onPhotoProgress: (pct) => setProdUploadProgress(pct),
          }
        );
        resetProductForm();
        showNotice(
          true,
          tr(
            'Modifications enregistrées ! Produit renvoyé en file de validation modérateur.',
            'Changes saved! Product resubmitted to moderator review queue.',
            'تم حفظ التعديلات! أعيد إرسال المنتج إلى قائمة مراجعة المشرفين.'
          )
        );
      } else {
        await onCreateListing({
          listingKind: 'product',
          ownerRole: 'store',
          productCategory: prodCategory,
          storeId: storeProfile?.id,
          storeName: storeProfile?.storeName || storeName.trim(),
          deliveryAvailable,
          title: prodTitle.trim(),
          category: catLabel,
          location: `${cityZone.trim()} · ${pickupAddress.trim()}`.slice(0, 120),
          price: parsedPrice,
          stockOrCapacity: parsedStock,
          description: prodDesc.trim(),
          specs,
          imageUrl: cleanExistingUrl || undefined,
          photoBlob: prodPhotoBlob,
          onPhotoProgress: (pct) => setProdUploadProgress(pct),
        });
        resetProductForm();
        showNotice(
          true,
          tr(
            'Produit soumis avec photo réelle ! En attente de validation par un modérateur.',
            'Product submitted with real photo! Awaiting moderator approval.',
            'تم إرسال المنتج مع صورة حقيقية! بانتظار موافقة المشرف.'
          )
        );
      }
    } catch (err) {
      showNotice(
        false,
        err instanceof Error
          ? err.message
          : tr('Erreur publication produit.', 'Error publishing product.', 'خطأ في نشر المنتج.')
      );
    } finally {
      setIsPublishingItem(false);
      setProdUploadProgress(null);
    }
  };

  const handlePublishRental = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rentTitle.trim().length < 3 || rentDesc.trim().length < 5) {
      showNotice(
        false,
        tr(
          'Nom du matériel (>= 3 car.) et description (>= 5 car.) requis.',
          'Equipment name (>= 3 chars) and description (>= 5 chars) required.',
          'اسم المعدات (3 أحرف على الأقل) والوصف (5 أحرف) مطلوبان.'
        )
      );
      return;
    }
    const cleanExistingUrl = rentExistingImageUrl.trim()
      ? sanitizeImageUrl(rentExistingImageUrl.trim())
      : '';
    if (!rentPhotoBlob && !cleanExistingUrl) {
      showNotice(
        false,
        tr(
          'Veuillez ajouter une photo réelle du matériel à louer avant la soumission.',
          'Please add a real photo of the rental equipment before submitting.',
          'يرجى إضافة صورة حقيقية للمعدات المعروضة للتأجير قبل الإرسال.'
        )
      );
      return;
    }

    setIsPublishingItem(true);
    setRentUploadProgress(null);
    try {
      const catLabel =
        rentalCategories.find((c) => c.id === rentCategory)?.label ||
        tr('Location', 'Rental', 'تأجير');
      const specs = parseSpecsInput(rentSpecsInput);
      const parsedPrice = Math.max(0, Math.round(Number(rentPricePerDay) || 0));
      const parsedDeposit = Math.max(0, Math.round(Number(rentDeposit) || 0));
      const parsedQty = Math.max(0, Math.floor(Number(rentQty) || 0));

      if (editingRental) {
        await onUpdateListing(
          {
            ...editingRental,
            ownerRole: 'store',
            rentalCategory: rentCategory,
            storeId: storeProfile?.id || editingRental.storeId,
            storeName: storeProfile?.storeName || storeName.trim(),
            deliveryAvailable,
            title: rentTitle.trim(),
            category: catLabel,
            location: `${cityZone.trim()} · ${pickupAddress.trim()}`.slice(0, 120),
            price: parsedPrice,
            depositAmount: parsedDeposit,
            stockOrCapacity: parsedQty,
            description: rentDesc.trim(),
            specs,
            imageUrl: cleanExistingUrl || editingRental.imageUrl,
          },
          {
            photoBlob: rentPhotoBlob,
            onPhotoProgress: (pct) => setRentUploadProgress(pct),
          }
        );
        resetRentalForm();
        showNotice(
          true,
          tr(
            'Matériel mis à jour ! Soumis à validation modérateur avant réouverture.',
            'Equipment updated! Submitted for moderator review before reopening.',
            'تم تحديث المعدات! بانتظار موافقة المشرف قبل إعادة التفعيل.'
          )
        );
      } else {
        await onCreateListing({
          listingKind: 'rental',
          ownerRole: 'store',
          rentalCategory: rentCategory,
          storeId: storeProfile?.id,
          storeName: storeProfile?.storeName || storeName.trim(),
          deliveryAvailable,
          title: rentTitle.trim(),
          category: catLabel,
          location: `${cityZone.trim()} · ${pickupAddress.trim()}`.slice(0, 120),
          price: parsedPrice,
          depositAmount: parsedDeposit,
          stockOrCapacity: parsedQty,
          description: rentDesc.trim(),
          specs,
          imageUrl: cleanExistingUrl || undefined,
          photoBlob: rentPhotoBlob,
          onPhotoProgress: (pct) => setRentUploadProgress(pct),
        });
        resetRentalForm();
        showNotice(
          true,
          tr(
            'Matériel locatif soumis avec photo réelle ! En attente de validation modérateur.',
            'Rental equipment submitted with real photo! Awaiting moderator approval.',
            'تم إرسال معدات التأجير بصورة حقيقية! بانتظار موافقة المشرف.'
          )
        );
      }
    } catch (err) {
      showNotice(
        false,
        err instanceof Error
          ? err.message
          : tr('Erreur publication location.', 'Error publishing rental.', 'خطأ في نشر التأجير.')
      );
    } finally {
      setIsPublishingItem(false);
      setRentUploadProgress(null);
    }
  };

  const handleConfirmRefund = async (ord: MarketplaceOrder) => {
    try {
      await onRefundOrder(
        ord,
        refundReasonInput.trim() ||
          tr('Remboursement initié par le magasin', 'Refund initiated by store', 'استرداد بدأه المتجر')
      );
      setRefundOrderId(null);
      showNotice(
        true,
        tr(
          `Remboursement traité pour ${ord.refNumber}.`,
          `Refund processed for ${ord.refNumber}.`,
          `تمت معالجة الاسترداد للطلب ${ord.refNumber}.`
        )
      );
    } catch (err) {
      showNotice(
        false,
        err instanceof Error
          ? err.message
          : tr('Erreur lors du remboursement.', 'Error processing refund.', 'خطأ أثناء الاسترداد.')
      );
    }
  };

  const openOfferComposerForClient = (clientUid: string, listingId?: string) => {
    setOfferRecipientUid(clientUid);
    if (listingId) {
      const existsApproved = approvedOfferableListings.some((l) => l.id === listingId);
      if (existsApproved) {
        setOfferListingId(listingId);
      }
    }
    setDashboardSubTab('offers');
  };

  const handleSubmitPersonalizedOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCreateStoreOffer) return;
    const targetClient = offerTargetClients.find((c) => c.uid === offerRecipientUid);
    const targetListing = approvedOfferableListings.find((l) => l.id === offerListingId);
    if (!targetClient) {
      showNotice(
        false,
        tr(
          'Sélectionnez un client destinataire pour cette offre.',
          'Select a recipient customer for this offer.',
          'اختر عميلاً مستلمًا لهذا العرض.'
        )
      );
      return;
    }
    if (!targetListing) {
      showNotice(
        false,
        tr(
          'Sélectionnez un article validé de votre boutique.',
          'Select an approved item from your store.',
          'اختر منتجًا معتمدًا من متجرك.'
        )
      );
      return;
    }
    if (targetListing.price <= 1) {
      showNotice(
        false,
        tr(
          'L’article sélectionné doit avoir un tarif supérieur à 1 FCFA.',
          'Selected item must have a price greater than 1 FCFA.',
          'يجب أن يكون سعر المنتج المختار أكبر من 1 FCFA.'
        )
      );
      return;
    }
    const cleanMsg = offerMessage.trim();
    if (cleanMsg.length < 2) {
      showNotice(
        false,
        tr(
          'Veuillez saisir un message personnalisé.',
          'Please enter a personalized message.',
          'يرجى كتابة رسالة مخصصة.'
        )
      );
      return;
    }

    const clampedDiscount = Math.max(1, Math.min(90, Math.round(offerDiscountPercent)));
    const computedOfferPrice = Math.max(
      0,
      Math.round(targetListing.price * (1 - clampedDiscount / 100))
    );

    setIsSendingOffer(true);
    try {
      await onCreateStoreOffer({
        recipientUserId: targetClient.uid,
        recipientName: targetClient.name,
        recipientAvatar: targetClient.avatar,
        listing: targetListing,
        discountPercent: clampedDiscount,
        offerPrice: computedOfferPrice,
        validDays: Math.max(1, Math.min(30, offerValidDays)),
        message: cleanMsg,
        storeProfile,
      });
      showNotice(
        true,
        tr(
          `Offre personnalisée -${clampedDiscount}% envoyée à ${targetClient.name} !`,
          `Personalized -${clampedDiscount}% offer sent to ${targetClient.name}!`,
          `تم إرسال عرض مخصص -${clampedDiscount}% إلى ${targetClient.name}!`
        )
      );
    } catch (err) {
      showNotice(
        false,
        err instanceof Error
          ? err.message
          : tr('Impossible d’envoyer l’offre.', 'Unable to send offer.', 'تعذر إرسال العرض.')
      );
    } finally {
      setIsSendingOffer(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 pb-24 lg:pb-12 space-y-5">
      {/* Store Banner */}
      <div className="bg-gradient-to-br from-amber-950 via-[#1b1409] to-[#0f0c08] text-white rounded-3xl p-4 border border-amber-500/35 shadow-xl space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/40 overflow-hidden flex items-center justify-center shrink-0 font-serif-display font-bold text-lg text-amber-300">
              {safeLogoUrl && !logoBroken ? (
                <img
                  src={safeLogoUrl}
                  alt={storeName}
                  referrerPolicy="no-referrer"
                  onError={() => setLogoBroken(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Store className="w-6 h-6 text-amber-300" />
              )}
            </div>

            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 block truncate">
                {tr('Version Magasin', 'Store Edition', 'نسخة المتجر')} · {activeStoreTypeMeta.shortLabel}
              </span>
              <h2 className="font-serif-display text-base font-bold text-white truncate mt-0.5">
                {storeProfile?.storeName || storeName}
              </h2>
              <p className="text-[11px] text-amber-100/80 truncate flex items-center gap-1">
                <MapPin className="w-3 h-3 shrink-0" />
                <span>{cityZone}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isAdmin && onOpenModerationModal && (
              <button
                type="button"
                onClick={onOpenModerationModal}
                className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-black text-[11px] flex items-center gap-1 shadow transition"
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {tr(
                    `Modérer (${pendingModerationCount})`,
                    `Moderate (${pendingModerationCount})`,
                    `مراجعة (${pendingModerationCount})`
                  )}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={onSwitchToEquipement}
              className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-bold text-white flex items-center gap-1 shrink-0 transition"
            >
              <Eye className="w-3.5 h-3.5 text-amber-300" />
              <span>{tr('Boutique', 'Shop', 'المتجر')}</span>
            </button>
          </div>
        </div>

        {!authUser && (
          <div className="bg-amber-500/15 border border-amber-400/40 rounded-2xl p-2.5 flex items-center justify-between gap-2 text-[11px]">
            <span className="text-amber-100 leading-snug">
              {tr(
                'Mode aperçu local. Connectez Google pour synchroniser votre boutique et vos stocks sur Firestore.',
                'Local preview mode. Sign in with Google to sync your store and inventory to Firestore.',
                'وضع المعاينة المحلية. سجل الدخول عبر Google لمزامنة متجرك ومخزونك.'
              )}
            </span>
            <button
              type="button"
              onClick={onSignInGoogle}
              className="min-h-[36px] px-2.5 py-1.5 bg-amber-500 text-slate-950 font-black rounded-xl text-[11px] flex items-center gap-1 shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Google</span>
            </button>
          </div>
        )}
      </div>

      {/* Inline Feedback Banner */}
      {feedback && (
        <div
          className={`p-3 rounded-2xl border text-xs font-semibold flex items-center gap-2 ${
            feedback.ok
              ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500/40 text-emerald-800 dark:text-emerald-200'
              : 'bg-red-50 dark:bg-red-950/60 border-red-500/40 text-red-700 dark:text-red-200'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback.msg}</span>
        </div>
      )}

      {/* TAB 1: STORE DASHBOARD */}
      {activeTab === 'store_dashboard' && (
        <div className="space-y-4">
          {/* Sub-navigation: Overview & Visits | Likes | Offers */}
          <div className="grid grid-cols-3 gap-1.5 p-1 glass-card rounded-2xl border border-white/60 dark:border-white/12">
            <button
              type="button"
              onClick={() => setDashboardSubTab('overview')}
              className={`min-h-[42px] px-2 py-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition ${
                dashboardSubTab === 'overview'
                  ? 'copper-gradient text-slate-950 shadow-sm'
                  : 'text-slate-700 dark:text-slate-200'
              }`}
            >
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {tr('Visites', 'Visits', 'الزيارات')} ({visitStats.totalVisits})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setDashboardSubTab('likes')}
              className={`min-h-[42px] px-2 py-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition ${
                dashboardSubTab === 'likes'
                  ? 'copper-gradient text-slate-950 shadow-sm'
                  : 'text-slate-700 dark:text-slate-200'
              }`}
            >
              <Heart className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {tr('Likes', 'Likes', 'الإعجابات')} ({likeStats.totalLikes})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setDashboardSubTab('offers')}
              className={`min-h-[42px] px-2 py-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition ${
                dashboardSubTab === 'offers'
                  ? 'copper-gradient text-slate-950 shadow-sm'
                  : 'text-slate-700 dark:text-slate-200'
              }`}
            >
              <Gift className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {tr('Offres', 'Offers', 'العروض')} ({storeOffers.length})
              </span>
            </button>
          </div>

          {dashboardSubTab === 'overview' && (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="glass-card rounded-2xl p-3.5">
                  <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px]">
                    <span>{tr('Visites magasin', 'Store visits', 'زيارات المتجر')}</span>
                    <Eye className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  </div>
                  <strong className="font-mono text-lg font-black text-slate-900 dark:text-white mt-1 block tabular-nums">
                    {visitStats.totalVisits.toLocaleString(locale)}
                  </strong>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {visitStats.uniqueVisitors} {tr('visiteur(s)', 'visitor(s)', 'زائر(ين)')} · {visitStats.todayVisits}{' '}
                    {tr('auj.', 'today', 'اليوم')}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setDashboardSubTab('likes')}
                  className="glass-card rounded-2xl p-3.5 text-start hover:border-rose-500/45 transition"
                >
                  <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px]">
                    <span>{tr('Likes produits', 'Product likes', 'إعجابات المنتجات')}</span>
                    <Heart className="w-4 h-4 text-rose-500" />
                  </div>
                  <strong className="font-mono text-lg font-black text-rose-600 dark:text-rose-400 mt-1 block tabular-nums">
                    {likeStats.totalLikes.toLocaleString(locale)}
                  </strong>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {likeStats.uniqueLikers} {tr('client(s) intéressé(s)', 'interested customer(s)', 'عميل مهتم')}
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="glass-card rounded-2xl p-3.5">
                  <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px]">
                    <span>{tr('Net Magasin (90%)', 'Store Net (90%)', 'صافي المتجر (90%)')}</span>
                    <Wallet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <strong className="font-mono text-lg font-black text-emerald-700 dark:text-emerald-400 mt-1 block tabular-nums">
                    {financials.netStore.toLocaleString(locale)} F
                  </strong>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {tr('Brut :', 'Gross:', 'الإجمالي:')} {financials.grossGMV.toLocaleString(locale)} F
                  </span>
                </div>

                <div className="glass-card rounded-2xl p-3.5">
                  <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px]">
                    <span>{tr('Cautions Location', 'Rental Deposits', 'تأمينات الإيجار')}</span>
                    <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  </div>
                  <strong className="font-mono text-lg font-black text-amber-700 dark:text-amber-400 mt-1 block tabular-nums">
                    {financials.depositsHeld.toLocaleString(locale)} F
                  </strong>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {financials.pendingPrepCount}{' '}
                    {tr('commande(s) à préparer', 'order(s) to prepare', 'طلب(ات) للتحضير')}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="glass-card rounded-2xl p-3 text-center">
                  <span className="font-mono text-lg font-black text-slate-900 dark:text-white block tabular-nums">
                    {storeProducts.length}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    {tr('Produits vente', 'Retail products', 'منتجات للبيع')}
                  </span>
                </div>
                <div className="glass-card rounded-2xl p-3 text-center">
                  <span className="font-mono text-lg font-black text-slate-900 dark:text-white block tabular-nums">
                    {storeRentals.length}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    {tr('Unités location', 'Rental units', 'وحدات للإيجار')}
                  </span>
                </div>
                <div className="glass-card rounded-2xl p-3 text-center">
                  <span className="font-mono text-lg font-black text-amber-700 dark:text-amber-400 block tabular-nums">
                    {financials.commission.toLocaleString(locale)} F
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    {tr('Com. 10%', '10% fee', 'عمولة 10%')}
                  </span>
                </div>
              </div>

              {/* Recent Virtual Store Visitors */}
              <div className="glass-card rounded-2xl p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span>{tr('Visiteurs récents de votre magasin virtuel', 'Recent virtual store visitors', 'الزوار الأخيرون لمتجرك الافتراضي')}</span>
                  </h4>
                  <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                    {storeVisits.length} {tr('trace(s)', 'record(s)', 'سجل')}
                  </span>
                </div>

                {storeVisits.length === 0 ? (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {tr(
                      'Dès qu’un client ouvre votre vitrine ou consulte un de vos articles dans Équipement, ses visites apparaîtront ici.',
                      'As soon as a customer opens your storefront or views one of your items in Gear, their visits will appear here.',
                      'بمجرد أن يفتح عميل واجهة متجرك أو يتصفح أحد منتجاتك في المعدات، ستظهر زياراته هنا.'
                    )}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {storeVisits.slice(0, 8).map((visit) => {
                      const safeAv = sanitizeImageUrl(visit.visitorAvatar);
                      const sourceLabel =
                        visit.lastSource === 'PRODUCT'
                          ? tr('Produit', 'Product', 'منتج')
                          : visit.lastSource === 'RENTAL'
                          ? tr('Location', 'Rental', 'إيجار')
                          : tr('Vitrine', 'Storefront', 'الواجهة');
                      return (
                        <div
                          key={visit.id}
                          className="p-2.5 rounded-xl glass-surface flex items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {safeAv ? (
                              <img
                                src={safeAv}
                                alt={visit.visitorName}
                                referrerPolicy="no-referrer"
                                className="w-9 h-9 rounded-xl object-cover border border-white/15 shrink-0"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold flex items-center justify-center shrink-0">
                                {visit.visitorName.slice(0, 1).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0">
                              <strong className="text-xs text-slate-900 dark:text-white block truncate">
                                {visit.visitorName}
                              </strong>
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">
                                {visit.visitCount} {tr('visite(s)', 'visit(s)', 'زيارة')} · {sourceLabel}
                                {visit.lastItemTitle ? ` (${visit.lastItemTitle})` : ''} · {visit.visitedAtLabel}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => openOfferComposerForClient(visit.visitorUid)}
                            className="min-h-[34px] px-2.5 py-1 rounded-xl bg-amber-500/15 text-amber-800 dark:text-amber-300 font-bold text-[11px] shrink-0 whitespace-nowrap"
                          >
                            {tr('Faire une offre', 'Make offer', 'تقديم عرض')}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Low Stock Alert */}
              {lowStockItems.length > 0 && (
                <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-500/40 rounded-2xl p-3.5 space-y-1.5 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{tr('Alerte stock faible', 'Low stock alert', 'تنبيه انخفاض المخزون')} ({lowStockItems.length})</span>
                  </div>
                  {lowStockItems.map((it) => (
                    <div key={it.id} className="flex items-center justify-between text-[11px] text-slate-700 dark:text-slate-300">
                      <span className="truncate">{it.title}</span>
                      <strong className="font-mono text-amber-700 dark:text-amber-400 tabular-nums shrink-0">
                        {it.stockOrCapacity} {tr('restant(s)', 'left', 'متبقي')}
                      </strong>
                    </div>
                  ))}
                </div>
              )}

              {/* Quick Store Actions */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onChangeTab('store_catalog')}
                  className="min-h-[48px] p-3 rounded-2xl copper-gradient text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow transition active:scale-95"
                >
                  <Plus className="w-4 h-4" />
                  <span>{tr('Ajouter un produit', 'Add product', 'إضافة منتج')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeTab('store_rentals')}
                  className="min-h-[48px] p-3 rounded-2xl glass-card text-slate-900 dark:text-white font-bold text-xs flex items-center justify-center gap-2 transition active:scale-95"
                >
                  <Tent className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>{tr('Ajouter en location', 'Add rental', 'إضافة للإيجار')}</span>
                </button>
              </div>

              {/* Pickup & Hours Summary */}
              <div className="glass-card rounded-2xl p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span>{tr('Point de retrait & Livraison', 'Pickup Point & Delivery', 'نقطة الاستلام والتوصيل')}</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => onChangeTab('store_profile')}
                    className="text-[11px] font-bold text-amber-700 dark:text-amber-400 hover:underline"
                  >
                    {tr('Modifier', 'Edit', 'تعديل')}
                  </button>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  <strong>{tr('Adresse :', 'Address:', 'العنوان:')}</strong> {pickupAddress}
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  <strong>{tr('Horaires :', 'Hours:', 'ساعات العمل:')}</strong> {openingHours}
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    {deliveryAvailable
                      ? tr(
                          `Livraison active (${Number(deliveryFee || 0).toLocaleString(locale)} F · ${deliveryZones})`,
                          `Delivery active (${Number(deliveryFee || 0).toLocaleString(locale)} F · ${deliveryZones})`,
                          `التوصيل مفعل (${Number(deliveryFee || 0).toLocaleString(locale)} ف · ${deliveryZones})`
                        )
                      : tr('Retrait uniquement en boutique', 'In-store pickup only', 'الاستلام من المتجر فقط')}
                  </span>
                </p>
              </div>
            </>
          )}

          {/* SUB-TAB: WHO LIKED PRODUCTS */}
          {dashboardSubTab === 'likes' && (
            <div className="space-y-3">
              <div className="glass-card rounded-2xl p-4 space-y-1 text-xs">
                <h3 className="font-serif-display font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Heart className="w-4 h-4 text-rose-500 fill-current" />
                  <span>
                    {tr('Clients ayant liké vos produits', 'Customers who liked your products', 'العملاء المعجبون بمنتجاتك')} ({listingLikes.length})
                  </span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {tr(
                    'Identifiez les clients intéressés et envoyez-leur une remise personnalisée en un clic.',
                    'Spot interested shoppers and send them a personalized discount in one tap.',
                    'تعرف على العملاء المهتمين وأرسل لهم خصماً مخصصاً بنقرة واحدة.'
                  )}
                </p>
              </div>

              {listingLikes.length === 0 ? (
                <div className="glass-card border-dashed border-stone-300/80 dark:border-white/20 rounded-2xl p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  {tr(
                    'Aucun like enregistré pour le moment sur vos produits approuvés.',
                    'No likes recorded yet on your approved products.',
                    'لم يتم تسجيل أي إعجاب حتى الآن على منتجاتك المعتمدة.'
                  )}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {listingLikes.map((like) => {
                    const safeUserAv = sanitizeImageUrl(like.userAvatar);
                    const safeProdImg = sanitizeImageUrl(like.listingImageUrl);
                    return (
                      <div
                        key={like.id}
                        className="glass-card rounded-2xl p-3.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {safeUserAv ? (
                            <img
                              src={safeUserAv}
                              alt={like.userName}
                              referrerPolicy="no-referrer"
                              className="w-10 h-10 rounded-xl object-cover border border-white/15 shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-300 font-bold flex items-center justify-center shrink-0">
                              {like.userName.slice(0, 1).toUpperCase()}
                            </div>
                          )}

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <strong className="text-xs text-slate-900 dark:text-white truncate">
                                {like.userName}
                              </strong>
                              <span className="text-[10px] text-slate-400 shrink-0">
                                · {like.likedAtLabel}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 mt-1">
                              {safeProdImg && (
                                <img
                                  src={safeProdImg}
                                  alt={like.listingTitle}
                                  referrerPolicy="no-referrer"
                                  className="w-6 h-6 rounded-md object-cover border border-white/15 shrink-0"
                                />
                              )}
                              <span className="text-[11px] text-slate-700 dark:text-slate-300 truncate">
                                {like.listingTitle}
                              </span>
                              <span className="font-mono text-[11px] font-bold text-amber-700 dark:text-amber-400 shrink-0 tabular-nums">
                                {like.listingPrice.toLocaleString(locale)} F
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => openOfferComposerForClient(like.userId, like.listingId)}
                          className="min-h-[38px] px-3 py-1.5 copper-gradient text-slate-950 font-black rounded-xl text-[11px] flex items-center gap-1 shrink-0 active:scale-95 transition whitespace-nowrap"
                        >
                          <Tag className="w-3.5 h-3.5 shrink-0" />
                          <span>{tr('Offre promo', 'Promo offer', 'عرض ترويجي')}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* SUB-TAB: PERSONALIZED OFFERS TO CUSTOMERS */}
          {dashboardSubTab === 'offers' && (
            <div className="space-y-4">
              <form
                onSubmit={handleSubmitPersonalizedOffer}
                className="glass-card rounded-2xl p-4 space-y-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-serif-display font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Gift className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span>{tr('Créer une offre personnalisée', 'Create a personalized offer', 'إنشاء عرض شخصي')}</span>
                  </h3>
                </div>

                {approvedOfferableListings.length === 0 ? (
                  <div className="rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-500/35 p-3 text-[11px] text-amber-900 dark:text-amber-200">
                    {tr(
                      'Vous devez d’abord publier et faire approuver un produit ou matériel par un modérateur avant d’envoyer une offre personnalisée.',
                      'You must first publish a product or rental and get moderator approval before sending a personalized offer.',
                      'يجب أولاً نشر منتج أو معدة والحصول على موافقة المشرف قبل إرسال عرض شخصي.'
                    )}
                  </div>
                ) : offerTargetClients.length === 0 ? (
                  <div className="rounded-xl bg-stone-50 dark:bg-slate-900/60 border border-stone-200 dark:border-white/10 p-3 text-[11px] text-slate-600 dark:text-slate-300">
                    {tr(
                      'Aucun client cible disponible pour l’instant (visiteurs, likes ou membres publics apparaîtront ici).',
                      'No target customers available yet (visitors, likers, or public members will appear here).',
                      'لا يوجد عملاء مستهدفون متاحون حالياً (سيظهر الزوار والمعجبون والأعضاء هنا).'
                    )}
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                        {tr('Client destinataire', 'Recipient customer', 'العميل المستلم')}
                      </label>
                      <select
                        value={offerRecipientUid}
                        onChange={(e) => setOfferRecipientUid(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white"
                      >
                        {offerTargetClients.map((c) => (
                          <option key={c.uid} value={c.uid}>
                            {c.name} — {c.badge}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                        {tr('Article / Matériel concerné', 'Selected item / gear', 'المنتج / المعدة المعنية')}
                      </label>
                      <select
                        value={offerListingId}
                        onChange={(e) => setOfferListingId(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white"
                      >
                        {approvedOfferableListings.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.title} ({l.price.toLocaleString(locale)} F
                            {l.listingKind === 'rental' ? tr('/j', '/day', '/يوم') : ''})
                          </option>
                        ))}
                      </select>
                    </div>

                    {(() => {
                      const selListing = approvedOfferableListings.find((l) => l.id === offerListingId);
                      const basePrice = selListing?.price || 0;
                      const discountedPrice = Math.max(
                        0,
                        Math.round(basePrice * (1 - offerDiscountPercent / 100))
                      );
                      return (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase text-slate-500">
                              {tr('Remise accordée', 'Discount granted', 'الخصم الممنوح')}
                            </span>
                            {selListing && (
                              <span className="font-mono text-xs font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                                {discountedPrice.toLocaleString(locale)} F{' '}
                                <span className="text-[10px] text-slate-400 line-through font-normal">
                                  {basePrice.toLocaleString(locale)} F
                                </span>
                              </span>
                            )}
                          </div>
                          <div className="grid grid-cols-4 gap-1.5">
                            {[10, 15, 20, 30].map((pct) => (
                              <button
                                key={pct}
                                type="button"
                                onClick={() => setOfferDiscountPercent(pct)}
                                className={`min-h-[38px] rounded-xl border font-mono text-xs font-bold transition ${
                                  offerDiscountPercent === pct
                                    ? 'copper-gradient border-amber-400 text-slate-950'
                                    : 'glass-surface border-white/40 dark:border-white/10 text-slate-700 dark:text-slate-200'
                                }`}
                              >
                                -{pct}%
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })()}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div>
                        <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                          {tr('Validité', 'Validity', 'الصلاحية')}
                        </label>
                        <select
                          value={offerValidDays}
                          onChange={(e) => setOfferValidDays(Number(e.target.value))}
                          className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white"
                        >
                          <option value={3}>{tr('3 jours', '3 days', '3 أيام')}</option>
                          <option value={7}>{tr('7 jours', '7 days', '7 أيام')}</option>
                          <option value={14}>{tr('14 jours', '14 days', '14 يوماً')}</option>
                          <option value={30}>{tr('30 jours', '30 days', '30 يوماً')}</option>
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                          {tr('Remise personnalisée (%)', 'Custom discount (%)', 'خصم مخصص (%)')}
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={90}
                          value={offerDiscountPercent}
                          onChange={(e) =>
                            setOfferDiscountPercent(
                              Math.max(1, Math.min(90, Math.round(Number(e.target.value) || 1)))
                            )
                          }
                          className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white font-mono tabular-nums"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                        {tr('Message personnalisé au client', 'Custom message to customer', 'رسالة شخصية للعميل')}
                      </label>
                      <textarea
                        rows={2}
                        required
                        minLength={2}
                        maxLength={400}
                        value={offerMessage}
                        onChange={(e) => setOfferMessage(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white resize-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isSendingOffer || !onCreateStoreOffer}
                      className="w-full min-h-[44px] py-2.5 copper-gradient text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow disabled:opacity-50"
                    >
                      <Send className="w-4 h-4" />
                      <span>
                        {isSendingOffer
                          ? tr('Envoi en cours...', 'Sending...', 'جارٍ الإرسال...')
                          : tr('Envoyer l’offre personnalisée', 'Send personalized offer', 'إرسال العرض الشخصي')}
                      </span>
                    </button>
                  </>
                )}
              </form>

              <div className="space-y-2.5">
                <h4 className="font-bold text-xs text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  {tr('Offres envoyées', 'Sent offers', 'العروض المرسلة')} ({storeOffers.length})
                </h4>

                {storeOffers.length === 0 ? (
                  <div className="glass-card border-dashed border-stone-300/80 dark:border-white/20 rounded-2xl p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    {tr('Aucune offre personnalisée envoyée pour l’instant.', 'No personalized offers sent yet.', 'لم يتم إرسال أي عروض شخصية بعد.')}
                  </div>
                ) : (
                  storeOffers.map((offer) => {
                    const isExpired = offer.expiresAtMs <= Date.now();
                    const statusLabel =
                      offer.status === 'ACCEPTED'
                        ? tr('Acceptée', 'Accepted', 'مقبول')
                        : offer.status === 'DECLINED'
                        ? tr('Déclinée', 'Declined', 'مرفوض')
                        : offer.status === 'CANCELLED'
                        ? tr('Annulée', 'Cancelled', 'ملغى')
                        : isExpired
                        ? tr('Expirée', 'Expired', 'منتهي الصلاحية')
                        : tr('Active', 'Active', 'نشط');
                    const statusCls =
                      offer.status === 'ACCEPTED'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : offer.status === 'DECLINED' || offer.status === 'CANCELLED' || isExpired
                        ? 'text-slate-500'
                        : 'text-amber-700 dark:text-amber-400';

                    return (
                      <div
                        key={offer.id}
                        className="glass-card rounded-2xl p-3.5 space-y-2 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <strong className="text-slate-900 dark:text-white block truncate">
                              {tr('Pour', 'For', 'إلى')} {offer.recipientName} · {offer.listingTitle}
                            </strong>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                              « {offer.message} »
                            </span>
                          </div>
                          <div className="text-end shrink-0 tabular-nums">
                            <strong className="font-mono text-sm font-black text-amber-700 dark:text-amber-400 block">
                              {offer.offerPrice.toLocaleString(locale)} F
                            </strong>
                            <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400">
                              -{offer.discountPercent}%
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-stone-200 dark:border-white/10">
                          <span className={`text-[11px] font-bold ${statusCls}`}>
                            {statusLabel} · {tr('Expire :', 'Expires:', 'ينتهي:')} {offer.expiresAtLabel}
                          </span>
                          {offer.status === 'ACTIVE' && !isExpired && onCancelStoreOffer && (
                            <button
                              type="button"
                              onClick={() => void onCancelStoreOffer(offer.id)}
                              className="min-h-[34px] px-2.5 py-1 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 font-bold text-[11px]"
                            >
                              {tr('Annuler', 'Cancel', 'إلغاء')}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: STORE CATALOG (RETAIL PRODUCTS) */}
      {activeTab === 'store_catalog' && (
        <div className="space-y-4">
          <form
            onSubmit={handlePublishProduct}
            className="glass-card rounded-2xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif-display font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                <Package className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>
                  {editingProduct
                    ? `${tr('Modifier :', 'Edit:', 'تعديل:')} ${editingProduct.title}`
                    : tr('Nouvel article boutique à vendre', 'New retail product to sell', 'منتج متجر جديد للبيع')}
                </span>
              </h3>
              {editingProduct && (
                <button
                  type="button"
                  onClick={resetProductForm}
                  className="px-2.5 py-1 rounded-lg glass-surface text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{tr('Annuler', 'Cancel', 'إلغاء')}</span>
                </button>
              )}
            </div>

            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-500/30 p-2.5 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <span>
                {tr(
                  'Ajoutez une photo réelle, les caractéristiques, le prix et la quantité disponible. Tout produit est vérifié par nos modérateurs avant publication dans Équipement.',
                  'Add a real photo, specifications, price, and available quantity. Every product is reviewed by moderators before appearing in Gear.',
                  'أضف صورة حقيقية والمواصفات والسعر والكمية المتاحة. يتم فحص كل منتج من قبل المشرفين قبل نشره في قسم المعدات.'
                )}
              </span>
            </div>

            {/* Real Product Image Capture / Upload */}
            <div className="space-y-2">
              <MediaCaptureBox
                label={tr('Photo réelle du produit (obligatoire)', 'Real product photo (required)', 'صورة حقيقية للمنتج (إلزامي)')}
                helperText={tr('Caméra ou galerie · JPG optimisé', 'Camera or gallery · Optimized JPG', 'الكاميرا أو المعرض · JPG محسن')}
                disabled={isPublishingItem}
                uploadProgress={prodUploadProgress}
                selectedBlob={prodPhotoBlob}
                onBlobChange={setProdPhotoBlob}
              />

              {!prodPhotoBlob && prodExistingImageUrl && (
                <div className="flex items-center gap-2.5 p-2 rounded-xl bg-stone-50 dark:bg-slate-950/70 border border-stone-200 dark:border-white/10">
                  <img
                    src={sanitizeImageUrl(prodExistingImageUrl)}
                    alt={prodTitle || tr('Aperçu actuel', 'Current preview', 'المعاينة الحالية')}
                    className="w-12 h-12 rounded-lg object-cover border border-white/15 shrink-0"
                  />
                  <div className="min-w-0 flex-1 text-[11px]">
                    <span className="font-bold text-slate-800 dark:text-slate-200 block">
                      {tr('Photo actuelle conservée', 'Current photo kept', 'تم الاحتفاظ بالصورة الحالية')}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {tr(
                        'Prenez ou importez une nouvelle image ci-dessus pour la remplacer.',
                        'Take or upload a new image above to replace it.',
                        'التقط أو ارفع صورة جديدة أعلاه لاستبدالها.'
                      )}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                {tr('Catégorie officielle Équipement', 'Official Gear category', 'فئة المعدات الرسمية')}
              </label>
              <select
                value={prodCategory}
                onChange={(e) => setProdCategory(e.target.value as StoreProductCategory)}
                className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white"
              >
                {productCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                {tr('Désignation produit', 'Product name', 'اسم المنتج')}
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={120}
                value={prodTitle}
                onChange={(e) => setProdTitle(e.target.value)}
                placeholder={tr(
                  'Ex: Chaussures Trail Vibram Équateur GTX',
                  'e.g. Vibram Equator GTX Trail Boots',
                  'مثال: أحذية مشي فيبرام مقاومة للماء'
                )}
                className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  {tr('Prix de vente (FCFA)', 'Sale price (FCFA)', 'سعر البيع (فرنك)')}
                </label>
                <input
                  type="number"
                  min={0}
                  max={10000000}
                  value={prodPrice}
                  onChange={(e) => setProdPrice(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white font-mono tabular-nums"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  {tr('Quantité disponible', 'Available quantity', 'الكمية المتاحة')}
                </label>
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={prodStock}
                  onChange={(e) => setProdStock(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white font-mono tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                {tr(
                  'Détails & caractéristiques (séparés par des virgules)',
                  'Details & specifications (comma-separated)',
                  'التفاصيل والمواصفات (مفصولة بفواصل)'
                )}
              </label>
              <input
                type="text"
                maxLength={320}
                value={prodSpecsInput}
                onChange={(e) => setProdSpecsInput(e.target.value)}
                placeholder={tr(
                  'Ex: Pointures 40-44, Membrane Gore-Tex, Poids 490g, Garantie 6 mois',
                  'e.g. Sizes 40-44, Gore-Tex membrane, 490g weight, 6-month warranty',
                  'مثال: المقاسات 40-44، غشاء مقاوم للماء، الوزن 490غ، ضمان 6 أشهر'
                )}
                className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                {tr(
                  'Description détaillée & état du produit',
                  'Detailed description & product condition',
                  'وصف تفصيلي وحالة المنتج'
                )}
              </label>
              <textarea
                rows={2}
                required
                minLength={5}
                maxLength={600}
                value={prodDesc}
                onChange={(e) => setProdDesc(e.target.value)}
                placeholder={tr(
                  'Usage recommandé, matériaux, tailles en stock, retrait ou livraison...',
                  'Recommended use, materials, sizes in stock, pickup or delivery...',
                  'الاستخدام الموصى به، المواد، المقاسات المتوفرة، الاستلام أو التوصيل...'
                )}
                className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={isPublishingItem}
              className="w-full min-h-[44px] py-2.5 copper-gradient text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow disabled:opacity-50"
            >
              <Camera className="w-4 h-4" />
              <span>
                {isPublishingItem
                  ? tr('Envoi vers validation...', 'Sending for review...', 'جارٍ الإرسال للمراجعة...')
                  : editingProduct
                  ? tr('Mettre à jour & soumettre aux modérateurs', 'Update & submit to moderators', 'تحديث وإرسال للمشرفين')
                  : tr('Soumettre aux modérateurs', 'Submit to moderators', 'إرسال للمشرفين')}
              </span>
            </button>
          </form>

          <div className="space-y-2.5">
            <h4 className="font-bold text-xs text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              {tr('Stock Boutique', 'Store Inventory', 'مخزون المتجر')} ({storeProducts.length})
            </h4>

            {storeProducts.length === 0 ? (
              <div className="glass-card border-dashed border-stone-300/80 dark:border-white/20 rounded-2xl p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                {tr(
                  'Aucun produit en vente dans votre rayon. Ajoutez votre premier article avec photo ci-dessus.',
                  'No products for sale in your catalog yet. Add your first item with a photo above.',
                  'لا توجد منتجات للبيع في متجرك بعد. أضف منتجك الأول مع صورة أعلاه.'
                )}
              </div>
            ) : (
              storeProducts.map((item) => {
                const modStatus = item.moderationStatus || 'PENDING_REVIEW';
                const isApproved = modStatus === 'APPROVED';
                const safeImg = sanitizeImageUrl(item.imageUrl);
                const catLabel =
                  productCategories.find((c) => c.id === item.productCategory)?.label || item.category;

                return (
                  <div
                    key={item.id}
                    className="glass-card rounded-2xl p-3.5 space-y-2.5 text-xs"
                  >
                    <div className="flex items-start gap-3">
                      {safeImg ? (
                        <img
                          src={safeImg}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-16 h-16 rounded-xl object-cover border border-white/15 shrink-0 bg-slate-900"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-xl border border-dashed border-amber-500/35 bg-amber-500/10 flex items-center justify-center shrink-0">
                          <Package className="w-5 h-5 text-amber-500" />
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                              {catLabel}
                            </span>
                            <h5 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                              {item.title}
                            </h5>
                          </div>
                          <div className="text-end shrink-0 tabular-nums">
                            <strong className="font-mono text-sm font-black text-amber-700 dark:text-amber-400 block">
                              {item.price.toLocaleString(locale)} F
                            </strong>
                            <span
                              className={`text-[10px] font-bold ${
                                item.stockOrCapacity <= 2
                                  ? 'text-red-600 dark:text-red-400'
                                  : 'text-slate-500'
                              }`}
                            >
                              {tr('Dispo :', 'Avail:', 'متوفر:')} {item.stockOrCapacity}
                            </span>
                          </div>
                        </div>

                        <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2 mt-0.5">
                          {item.description}
                        </p>
                        {item.specs && item.specs.length > 0 && (
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {tr('Détails :', 'Details:', 'التفاصيل:')} {item.specs.join(' · ')}
                          </p>
                        )}
                      </div>
                    </div>

                    {modStatus === 'REJECTED' && item.moderationReason && (
                      <div className="rounded-xl bg-rose-500/10 border border-rose-500/25 px-3 py-2 text-[11px] text-rose-700 dark:text-rose-300">
                        {tr('Refus modérateur :', 'Moderator rejection:', 'رفض المشرف:')} {item.moderationReason}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-200 dark:border-white/5">
                      <span
                        className={`text-[10px] font-bold flex items-center gap-1 ${
                          modStatus === 'REJECTED'
                            ? 'text-rose-600 dark:text-rose-400'
                            : !isApproved
                            ? 'text-amber-700 dark:text-amber-400'
                            : item.status === 'ACTIVE'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-500'
                        }`}
                      >
                        {modStatus === 'REJECTED' ? (
                          <>
                            <XCircle className="w-3.5 h-3.5" />
                            <span>{tr('Refusé · Modifier pour resoumettre', 'Rejected · Edit to resubmit', 'مرفوض · عدّل لإعادة الإرسال')}</span>
                          </>
                        ) : !isApproved ? (
                          <>
                            <Clock className="w-3.5 h-3.5" />
                            <span>{tr('En attente de validation modérateur', 'Awaiting moderator approval', 'بانتظار موافقة المشرف')}</span>
                          </>
                        ) : item.status === 'ACTIVE' ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{tr('Validé · En vente (Équipement)', 'Approved · On sale (Gear)', 'معتمد · معروض للبيع (المعدات)')}</span>
                          </>
                        ) : (
                          <span>{tr('Validé · En pause', 'Approved · Paused', 'معتمد · متوقف مؤقتاً')}</span>
                        )}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {isApproved && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateListing(
                                  {
                                    ...item,
                                    stockOrCapacity: Math.max(0, item.stockOrCapacity - 1),
                                  },
                                  { stockOrStatusOnly: true }
                                )
                              }
                              className="w-8 h-8 rounded-lg bg-stone-100 dark:bg-white/5 font-bold"
                              title={tr('Diminuer quantité', 'Decrease quantity', 'إنقاص الكمية')}
                            >
                              -
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateListing(
                                  {
                                    ...item,
                                    stockOrCapacity: item.stockOrCapacity + 1,
                                  },
                                  { stockOrStatusOnly: true }
                                )
                              }
                              className="w-8 h-8 rounded-lg bg-stone-100 dark:bg-white/5 font-bold"
                              title={tr('Augmenter quantité', 'Increase quantity', 'زيادة الكمية')}
                            >
                              +
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateListing(
                                  {
                                    ...item,
                                    status: item.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE',
                                  },
                                  { stockOrStatusOnly: true }
                                )
                              }
                              className="h-8 px-2.5 rounded-lg bg-stone-100 dark:bg-white/5 text-slate-700 dark:text-slate-200 font-semibold flex items-center gap-1"
                            >
                              {item.status === 'ACTIVE' ? (
                                <>
                                  <PauseCircle className="w-3.5 h-3.5" />
                                  <span>{tr('Pause', 'Pause', 'إيقاف')}</span>
                                </>
                              ) : (
                                <>
                                  <PlayCircle className="w-3.5 h-3.5" />
                                  <span>{tr('Activer', 'Activate', 'تفعيل')}</span>
                                </>
                              )}
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => startEditingProduct(item)}
                          className="h-8 px-2.5 rounded-lg bg-amber-500/15 text-amber-800 dark:text-amber-300 font-semibold flex items-center gap-1"
                          title={tr('Modifier photo, détails, prix ou quantité', 'Edit photo, details, price, or quantity', 'تعديل الصورة أو التفاصيل أو السعر أو الكمية')}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>{tr('Modifier', 'Edit', 'تعديل')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteListing(item.id, item.imageStoragePath)}
                          className="w-8 h-8 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center"
                          title={tr('Supprimer', 'Delete', 'حذف')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 3: STORE RENTALS & DEPOSITS */}
      {activeTab === 'store_rentals' && (
        <div className="space-y-4">
          <form
            onSubmit={handlePublishRental}
            className="glass-card rounded-2xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif-display font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                <Tent className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>
                  {editingRental
                    ? `${tr('Modifier location :', 'Edit rental:', 'تعديل الإيجار:')} ${editingRental.title}`
                    : tr('Ajouter du matériel à louer (avec caution)', 'Add gear for rent (with deposit)', 'إضافة معدات للإيجار (مع تأمين)')}
                </span>
              </h3>
              {editingRental && (
                <button
                  type="button"
                  onClick={resetRentalForm}
                  className="px-2.5 py-1 rounded-lg glass-surface text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{tr('Annuler', 'Cancel', 'إلغاء')}</span>
                </button>
              )}
            </div>

            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-500/30 p-2.5 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <span>
                {tr(
                  'Photo réelle obligatoire + détails, tarif/jour et quantité disponible. Soumis à validation modérateur avant mise en location.',
                  'Real photo required + specifications, daily rate, and available quantity. Subject to moderator approval before listing for rent.',
                  'صورة حقيقية إلزامية + المواصفات والسعر اليومي والكمية المتاحة. يخضع لموافقة المشرف قبل العرض للإيجار.'
                )}
              </span>
            </div>

            <div className="space-y-2">
              <MediaCaptureBox
                label={tr('Photo réelle du matériel (obligatoire)', 'Real gear photo (required)', 'صورة حقيقية للمعدة (إلزامي)')}
                helperText={tr('Caméra ou galerie · JPG optimisé', 'Camera or gallery · Optimized JPG', 'الكاميرا أو المعرض · JPG محسن')}
                disabled={isPublishingItem}
                uploadProgress={rentUploadProgress}
                selectedBlob={rentPhotoBlob}
                onBlobChange={setRentPhotoBlob}
              />

              {!rentPhotoBlob && rentExistingImageUrl && (
                <div className="flex items-center gap-2.5 p-2 rounded-xl bg-stone-50 dark:bg-slate-950/70 border border-stone-200 dark:border-white/10">
                  <img
                    src={sanitizeImageUrl(rentExistingImageUrl)}
                    alt={rentTitle || tr('Aperçu actuel', 'Current preview', 'المعاينة الحالية')}
                    className="w-12 h-12 rounded-lg object-cover border border-white/15 shrink-0"
                  />
                  <div className="min-w-0 flex-1 text-[11px]">
                    <span className="font-bold text-slate-800 dark:text-slate-200 block">
                      {tr('Photo actuelle conservée', 'Current photo kept', 'تم الاحتفاظ بالصورة الحالية')}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {tr(
                        'Importez ou capturez une nouvelle image pour la remplacer.',
                        'Upload or capture a new image to replace it.',
                        'ارفع أو التقط صورة جديدة لاستبدالها.'
                      )}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                {tr('Catégorie locative', 'Rental category', 'فئة الإيجار')}
              </label>
              <select
                value={rentCategory}
                onChange={(e) => setRentCategory(e.target.value as RentalItem['category'])}
                className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white"
              >
                {rentalCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                {tr('Nom de l’équipement en location', 'Rental gear name', 'اسم المعدة للإيجار')}
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={120}
                value={rentTitle}
                onChange={(e) => setRentTitle(e.target.value)}
                placeholder={tr(
                  'Ex: Pack Bivouac 2P Étanche + Matelas + Frontale',
                  'e.g. Waterproof 2P Bivouac Pack + Pad + Headlamp',
                  'مثال: طقم تخييم لشخصين مقاوم للماء + فرشة + كشاف رأس'
                )}
                className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  {tr('Tarif / jour (F)', 'Daily rate (F)', 'السعر / يوم (ف)')}
                </label>
                <input
                  type="number"
                  min={0}
                  max={10000000}
                  value={rentPricePerDay}
                  onChange={(e) => setRentPricePerDay(e.target.value)}
                  className="w-full px-2.5 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white font-mono tabular-nums"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  {tr('Caution (F)', 'Deposit (F)', 'التأمين (ف)')}
                </label>
                <input
                  type="number"
                  min={0}
                  max={5000000}
                  value={rentDeposit}
                  onChange={(e) => setRentDeposit(e.target.value)}
                  className="w-full px-2.5 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white font-mono tabular-nums"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  {tr('Quantité dispo', 'Qty available', 'الكمية المتاحة')}
                </label>
                <input
                  type="number"
                  min={0}
                  max={200}
                  value={rentQty}
                  onChange={(e) => setRentQty(e.target.value)}
                  className="w-full px-2.5 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white font-mono tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                {tr(
                  'Détails techniques (séparés par des virgules)',
                  'Technical specs (comma-separated)',
                  'المواصفات التقنية (مفصولة بفواصل)'
                )}
              </label>
              <input
                type="text"
                maxLength={320}
                value={rentSpecsInput}
                onChange={(e) => setRentSpecsInput(e.target.value)}
                placeholder={tr(
                  'Ex: Capacité 2 personnes, Imperméabilité 3000mm, Sac inclus',
                  'e.g. 2-person capacity, 3000mm waterproof rating, carry bag included',
                  'مثال: سعة شخصين، مقاومة ماء 3000مم، حقيبة مرفقة'
                )}
                className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                {tr('Inclus & conditions de retour', 'Included & return terms', 'المشمولات وشروط الإرجاع')}
              </label>
              <textarea
                rows={2}
                required
                minLength={5}
                maxLength={600}
                value={rentDesc}
                onChange={(e) => setRentDesc(e.target.value)}
                placeholder={tr(
                  'Sardines, housse étanche, inspection conjointe au retrait et au retour...',
                  'Tent pegs, dry bag, joint inspection at pickup and return...',
                  'أوتاد، غطاء مقاوم للماء، فحص مشترك عند الاستلام والإرجاع...'
                )}
                className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={isPublishingItem}
              className="w-full min-h-[44px] py-2.5 copper-gradient text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow disabled:opacity-50"
            >
              <Camera className="w-4 h-4" />
              <span>
                {isPublishingItem
                  ? tr('Envoi vers validation...', 'Sending for review...', 'جارٍ الإرسال للمراجعة...')
                  : editingRental
                  ? tr('Mettre à jour & soumettre aux modérateurs', 'Update & submit to moderators', 'تحديث وإرسال للمشرفين')
                  : tr('Soumettre aux modérateurs (Location)', 'Submit to moderators (Rental)', 'إرسال للمشرفين (إيجار)')}
              </span>
            </button>
          </form>

          <div className="space-y-2.5">
            <h4 className="font-bold text-xs text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              {tr('Parc Locatif', 'Rental Fleet', 'معدات الإيجار')} ({storeRentals.length})
            </h4>

            {storeRentals.length === 0 ? (
              <div className="glass-card border-dashed border-stone-300/80 dark:border-white/20 rounded-2xl p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                {tr(
                  'Aucun équipement en location pour le moment.',
                  'No rental equipment listed yet.',
                  'لا توجد معدات للإيجار حالياً.'
                )}
              </div>
            ) : (
              storeRentals.map((item) => {
                const modStatus = item.moderationStatus || 'PENDING_REVIEW';
                const isApproved = modStatus === 'APPROVED';
                const safeImg = sanitizeImageUrl(item.imageUrl);
                const rentCatLabel =
                  rentalCategories.find((c) => c.id === item.rentalCategory)?.label || item.category;

                return (
                  <div
                    key={item.id}
                    className="glass-card rounded-2xl p-3.5 space-y-2.5 text-xs"
                  >
                    <div className="flex items-start gap-3">
                      {safeImg ? (
                        <img
                          src={safeImg}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-16 h-16 rounded-xl object-cover border border-white/15 shrink-0 bg-slate-900"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-xl border border-dashed border-amber-500/35 bg-amber-500/10 flex items-center justify-center shrink-0">
                          <Tent className="w-5 h-5 text-amber-500" />
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                              {rentCatLabel} · {tr('Caution', 'Deposit', 'تأمين')} {(item.depositAmount || 0).toLocaleString(locale)} F
                            </span>
                            <h5 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                              {item.title}
                            </h5>
                          </div>
                          <div className="text-end shrink-0 tabular-nums">
                            <strong className="font-mono text-sm font-black text-amber-700 dark:text-amber-400 block">
                              {item.price.toLocaleString(locale)} F {tr('/j', '/day', '/يوم')}
                            </strong>
                            <span className="text-[10px] text-slate-500">
                              {item.stockOrCapacity} {tr('unité(s)', 'unit(s)', 'وحدة')}
                            </span>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2 mt-0.5">
                          {item.description}
                        </p>
                        {item.specs && item.specs.length > 0 && (
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {tr('Détails :', 'Details:', 'التفاصيل:')} {item.specs.join(' · ')}
                          </p>
                        )}
                      </div>
                    </div>

                    {modStatus === 'REJECTED' && item.moderationReason && (
                      <div className="rounded-xl bg-rose-500/10 border border-rose-500/25 px-3 py-2 text-[11px] text-rose-700 dark:text-rose-300">
                        {tr('Refus modérateur :', 'Moderator rejection:', 'رفض المشرف:')} {item.moderationReason}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-200 dark:border-white/5">
                      <span
                        className={`text-[10px] font-bold flex items-center gap-1 ${
                          modStatus === 'REJECTED'
                            ? 'text-rose-600 dark:text-rose-400'
                            : !isApproved
                            ? 'text-amber-700 dark:text-amber-400'
                            : item.status === 'ACTIVE'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-500'
                        }`}
                      >
                        {modStatus === 'REJECTED' ? (
                          <>
                            <XCircle className="w-3.5 h-3.5" />
                            <span>{tr('Refusé · Modifier pour resoumettre', 'Rejected · Edit to resubmit', 'مرفوض · عدّل لإعادة الإرسال')}</span>
                          </>
                        ) : !isApproved ? (
                          <>
                            <Clock className="w-3.5 h-3.5" />
                            <span>{tr('En attente de validation modérateur', 'Awaiting moderator approval', 'بانتظار موافقة المشرف')}</span>
                          </>
                        ) : item.status === 'ACTIVE' ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{tr('Validé · Disponible à la location', 'Approved · Available for rent', 'معتمد · متاح للإيجار')}</span>
                          </>
                        ) : (
                          <span>{tr('Validé · En pause', 'Approved · Paused', 'معتمد · متوقف مؤقتاً')}</span>
                        )}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {isApproved && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateListing(
                                  {
                                    ...item,
                                    stockOrCapacity: Math.max(0, item.stockOrCapacity - 1),
                                  },
                                  { stockOrStatusOnly: true }
                                )
                              }
                              className="w-8 h-8 rounded-lg bg-stone-100 dark:bg-white/5 font-bold"
                              title={tr('Diminuer quantité', 'Decrease quantity', 'إنقاص الكمية')}
                            >
                              -
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateListing(
                                  {
                                    ...item,
                                    stockOrCapacity: item.stockOrCapacity + 1,
                                  },
                                  { stockOrStatusOnly: true }
                                )
                              }
                              className="w-8 h-8 rounded-lg bg-stone-100 dark:bg-white/5 font-bold"
                              title={tr('Augmenter quantité', 'Increase quantity', 'زيادة الكمية')}
                            >
                              +
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateListing(
                                  {
                                    ...item,
                                    status: item.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE',
                                  },
                                  { stockOrStatusOnly: true }
                                )
                              }
                              className="h-8 px-2.5 rounded-lg bg-stone-100 dark:bg-white/5 text-slate-700 dark:text-slate-200 font-semibold flex items-center gap-1"
                            >
                              {item.status === 'ACTIVE' ? (
                                <>
                                  <PauseCircle className="w-3.5 h-3.5" />
                                  <span>{tr('Pause', 'Pause', 'إيقاف')}</span>
                                </>
                              ) : (
                                <>
                                  <PlayCircle className="w-3.5 h-3.5" />
                                  <span>{tr('Activer', 'Activate', 'تفعيل')}</span>
                                </>
                              )}
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => startEditingRental(item)}
                          className="h-8 px-2.5 rounded-lg bg-amber-500/15 text-amber-800 dark:text-amber-300 font-semibold flex items-center gap-1"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>{tr('Modifier', 'Edit', 'تعديل')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteListing(item.id, item.imageStoragePath)}
                          className="w-8 h-8 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center"
                          title={tr('Supprimer', 'Delete', 'حذف')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 4: STORE ORDERS & FULFILLMENT */}
      {activeTab === 'store_orders' && (
        <div className="space-y-3">
          <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-500/30 rounded-2xl p-3.5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
            <ClipboardList className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <strong className="block">
                {tr('Suivi des commandes Boutique & Locations', 'Store & Rental Orders Tracking', 'متابعة طلبات المتجر والإيجار')}
              </strong>
              <p className="text-[11px] opacity-85 mt-0.5 leading-snug">
                {tr(
                  'Préparez les colis, validez les retraits en boutique et libérez les cautions après inspection retour.',
                  'Prepare parcels, confirm in-store pickups, and release rental deposits after return inspection.',
                  'جهز الطرود، أكد الاستلام من المتجر، وأفرج عن التأمين بعد فحص الإرجاع.'
                )}
              </p>
            </div>
          </div>

          {routedStoreOrders.length === 0 && nonDuplicateStoreOrders.length === 0 ? (
            <div className="glass-card border-dashed border-stone-300/80 dark:border-white/20 rounded-2xl p-6 text-center text-xs text-slate-500 dark:text-slate-400">
              {tr(
                'Aucune commande boutique ou location reçue pour le moment.',
                'No store or rental orders received yet.',
                'لم يتم استلام أي طلبات متجر أو إيجار حتى الآن.'
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {routedStoreOrders.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="font-bold text-[11px] uppercase tracking-wider text-amber-700 dark:text-amber-400">
                    {tr('Commandes Clients Entrantes', 'Incoming Customer Orders', 'طلبات العملاء الواردة')} ({routedStoreOrders.length})
                  </h4>
                  {routedStoreOrders.map((vo) => (
                    <div
                      key={vo.orderId}
                      className="glass-card border-amber-500/35 rounded-2xl p-3.5 space-y-2.5 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-mono text-[10px] font-bold text-amber-700 dark:text-amber-400 block">
                            {vo.refNumber} · {vo.buyerDisplayLabel}
                          </span>
                          <p className="font-bold text-slate-900 dark:text-white mt-0.5">
                            {vo.items.map((it) => `${it.quantity}x ${it.title}`).join(' · ')}
                          </p>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                            {vo.timestamp}
                            {vo.deliveryZoneLabel || vo.deliveryAddress
                              ? ` · ${tr('Livraison :', 'Delivery:', 'التوصيل:')} ${vo.deliveryZoneLabel || vo.deliveryAddress}`
                              : ` · ${tr('Retrait magasin', 'Store pickup', 'الاستلام من المتجر')}`}
                          </span>
                        </div>
                        <div className="text-end shrink-0 tabular-nums">
                          <strong className="font-mono text-emerald-700 dark:text-emerald-400 block">
                            +{vo.netAmount.toLocaleString(locale)} F {tr('net', 'net', 'صافي')}
                          </strong>
                          <span className="text-[10px] text-slate-500 block">
                            {tr('Com. 10% :', '10% fee:', 'عمولة 10%:')} {vo.commissionAmount.toLocaleString(locale)} F
                          </span>
                          <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400">
                            {formatPaymentStatus(vo.paymentStatus)}
                          </span>
                        </div>
                      </div>

                      {vo.depositHeld > 0 && (
                        <div className="px-2.5 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-500/25 text-[11px] flex items-center justify-between tabular-nums">
                          <span className="text-amber-800 dark:text-amber-300 font-semibold">
                            {tr('Caution location séquestrée', 'Rental deposit held in escrow', 'تأمين الإيجار محجوز بالضمان')}
                          </span>
                          <strong className="font-mono text-amber-800 dark:text-amber-300">
                            {vo.depositHeld.toLocaleString(locale)} F
                          </strong>
                        </div>
                      )}

                      {vo.paymentStatus !== 'REFUNDED' && onUpdateVendorOrderStatus && (
                        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-stone-200 dark:border-white/5">
                          {fulfillmentFlow.map((step) => {
                            const isCurrent = vo.fulfillmentStatus === step.status;
                            return (
                              <button
                                key={step.status}
                                type="button"
                                onClick={() => onUpdateVendorOrderStatus(vo.orderId, step.status)}
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition ${
                                  isCurrent
                                    ? 'copper-gradient text-slate-950 border-amber-400 shadow'
                                    : 'bg-stone-50 dark:bg-slate-950 border-stone-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                                }`}
                              >
                                {step.label}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {(vo.items.some((i) => i.kind === 'rental') || vo.depositHeld > 0) && (
                        <RentalInspectionPanel
                          orderId={vo.orderId}
                          refNumber={vo.refNumber}
                          ownerUserId={vo.vendorUserId}
                          renterUserId={
                            vo.buyerUserId ||
                            orders.find((o) => o.id === vo.orderId)?.userId ||
                            rentalInspections.find((ins) => ins.orderId === vo.orderId)?.renterUserId ||
                            authUser?.uid ||
                            ''
                          }
                          rentalItems={vo.items
                            .filter((i) => i.kind === 'rental')
                            .map((i) => ({
                              refId: i.refId,
                              title: i.title,
                              depositAmount: i.depositHeld || vo.depositHeld,
                            }))}
                          inspections={rentalInspections}
                          canManageDeposit={true}
                          onSaveInspectionPhoto={onSaveRentalInspectionPhoto}
                          onResolveDeposit={onResolveRentalDeposit}
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}

              {nonDuplicateStoreOrders.map((ord) => (
                <div
                  key={ord.id}
                  className="glass-card rounded-2xl p-3.5 space-y-2.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] font-bold text-amber-700 dark:text-amber-400 block">
                        {ord.refNumber} · {ord.payerLabel}
                      </span>
                      <p className="font-bold text-slate-900 dark:text-white mt-0.5">
                        {ord.items.map((i) => `${i.quantity}x ${i.title}`).join(' · ')}
                      </p>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                        {ord.timestamp}
                        {ord.deliveryAddress
                          ? ` · ${tr('Livraison :', 'Delivery:', 'التوصيل:')} ${ord.deliveryAddress}`
                          : ` · ${tr('Retrait magasin', 'Store pickup', 'الاستلام من المتجر')}`}
                      </span>
                    </div>

                    <div className="text-end shrink-0 tabular-nums">
                      <strong className="font-mono text-amber-700 dark:text-amber-400 block">
                        {ord.grandTotalCharged.toLocaleString(locale)} F
                      </strong>
                      <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                        {formatPaymentStatus(ord.paymentStatus)}
                      </span>
                    </div>
                  </div>

                  {ord.depositTotal > 0 && (
                    <div className="px-2.5 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-500/25 text-[11px] flex items-center justify-between tabular-nums">
                      <span className="text-amber-800 dark:text-amber-300 font-semibold">
                        {tr('Caution location séquestrée', 'Rental deposit held in escrow', 'تأمين الإيجار محجوز بالضمان')}
                      </span>
                      <strong className="font-mono text-amber-800 dark:text-amber-300">
                        {ord.depositTotal.toLocaleString(locale)} F
                      </strong>
                    </div>
                  )}

                  {ord.paymentStatus !== 'REFUNDED' ? (
                    <div className="space-y-2 pt-2 border-t border-stone-200 dark:border-white/5">
                      <div className="flex flex-wrap gap-1.5">
                        {fulfillmentFlow.map((step) => {
                          const isCurrent = ord.fulfillmentStatus === step.status;
                          return (
                            <button
                              key={step.status}
                              type="button"
                              onClick={() => onUpdateOrderFulfillment(ord, step.status)}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition ${
                                isCurrent
                                  ? 'copper-gradient text-slate-950 border-amber-400 shadow'
                                  : 'bg-stone-50 dark:bg-slate-950 border-stone-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {step.label}
                            </button>
                          );
                        })}
                      </div>

                      {refundOrderId === ord.id ? (
                        <div className="flex gap-1.5 items-center bg-red-50 dark:bg-red-950/30 p-2 rounded-xl border border-red-500/30">
                          <input
                            type="text"
                            maxLength={160}
                            value={refundReasonInput}
                            onChange={(e) => setRefundReasonInput(e.target.value)}
                            className="flex-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-[11px]"
                            placeholder={tr('Motif du remboursement...', 'Refund reason...', 'سبب الاسترداد...')}
                          />
                          <button
                            type="button"
                            onClick={() => handleConfirmRefund(ord)}
                            className="px-2.5 py-1.5 bg-red-600 text-white font-bold rounded-lg text-[10px] shrink-0"
                          >
                            {tr('Confirmer', 'Confirm', 'تأكيد')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setRefundOrderId(null)}
                            className="px-2 py-1.5 text-[10px] text-slate-600 dark:text-slate-300"
                          >
                            {tr('Annuler', 'Cancel', 'إلغاء')}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setRefundOrderId(ord.id)}
                          className="text-[11px] text-red-600 dark:text-red-400 font-semibold flex items-center gap-1 hover:underline"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>{tr('Rembourser / libérer caution', 'Refund / release deposit', 'استرداد / تحرير التأمين')}</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="text-[11px] text-red-600 dark:text-red-400 font-semibold pt-1.5 border-t border-stone-200 dark:border-white/5">
                      {tr('Remboursée :', 'Refunded:', 'تم الاسترداد:')} {ord.refundReason || tr('Traitée', 'Processed', 'تمت المعالجة')}
                    </div>
                  )}

                  {(ord.items.some((i) => i.kind === 'rental') || ord.depositTotal > 0) && (
                    <RentalInspectionPanel
                      orderId={ord.id}
                      refNumber={ord.refNumber}
                      ownerUserId={
                        ord.vendorSplits?.[0]?.vendorUserId ||
                        authUser?.uid ||
                        'mangorema_official'
                      }
                      renterUserId={ord.userId}
                      rentalItems={ord.items
                        .filter((i) => i.kind === 'rental')
                        .map((i) => ({
                          refId: i.refId,
                          title: i.title,
                          depositAmount:
                            (i.depositUnitAmount || 0) * i.quantity || ord.depositTotal,
                        }))}
                      inspections={rentalInspections}
                      canManageDeposit={true}
                      onSaveInspectionPhoto={onSaveRentalInspectionPhoto}
                      onResolveDeposit={onResolveRentalDeposit}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: STORE PROFILE & SETTINGS */}
      {activeTab === 'store_profile' && (
        <form onSubmit={handleSaveStoreForm} className="space-y-4">
          <div className="glass-card rounded-2xl p-4 space-y-3.5">
            <h3 className="font-serif-display font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Store className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>{tr('Identité & Vitrine du Magasin', 'Store Identity & Storefront', 'هوية المتجر وواجهته')}</span>
            </h3>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1.5">
                {tr('Type de magasin', 'Store type', 'نوع المتجر')}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {STORE_CATEGORIES_META.map((rawCat) => {
                  const cat = getLocalizedStoreCategoryMeta(rawCat, lang);
                  const selected = storeType === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setStoreType(cat.id)}
                      className={`p-2.5 rounded-xl border text-start transition ${
                        selected
                          ? 'copper-gradient text-slate-950 border-amber-400 shadow'
                          : 'glass-surface text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <strong className="text-xs block">{cat.shortLabel}</strong>
                      <span className={`text-[10px] block mt-0.5 ${selected ? 'text-slate-900/80' : 'text-slate-500'}`}>
                        {cat.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  {tr('Nom commercial du magasin', 'Store business name', 'الاسم التجاري للمتجر')}
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  {tr('Ville & Quartier', 'City & District', 'المدينة والحي')}
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={cityZone}
                  onChange={(e) => setCityZone(e.target.value)}
                  placeholder="Libreville · Charbonnages"
                  className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                {tr('Adresse point de retrait client', 'Customer pickup address', 'عنوان نقطة استلام العملاء')}
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={160}
                value={pickupAddress}
                onChange={(e) => setPickupAddress(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  {tr('Horaires d’ouverture', 'Opening hours', 'ساعات العمل')}
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={100}
                  value={openingHours}
                  onChange={(e) => setOpeningHours(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  {tr('Visibilité vitrine', 'Storefront visibility', 'ظهور الواجهة')}
                </label>
                <select
                  value={storeStatus}
                  onChange={(e) => setStoreStatus(e.target.value === 'PAUSED' ? 'PAUSED' : 'ACTIVE')}
                  className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white"
                >
                  <option value="ACTIVE">{tr('Ouvert dans Équipement', 'Open in Gear', 'مفتوح في قسم المعدات')}</option>
                  <option value="PAUSED">{tr('Fermé / En pause', 'Closed / Paused', 'مغلق / متوقف مؤقتاً')}</option>
                </select>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-stone-50 dark:bg-slate-950/60 border border-stone-200 dark:border-white/10 space-y-2.5">
              <label className="flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
                <span>{tr('Proposer la livraison coursier locale', 'Offer local courier delivery', 'توفير التوصيل المحلي')}</span>
                <input
                  type="checkbox"
                  checked={deliveryAvailable}
                  onChange={(e) => setDeliveryAvailable(e.target.checked)}
                  className="w-4 h-4 accent-amber-600"
                />
              </label>

              {deliveryAvailable && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                      {tr('Frais livraison (FCFA)', 'Delivery fee (FCFA)', 'رسوم التوصيل (فرنك)')}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100000}
                      value={deliveryFee}
                      onChange={(e) => setDeliveryFee(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 text-xs font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                      {tr('Zones desservies', 'Service areas', 'مناطق التوصيل')}
                    </label>
                    <input
                      type="text"
                      maxLength={160}
                      value={deliveryZones}
                      onChange={(e) => setDeliveryZones(e.target.value)}
                      placeholder="Libreville, Akanda, Owendo"
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 text-xs"
                    />
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                {tr('Présentation du magasin & services', 'Store description & services', 'وصف المتجر والخدمات')}
              </label>
              <textarea
                rows={3}
                required
                minLength={5}
                maxLength={600}
                value={storeDescription}
                onChange={(e) => setStoreDescription(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white resize-none"
              />
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                  {tr('Choisir un logo boutique MANGOREMA', 'Choose a MANGOREMA store logo', 'اختر شعار المتجر')}
                </label>
                {logoUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setLogoUrl('');
                      setLogoBroken(false);
                    }}
                    className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  >
                    {tr('Retirer', 'Clear', 'مسح')}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {PRESET_SHOP_LOGOS.map((preset) => {
                  const isSelected =
                    logoUrl === preset.imageUrl ||
                    logoUrl.includes(preset.keyFragment) ||
                    logoUrl === preset.id;
                  const label =
                    lang === 'en' ? preset.labelEn : lang === 'ar' ? preset.labelAr : preset.labelFr;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setLogoUrl(preset.imageUrl);
                        setLogoBroken(false);
                      }}
                      title={label}
                      aria-pressed={isSelected}
                      className={`group rounded-2xl p-1.5 border text-center transition flex flex-col items-center gap-1.5 ${
                        isSelected
                          ? 'bg-amber-500/15 border-amber-500 ring-2 ring-amber-500/40'
                          : 'bg-stone-50 dark:bg-slate-950 border-stone-200 dark:border-white/10 hover:border-amber-500/50'
                      }`}
                    >
                      <div className="w-full aspect-square rounded-xl overflow-hidden bg-slate-900 border border-stone-200/70 dark:border-white/10">
                        <img
                          src={preset.imageUrl}
                          alt={label}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                      </div>
                      <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-300 line-clamp-1 w-full">
                        {label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-500 block mb-1">
                  {tr(
                    'Ou URL personnalisée (HTTPS optionnel)',
                    'Or custom logo URL (optional HTTPS)',
                    'أو رابط شعار مخصص (اختياري)'
                  )}
                </label>
                <input
                  type="text"
                  maxLength={500}
                  value={logoUrl}
                  onChange={(e) => {
                    setLogoUrl(e.target.value);
                    setLogoBroken(false);
                  }}
                  placeholder="https://..."
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Private Store Settlement Settings */}
          <div className="glass-card rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>{tr('Compte de reversement magasin (90%)', 'Store payout account (90%)', 'حساب تحويل أرباح المتجر (90%)')}</span>
              </h3>
              <span className="text-[10px] font-semibold text-slate-500">
                {tr('Privé · Non public', 'Private · Not public', 'خاص · غير عام')}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {(['AIRTEL', 'MOOV', 'GHETTOPAY', 'BANK'] as const).map((op) => (
                <button
                  key={op}
                  type="button"
                  onClick={() => setPayoutOperator(op)}
                  className={`min-h-[38px] rounded-xl text-[11px] font-bold border transition ${
                    payoutOperator === op
                      ? 'copper-gradient text-slate-950 border-amber-400 shadow'
                      : 'glass-surface text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {op === 'AIRTEL'
                    ? 'Airtel Money'
                    : op === 'MOOV'
                    ? 'Moov Money'
                    : op === 'GHETTOPAY'
                    ? 'GhettoPay'
                    : tr('Virement', 'Bank transfer', 'تحويل بنكي')}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  {tr('N° Marchand / Mobile Money', 'Merchant / Mobile Money No.', 'رقم التاجر / الدفع عبر الهاتف')}
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={payoutPhone}
                  onChange={(e) => setPayoutPhone(e.target.value)}
                  placeholder="+241 74 00 00 00"
                  className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs font-mono"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  {tr('RCCM / NIF Magasin', 'Business Reg / Tax ID', 'السجل التجاري / الرقم الضريبي')}
                </label>
                <input
                  type="text"
                  maxLength={64}
                  value={regNumber}
                  onChange={(e) => setRegNumber(e.target.value)}
                  placeholder="GA-LBV-01-..."
                  className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs font-mono"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                {tr('Téléphone SAV / Gérant interne', 'Internal Support / Manager Phone', 'هاتف خدمة العملاء / المدير الداخلي')}
              </label>
              <input
                type="text"
                maxLength={80}
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                placeholder={tr('Contact interne SAV', 'Internal support contact', 'جهة اتصال الدعم الداخلي')}
                className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs"
              />
            </div>

            <label className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-stone-50 dark:bg-slate-950/70 border border-stone-200 dark:border-white/10 text-xs cursor-pointer">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {tr(
                  'Validation automatique des retraits quand le stock est suffisant',
                  'Auto-confirm pickups when stock is sufficient',
                  'تأكيد الاستلام تلقائياً عند توفر المخزون'
                )}
              </span>
              <input
                type="checkbox"
                checked={autoAccept}
                onChange={(e) => setAutoAccept(e.target.checked)}
                className="w-4 h-4 accent-amber-600"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={isSavingStore}
            className="w-full min-h-[46px] py-3 copper-gradient text-slate-950 font-black rounded-2xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg disabled:opacity-50 transition"
          >
            <Save className="w-4 h-4" />
            <span>
              {isSavingStore
                ? tr('Enregistrement...', 'Saving...', 'جارٍ الحفظ...')
                : tr('Enregistrer ma Version Magasin', 'Save Store Edition', 'حفظ نسخة المتجر')}
            </span>
          </button>
        </form>
      )}
    </div>
  );
};
