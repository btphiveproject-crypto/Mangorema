import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Binoculars,
  Bus,
  CalendarCheck,
  Camera,
  Check,
  CheckCircle2,
  Compass,
  Eye,
  Feather,
  Leaf,
  LogIn,
  MapPin,
  Navigation,
  PauseCircle,
  PlayCircle,
  Plus,
  QrCode,
  Radio,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
  WifiOff,
} from 'lucide-react';
import {
  BoardingCheckinMethod,
  BoardingCheckinRecord,
  Booking,
  BusinessSettlementSettings,
  FulfillmentStatus,
  MarketplaceOrder,
  ProfessionalProfile,
  ProfessionalSpecialty,
  ProTabType,
  ShuttleLiveLocation,
  ShuttleService,
  ShuttleStopOption,
  VendorListing,
  VendorListingKind,
  VendorOrderFulfillment,
} from '../../types';
import { buildBoardingManifest } from '../../utils/qrCheckin';
import {
  GABON_LANGUAGES_PRESETS,
  GABON_PARKS_PRESETS,
  PRO_SPECIALTIES,
} from '../../data/partnerSpecialties';
import { sanitizeImageUrl } from '../../utils/urlSecurity';
import { formatCoordsPair, resolveParkCoords } from '../../utils/activityLocation';
import {
  PROVINCIAL_ROUTE_TEMPLATES,
  ProvincialRouteTemplate,
  isDriverTrackingWindowOpen,
} from '../../utils/shuttleFilters';
import { useLanguage } from '../../contexts/LanguageContext';
import { getLocalizedSpecialtyLabel } from '../../i18n/catalogTranslations';
import { DRIVER_AVATAR_PRESETS } from '../../data/shuttleDriverAvatars';
import { PRO_AVATAR_PRESETS } from '../../data/proAvatars';
import { ShuttleDriverAvatar, VehiclePlateBadge } from '../ShuttleDriverBadge';

interface ProfessionalWorkspaceProps {
  activeTab: ProTabType;
  onChangeTab: (tab: ProTabType) => void;
  onSwitchToExplorer: () => void;
  authUser: {
    uid: string;
    email: string | null;
    displayName: string | null;
    photoURL?: string | null;
  } | null;
  onSignInGoogle: () => void;
  proProfile: ProfessionalProfile | null;
  settlementSettings: BusinessSettlementSettings | null;
  myListings: VendorListing[];
  orders: MarketplaceOrder[];
  bookings: Booking[];
  onSaveProProfile: (profile: Omit<ProfessionalProfile, 'ownerUserId' | 'createdAtMs'>) => Promise<void>;
  onSaveSettlementSettings: (settings: Omit<BusinessSettlementSettings, 'userId'>) => Promise<void>;
  onCreateListing: (payload: {
    listingKind: VendorListingKind;
    ownerRole: 'pro';
    specialtyTag?: string;
    title: string;
    category: string;
    location: string;
    locationEnabled?: boolean;
    lat?: number;
    lng?: number;
    price: number;
    stockOrCapacity: number;
    description: string;
  }) => Promise<void>;
  onUpdateListing: (listing: VendorListing) => Promise<void>;
  onDeleteListing: (listingId: string) => Promise<void>;
  vendorOrders?: VendorOrderFulfillment[];
  onUpdateVendorOrderStatus?: (orderId: string, nextStatus: FulfillmentStatus) => Promise<void>;
  shuttles?: ShuttleService[];
  shuttleLiveLocations?: ShuttleLiveLocation[];
  onUpsertShuttleSchedule?: (shuttle: ShuttleService) => Promise<void>;
  onDeleteShuttleSchedule?: (shuttleId: string) => Promise<void>;
  onToggleShuttleGpsTracking?: (shuttle: ShuttleService, enable: boolean) => Promise<void>;
  activeTrackingShuttleId?: string | null;
  boardingCheckins?: BoardingCheckinRecord[];
  onValidateBoardingQr?: (payload: {
    qrOrRef: string;
    shuttleId?: string;
    method?: BoardingCheckinMethod;
    eventTitle?: string;
    passengerLabel?: string;
  }) => Promise<{ ok: boolean; offline?: boolean; refNumber?: string; message: string }>;
  isOnline?: boolean;
}

