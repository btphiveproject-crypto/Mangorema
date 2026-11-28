import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Binoculars,
  CalendarCheck,
  CheckCircle2,
  Compass,
  Eye,
  Feather,
  Leaf,
  LogIn,
  MapPin,
  PauseCircle,
  PlayCircle,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Booking,
  BusinessSettlementSettings,
  FulfillmentStatus,
  MarketplaceOrder,
  ProfessionalProfile,
  ProfessionalSpecialty,
  ProTabType,
  VendorListing,
  VendorListingKind,
  VendorOrderFulfillment,
} from '../../types';
import {
  GABON_LANGUAGES_PRESETS,
  GABON_PARKS_PRESETS,
  PRO_SPECIALTIES,
} from '../../data/partnerSpecialties';
import { sanitizeImageUrl } from '../../utils/urlSecurity';
import { formatCoordsPair, resolveParkCoords } from '../../utils/activityLocation';
import { useLanguage } from '../../contexts/LanguageContext';
import { getLocalizedSpecialtyLabel } from '../../i18n/catalogTranslations';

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
  const [anpnLicense, setAnpnLicense] = useState(proProfile?.anpnLicense || '');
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

  // Sync incoming Firestore profile cleanly when loaded/updated
  useEffect(() => {
    if (!proProfile) return;
    setDisplayName(proProfile.displayName);
    setSpecialty(proProfile.specialty);
    setCustomSpecialty(proProfile.customSpecialty || '');
    setTitle(proProfile.title);
    setAnpnLicense(proProfile.anpnLicense || '');
    setCertificationsText(proProfile.certifications.join(', '));
    setSelectedParks(proProfile.parks);
    setSelectedLanguages(proProfile.languages);
    setExpertiseText(proProfile.expertiseTags.join(', '));
    setDayRate(String(proProfile.dayRate));
    setAvailability(proProfile.availability);
    setAvailabilityNote(proProfile.availabilityNote || '');
    setBio(proProfile.bio);
    setPhotoUrl(proProfile.photoUrl || '');
    setProfileStatus(proProfile.status);
    setAvatarBroken(false);
  }, [proProfile]);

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
        anpnLicense: anpnLicense.trim() || undefined,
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
        </div>
      )}

      {/* TAB 3: PRO BOOKINGS & MISSIONS */}
      {activeTab === 'pro_bookings' && (
        <div className="space-y-3">
          <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-500/30 rounded-2xl p-3.5 text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2.5">
            <CalendarCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <strong className="block">{tr('Manifeste & Missions à encadrer', 'Manifest & Guided Missions', 'سجل الرحلات والمهام')}</strong>
              <p className="text-[11px] opacity-85 mt-0.5 leading-snug">
                {tr(
                  'Suivez les expéditions avec option guide ou vos sorties privées confirmées via MANGOREMA Mobile Money.',
                  'Track guided expeditions or private trips confirmed via MANGOREMA Mobile Money.',
                  'تابع البعثات مع خيار المرشد أو رحلاتك الخاصة المؤكدة عبر MANGOREMA Mobile Money.'
                )}
              </p>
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
                  {tr('N° Agrément ANPN / Carte Guide', 'ANPN License / Guide Card No.', 'رقم اعتماد ANPN / بطاقة المرشد')}
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={anpnLicense}
                  onChange={(e) => setAnpnLicense(e.target.value)}
                  placeholder="Ex: AGR-ANPN-2026-042"
                  className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white font-mono"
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

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                {tr('URL Photo de profil (HTTPS optionnel)', 'Profile Photo URL (optional HTTPS)', 'رابط صورة الملف الشخصي (HTTPS اختياري)')}
              </label>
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