export const ProfessionalWorkspace: React.FC<ProfessionalWorkspaceProps> = ({
  activeTab,
  onChangeTab,
  onSwitchToExplorer,
  authUser,
  onSignInGoogle,
  proProfile,
  settlementSettings,
  myListings,
  orders,
  bookings,
  onSaveProProfile,
  onSaveSettlementSettings,
  onCreateListing,
  onUpdateListing,
  onDeleteListing,
  vendorOrders = [],
  onUpdateVendorOrderStatus,
  shuttles = [],
  shuttleLiveLocations = [],
  onUpsertShuttleSchedule,
  onDeleteShuttleSchedule,
  onToggleShuttleGpsTracking,
  activeTrackingShuttleId = null,
  boardingCheckins = [],
  onValidateBoardingQr,
  isOnline = true,
}) => {
  const { lang, locale, tr } = useLanguage();

  const availabilityOptions = useMemo(
    () => [
      {
        id: 'DISPONIBLE' as ProfessionalProfile['availability'],
        label: tr('Disponible', 'Available', 'متاح'),
        desc: tr('Réservation immédiate ouverte', 'Instant booking open', 'الحجز الفوري مفتوح'),
      },
      {
        id: 'SUR_DEMANDE_24H' as ProfessionalProfile['availability'],
        label: tr('Sur demande 24h', 'On request 24h', 'عند الطلب 24 ساعة'),
        desc: tr('Validation créneau sous 24h', 'Slot confirmed within 24h', 'تأكيد الموعد خلال 24 ساعة'),
      },
      {
        id: 'COMPLET' as ProfessionalProfile['availability'],
        label: tr('Complet / Terrain', 'Full / In field', 'مكتمل / في الميدان'),
        desc: tr('Indisponible temporairement', 'Temporarily unavailable', 'غير متاح مؤقتًا'),
      },
    ],
    [tr]
  );

  // Profile Form State
  const [displayName, setDisplayName] = useState(
    proProfile?.displayName || authUser?.displayName || tr('Guide Naturaliste Gabon', 'Gabon Naturalist Guide', 'مرشد طبيعي في الغابون')
  );
  const [specialty, setSpecialty] = useState<ProfessionalSpecialty>(
    proProfile?.specialty || 'guide_anpn'
  );
  const [customSpecialty, setCustomSpecialty] = useState(proProfile?.customSpecialty || '');
  const [title, setTitle] = useState(
    proProfile?.title || PRO_SPECIALTIES[0].defaultTitle
  );
  const [anpnCertified, setAnpnCertified] = useState<boolean>(
    proProfile?.anpnCertified ?? Boolean(proProfile?.anpnLicense)
  );
  const [anpnLicense, setAnpnLicense] = useState(proProfile?.anpnLicense || '');
  const [outingsCount, setOutingsCount] = useState<string>(
    String(proProfile?.outingsCount ?? 0)
  );
  const [certificationsText, setCertificationsText] = useState(
    (proProfile?.certifications || ['Secourisme Forêt PSC1', 'Charte Écoguide ANPN']).join(', ')
  );
  const [selectedParks, setSelectedParks] = useState<string[]>(
    proProfile?.parks || ['Parc National de la Mondah', 'Cap Estérias']
  );
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(
    proProfile?.languages || ['Français', 'Anglais']
  );
  const [expertiseText, setExpertiseText] = useState(
    (proProfile?.expertiseTags || PRO_SPECIALTIES[0].defaultTags).join(', ')
  );
  const [dayRate, setDayRate] = useState(String(proProfile?.dayRate ?? 30000));
  const [availability, setAvailability] = useState<ProfessionalProfile['availability']>(
    proProfile?.availability || 'DISPONIBLE'
  );
  const [availableDates, setAvailableDates] = useState<string[]>(
    proProfile?.availableDates || []
  );
  const [availabilityNote, setAvailabilityNote] = useState(
    proProfile?.availabilityNote ||
      tr(
        'Disponible ce week-end pour sorties privées et repérages',
        'Available this weekend for private expeditions and scouting',
        'متاح نهاية هذا الأسبوع للرحلات الخاصة والاستكشاف'
      )
  );
  const [bio, setBio] = useState(
    proProfile?.bio ||
      tr(
        'Accompagnateur de terrain spécialisé dans la découverte respectueuse des parcs nationaux gabonais et le suivi naturaliste.',
        'Field guide specialized in respectful discovery of Gabon national parks and wildlife tracking.',
        'مرشد ميداني متخصص في استكشاف المحميات الوطنية الغابونية ومراقبة الحياة البرية.'
      )
  );
  const [photoUrl, setPhotoUrl] = useState(proProfile?.photoUrl || authUser?.photoURL || '');
  const [profileStatus, setProfileStatus] = useState<'ACTIVE' | 'PAUSED'>(
    proProfile?.status || 'ACTIVE'
  );

  // Private Settlement Form State
  const [payoutOperator, setPayoutOperator] = useState<'AIRTEL' | 'MOOV' | 'GHETTOPAY' | 'BANK'>(
    settlementSettings?.payoutOperator || 'AIRTEL'
  );
  const [payoutPhone, setPayoutPhone] = useState(settlementSettings?.payoutAccountPhone || '');
  const [regNumber, setRegNumber] = useState(settlementSettings?.businessRegNumber || '');
  const [emergencyContact, setEmergencyContact] = useState(settlementSettings?.emergencyContact || '');
  const [autoAccept, setAutoAccept] = useState(settlementSettings?.autoAcceptBookings ?? true);

  // New Guided Expedition Offer Form State
  const [offerTitle, setOfferTitle] = useState('');
  const [offerSpecialtyTag, setOfferSpecialtyTag] = useState('Ornithologie');
  const [offerPark, setOfferPark] = useState(GABON_PARKS_PRESETS[0]);
  const [offerLocationEnabled, setOfferLocationEnabled] = useState(true);
  const [offerLat, setOfferLat] = useState(() => String(resolveParkCoords(GABON_PARKS_PRESETS[0])[0]));
  const [offerLng, setOfferLng] = useState(() => String(resolveParkCoords(GABON_PARKS_PRESETS[0])[1]));
  const [isLocatingOffer, setIsLocatingOffer] = useState(false);
  const [offerPrice, setOfferPrice] = useState('35000');
  const [offerCapacity, setOfferCapacity] = useState('6');
  const [offerDescription, setOfferDescription] = useState('');

  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingOffer, setIsSavingOffer] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [avatarBroken, setAvatarBroken] = useState(false);

  // Transporter Provincial Route & Shuttle Schedule State
  const initialTpl = PROVINCIAL_ROUTE_TEMPLATES[0];
  const [selectedTplId, setSelectedTplId] = useState<string>(initialTpl.id);
  const [shuttleType, setShuttleType] = useState<string>(initialTpl.type);
  const [shuttleModel, setShuttleModel] = useState<string>(initialTpl.model);
  const [shuttleDepHub, setShuttleDepHub] = useState<string>(initialTpl.departureHub);
  const [shuttleDestHub, setShuttleDestHub] = useState<string>(initialTpl.destinationHub);
  const [shuttleDepPoint, setShuttleDepPoint] = useState<string>(initialTpl.departurePoint);
  const [shuttleDestination, setShuttleDestination] = useState<string>(initialTpl.destination);
  const [shuttleDepTime, setShuttleDepTime] = useState<string>(initialTpl.defaultDepartureTime);
  const [shuttleReturnTime, setShuttleReturnTime] = useState<string>('17h00');
  const [shuttleDepDate, setShuttleDepDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [shuttlePrice, setShuttlePrice] = useState<string>(String(initialTpl.defaultPrice));
  const [shuttleTotalSeats, setShuttleTotalSeats] = useState<string>(String(initialTpl.defaultTotalSeats));
  const [shuttleDriverName, setShuttleDriverName] = useState<string>(
    proProfile?.displayName || authUser?.displayName || 'Transporteur Partenaire'
  );
  const [shuttleDriverPhone, setShuttleDriverPhone] = useState<string>('+241 74 00 00 00');
  const [shuttleDriverPhoto, setShuttleDriverPhoto] = useState<string>(DRIVER_AVATAR_PRESETS[0].url);
  const [shuttleVehiclePlate, setShuttleVehiclePlate] = useState<string>(initialTpl.defaultVehiclePlate);
  const [shuttleVehicleType, setShuttleVehicleType] = useState<string>(initialTpl.defaultVehicleType);
  const [shuttleStopsDetail, setShuttleStopsDetail] = useState<ShuttleStopOption[]>(
    initialTpl.pickupStopsDetail
  );
  const [shuttleRouteCoords, setShuttleRouteCoords] = useState<[number, number][]>(
    initialTpl.routeCoords
  );
  const [shuttleDepCoords, setShuttleDepCoords] = useState<[number, number]>(
    initialTpl.departureCoords
  );
  const [shuttleDestCoords, setShuttleDestCoords] = useState<[number, number]>(
    initialTpl.destinationCoords
  );
  const [isSavingShuttle, setIsSavingShuttle] = useState(false);

  // QR Pass Boarding Scanner & Manifest State
  const [selectedManifestShuttleId, setSelectedManifestShuttleId] = useState<string>('');
  const [qrInputText, setQrInputText] = useState<string>('');
  const [isValidatingQr, setIsValidatingQr] = useState<boolean>(false);
  const [isCameraScanning, setIsCameraScanning] = useState<boolean>(false);
  const [qrFeedback, setQrFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const qrVideoRef = React.useRef<HTMLVideoElement | null>(null);
  const qrStreamRef = React.useRef<MediaStream | null>(null);

  const supportsBarcodeDetector = useMemo(
    () =>
      typeof window !== 'undefined' &&
      'BarcodeDetector' in window &&
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia),
    []
  );

  // Sync incoming Firestore profile cleanly when loaded/updated
  useEffect(() => {
    if (!proProfile) return;
    setDisplayName(proProfile.displayName);
    setSpecialty(proProfile.specialty);
    setCustomSpecialty(proProfile.customSpecialty || '');
    setTitle(proProfile.title);
    setAnpnCertified(proProfile.anpnCertified ?? Boolean(proProfile.anpnLicense));
    setAnpnLicense(proProfile.anpnLicense || '');
    setOutingsCount(String(proProfile.outingsCount ?? 0));
    setCertificationsText(proProfile.certifications.join(', '));
    setSelectedParks(proProfile.parks);
    setSelectedLanguages(proProfile.languages);
    setExpertiseText(proProfile.expertiseTags.join(', '));
    setDayRate(String(proProfile.dayRate));
    setAvailability(proProfile.availability);
    setAvailableDates(proProfile.availableDates || []);
    setAvailabilityNote(proProfile.availabilityNote || '');
    setBio(proProfile.bio);
    setPhotoUrl(proProfile.photoUrl || '');
    setProfileStatus(proProfile.status);
    setAvatarBroken(false);
  }, [proProfile]);

  const upcomingDateWindow = useMemo(() => {
    const base = new Date();
    return Array.from({ length: 14 }, (_, idx) => {
      const d = new Date(base.getTime() + idx * 86400000);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString(locale, { weekday: 'short', day: '2-digit', month: 'short' });
      return { iso, label };
    });
  }, [locale]);

  const toggleAvailableDate = async (iso: string, persistImmediately = false) => {
    const next = availableDates.includes(iso)
      ? availableDates.filter((d) => d !== iso)
      : [...availableDates, iso].sort().slice(0, 31);
    setAvailableDates(next);
    if (persistImmediately && proProfile) {
      try {
        await onSaveProProfile({
          ...proProfile,
          availableDates: next,
        });
      } catch {
        // Handled on next manual save
      }
    }
  };

  useEffect(() => {
    if (!settlementSettings) return;
    setPayoutOperator(settlementSettings.payoutOperator);
    setPayoutPhone(settlementSettings.payoutAccountPhone);
    setRegNumber(settlementSettings.businessRegNumber || '');
    setEmergencyContact(settlementSettings.emergencyContact || '');
    setAutoAccept(settlementSettings.autoAcceptBookings);
  }, [settlementSettings]);

  const myActivityListings = useMemo(
    () => myListings.filter((l) => l.listingKind === 'activity'),
    [myListings]
  );

  const routedProOrders = useMemo(
    () => vendorOrders.filter((vo) => vo.items.some((it) => it.kind === 'activity')),
    [vendorOrders]
  );

  const routedProOrderIds = useMemo(
    () => new Set(routedProOrders.map((vo) => vo.orderId)),
    [routedProOrders]
  );

  const proMissionsFromOrders = useMemo(() => {
    const ownedIds = new Set(myActivityListings.map((l) => l.id));
    return orders.filter(
      (o) =>
        !routedProOrderIds.has(o.id) &&
        o.items.some((item) => item.kind === 'activity' && (ownedIds.has(item.refId) || myActivityListings.length === 0))
    );
  }, [orders, myActivityListings, routedProOrderIds]);

  const proBookings = useMemo(() => {
    const ownedIds = new Set(myActivityListings.map((l) => l.id));
    return bookings.filter(
      (b) =>
        (b.eventId && ownedIds.has(b.eventId)) ||
        (proProfile && b.eventTitle.toLowerCase().includes(proProfile.displayName.toLowerCase())) ||
        b.guideIncluded
    );
  }, [bookings, myActivityListings, proProfile]);

  const boardingManifest = useMemo(
    () =>
      buildBoardingManifest({
        proBookings,
        routedProOrders,
        shuttles,
        checkins: boardingCheckins,
        selectedShuttleId: selectedManifestShuttleId || undefined,
      }),
    [proBookings, routedProOrders, shuttles, boardingCheckins, selectedManifestShuttleId]
  );

  const stopCameraScanner = React.useCallback(() => {
    if (qrStreamRef.current) {
      qrStreamRef.current.getTracks().forEach((trck) => trck.stop());
      qrStreamRef.current = null;
    }
    if (qrVideoRef.current) {
      qrVideoRef.current.srcObject = null;
    }
    setIsCameraScanning(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCameraScanner();
    };
  }, [stopCameraScanner]);

  useEffect(() => {
    if (activeTab !== 'pro_bookings' && isCameraScanning) {
      stopCameraScanner();
    }
  }, [activeTab, isCameraScanning, stopCameraScanner]);

  const handleValidateQrInput = async (
    rawInput: string,
    method: BoardingCheckinMethod = 'MANUAL_REF',
    overrideMeta?: { eventTitle?: string; passengerLabel?: string; shuttleId?: string }
  ) => {
    const clean = rawInput.trim();
    if (!clean || !onValidateBoardingQr || isValidatingQr) return;
    setIsValidatingQr(true);
    setQrFeedback(null);
    try {
      const res = await onValidateBoardingQr({
        qrOrRef: clean,
        shuttleId: overrideMeta?.shuttleId || selectedManifestShuttleId || undefined,
        method,
        eventTitle: overrideMeta?.eventTitle,
        passengerLabel: overrideMeta?.passengerLabel,
      });
      setQrFeedback({ ok: res.ok, msg: res.message });
      if (res.ok && method !== 'MANUAL_REF') {
        stopCameraScanner();
      }
      if (res.ok && rawInput === qrInputText) {
        setQrInputText('');
      }
    } catch (err: unknown) {
      setQrFeedback({
        ok: false,
        msg:
          err instanceof Error
            ? err.message
            : tr('Impossible de valider ce QR Pass.', 'Unable to validate this QR Pass.', 'تعذر التحقق من تصريح QR.'),
      });
    } finally {
      setIsValidatingQr(false);
    }
  };

  const handleStartCameraScanner = async () => {
    if (!supportsBarcodeDetector) {
      setQrFeedback({
        ok: false,
        msg: tr(
          'Scanner caméra natif indisponible sur ce navigateur — saisissez la référence MANG-... ci-dessous.',
          'Native camera scanner unavailable on this browser — enter MANG-... reference below.',
          'ماسح الكاميرا غير متاح في هذا المتصفح — أدخل الرمز المرجعي أدناه.'
        ),
      });
      return;
    }
    setQrFeedback(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      qrStreamRef.current = stream;
      setIsCameraScanning(true);
      await new Promise((r) => setTimeout(r, 80));
      const videoEl = qrVideoRef.current;
      if (!videoEl) {
        stopCameraScanner();
        return;
      }
      videoEl.srcObject = stream;
      await videoEl.play();

      const DetectorCtor = (
        window as unknown as {
          BarcodeDetector?: new (opts: { formats: string[] }) => {
            detect: (src: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
          };
        }
      ).BarcodeDetector;
      if (!DetectorCtor) {
        stopCameraScanner();
        return;
      }
      const detector = new DetectorCtor({ formats: ['qr_code'] });

      const scanFrame = async () => {
        if (!qrStreamRef.current || !qrVideoRef.current) return;
        try {
          const codes = await detector.detect(qrVideoRef.current);
          const first = codes.find((c) => typeof c.rawValue === 'string' && c.rawValue.trim().length >= 3);
          if (first?.rawValue) {
            setQrInputText(first.rawValue);
            await handleValidateQrInput(first.rawValue, 'QR_CAMERA');
            return;
          }
        } catch {
          // Ignore single frame detection failures
        }
        if (qrStreamRef.current) {
          requestAnimationFrame(() => {
            void scanFrame();
          });
        }
      };
      requestAnimationFrame(() => {
        void scanFrame();
      });
    } catch {
      stopCameraScanner();
      setQrFeedback({
        ok: false,
        msg: tr(
          'Accès caméra refusé ou indisponible. Utilisez la saisie manuelle de référence.',
          'Camera permission denied or unavailable. Use manual reference entry.',
          'تم رفض إذن الكاميرا. استخدم الإدخال اليدوي للمرجع.'
        ),
      });
    }
  };

  const financials = useMemo(() => {
    const validRouted = routedProOrders.filter((vo) => vo.paymentStatus !== 'REFUNDED');
    const validLocalOrders = proMissionsFromOrders.filter((o) => o.paymentStatus !== 'REFUNDED');
    const routedGross = validRouted.reduce((s, vo) => s + vo.grossSubtotal, 0);
    const localGrossOrders = validLocalOrders.reduce((s, o) => s + o.itemsSubtotal, 0);
    const bookingsSum = proBookings.reduce((s, b) => s + (b.guideIncluded ? 2500 : 0), 0);
    const gross = routedGross + localGrossOrders + bookingsSum;

    const routedCommission = validRouted.reduce((s, vo) => s + vo.commissionAmount, 0);
    const localCommission = Math.round((localGrossOrders + bookingsSum) * 0.1);
    const commission = routedCommission + localCommission;

    const routedNet = validRouted.reduce((s, vo) => s + vo.netAmount, 0);
    const localNet = localGrossOrders + bookingsSum - localCommission;
    const net = routedNet + localNet;

    return {
      gross,
      commission,
      net,
      activeOffers: myActivityListings.filter((l) => l.status === 'ACTIVE').length,
      missionsCount: validRouted.length + validLocalOrders.length + proBookings.length,
    };
  }, [routedProOrders, proMissionsFromOrders, proBookings, myActivityListings]);

  const activeSpecialtyLabel = getLocalizedSpecialtyLabel(specialty, lang, customSpecialty);
  const safeAvatarUrl = photoUrl ? sanitizeImageUrl(photoUrl) : '';

  const showNotice = (ok: boolean, msg: string) => {
    setFeedback({ ok, msg });
    setTimeout(() => setFeedback(null), 4000);
  };

  const applyProvincialTemplate = (tpl: ProvincialRouteTemplate) => {
    setSelectedTplId(tpl.id);
    setShuttleType(tpl.type);
    setShuttleModel(tpl.model);
    setShuttleDepHub(tpl.departureHub);
    setShuttleDestHub(tpl.destinationHub);
    setShuttleDepPoint(tpl.departurePoint);
    setShuttleDestination(tpl.destination);
    setShuttleDepTime(tpl.defaultDepartureTime);
    setShuttlePrice(String(tpl.defaultPrice));
    setShuttleTotalSeats(String(tpl.defaultTotalSeats));
    setShuttleStopsDetail(tpl.pickupStopsDetail);
    setShuttleRouteCoords(tpl.routeCoords);
    setShuttleDepCoords(tpl.departureCoords);
    setShuttleDestCoords(tpl.destinationCoords);
    setShuttleVehiclePlate(tpl.defaultVehiclePlate);
    setShuttleVehicleType(tpl.defaultVehicleType);
  };

  const handlePublishShuttleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpsertShuttleSchedule) return;
    if (!authUser) {
      onSignInGoogle();
      return;
    }
    const basePrice = Math.max(500, Math.round(Number(shuttlePrice) || 5000));
    const seats = Math.max(1, Math.min(60, Math.round(Number(shuttleTotalSeats) || 12)));
    const newId = `shut-pro-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

    setIsSavingShuttle(true);
    try {
      const normalizedStops: ShuttleStopOption[] =
        shuttleStopsDetail.length > 0
          ? shuttleStopsDetail.map((st, idx) => ({
              ...st,
              id: `${newId}-s${idx}`,
              segmentPrice: idx === 0 ? basePrice : st.segmentPrice,
            }))
          : [
              {
                id: `${newId}-s0`,
                name: shuttleDepPoint.trim(),
                coords: shuttleDepCoords,
                pickupTime: shuttleDepTime.trim() || '07h00',
                segmentPrice: basePrice,
                isHub: true,
              },
            ];

      await onUpsertShuttleSchedule({
        id: newId,
        type: shuttleType.trim() || 'Minibus 15 places',
        model: shuttleModel.trim() || 'Navette Provinciale',
        departurePoint: shuttleDepPoint.trim(),
        destination: shuttleDestination.trim(),
        departureHub: shuttleDepHub.trim() || shuttleDepPoint.trim(),
        destinationHub: shuttleDestHub.trim() || shuttleDestination.trim(),
        pickupStops: normalizedStops.map((s) => s.name),
        pickupStopsDetail: normalizedStops,
        routeCoords: shuttleRouteCoords,
        departureCoords: shuttleDepCoords,
        destinationCoords: shuttleDestCoords,
        departureTime: shuttleDepTime.trim() || '07h00',
        returnTime: shuttleReturnTime.trim() || '17h00',
        departureDateIso: shuttleDepDate || undefined,
        price: basePrice,
        totalSeats: seats,
        bookedSeats: 0,
        driverName: shuttleDriverName.trim() || authUser.displayName || 'Chauffeur',
        driverPhone: shuttleDriverPhone.trim() || '+241 74 00 00 00',
        driverPhoto: sanitizeImageUrl(shuttleDriverPhoto, { allowDataImage: false, fallback: '' }) || undefined,
        vehiclePlate: shuttleVehiclePlate.trim().toUpperCase() || undefined,
        vehicleType: shuttleVehicleType.trim() || shuttleType.trim() || 'Minibus 15 places',
        vehicleStatus: seats <= 3 ? 'Dernières places' : 'Confirmé',
        partnerOwnerId: authUser.uid,
        partnerName: proProfile?.displayName || authUser.displayName || 'Transporteur MANGOREMA',
        isProvincialRoute: true,
        gpsTrackingEnabled: false,
      });
      showNotice(
        true,
        tr(
          `Départ ${shuttleDepHub} → ${shuttleDestHub} publié sur Transport & Carte.`,
          `Route ${shuttleDepHub} → ${shuttleDestHub} published to Transports & Map.`,
          `تم نشر الرحلة ${shuttleDepHub} ← ${shuttleDestHub} في النقل والخريطة.`
        )
      );
    } catch (err) {
      showNotice(
        false,
        err instanceof Error
          ? err.message
          : tr('Impossible de publier ce départ.', 'Unable to publish departure.', 'تعذر نشر الرحلة.')
      );
    } finally {
      setIsSavingShuttle(false);
    }
  };

  const handleSelectSpecialtyPreset = (nextSpec: ProfessionalSpecialty) => {
    setSpecialty(nextSpec);
    const preset = PRO_SPECIALTIES.find((p) => p.id === nextSpec);
    if (preset) {
      if (!proProfile || title === PRO_SPECIALTIES.find((p) => p.id === specialty)?.defaultTitle) {
        setTitle(preset.defaultTitle);
      }
      if (!proProfile) {
        setExpertiseText(preset.defaultTags.join(', '));
      }
      setOfferSpecialtyTag(preset.shortLabel);
    }
  };

  const togglePark = (park: string) => {
    setSelectedParks((prev) =>
      prev.includes(park) ? prev.filter((p) => p !== park) : prev.length < 10 ? [...prev, park] : prev
    );
  };

  const toggleLanguage = (itemLang: string) => {
    setSelectedLanguages((prev) =>
      prev.includes(itemLang) ? prev.filter((l) => l !== itemLang) : prev.length < 8 ? [...prev, itemLang] : prev
    );
  };

  const handleQuickAvailabilityChange = async (nextAvail: ProfessionalProfile['availability']) => {
    setAvailability(nextAvail);
    if (!proProfile) return;
    try {
      await onSaveProProfile({
        ...proProfile,
        availability: nextAvail,
        availableDates,
      });
      const label =
        nextAvail === 'DISPONIBLE'
          ? tr('Disponible', 'Available', 'متاح')
          : nextAvail === 'SUR_DEMANDE_24H'
          ? tr('Sur demande 24h', 'On request 24h', 'عند الطلب 24س')
          : tr('Complet', 'Full', 'مكتمل');
      showNotice(
        true,
        tr(
          `Disponibilité mise à jour : ${label}`,
          `Availability updated: ${label}`,
          `تم تحديث التوفر: ${label}`
        )
      );
    } catch (err) {
      showNotice(
        false,
        err instanceof Error
          ? err.message
          : tr('Erreur mise à jour statut.', 'Error updating status.', 'خطأ في تحديث الحالة.')
      );
    }
  };

  const handleSaveProfileForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (displayName.trim().length < 2 || bio.trim().length < 10) {
      showNotice(
        false,
        tr(
          'Indiquez un nom (>= 2 car.) et une bio terrain (>= 10 car.).',
          'Please enter a name (>= 2 chars) and field bio (>= 10 chars).',
          'أدخل اسمًا (حرفان على الأقل) ونبذة ميدانية (10 أحرف).'
        )
      );
      return;
    }
    if (specialty === 'autre' && !customSpecialty.trim()) {
      showNotice(
        false,
        tr(
          'Précisez votre spécialité personnalisée.',
          'Please specify your custom specialty.',
          'يرجى تحديد تخصصك المخصص.'
        )
      );
      return;
    }

    setIsSavingProfile(true);
    try {
      const profileId = proProfile?.id || (authUser ? `pro_${authUser.uid}` : 'pro_preview_local');
      await onSaveProProfile({
        id: profileId,
        displayName: displayName.trim(),
        specialty,
        customSpecialty: specialty === 'autre' ? customSpecialty.trim() : undefined,
        title: title.trim() || activeSpecialtyLabel,
        anpnCertified,
        anpnLicense: anpnCertified ? anpnLicense.trim() || undefined : undefined,
        outingsCount: Math.max(0, Math.min(5000, Math.round(Number(outingsCount) || 0))),
        certifications: certificationsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 8),
        parks: selectedParks.length > 0 ? selectedParks : ['Parc National de la Mondah'],
        languages: selectedLanguages.length > 0 ? selectedLanguages : ['Français'],
        expertiseTags: expertiseText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 10),
        dayRate: Math.max(0, Number(dayRate) || 25000),
        availability,
        availableDates,
        availabilityNote: availabilityNote.trim() || undefined,
        bio: bio.trim(),
        photoUrl: photoUrl.trim() || undefined,
        status: profileStatus,
        createdAtLabel: proProfile?.createdAtLabel || tr("Aujourd'hui", 'Today', 'اليوم'),
      });

      await onSaveSettlementSettings({
        id: 'professional',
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
              'Fiche Pro publiée et synchronisée dans l’annuaire Explorateur.',
              'Pro profile published and synced to the Explorer directory.',
              'تم نشر ملف المحترف ومزامنته في دليل المستكشف.'
            )
          : tr(
              'Brouillon Pro enregistré localement. Connectez Google pour publier en direct.',
              'Pro draft saved locally. Sign in with Google to publish live.',
              'تم حفظ المسودة محليًا. سجل الدخول عبر Google للنشر المباشر.'
            )
      );
    } catch (err) {
      showNotice(
        false,
        err instanceof Error
          ? err.message
          : tr('Échec de l’enregistrement.', 'Failed to save.', 'فشل الحفظ.')
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSelectOfferPark = (nextPark: string) => {
    setOfferPark(nextPark);
    const [pLat, pLng] = resolveParkCoords(nextPark);
    setOfferLat(String(pLat));
    setOfferLng(String(pLng));
  };

  const handleUseCurrentGpsForOffer = () => {
    if (!navigator.geolocation) {
      showNotice(
        false,
        tr(
          'Géolocalisation indisponible sur cet appareil.',
          'Geolocation is unavailable on this device.',
          'تحديد الموقع غير متاح على هذا الجهاز.'
        )
      );
      return;
    }
    setIsLocatingOffer(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocatingOffer(false);
        setOfferLocationEnabled(true);
        setOfferLat(pos.coords.latitude.toFixed(5));
        setOfferLng(pos.coords.longitude.toFixed(5));
        showNotice(
          true,
          tr(
            'Coordonnées GPS actuelles capturées pour cette sortie.',
            'Current GPS coordinates captured for this expedition.',
            'تم التقاط إحداثيات GPS الحالية لهذه الرحلة.'
          )
        );
      },
      () => {
        setIsLocatingOffer(false);
        showNotice(
          false,
          tr(
            'Accès GPS refusé ou indisponible. Coordonnées du parc conservées.',
            'GPS access denied or unavailable. Park coordinates retained.',
            'تم رفض الوصول إلى GPS أو أنه غير متاح. تم الاحتفاظ بإحداثيات المحمية.'
          )
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handlePublishOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (offerTitle.trim().length < 3 || offerDescription.trim().length < 5) {
      showNotice(
        false,
        tr(
          'Titre (>= 3 car.) et description (>= 5 car.) requis.',
          'Title (>= 3 chars) and description (>= 5 chars) required.',
          'العنوان (3 أحرف على الأقل) والوصف (5 أحرف) مطلوبان.'
        )
      );
      return;
    }
    const parsedLat = Number(offerLat);
    const parsedLng = Number(offerLng);
    const [fallbackLat, fallbackLng] = resolveParkCoords(offerPark);
    const validLat =
      Number.isFinite(parsedLat) && parsedLat >= -90 && parsedLat <= 90 ? parsedLat : fallbackLat;
    const validLng =
      Number.isFinite(parsedLng) && parsedLng >= -180 && parsedLng <= 180 ? parsedLng : fallbackLng;

    setIsSavingOffer(true);
    try {
      await onCreateListing({
        listingKind: 'activity',
        ownerRole: 'pro',
        specialtyTag: offerSpecialtyTag || activeSpecialtyLabel,
        title: offerTitle.trim(),
        category: offerSpecialtyTag || activeSpecialtyLabel,
        location: offerPark,
        locationEnabled: offerLocationEnabled,
        lat: validLat,
        lng: validLng,
        price: Math.max(0, Number(offerPrice) || 25000),
        stockOrCapacity: Math.max(1, Number(offerCapacity) || 6),
        description: offerDescription.trim(),
      });
      setOfferTitle('');
      setOfferDescription('');
      showNotice(
        true,
        tr(
          'Sortie guidée publiée dans le calendrier Aventures !',
          'Guided trip published to the Adventures calendar!',
          'تم نشر الرحلة المرشدة في تقويم المغامرات!'
        )
      );
    } catch (err) {
      showNotice(
        false,
        err instanceof Error
          ? err.message
          : tr('Erreur lors de la publication.', 'Error while publishing.', 'خطأ أثناء النشر.')
      );
    } finally {
      setIsSavingOffer(false);
    }
  };

  const renderSpecialtyIcon = (spec: ProfessionalSpecialty) => {
    switch (spec) {
      case 'ornithologue':
        return <Feather className="w-4 h-4" />;
      case 'botaniste':
        return <Leaf className="w-4 h-4" />;
      case 'pisteur':
        return <Binoculars className="w-4 h-4" />;
      case 'photographe':
        return <Eye className="w-4 h-4" />;
      case 'guide_anpn':
      case 'ecoguide':
        return <Compass className="w-4 h-4" />;
      default:
        return <Award className="w-4 h-4" />;
    }
  };

  return (
    <div className="p-4 sm:p-6 pb-24 lg:pb-12 space-y-5">
      {/* Top Identity Strip */}
      <div className="bg-gradient-to-br from-emerald-950 via-[#10261c] to-[#0a130e] text-white rounded-3xl p-4 border border-emerald-500/35 shadow-xl space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 overflow-hidden flex items-center justify-center shrink-0 font-serif-display font-bold text-lg text-emerald-300">
              {safeAvatarUrl && !avatarBroken ? (
                <img
                  src={safeAvatarUrl}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarBroken(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{displayName.slice(0, 2).toUpperCase()}</span>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                {renderSpecialtyIcon(specialty)}
                <span className="truncate">
                  {tr('Version Pro', 'Pro Edition', 'النسخة الاحترافية')} · {activeSpecialtyLabel}
                </span>
              </div>
              <h2 className="font-serif-display text-base font-bold text-white truncate mt-0.5">
                {proProfile?.displayName || displayName}
              </h2>
              <p className="text-[11px] text-emerald-100/80 truncate">
                {anpnLicense ? `${anpnLicense} · ` : ''}
                {Number(dayRate || 0).toLocaleString(locale)} F / {tr('jour', 'day', 'يوم')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSwitchToExplorer}
            className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-bold text-white flex items-center gap-1 shrink-0 transition"
          >
            <Eye className="w-3.5 h-3.5 text-emerald-300" />
            <span>{tr('Annuaire', 'Directory', 'الدليل')}</span>
          </button>
        </div>

        {/* Cloud Auth Callout if Guest */}
        {!authUser && (
          <div className="bg-amber-500/15 border border-amber-400/40 rounded-2xl p-2.5 flex items-center justify-between gap-2 text-[11px]">
            <span className="text-amber-100 leading-snug">
              {tr(
                'Mode aperçu local. Connectez Google pour publier votre fiche Pro sur Firestore.',
                'Local preview mode. Sign in with Google to publish your Pro profile.',
                'وضع المعاينة المحلية. سجّل الدخول عبر Google لنشر ملفك الاحترافي.'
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

      {/* TAB 1: PRO DASHBOARD */}
      {activeTab === 'pro_dashboard' && (
        <div className="space-y-4">
          {/* 1-tap Availability Switcher */}
          <div className="glass-card rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300">
                {tr('Statut de disponibilité terrain', 'Field availability status', 'حالة التوفر الميداني')}
              </h3>
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                {availability === 'DISPONIBLE'
                  ? tr('Ouvert aux réservations', 'Open for bookings', 'مفتوح للحجوزات')
                  : availability === 'SUR_DEMANDE_24H'
                  ? tr('Validation 24h', '24h confirmation', 'تأكيد خلال 24 ساعة')
                  : tr('Agenda complet', 'Schedule full', 'الجدول ممتلئ')}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {availabilityOptions.map((opt) => {
                const active = availability === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleQuickAvailabilityChange(opt.id)}
                    className={`min-h-[42px] px-2 py-2 rounded-xl text-[11px] font-bold border transition text-center ${
                      active
                        ? opt.id === 'DISPONIBLE'
                          ? 'bg-emerald-600 text-white border-emerald-500 shadow'
                          : opt.id === 'SUR_DEMANDE_24H'
                          ? 'bg-amber-500 text-slate-950 border-amber-400 shadow'
                          : 'bg-slate-800 text-white border-slate-600 shadow'
                        : 'glass-surface text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Interactive Date Availability Calendar (14 days) */}
            <div className="pt-2 border-t border-stone-200/70 dark:border-white/10 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <CalendarCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>{tr('Créneaux libres (14 prochains jours)', 'Open dates (next 14 days)', 'الأيام المتاحة (14 يوماً)')}</span>
                </span>
                <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {availableDates.length} {tr('sélectionnés', 'selected', 'محدد')}
                </span>
              </div>
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                {upcomingDateWindow.map((slot) => {
                  const selected = availableDates.includes(slot.iso);
                  return (
                    <button
                      key={slot.iso}
                      type="button"
                      onClick={() => void toggleAvailableDate(slot.iso, true)}
                      className={`min-h-[36px] px-2.5 py-1 rounded-xl text-[11px] font-bold border whitespace-nowrap transition shrink-0 ${
                        selected
                          ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                          : 'glass-surface text-slate-700 dark:text-slate-300 border-stone-200 dark:border-white/10'
                      }`}
                    >
                      {slot.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Pro Financial & Activity KPI Grid */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="glass-card rounded-2xl p-3.5">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px]">
                <span>{tr('Revenus Net Pro (90%)', 'Pro Net Earnings (90%)', 'صافي أرباح المحترف (90%)')}</span>
                <Wallet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <strong className="font-mono text-lg font-black text-emerald-700 dark:text-emerald-400 mt-1 block tabular-nums">
                {financials.net.toLocaleString(locale)} F
              </strong>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                {tr('Commission 10% :', '10% fee:', 'عمولة 10%:')} {financials.commission.toLocaleString(locale)} F
              </span>
            </div>

            <div className="glass-card rounded-2xl p-3.5">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px]">
                <span>{tr('Missions & Sorties', 'Missions & Trips', 'المهام والرحلات')}</span>
                <TrendingUp className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              </div>
              <strong className="font-mono text-lg font-black text-slate-900 dark:text-white mt-1 block tabular-nums">
                {financials.missionsCount} {tr('missions', 'missions', 'مهام')}
              </strong>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                {financials.activeOffers} {tr('sortie(s) active(s) publiée(s)', 'active trip(s) published', 'رحلة(رحلات) نشطة منشورة')}
              </span>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onChangeTab('pro_offers')}
              className="min-h-[48px] p-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow transition active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>{tr('Publier une sortie', 'Publish a trip', 'نشر رحلة')}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('pro_profile')}
              className="min-h-[48px] p-3.5 rounded-2xl glass-card text-slate-800 dark:text-slate-100 font-bold text-xs flex items-center justify-center gap-2 transition active:scale-95"
            >
              <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>{tr('Configurer profil Pro', 'Configure Pro profile', 'إعداد الملف الاحترافي')}</span>
            </button>
          </div>

          {/* Covered Parks & Languages Summary */}
          <div className="glass-card rounded-2xl p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>{tr('Couverture terrain & spécialités', 'Field coverage & specialties', 'التغطية الميدانية والتخصصات')}</span>
              </h4>
              {!proProfile && (
                <button
                  type="button"
                  onClick={() => onChangeTab('pro_profile')}
                  className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  {tr('Compléter', 'Complete', 'إكمال')}
                </button>
              )}
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
              <strong>{tr('Parcs :', 'Parks:', 'المنتزهات:')}</strong> {selectedParks.join(' · ') || tr('À définir', 'Not set', 'غير محدد')}
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-300">
              <strong>{tr('Langues :', 'Languages:', 'اللغات:')}</strong> {selectedLanguages.join(', ') || tr('Français', 'French', 'الفرنسية')}
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
              {tr(
                'Votre fiche professionnelle est directement réservable par les visiteurs dans l’onglet Explorer → Experts & Guides ANPN.',
                'Your professional profile can be booked directly by visitors under Explore → ANPN Experts & Guides.',
                'ملفك الاحترافي قابل للحجز مباشرة من قبل الزوار في تبويب استكشاف ← خبراء ومرشدو ANPN.'
              )}
            </p>
          </div>
        </div>
      )}

      {/* TAB 2: PRO OFFERS (GUIDED EXPEDITIONS) */}
      {activeTab === 'pro_offers' && (
        <div className="space-y-4">
          <form
            onSubmit={handlePublishOffer}
            className="glass-card rounded-2xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif-display font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>
                  {tr(
                    'Publier une sortie guidée ou atelier terrain',
                    'Publish a guided trip or field workshop',
                    'نشر رحلة مرشدة أو ورشة ميدانية'
                  )}
                </span>
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  {tr('Discipline / Thème', 'Discipline / Theme', 'التخصص / الموضوع')}
                </label>
                <select
                  value={offerSpecialtyTag}
                  onChange={(e) => setOfferSpecialtyTag(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl glass-surface text-xs text-slate-900 dark:text-white"
                >
                  <option value="Guide ANPN">{tr('Guidage Parc ANPN', 'ANPN Park Guiding', 'إرشاد منتزه ANPN')}</option>
                  <option value="Ornithologie">{tr('Affût Ornithologique', 'Birdwatching Hide', 'مراقبة الطيور')}</option>
                  <option value="Botanique">{tr('Sortie Botanique & Flore', 'Botanical & Flora Walk', 'جولة نباتية واستكشاف الغطاء النباتي')}</option>
                  <option value="Pistage Faune">{tr('Pistage Éléphants / Gorilles', 'Elephant / Gorilla Tracking', 'تتبع الفيلة / الغوريلا')}</option>
                  <option value="Photo Animalière">{tr('Expé Photo & Macro', 'Wildlife & Macro Photo Exp', 'رحلة تصوير الحياة البرية')}</option>
                  <option value="Bivouac Écoguide">{tr('Bivouac Éducatif', 'Educational Bivouac', 'تخييم تعليمي')}</option>
                  {specialty === 'autre' && customSpecialty.trim() && (
                    <option value={customSpecialty.trim()}>{customSpecialty.trim()}</option>
                  )}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  {tr('Parc / Zone', 'Park / Area', 'المنتزه / المنطقة')}
                </label>
                <select
                  value={offerPark}
                  onChange={(e) => handleSelectOfferPark(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl glass-surface text-xs text-slate-900 dark:text-white"
                >
                  {GABON_PARKS_PRESETS.map((park) => (
                    <option key={park} value={park}>
                      {park}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* GPS Localization Toggle & Coordinates */}
            <div className="p-3 rounded-2xl glass-surface space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>
                      {tr(
                        "Activer la localisation GPS de l'activité",
                        'Enable GPS location for this trip',
                        'تفعيل موقع GPS للنشاط'
                      )}
                    </span>
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">
                    {tr(
                      'Affiche le point de rassemblement sur la carte interactive et calcule la distance.',
                      'Shows the meeting point on the interactive map and computes distance.',
                      'يعرض نقطة التجمع على الخريطة التفاعلية ويحسب المسافة.'
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={offerLocationEnabled}
                  onClick={() => setOfferLocationEnabled((v) => !v)}
                  className={`min-h-[34px] px-3 py-1 rounded-xl text-[11px] font-bold border transition shrink-0 ${
                    offerLocationEnabled
                      ? 'bg-emerald-600 text-white border-emerald-500'
                      : 'glass-surface text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {offerLocationEnabled ? tr('Activée', 'Enabled', 'مفعل') : tr('Désactivée', 'Disabled', 'معطل')}
                </button>
              </div>

              {offerLocationEnabled && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                  <div>
                    <label className="text-[10px] text-slate-500 block mb-0.5">
                      {tr('Latitude', 'Latitude', 'خط العرض')}
                    </label>
                    <input
                      type="number"
                      step="0.0001"
                      min={-90}
                      max={90}
                      value={offerLat}
                      onChange={(e) => setOfferLat(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl glass-surface text-xs font-mono tabular-nums text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 block mb-0.5">
                      {tr('Longitude', 'Longitude', 'خط الطول')}
                    </label>
                    <input
                      type="number"
                      step="0.0001"
                      min={-180}
                      max={180}
                      value={offerLng}
                      onChange={(e) => setOfferLng(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl glass-surface text-xs font-mono tabular-nums text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      disabled={isLocatingOffer}
                      onClick={handleUseCurrentGpsForOffer}
                      className="w-full min-h-[36px] px-2.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-800 dark:text-amber-300 text-[11px] font-bold flex items-center justify-center gap-1 transition disabled:opacity-50"
                    >
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {isLocatingOffer ? 'GPS...' : tr('Ma position GPS', 'My GPS location', 'موقعي الحالي')}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                {tr('Titre de la sortie guidée', 'Guided trip title', 'عنوان الرحلة المرشدة')}
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={120}
                value={offerTitle}
                onChange={(e) => setOfferTitle(e.target.value)}
                placeholder={tr(
                  "Ex: Observation Picathartes & Calaos à l'aube (Mondah)",
                  'e.g. Dawn Picathartes & Hornbill Watch (Mondah)',
                  'مثال: رصد طيور البيكاثارتي والبوقير عند الفجر (موندا)'
                )}
                className="w-full px-3 py-2.5 rounded-xl glass-surface text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  {tr('Tarif / participant (FCFA)', 'Rate / guest (FCFA)', 'السعر / مشارك (فرنك)')}
                </label>
                <input
                  type="number"
                  min={0}
                  max={10000000}
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl glass-surface text-xs text-slate-900 dark:text-white font-mono tabular-nums"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  {tr('Places max / groupe', 'Max spots / group', 'الحد الأقصى للمجموعة')}
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={offerCapacity}
                  onChange={(e) => setOfferCapacity(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl glass-surface text-xs text-slate-900 dark:text-white font-mono tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                {tr('Programme, niveau & matériel inclus', 'Itinerary, level & included gear', 'البرنامج والمستوى والمعدات المشمولة')}
              </label>
              <textarea
                rows={3}
                required
                minLength={5}
                maxLength={600}
                value={offerDescription}
                onChange={(e) => setOfferDescription(e.target.value)}
                placeholder={tr(
                  'Itinéraire, heure de rendez-vous, espèces recherchées, jumelles ou loupes fournies...',
                  'Route, meeting time, target species, binoculars or hand lenses provided...',
                  'المسار، وقت التجمع، الأنواع المستهدفة، المناظير أو العدسات المقدمة...'
                )}
                className="w-full px-3 py-2.5 rounded-xl glass-surface text-xs text-slate-900 dark:text-white resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSavingOffer}
              className="w-full min-h-[44px] py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow disabled:opacity-50"
            >
              <MapPin className="w-4 h-4" />
              <span>
                {isSavingOffer
                  ? tr('Publication...', 'Publishing...', 'جارٍ النشر...')
                  : tr('Publier cette sortie dans Aventures', 'Publish trip to Adventures', 'نشر هذه الرحلة في المغامرات')}
              </span>
            </button>
          </form>

          {/* List of Pro Offerings */}
          <div className="space-y-2.5">
            <h4 className="font-bold text-xs text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              {tr('Mes sorties publiées', 'My published trips', 'رحلاتي المنشورة')} ({myActivityListings.length})
            </h4>

            {myActivityListings.length === 0 ? (
              <div className="glass-card border-dashed border-stone-300/80 dark:border-white/20 rounded-2xl p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                {tr(
                  'Aucune sortie spécialisée publiée pour le moment. Utilisez le formulaire ci-dessus pour ouvrir vos créneaux.',
                  'No specialized trips published yet. Use the form above to open your slots.',
                  'لم يتم نشر أي رحلات متخصصة حتى الآن. استخدم النموذج أعلاه لفتح مواعيدك.'
                )}
              </div>
            ) : (
              myActivityListings.map((item) => (
                <div
                  key={item.id}
                  className="glass-card rounded-2xl p-3.5 space-y-2 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                        {item.specialtyTag || item.category} · {item.location}
                      </span>
                      <h5 className="font-bold text-sm text-slate-900 dark:text-white truncate mt-0.5">
                        {item.title}
                      </h5>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                        {item.description}
                      </p>
                    </div>
                    <div className="text-end shrink-0 tabular-nums">
                      <strong className="font-mono text-sm font-black text-emerald-700 dark:text-emerald-400 block">
                        {item.price.toLocaleString(locale)} F
                      </strong>
                      <span className="text-[10px] text-slate-500">
                        {item.stockOrCapacity} {tr('places', 'spots', 'مقاعد')}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-200 dark:border-white/5">
                    <div className="flex items-center gap-2 min-w-0 flex-wrap">
                      <span
                        className={`text-[10px] font-bold ${
                          item.status === 'ACTIVE'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-500'
                        }`}
                      >
                        {item.status === 'ACTIVE'
                          ? tr('En ligne (Aventures)', 'Live (Adventures)', 'متصل (المغامرات)')
                          : tr('En pause', 'Paused', 'متوقف مؤقتاً')}
                      </span>
                      <span className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        ·{' '}
                        {item.locationEnabled === false
                          ? tr('Localisation désactivée', 'Location disabled', 'الموقع معطل')
                          : `GPS : ${formatCoordsPair([
                              typeof item.lat === 'number' ? item.lat : resolveParkCoords(item.location)[0],
                              typeof item.lng === 'number' ? item.lng : resolveParkCoords(item.location)[1],
                            ])}`}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => {
                          const [defLat, defLng] = resolveParkCoords(item.location);
                          const nextEnabled = item.locationEnabled === false;
                          onUpdateListing({
                            ...item,
                            locationEnabled: nextEnabled,
                            lat: typeof item.lat === 'number' ? item.lat : defLat,
                            lng: typeof item.lng === 'number' ? item.lng : defLng,
                          });
                        }}
                        className={`h-8 px-2.5 rounded-lg text-[11px] font-bold border flex items-center gap-1 transition ${
                          item.locationEnabled !== false
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                            : 'bg-stone-100 dark:bg-white/5 border-stone-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                        }`}
                        title={tr(
                          'Activer ou désactiver la localisation GPS de cette activité',
                          'Enable or disable GPS location for this trip',
                          'تفعيل أو تعطيل موقع GPS لهذه الرحلة'
                        )}
                      >
                        <MapPin className="w-3 h-3" />
                        <span>
                          {item.locationEnabled !== false
                            ? tr('GPS Actif', 'GPS On', 'GPS مفعل')
                            : tr('Activer GPS', 'Enable GPS', 'تفعيل GPS')}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateListing({
                            ...item,
                            stockOrCapacity: Math.max(1, item.stockOrCapacity - 1),
                          })
                        }
                        className="w-8 h-8 rounded-lg bg-stone-100 dark:bg-white/5 font-bold"
                        title={tr('Réduire capacité', 'Decrease capacity', 'تقليل السعة')}
                      >
                        -
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateListing({
                            ...item,
                            stockOrCapacity: item.stockOrCapacity + 1,
                          })
                        }
                        className="w-8 h-8 rounded-lg bg-stone-100 dark:bg-white/5 font-bold"
                        title={tr('Augmenter capacité', 'Increase capacity', 'زيادة السعة')}
                      >
                        +
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateListing({
                            ...item,
                            status: item.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE',
                          })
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
                      <button
                        type="button"
                        onClick={() => onDeleteListing(item.id)}
                        className="w-8 h-8 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center"
                        title={tr('Supprimer', 'Delete', 'حذف')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* TRANSPORTERS & PROVINCIAL ROUTES SECTION */}
          {onUpsertShuttleSchedule && (
            <div className="pt-4 border-t border-stone-200 dark:border-white/10 space-y-4">
              <form
                onSubmit={handlePublishShuttleSchedule}
                className="glass-card border border-amber-500/30 rounded-2xl p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-serif-display font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Bus className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      <span>
                        {tr(
                          'Espace Transporteurs & Lignes Provinciales',
                          'Transporter Hub & Provincial Routes',
                          'فضاء الناقلين والخطوط الإقليمية'
                        )}
                      </span>
                    </h3>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      {tr(
                        'Publiez un départ vers l’intérieur (Lambaréné, Mouila, Port-Gentil, Franceville) et activez le GPS H-30.',
                        'Publish provincial departures (Lambaréné, Mouila, Port-Gentil, Franceville) and enable H-30 GPS.',
                        'انشر رحلات الأقاليم وفعل التتبع عبر GPS قبل الانطلاق بـ 30 دقيقة.'
                      )}
                    </p>
                  </div>
                </div>

                {/* 1-Click Provincial Route Presets */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                    {tr('Modèles de lignes provinciales :', 'Provincial route presets:', 'خطوط إقليمية جاهزة:')}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {PROVINCIAL_ROUTE_TEMPLATES.map((tpl) => {
                      const active = selectedTplId === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => applyProvincialTemplate(tpl)}
                          className={`min-h-[34px] px-2.5 py-1 rounded-xl text-[11px] font-bold border transition ${
                            active
                              ? 'copper-gradient text-slate-950 border-amber-400 shadow-sm'
                              : 'glass-surface text-slate-700 dark:text-slate-300 border-stone-200 dark:border-white/10'
                          }`}
                        >
                          {tpl.label} ({tpl.province})
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                      {tr('Véhicule & Capacité', 'Vehicle & Model', 'المركبة والموديل')}
                    </label>
                    <input
                      type="text"
                      required
                      value={shuttleModel}
                      onChange={(e) => setShuttleModel(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl glass-surface text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                      {tr('Catégorie navette', 'Shuttle category', 'نوع الحافلة')}
                    </label>
                    <select
                      value={shuttleType}
                      onChange={(e) => setShuttleType(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl glass-surface text-xs text-slate-900 dark:text-white"
                    >
                      <option value="Minibus 15 places">Minibus 15 places</option>
                      <option value="4x4 Tout-Terrain">4x4 Tout-Terrain</option>
                      <option value="Bateau Rapide">Bateau Rapide</option>
                      <option value="Navette Éco">Navette Éco</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                      {tr('Point de départ', 'Departure hub', 'نقطة الانطلاق')}
                    </label>
                    <input
                      type="text"
                      required
                      value={shuttleDepPoint}
                      onChange={(e) => setShuttleDepPoint(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl glass-surface text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                      {tr('Destination provinciale', 'Provincial destination', 'الوجهة الإقليمية')}
                    </label>
                    <input
                      type="text"
                      required
                      value={shuttleDestination}
                      onChange={(e) => setShuttleDestination(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl glass-surface text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                      {tr('Date', 'Date', 'التاريخ')}
                    </label>
                    <input
                      type="date"
                      value={shuttleDepDate}
                      onChange={(e) => setShuttleDepDate(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl glass-surface text-xs font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                      {tr('Heure départ', 'Departure', 'الانطلاق')}
                    </label>
                    <input
                      type="text"
                      required
                      value={shuttleDepTime}
                      onChange={(e) => setShuttleDepTime(e.target.value)}
                      placeholder="06h00"
                      className="w-full px-2.5 py-2 rounded-xl glass-surface text-xs font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                      {tr('Tarif (FCFA)', 'Fare (FCFA)', 'السعر')}
                    </label>
                    <input
                      type="number"
                      min={500}
                      max={200000}
                      value={shuttlePrice}
                      onChange={(e) => setShuttlePrice(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl glass-surface text-xs font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                      {tr('Places', 'Seats', 'المقاعد')}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={shuttleTotalSeats}
                      onChange={(e) => setShuttleTotalSeats(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl glass-surface text-xs font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                      {tr('Chauffeur', 'Driver name', 'اسم السائق')}
                    </label>
                    <input
                      type="text"
                      required
                      value={shuttleDriverName}
                      onChange={(e) => setShuttleDriverName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl glass-surface text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                      {tr('Téléphone chauffeur', 'Driver phone', 'هاتف السائق')}
                    </label>
                    <input
                      type="text"
                      required
                      value={shuttleDriverPhone}
                      onChange={(e) => setShuttleDriverPhone(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl glass-surface text-xs font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                      {tr('Plaque d’immatriculation', 'Vehicle plate', 'لوحة المركبة')}
                    </label>
                    <input
                      type="text"
                      maxLength={24}
                      value={shuttleVehiclePlate}
                      onChange={(e) => setShuttleVehiclePlate(e.target.value.toUpperCase())}
                      placeholder="GA-512-LBV"
                      className="w-full px-3 py-2 rounded-xl glass-surface text-xs font-mono uppercase tracking-wider text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                      {tr('Type de véhicule détaillé', 'Detailed vehicle type', 'نوع المركبة بالتفصيل')}
                    </label>
                    <input
                      type="text"
                      maxLength={60}
                      value={shuttleVehicleType}
                      onChange={(e) => setShuttleVehicleType(e.target.value)}
                      placeholder="Minibus Coaster 15 Places"
                      className="w-full px-3 py-2 rounded-xl glass-surface text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                {/* Driver Photo Selection */}
                <div className="rounded-xl bg-stone-50 dark:bg-slate-950/70 border border-stone-200 dark:border-white/10 p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase text-slate-500">
                      {tr('Photo du chauffeur', 'Driver photo', 'صورة السائق')}
                    </span>
                    <div className="flex items-center gap-2">
                      <ShuttleDriverAvatar
                        driverName={shuttleDriverName}
                        driverPhoto={shuttleDriverPhoto}
                        vehicleType={shuttleVehicleType}
                        size="sm"
                      />
                      <VehiclePlateBadge plate={shuttleVehiclePlate} compact />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
                    {DRIVER_AVATAR_PRESETS.map((preset) => {
                      const active = shuttleDriverPhoto === preset.url;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setShuttleDriverPhoto(preset.url)}
                          title={preset.label}
                          className={`shrink-0 rounded-xl p-1 border transition flex items-center gap-1.5 ${
                            active
                              ? 'border-amber-500 bg-amber-500/15 ring-1 ring-amber-500/40'
                              : 'border-stone-200 dark:border-white/10 bg-white dark:bg-slate-900 opacity-85 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={preset.url}
                            alt={preset.label}
                            referrerPolicy="no-referrer"
                            className="w-8 h-8 rounded-lg object-cover"
                          />
                          <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-300 pe-1 whitespace-nowrap">
                            {preset.role}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {shuttleStopsDetail.length > 0 && (
                  <div className="rounded-xl bg-stone-50 dark:bg-slate-950/70 border border-stone-200 dark:border-white/10 p-2.5 space-y-1">
                    <span className="text-[10px] font-bold uppercase text-slate-500 block">
                      {tr('Arrêts d’embarquement inclus sur la carte :', 'Included boarding stops on map:', 'محطات الصعود المدرجة على الخريطة:')}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {shuttleStopsDetail.map((st, idx) => (
                        <span
                          key={st.id}
                          className="text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-300"
                        >
                          {idx === 0 ? '🚌 ' : '🚏 '}
                          {st.name} · {st.pickupTime} · {st.segmentPrice.toLocaleString(locale)} F
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSavingShuttle}
                  className="w-full min-h-[44px] py-2.5 copper-gradient text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow disabled:opacity-50"
                >
                  <Bus className="w-4 h-4" />
                  <span>
                    {isSavingShuttle
                      ? tr('Publication...', 'Publishing...', 'جارٍ النشر...')
                      : tr('Publier ce départ navette', 'Publish shuttle departure', 'نشر رحلة الحافلة')}
                  </span>
                </button>
              </form>

              {/* Published Shuttles + Live H-30 Driver GPS Tracking Toggle */}
              <div className="space-y-2.5">
                <h4 className="font-bold text-xs text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  {tr('Mes lignes & Suivi GPS Chauffeur (H-30)', 'My routes & H-30 Driver GPS Tracking', 'خطوطي وتتبع GPS للسائق (قبل 30 د)')}
                </h4>

                {shuttles
                  .filter(
                    (s) =>
                      (authUser && s.partnerOwnerId === authUser.uid) ||
                      s.isProvincialRoute === true
                  )
                  .map((s) => {
                    const seatsLeft = Math.max(0, s.totalSeats - s.bookedSeats);
                    const trackingWindow = isDriverTrackingWindowOpen(s);
                    const liveEntry = shuttleLiveLocations.find((l) => l.shuttleId === s.id);
                    const isTrackingActive =
                      activeTrackingShuttleId === s.id || liveEntry?.status === 'EN_ROUTE';
                    const canManage = Boolean(authUser && s.partnerOwnerId === authUser.uid);

                    return (
                      <div
                        key={s.id}
                        className="glass-card border border-stone-200 dark:border-white/10 rounded-2xl p-3.5 space-y-2 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <ShuttleDriverAvatar
                              driverName={s.driverName}
                              driverPhoto={s.driverPhoto}
                              vehicleType={s.vehicleType || s.type}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400">
                                  {s.vehicleType || s.type} · {s.departureTime}
                                  {s.departureDateIso ? ` · ${s.departureDateIso}` : ''}
                                </span>
                                <VehiclePlateBadge plate={s.vehiclePlate} compact />
                              </div>
                              <h5 className="font-bold text-sm text-slate-900 dark:text-white truncate mt-0.5">
                                {s.departurePoint} → {s.destination}
                              </h5>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {s.driverName} · {s.driverPhone} · {s.model}
                              </p>
                            </div>
                          </div>
                          <div className="text-end shrink-0 tabular-nums">
                            <strong className="font-mono text-sm font-black text-amber-700 dark:text-amber-400 block">
                              {s.price.toLocaleString(locale)} F
                            </strong>
                            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                              {seatsLeft}/{s.totalSeats} {tr('places', 'seats', 'مقاعد')}
                            </span>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-stone-200 dark:border-white/5 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                            {isTrackingActive
                              ? tr('🚐 GPS chauffeur actif en direct', '🚐 Driver live GPS active', '🚐 تتبع السائق المباشر نشط')
                              : trackingWindow.inH30Window
                              ? tr('🟢 Fenêtre H-30 ouverte (prêt pour suivi GPS)', '🟢 H-30 window open (GPS ready)', '🟢 نافذة H-30 مفتوحة')
                              : tr(
                                  `⏳ Départ dans ${trackingWindow.minutesUntilDeparture} min (auto H-30)`,
                                  `⏳ Departure in ${trackingWindow.minutesUntilDeparture}m (H-30)`,
                                  `⏳ الانطلاق خلال ${trackingWindow.minutesUntilDeparture} د`
                                )}
                          </span>

                          <div className="flex items-center gap-1.5">
                            {onToggleShuttleGpsTracking && (
                              <button
                                type="button"
                                onClick={() => onToggleShuttleGpsTracking(s, !isTrackingActive)}
                                className={`min-h-[34px] px-2.5 py-1 rounded-xl text-[11px] font-bold border flex items-center gap-1.5 transition ${
                                  isTrackingActive
                                    ? 'bg-emerald-600 text-white border-emerald-500 shadow'
                                    : 'bg-sky-50 dark:bg-sky-950/50 border-sky-500/40 text-sky-800 dark:text-sky-300'
                                }`}
                              >
                                {isTrackingActive ? (
                                  <>
                                    <Radio className="w-3.5 h-3.5" />
                                    <span>{tr('Arrêter GPS', 'Stop GPS', 'إيقاف GPS')}</span>
                                  </>
                                ) : (
                                  <>
                                    <Navigation className="w-3.5 h-3.5" />
                                    <span>{tr('Activer GPS Chauffeur', 'Start Driver GPS', 'تفعيل GPS للسائق')}</span>
                                  </>
                                )}
                              </button>
                            )}

                            {canManage && onDeleteShuttleSchedule && (
                              <button
                                type="button"
                                onClick={() => onDeleteShuttleSchedule(s.id)}
                                className="w-8 h-8 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center"
                                title={tr('Supprimer ce départ', 'Delete departure', 'حذف الرحلة')}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PRO BOOKINGS & MISSIONS */}
      {activeTab === 'pro_bookings' && (
        <div className="space-y-4">
          <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-500/30 rounded-2xl p-3.5 text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2.5">
            <CalendarCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <strong className="block">{tr('Manifeste & Contrôle QR Pass', 'Manifest & QR Pass Control', 'سجل الركاب ومراقبة QR')}</strong>
              <p className="text-[11px] opacity-85 mt-0.5 leading-snug">
                {tr(
                  'Scannez les billets QR Pass à la montée en navette ou au départ d’une expédition pour passer le billet à « Utilisé » (y compris hors connexion).',
                  'Scan traveler QR Passes at shuttle boarding or expedition departure to mark tickets "Used" (works offline too).',
                  'امسح تذاكر QR عند الصعود أو بدء الرحلة لتحويلها إلى «مستخدمة» حتى دون اتصال.'
                )}
              </p>
            </div>
          </div>

          {/* QR Pass Scanner + Manual Reference Card */}
          <div className="glass-card rounded-2xl p-4 space-y-3 border border-emerald-500/25">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-2">
                <QrCode className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>{tr('Contrôle d’embarquement QR Pass', 'QR Pass Boarding Scanner', 'فحص الصعود عبر QR Pass')}</span>
              </h4>
              {!isOnline && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                  <WifiOff className="w-3.5 h-3.5" />
                  {tr('Hors-ligne · file auto-sync', 'Offline · auto-sync queue', 'دون اتصال · مزامنة تلقائية')}
                </span>
              )}
            </div>

            {shuttles.length > 0 && (
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  {tr('Filtrer par navette / départ', 'Filter by shuttle / departure', 'تصفية حسب الحافلة')}
                </label>
                <select
                  value={selectedManifestShuttleId}
                  onChange={(e) => setSelectedManifestShuttleId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white"
                >
                  <option value="">
                    {tr('Toutes les navettes & expéditions', 'All shuttles & expeditions', 'كل الحافلات والرحلات')}
                  </option>
                  {shuttles.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.type} · {s.departurePoint} → {s.destination} ({s.departureTime})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={qrInputText}
                onChange={(e) => setQrInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleValidateQrInput(qrInputText, 'MANUAL_REF');
                  }
                }}
                placeholder={tr(
                  'Référence billet (ex: MANG-AIRTEL-782194) ou seed QR...',
                  'Ticket ref (e.g. MANG-AIRTEL-782194) or QR seed...',
                  'مرجع التذكرة أو رمز QR...'
                )}
                className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs font-mono text-slate-900 dark:text-white"
              />
              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  disabled={!qrInputText.trim() || isValidatingQr}
                  onClick={() => void handleValidateQrInput(qrInputText, 'MANUAL_REF')}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 transition disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>{tr('Valider', 'Check in', 'تأكيد الصعود')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (isCameraScanning) {
                      stopCameraScanner();
                    } else {
                      void handleStartCameraScanner();
                    }
                  }}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-stone-100 dark:bg-white/10 border border-stone-200 dark:border-white/15 text-slate-800 dark:text-slate-100 font-bold text-xs flex items-center gap-1.5 transition"
                >
                  <Camera className="w-4 h-4" />
                  <span>{isCameraScanning ? tr('Stop', 'Stop', 'إيقاف') : tr('Scanner QR', 'Scan QR', 'مسح QR')}</span>
                </button>
              </div>
            </div>

            {isCameraScanning && (
              <div className="relative rounded-2xl overflow-hidden bg-black aspect-video max-h-56 border border-emerald-500/40">
                <video ref={qrVideoRef} playsInline muted className="w-full h-full object-cover" />
                <div className="absolute inset-x-0 bottom-2 text-center">
                  <span className="px-2.5 py-1 rounded-lg bg-black/70 text-[10px] font-bold text-emerald-300">
                    {tr('Pointez la caméra sur le QR Pass du voyageur', 'Point camera at traveler QR Pass', 'وجّه الكاميرا نحو QR الخاص بالمسافر')}
                  </span>
                </div>
              </div>
            )}

            {qrFeedback && (
              <div
                className={`p-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                  qrFeedback.ok
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-500/40 text-emerald-800 dark:text-emerald-200'
                    : 'bg-red-50 dark:bg-red-950/40 border border-red-500/40 text-red-700 dark:text-red-300'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{qrFeedback.msg}</span>
              </div>
            )}

            {/* Boarding Manifest Summary */}
            <div className="pt-2 border-t border-stone-200 dark:border-white/10 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-200">
                <span>
                  {tr('Liste d’embarquement', 'Boarding Manifest', 'قائمة الصعود')} ({boardingManifest.filter((m) => m.isBoarded).length}/{boardingManifest.length})
                </span>
                <span className="text-[10px] text-emerald-700 dark:text-emerald-400">
                  {boardingManifest.filter((m) => m.isBoarded).length} {tr('embarqué(s)', 'boarded', 'تم صعودهم')}
                </span>
              </div>

              {boardingManifest.length === 0 ? (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {tr(
                    'Aucun passager inscrit sur ce filtre. Saisissez une référence ou scannez un QR Pass ci-dessus.',
                    'No passengers listed for this filter. Enter a ref or scan a QR Pass above.',
                    'لا يوجد ركاب في هذا الفلتر. أدخل مرجعاً أو امسح رمز QR أعلاه.'
                  )}
                </p>
              ) : (
                <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                  {boardingManifest.map((row) => (
                    <div
                      key={row.id}
                      className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                        row.isBoarded
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-500/35'
                          : 'bg-stone-50 dark:bg-slate-950/70 border-stone-200 dark:border-white/10'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-400 block">
                          {row.refNumber} · {row.passengerLabel}
                        </span>
                        <p className="font-bold text-slate-900 dark:text-white truncate">{row.eventTitle}</p>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">
                          {row.dateOrWindow} · {row.locationLabel}
                        </span>
                      </div>

                      {row.isBoarded ? (
                        <span className="shrink-0 text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{tr('Utilisé', 'Used', 'مستخدمة')}</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={isValidatingQr}
                          onClick={() =>
                            void handleValidateQrInput(row.refNumber, 'MANUAL_REF', {
                              eventTitle: row.eventTitle,
                              passengerLabel: row.passengerLabel,
                              shuttleId: row.shuttleId,
                            })
                          }
                          className="shrink-0 min-h-[36px] px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-[10px] hover:bg-emerald-500 transition"
                        >
                          {tr('Valider montée', 'Board passenger', 'تأكيد')}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {proBookings.length === 0 && proMissionsFromOrders.length === 0 && routedProOrders.length === 0 ? (
            <div className="glass-card border-dashed border-stone-300/80 dark:border-white/20 rounded-2xl p-6 text-center text-xs text-slate-500 dark:text-slate-400">
              {tr(
                "Aucune mission client planifiée pour l'instant.",
                'No client missions scheduled yet.',
                'لا توجد مهام عملاء مجدولة حتى الآن.'
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {routedProOrders.map((vo) => (
                <div
                  key={vo.orderId}
                  className="glass-card border-emerald-500/35 rounded-2xl p-3.5 space-y-2 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                        {vo.refNumber} · {vo.buyerDisplayLabel}
                      </span>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate mt-0.5">
                        {vo.items.map((it) => `${it.quantity}x ${it.title}`).join(' · ')}
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {vo.timestamp}
                        {vo.deliveryZoneLabel ? ` · ${vo.deliveryZoneLabel}` : ''}
                      </p>
                    </div>
                    <div className="text-end shrink-0 tabular-nums">
                      <strong className="font-mono text-emerald-700 dark:text-emerald-400 block">
                        +{vo.netAmount.toLocaleString(locale)} F {tr('net', 'net', 'صافي')}
                      </strong>
                      <span className="text-[10px] text-slate-500 block">
                        {tr('Com. 10% :', '10% fee:', 'عمولة 10%:')} {vo.commissionAmount.toLocaleString(locale)} F
                      </span>
                      <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400">
                        {vo.fulfillmentStatus === 'COMPLETED'
                          ? tr('Terminée', 'Completed', 'مكتملة')
                          : vo.fulfillmentStatus === 'CONFIRMED'
                          ? tr('Confirmée', 'Confirmed', 'مؤكدة')
                          : vo.fulfillmentStatus}
                      </span>
                    </div>
                  </div>

                  {vo.paymentStatus !== 'REFUNDED' && onUpdateVendorOrderStatus && (
                    <div className="pt-2 border-t border-stone-200 dark:border-white/5 flex flex-wrap gap-1.5">
                      {(
                        [
                          { status: 'CONFIRMED' as FulfillmentStatus, label: tr('Confirmer mission', 'Confirm mission', 'تأكيد المهمة') },
                          { status: 'COMPLETED' as FulfillmentStatus, label: tr('Terminer sortie', 'Complete trip', 'إنهاء الرحلة') },
                        ]
                      ).map((btn) => {
                        const isCurrent = vo.fulfillmentStatus === btn.status;
                        return (
                          <button
                            key={btn.status}
                            type="button"
                            onClick={() => onUpdateVendorOrderStatus(vo.orderId, btn.status)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition ${
                              isCurrent
                                ? 'bg-emerald-600 text-white border-emerald-500 shadow'
                                : 'bg-stone-50 dark:bg-slate-950 border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {btn.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}

              {proBookings.map((bk) => (
                <div
                  key={bk.id}
                  className="glass-card rounded-2xl p-3.5 space-y-1.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                        {bk.refNumber}
                      </span>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                        {bk.eventTitle}
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {bk.eventDate} · {bk.location}
                      </p>
                    </div>
                    <div className="text-end shrink-0 tabular-nums">
                      <strong className="font-mono text-amber-700 dark:text-amber-400 block">
                        {bk.totalAmount.toLocaleString(locale)} F
                      </strong>
                      <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                        {bk.status === 'USED'
                          ? tr('Terminée', 'Completed', 'مكتملة')
                          : tr('Confirmée', 'Confirmed', 'مؤكدة')}
                      </span>
                    </div>
                  </div>
                  <div className="pt-1.5 border-t border-stone-200 dark:border-white/5 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>
                        {bk.guideIncluded
                          ? tr('Encadrement guide inclus', 'Guide included', 'يشمل مرافقة مرشد')
                          : tr('Réservation activité', 'Activity booking', 'حجز نشاط')}
                        {bk.shuttleIncluded ? ` · ${tr('Navette 4x4', '4x4 Shuttle', 'نقل 4x4')}` : ''}
                      </span>
                    </span>
                    <span className="font-mono text-[10px]">{bk.paymentMethod}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: PRO PROFILE & ANPN SETTINGS */}
      {activeTab === 'pro_profile' && (
        <form onSubmit={handleSaveProfileForm} className="space-y-4">
          <div className="glass-card rounded-2xl p-4 space-y-3.5">
            <h3 className="font-serif-display font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>{tr('Spécialité & Identité Professionnelle', 'Specialty & Professional Identity', 'التخصص والهوية المهنية')}</span>
            </h3>

            {/* Specialty Selector Grid */}
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1.5">
                {tr('Profession / Spécialité principale', 'Profession / Primary Specialty', 'المهنة / التخصص الرئيسي')}
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {PRO_SPECIALTIES.map((spec) => {
                  const selected = specialty === spec.id;
                  return (
                    <button
                      key={spec.id}
                      type="button"
                      onClick={() => handleSelectSpecialtyPreset(spec.id)}
                      className={`min-h-[40px] px-2.5 py-2 rounded-xl border text-start text-[11px] font-bold flex items-center gap-2 transition ${
                        selected
                          ? 'bg-emerald-600 text-white border-emerald-500 shadow'
                          : 'glass-surface text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {renderSpecialtyIcon(spec.id)}
                      <span className="truncate">{getLocalizedSpecialtyLabel(spec.id, lang)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {specialty === 'autre' && (
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  {tr('Précisez votre métier / spécialité', 'Specify your profession / specialty', 'حدد مهنتك / تخصصك')}
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={customSpecialty}
                  onChange={(e) => setCustomSpecialty(e.target.value)}
                  placeholder={tr(
                    'Ex: Herpétologue, Moniteur Kayak Mangrove, Ethnobotaniste...',
                    'e.g. Herpetologist, Mangrove Kayak Instructor, Ethnobotanist...',
                    'مثال: عالم زواحف، مدرب كاياك المانغروف، عالم نباتات إثنية...'
                  )}
                  className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  {tr('Nom complet / Enseigne Pro', 'Full name / Pro brand', 'الاسم الكامل / العلامة المهنية')}
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  {tr('Tarif journalier (FCFA / jour)', 'Daily rate (FCFA / day)', 'السعر اليومي (فرنك / يوم)')}
                </label>
                <input
                  type="number"
                  min={0}
                  max={5000000}
                  value={dayRate}
                  onChange={(e) => setDayRate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white font-mono tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                {tr('Titre affiché sur votre carte Expert', 'Title shown on your Expert card', 'المسمى المعروض على بطاقة الخبير')}
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={tr(
                  'Ex: Ornithologue · Spécialiste Picathartes & Estuaire',
                  'e.g. Ornithologist · Picathartes & Estuary Specialist',
                  'مثال: عالم طيور · مختص بالبيكاثارتي والمصب'
                )}
                className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  {tr('Certification ANPN ?', 'ANPN Certified?', 'هل أنت معتمد لدى ANPN؟')}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAnpnCertified(true)}
                    className={`min-h-[40px] px-2.5 py-2 rounded-xl text-xs font-bold border transition ${
                      anpnCertified
                        ? 'bg-emerald-600 text-white border-emerald-500'
                        : 'bg-stone-50 dark:bg-slate-950 border-stone-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {tr('Certifié ANPN', 'ANPN Certified', 'معتمد ANPN')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAnpnCertified(false)}
                    className={`min-h-[40px] px-2.5 py-2 rounded-xl text-xs font-bold border transition ${
                      !anpnCertified
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-stone-50 dark:bg-slate-950 border-stone-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {tr('Non certifié', 'Not certified', 'غير معتمد')}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  {tr('Nombre de sorties à votre actif', 'Completed outings count', 'عدد الرحلات المنجزة')}
                </label>
                <input
                  type="number"
                  min={0}
                  max={5000}
                  value={outingsCount}
                  onChange={(e) => setOutingsCount(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  {tr('N° Agrément ANPN / Carte Guide', 'ANPN License / Guide Card No.', 'رقم اعتماد ANPN / بطاقة المرشد')}
                </label>
                <input
                  type="text"
                  maxLength={60}
                  disabled={!anpnCertified}
                  value={anpnCertified ? anpnLicense : ''}
                  onChange={(e) => setAnpnLicense(e.target.value)}
                  placeholder={
                    anpnCertified
                      ? 'Ex: AGR-ANPN-2026-042'
                      : tr('Non requis (profil indépendant)', 'Not required (independent)', 'غير مطلوب للمستقل')
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white font-mono disabled:opacity-50"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  {tr('Statut fiche publique', 'Public listing status', 'حالة الملف العام')}
                </label>
                <select
                  value={profileStatus}
                  onChange={(e) => setProfileStatus(e.target.value === 'PAUSED' ? 'PAUSED' : 'ACTIVE')}
                  className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white"
                >
                  <option value="ACTIVE">{tr('Visible dans l’annuaire Explorateur', 'Visible in Explorer directory', 'مرئي في دليل المستكشف')}</option>
                  <option value="PAUSED">{tr('Masquée temporairement', 'Temporarily hidden', 'مخفي مؤقتاً')}</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                {tr('Parcs & zones couverts', 'Covered parks & areas', 'المنتزهات والمناطق المغطاة')} ({selectedParks.length}/10)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {GABON_PARKS_PRESETS.map((park) => {
                  const active = selectedParks.includes(park);
                  return (
                    <button
                      key={park}
                      type="button"
                      onClick={() => togglePark(park)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold border transition ${
                        active
                          ? 'bg-emerald-600 text-white border-emerald-500'
                          : 'bg-stone-50 dark:bg-slate-950 border-stone-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {park}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                {tr('Langues parlées', 'Spoken languages', 'اللغات المتحدث بها')} ({selectedLanguages.length}/8)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {GABON_LANGUAGES_PRESETS.map((l) => {
                  const active = selectedLanguages.includes(l);
                  return (
                    <button
                      key={l}
                      type="button"
                      onClick={() => toggleLanguage(l)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold border transition ${
                        active
                          ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                          : 'bg-stone-50 dark:bg-slate-950 border-stone-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {l}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                {tr('Domaines d’expertise (séparés par des virgules)', 'Areas of expertise (comma-separated)', 'مجالات الخبرة (مفصولة بفواصل)')}
              </label>
              <input
                type="text"
                maxLength={240}
                value={expertiseText}
                onChange={(e) => setExpertiseText(e.target.value)}
                placeholder={tr(
                  'Ornithologie, Orchidées sauvages, Pistage éléphants...',
                  'Ornithology, Wild Orchids, Elephant Tracking...',
                  'علم الطيور، الأوركيد البري، تتبع الفيلة...'
                )}
                className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                {tr('Certifications (séparées par des virgules)', 'Certifications (comma-separated)', 'الشهادات (مفصولة بفواصل)')}
              </label>
              <input
                type="text"
                maxLength={240}
                value={certificationsText}
                onChange={(e) => setCertificationsText(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold uppercase text-slate-500 block">
                  {tr('Calendrier des dates libres (cliquables)', 'Available dates calendar', 'تقويم المواعيد المتاحة')}
                </label>
                <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 font-bold tabular-nums">
                  {availableDates.length}/31
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {upcomingDateWindow.map((slot) => {
                  const selected = availableDates.includes(slot.iso);
                  return (
                    <button
                      key={slot.iso}
                      type="button"
                      onClick={() => void toggleAvailableDate(slot.iso, false)}
                      className={`min-h-[34px] px-2.5 py-1 rounded-xl text-[11px] font-bold border transition ${
                        selected
                          ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                          : 'bg-stone-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-stone-200 dark:border-white/10'
                      }`}
                    >
                      {slot.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                {tr('Note de disponibilité', 'Availability note', 'ملاحظة التوفر')}
              </label>
              <input
                type="text"
                maxLength={160}
                value={availabilityNote}
                onChange={(e) => setAvailabilityNote(e.target.value)}
                placeholder={tr(
                  'Ex: Créneaux ouverts week-ends Mondah & Pongara',
                  'e.g. Open weekend slots in Mondah & Pongara',
                  'مثال: مواعيد متاحة في عطلة نهاية الأسبوع بموندا وبونغارا'
                )}
                className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                {tr('Biographie & expérience terrain', 'Bio & field experience', 'السيرة الذاتية والخبرة الميدانية')}
              </label>
              <textarea
                rows={3}
                required
                minLength={10}
                maxLength={600}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white resize-none"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase text-slate-500 block">
                {tr('Photo de profil (Portraits vérifiés ou URL HTTPS)', 'Profile photo (Verified portraits or HTTPS URL)', 'صورة الملف الشخصي (صور جاهزة أو رابط HTTPS)')}
              </label>
              <div className="flex flex-wrap gap-2">
                {PRO_AVATAR_PRESETS.map((preset) => {
                  const selected = photoUrl === preset.url;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setPhotoUrl(preset.url);
                        setAvatarBroken(false);
                      }}
                      className={`p-1 rounded-xl border flex items-center gap-1.5 text-[10px] font-semibold transition ${
                        selected
                          ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                          : 'border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        className="w-7 h-7 rounded-lg object-cover"
                      />
                      <span className="pe-1.5">{preset.label}</span>
                    </button>
                  );
                })}
              </div>
              <input
                type="url"
                maxLength={500}
                value={photoUrl}
                onChange={(e) => {
                  setPhotoUrl(e.target.value);
                  setAvatarBroken(false);
                }}
                placeholder="https://..."
                className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Private Settlement Settings Box (Strict Owner Isolation) */}
          <div className="glass-card rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>{tr('Paramètres privés de reversement (90%)', 'Private payout settings (90%)', 'إعدادات الدفع الخاصة (90%)')}</span>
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
                  {tr('Compte / Numéro Mobile Money', 'Account / Mobile Money No.', 'حساب / رقم الدفع عبر الهاتف')}
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={payoutPhone}
                  onChange={(e) => setPayoutPhone(e.target.value)}
                  placeholder="+241 74 00 00 00"
                  className="w-full px-3 py-2.5 rounded-xl glass-surface text-xs text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  {tr('NIF / N° Dossier professionnel', 'Tax ID / Pro Reg No.', 'الرقم الضريبي / رقم الملف المهني')}
                </label>
                <input
                  type="text"
                  maxLength={64}
                  value={regNumber}
                  onChange={(e) => setRegNumber(e.target.value)}
                  placeholder={tr('Optionnel', 'Optional', 'اختياري')}
                  className="w-full px-3 py-2.5 rounded-xl glass-surface text-xs text-slate-900 dark:text-white font-mono"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                {tr('Contact urgence terrain / ANPN', 'Field Emergency / ANPN Contact', 'جهة اتصال الطوارئ الميدانية / ANPN')}
              </label>
              <input
                type="text"
                maxLength={80}
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                placeholder={tr('Nom & numéro référent secours', 'Emergency contact name & number', 'اسم ورقم مسؤول الطوارئ')}
                className="w-full px-3 py-2.5 rounded-xl glass-surface text-xs text-slate-900 dark:text-white"
              />
            </div>

            <label className="flex items-center justify-between gap-2 p-2.5 rounded-xl glass-surface text-xs cursor-pointer">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {tr(
                  'Accepter automatiquement les demandes quand « Disponible »',
                  'Auto-accept requests when status is “Available”',
                  'قبول الطلبات تلقائياً عندما تكون الحالة «متاح»'
                )}
              </span>
              <input
                type="checkbox"
                checked={autoAccept}
                onChange={(e) => setAutoAccept(e.target.checked)}
                className="w-4 h-4 accent-emerald-600"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={isSavingProfile}
            className="w-full min-h-[46px] py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-2xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg disabled:opacity-50 transition"
          >
            <Save className="w-4 h-4" />
            <span>
              {isSavingProfile
                ? tr('Enregistrement...', 'Saving...', 'جارٍ الحفظ...')
                : tr('Enregistrer ma Version Professionnel', 'Save Pro Edition', 'حفظ النسخة الاحترافية')}
            </span>
          </button>
        </form>
      )}
    </div>
  );
};
