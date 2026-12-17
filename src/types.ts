export type AppLanguage = 'fr' | 'en' | 'ar';

export type TabType = 'accueil' | 'explorer' | 'sorties' | 'equipement' | 'transports' | 'social' | 'safety' | 'galerie' | 'profil';

export type EventCategory = 'PUBLIC' | 'PRIVATE' | 'INSTITUTIONAL';

export type ActivityDiscipline =
  | 'RANDONNEE'
  | 'CAMPING'
  | 'PLAGES'
  | 'NAUTIQUE'
  | 'FAUNE'
  | 'ECOTOURISME'
  | 'CULTURE'
  | 'AVENTURE';

export interface ExpeditionEvent {
  id: string;
  title: string;
  category: EventCategory;
  discipline?: ActivityDiscipline;
  date: string;
  location: string;
  parkName: string;
  coords: [number, number];
  locationEnabled?: boolean;
  organizer: string;
  basePrice: number;
  description: string;
  duration: string;
  difficulty: 'Facile' | 'Modéré' | 'Sportif' | 'Expédition';
  image: string;
  elevation: string;
  distance: string;
  maxParticipants?: number;
  spotsLeft?: number;
  providerVerified?: boolean;
  rating?: number;
  reviewsCount?: number;
  requiredGear?: string[];
  safetyRules?: string[];
  cancellationPolicy?: string;
  participationConditions?: string;
  featuredCollection?: string;
}

export interface ShuttleStopOption {
  id: string;
  name: string;
  coords: [number, number];
  pickupTime: string;
  segmentPrice: number;
  isHub?: boolean;
}

export interface ShuttleService {
  id: string;
  type: string;
  model: string;
  departurePoint: string;
  destination: string;
  departureHub?: string;
  destinationHub?: string;
  pickupStops?: string[];
  pickupStopsDetail?: ShuttleStopOption[];
  routeCoords?: [number, number][];
  departureCoords?: [number, number];
  destinationCoords?: [number, number];
  departureTime: string;
  returnTime: string;
  departureDateIso?: string;
  price: number;
  totalSeats: number;
  bookedSeats: number;
  driverName: string;
  driverPhone: string;
  driverPhoto?: string;
  vehiclePlate?: string;
  vehicleType?: string;
  vehicleStatus: 'Confirmé' | 'Dernières places' | 'Complet';
  partnerOwnerId?: string;
  partnerName?: string;
  isProvincialRoute?: boolean;
  gpsTrackingEnabled?: boolean;
}

export interface ShuttleLiveLocation {
  shuttleId: string;
  driverUserId: string;
  driverName: string;
  routeLabel?: string;
  lat: number;
  lng: number;
  headingDeg?: number;
  speedKmh?: number;
  status: 'WAITING' | 'BOARDING' | 'EN_ROUTE' | 'ARRIVED';
  departureTimestampMs?: number;
  updatedAtLabel: string;
  updatedAtMs: number;
}

export interface SafetyIncident {
  id: string;
  type: 'flood' | 'wildlife' | 'trail_blocked' | 'ranger_station' | 'medical';
  title: string;
  description: string;
  coords: [number, number];
  severity: 'low' | 'medium' | 'high';
  reportedAt: string;
  verifiedByANPN: boolean;
}

export interface Booking {
  id: string;
  refNumber: string;
  eventId?: string;
  eventTitle: string;
  eventDate: string;
  location: string;
  shuttleIncluded: boolean;
  shuttleDetail?: string;
  tentIncluded: boolean;
  guideIncluded: boolean;
  totalAmount: number;
  paymentMethod: 'AIRTEL' | 'MOOV' | 'GHETTOPAY';
  payerPhone: string;
  timestamp: string;
  status: 'CONFIRMED' | 'USED';
  qrCodeSeed: string;
  createdAtMs?: number;
}

export interface ExpeditionPhoto {
  id: string;
  title: string;
  expeditionName?: string;
  parkName: string;
  url: string;
  date: string;
  caption: string;
  isFavorite: boolean;
}

export type AccountType = 'PARTICULIER' | 'COMMERCE' | 'PROFESSION_GUIDE';

export type VerificationStatus =
  | 'UNVERIFIED'
  | 'PHONE_VERIFIED'
  | 'PENDING_REVIEW'
  | 'VERIFIED'
  | 'REJECTED';

export type IdentityDocumentType =
  | 'CNI_GABON'
  | 'PASSEPORT'
  | 'PERMIS_CONDUIRE'
  | 'CARTE_SEJOUR'
  | 'BADGE_ANPN';

export interface IdentityVerification {
  id: string;
  userId: string;
  applicantName: string;
  applicantEmail?: string;
  documentType: IdentityDocumentType;
  documentNumber: string;
  fullNameOnId: string;
  birthDate: string;
  nationality: string;
  phoneNumber: string;
  phoneVerified: boolean;
  phoneVerifiedAtLabel?: string;
  frontPhotoUrl?: string;
  frontStoragePath?: string;
  backPhotoUrl?: string;
  backStoragePath?: string;
  selfiePhotoUrl?: string;
  selfieStoragePath?: string;
  status: 'PENDING_REVIEW' | 'VERIFIED' | 'REJECTED';
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAtLabel?: string;
  submittedAtLabel: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export type UserGender = 'FEMME' | 'HOMME' | 'AUTRE' | 'NON_PRECISE';

export interface UserBiometrics {
  heightCm?: number;
  weightKg?: number;
  age?: number;
  gender?: UserGender;
  updatedAtLabel?: string;
}

export type TotemAnimalId =
  | 'panthere_gabon'
  | 'elephant_foret'
  | 'gorille_plaines'
  | 'tortue_luth'
  | 'calao_casque'
  | 'perroquet_gris';

export interface GoogleFitSyncData {
  connected: boolean;
  lastSyncedLabel?: string;
  stepsToday?: number;
  stepsWeekly?: number;
  distanceKmWeekly?: number;
  activeMinutesWeekly?: number;
  caloriesToday?: number;
  heightCmFromFit?: number;
  weightKgFromFit?: number;
}

export interface SocialShareLinks {
  facebookConnected: boolean;
  facebookHandle?: string;
  facebookProfileUrl?: string;
  tiktokConnected: boolean;
  tiktokHandle?: string;
  tiktokProfileUrl?: string;
  autoHashtags?: string;
}

export type TouristZoneType = 'RESERVE' | 'ZONE_ACTIVITE_TOURISTIQUE';

export type ActivitySiteCategory =
  | 'CAMPING'
  | 'BIVOUAC'
  | 'HOTEL'
  | 'MAISON_DHOTES'
  | 'RANDONNEE'
  | 'PICNIC'
  | 'CANOE'
  | 'ESCALADE'
  | 'BAIGNADE'
  | 'OBSERVATION';

export interface GabonActivitySite {
  id: string;
  name: string;
  nameEn: string;
  nameAr: string;
  category: ActivitySiteCategory;
  parkId: string;
  parkName: string;
  province: string;
  coords: [number, number];
  difficulty: 'Facile' | 'Modéré' | 'Sportif';
  capacityLabel: string;
  description: string;
  descriptionEn: string;
  descriptionAr: string;
  amenities: string[];
  bestSeason: string;
  minTier: 'Starter';
  isAccommodation?: boolean;
  inTouristZone?: boolean;
  touristZoneType?: TouristZoneType;
  touristZoneName?: string;
  touristZoneNameEn?: string;
  touristZoneNameAr?: string;
  pricePerNightXaf?: number;
}

export interface UserProfile {
  name: string;
  role: string;
  accountType?: AccountType;
  phone: string;
  avatar: string;
  totalKm: number;
  totalAscent: number;
  stepsCount: number;
  subscription: 'Gratuit (0 F)' | 'Starter (500 F)' | 'Club Medium (1 000 F)' | 'Pro Expé (2 000 F)';
  badges: Array<{ id: string; name: string; icon: string; desc: string }>;
  favoritePhotoIds: string[];
  topThreePhotoIds: string[];
  offlineMapsDownloaded?: string[];
  ecoPoints?: number;
  zeroWasteExpeditionsCount?: number;
  unlockedBadgeIds?: string[];
  bio?: string;
  homeCity?: string;
  favoritePark?: string;
  publicDiscoverable?: boolean;
  phoneVerified?: boolean;
  identityVerified?: boolean;
  verificationStatus?: VerificationStatus;
  biometrics?: UserBiometrics;
  totemAnimal?: TotemAnimalId;
  totemNickname?: string;
  googleFit?: GoogleFitSyncData;
  socialLinks?: SocialShareLinks;
  followedFriendUids?: string[];
  adFreeUntilMs?: number;
  referralCode?: string;
  referredByUid?: string;
  referredByCode?: string;
  monthlyEcoPoints?: number;
  monthlyKey?: string;
  monthlyContributionsCount?: number;
}

export interface ExpertGuide {
  id: string;
  name: string;
  title: string;
  specialty?: ProfessionalSpecialty;
  anpnCertified: boolean;
  anpnLicense: string;
  outingsCount: number;
  verified: boolean;
  photo: string;
  languages: string[];
  expertiseTags: string[];
  parks: string[];
  rating: number;
  reviewsCount: number;
  dayRate: number;
  availability: 'DISPONIBLE' | 'SUR_DEMANDE_24H' | 'COMPLET';
  availabilityNote: string;
  availableDates?: string[];
  bio: string;
  phone: string;
  whatsapp: string;
}

export interface ExpertBookingRequest {
  id: string;
  expertId: string;
  expertName: string;
  customerName: string;
  customerPhone: string;
  date: string;
  durationDays: number;
  parkName: string;
  groupSize: number;
  notes?: string;
  totalAmount: number;
  depositStatus: 'PENDING' | 'CONFIRMED';
  status: 'AUTOMATIC_CONFIRM' | 'UNDER_REVIEW_24H' | 'VALIDATED';
  createdAt: string;
}

export interface RentalItem {
  id: string;
  category: 'tente' | 'sac_a_dos' | 'vtt' | 'balise_gps' | 'bivouac';
  name: string;
  model: string;
  partnerName: string;
  pickupLocation: string;
  pricePerDay: number;
  depositAmount: number;
  depositMethod: 'MOBILE_MONEY' | 'EMPREINTE_CB' | 'ESPECES';
  availableQuantity: number;
  totalQuantity: number;
  image: string;
  specs: string[];
  conditionChecklist: string[];
  storeId?: string;
  storeOwnerId?: string;
  likesCount?: number;
}

export interface RentalBooking {
  id: string;
  refNumber: string;
  itemId: string;
  itemName: string;
  rentalDays: number;
  startDate: string;
  endDate: string;
  totalRentalPrice: number;
  depositAmount: number;
  depositStatus: 'HELD_MOBILE_MONEY' | 'HELD_PREAUTH_CARD' | 'RETURNED';
  pickupLocation: string;
  pickupChecklistCompleted: boolean;
  returnChecklistCompleted: boolean;
  pickupPhotos: string[];
  returnPhotos: string[];
  status: 'RESERVED' | 'IN_USE' | 'RETURNED_INSPECTED';
}

export interface OfflineMapPackage {
  id: string;
  parkId: string;
  name: string;
  region: string;
  description: string;
  zoomRange: string;
  estimatedTiles: number;
  sizeMB: number;
  centerCoords: [number, number];
  bounds: [[number, number], [number, number]];
  isDownloaded: boolean;
  downloadDate?: string;
}

export interface OfflineParkTrail {
  id: string;
  name: string;
  distanceKm: number;
  elevationM: number;
  difficulty: string;
  color: string;
  coords: [number, number][];
}

export interface OfflineParkWaypoint {
  id: string;
  name: string;
  kind: 'ranger' | 'camp' | 'landmark' | 'water';
  coords: [number, number];
  elevationM: number;
  note: string;
}

export interface OfflineParkMapData {
  packageId: string;
  parkId: string;
  name: string;
  region: string;
  centerCoords: [number, number];
  bounds: [[number, number], [number, number]];
  zoom: number;
  trails: OfflineParkTrail[];
  waypoints: OfflineParkWaypoint[];
  downloadedAt: string;
  cachedTilesCount: number;
  emergencyBrief?: {
    emergencyPhone: string;
    rangerPostName: string;
    safetyRules: string[];
    shuttleStopNames: string[];
  };
}

export type NotificationPermissionStatus = 'granted' | 'denied' | 'default' | 'unsupported';

export interface ScheduledNotification {
  id: string;
  bookingId?: string;
  shuttleId?: string;
  ecoChallengeId?: string;
  wildlifeAlertId?: string;
  targetType: 'SHUTTLE' | 'EXPEDITION' | 'ECO_CHALLENGE' | 'WILDLIFE_ALERT';
  title: string;
  body: string;
  eventTitle: string;
  location: string;
  departureTimeFormatted: string;
  alertTimeFormatted: string;
  scheduledTimestamp: number;
  departureTimestamp: number;
  enabled: boolean;
  status: 'PENDING' | 'TRIGGERED' | 'DISMISSED';
  createdAt: string;
}

export interface ExpeditionReview {
  id: string;
  eventId: string;
  userId: string;
  authorName: string;
  authorAvatar?: string;
  rating: number;
  comment: string;
  photoUrl?: string;
  createdAtLabel: string;
  createdAtMs?: number;
  isSynced?: boolean;
}

export interface ProReview {
  id: string;
  expertId: string;
  userId: string;
  authorName: string;
  authorAvatar?: string;
  rating: number;
  comment: string;
  outingDate?: string;
  createdAtLabel: string;
  createdAtMs?: number;
  isSynced?: boolean;
}

export interface StoreReview {
  id: string;
  targetId: string;
  targetKind: 'STORE' | 'RENTAL';
  userId: string;
  authorName: string;
  authorAvatar?: string;
  rating: number;
  comment: string;
  createdAtLabel: string;
  createdAtMs?: number;
  isSynced?: boolean;
}

export interface VirtualEcoBadge {
  id: string;
  name: string;
  icon: string;
  desc: string;
  kind: 'expedition' | 'milestone' | 'volunteer';
  requirementText: string;
  ecoPointsReward?: number;
}

export interface EcoChallengeDefinition {
  challengeId: string;
  eventId: string;
  eventTitle: string;
  parkName: string;
  challengeTitle: string;
  challengeRules: string;
  ecoPoints: number;
  badge: VirtualEcoBadge;
}

export interface WeeklyEcoChallengeDefinition extends EcoChallengeDefinition {
  weekKey: string;
  weekLabel: string;
  endsAtMs: number;
  targetAction: string;
}

export interface EcoChallengeCompletion {
  id: string;
  userId: string;
  eventId: string;
  eventTitle: string;
  parkName: string;
  badgeId: string;
  badgeName: string;
  badgeIcon: string;
  wasteBagReturned: boolean;
  leaveNoTracePledge: boolean;
  wasteNote?: string;
  proofPhotoUrl?: string;
  proofStoragePath?: string;
  ecoPoints: number;
  completedAtLabel: string;
  createdAtMs?: number;
}

export type WildlifeAlertCategory = 'MARINE' | 'FAUNE' | 'OISEAUX' | 'FLORE';

export interface WildlifeSeasonalAlert {
  id: string;
  species: string;
  title: string;
  category: WildlifeAlertCategory;
  parkOrZone: string;
  activeMonths: number[]; // 1-12 (Jan = 1 ... Dec = 12)
  seasonLabel: string;
  summary: string;
  observationRule: string;
  safetyDistance: string;
  bestWindow: string;
  severity: 'info' | 'vigilance' | 'protection';
  icon: string;
}

export type EcoLogCategory = 'FAUNE' | 'FLORE' | 'MARINE' | 'OISEAUX';

export interface EcoLogEntry {
  id: string;
  userId: string;
  speciesName: string;
  category: EcoLogCategory;
  parkName: string;
  observedAt: string;
  notes: string;
  weatherOrContext?: string;
  createdAtMs?: number;
}

export interface GoogleContactCandidate {
  resourceName: string;
  displayName: string;
  phoneNumber?: string;
  email?: string;
  photoUrl?: string;
  organization?: string;
}

export interface TrustedContact {
  id: string;
  userId: string;
  resourceName: string;
  displayName: string;
  phoneNumber?: string;
  email?: string;
  photoUrl?: string;
  relationTag?: string;
  shareSafetyAlerts: boolean;
  shareExpeditionPlans: boolean;
  createdAtMs?: number;
}

export type CommunityActivityType = 'RANDONNEE' | 'FAUNE' | 'BIVOUAC' | 'ECO_ACTION';

export interface CommunityActivity {
  id: string;
  userId: string;
  authorName: string;
  authorAvatar?: string;
  parkName: string;
  activityType: CommunityActivityType;
  title: string;
  description: string;
  photoUrl?: string;
  storagePath?: string;
  distanceKm?: number;
  elevationM?: number;
  createdAtLabel: string;
  createdAtMs?: number;
  isSynced?: boolean;
}

export interface CommunityActivityComment {
  id: string;
  activityId: string;
  userId: string;
  authorName: string;
  authorAvatar?: string;
  text: string;
  createdAtLabel: string;
  createdAtMs?: number;
}

export type ChatRoomId = 'general' | 'mondah' | 'ivindo' | 'pongara' | 'cristal';

export interface CommunityChatMessage {
  id: string;
  roomId: ChatRoomId;
  userId: string;
  authorName: string;
  authorAvatar?: string;
  text: string;
  createdAtLabel: string;
  createdAtMs?: number;
}

export type StoreProductCategory =
  | 'randonnee'
  | 'camping'
  | 'chaussures_vetements'
  | 'optique_photo'
  | 'eclairage_gadgets'
  | 'lifestyle_mangorema';

export interface StoreProduct {
  id: string;
  name: string;
  brand: string;
  category: StoreProductCategory;
  price: number;
  originalPrice?: number;
  stock: number;
  soldCount: number;
  description: string;
  specs: string[];
  deliveryOptions: ('RETRAIT' | 'LIVRAISON')[];
  pickupLocation: string;
  weightOrSize: string;
  image?: string;
  isOfficialMerch?: boolean;
  badgeText?: string;
  gradientTheme: string;
  iconName: string;
  rating: number;
  storeId?: string;
  storeOwnerId?: string;
  likesCount?: number;
}

export type CartItemKind = 'activity' | 'rental' | 'product' | 'shuttle' | 'accommodation';

export interface UnifiedCartItem {
  cartItemId: string;
  kind: CartItemKind;
  refId: string;
  title: string;
  subtitle: string;
  unitPrice: number;
  quantity: number;
  rentalDays?: number;
  startDate?: string;
  depositUnitAmount?: number;
  fulfillmentMode: 'IN_PERSON' | 'PICKUP' | 'DELIVERY';
  pickupLocation?: string;
  meta?: {
    parkName?: string;
    eventDate?: string;
    participants?: number;
    shuttleIncluded?: boolean;
    tentIncluded?: boolean;
    guideIncluded?: boolean;
    mealPackIncluded?: boolean;
    offerId?: string;
    originalUnitPrice?: number;
    offerDiscountPercent?: number;
    boardingStopId?: string;
    boardingStopName?: string;
    boardingStopTime?: string;
    boardingStopCoords?: [number, number];
    checkInDate?: string;
    checkOutDate?: string;
    nights?: number;
    linkedShuttleId?: string;
    touristZoneName?: string;
    guestsCount?: number;
  };
}

export type PaymentMethodType = 'AIRTEL' | 'MOOV' | 'GHETTOPAY' | 'CARD';

export type PaymentStatus = 'CONFIRMED' | 'PENDING' | 'FAILED' | 'REFUNDED';

export type FulfillmentStatus =
  | 'PENDING_VENDOR'
  | 'CONFIRMED'
  | 'PREPARING'
  | 'READY_PICKUP'
  | 'IN_DELIVERY'
  | 'COMPLETED'
  | 'REFUNDED'
  | 'CANCELLED';

export interface MarketplaceVendorSplit {
  vendorUserId: string;
  vendorName: string;
  grossSubtotal: number;
  commissionAmount: number;
  netAmount: number;
  depositHeld: number;
  itemTitles: string[];
}

export interface VendorOrderFulfillment {
  orderId: string;
  refNumber: string;
  vendorUserId: string;
  vendorName: string;
  buyerUserId?: string;
  buyerDisplayLabel: string;
  deliveryZoneLabel?: string;
  deliveryAddress?: string;
  items: Array<{
    refId: string;
    kind: CartItemKind;
    title: string;
    quantity: number;
    rentalDays?: number;
    fulfillmentMode: 'IN_PERSON' | 'PICKUP' | 'DELIVERY';
    lineTotal: number;
    depositHeld: number;
  }>;
  grossSubtotal: number;
  commissionAmount: number;
  netAmount: number;
  depositHeld: number;
  paymentMethod: PaymentMethodType;
  paymentStatus: PaymentStatus;
  fulfillmentStatus: FulfillmentStatus;
  timestamp: string;
  receiptHash: string;
  refundReason?: string;
  refundedAtLabel?: string;
}

export interface MarketplaceOrder {
  id: string;
  userId: string;
  refNumber: string;
  idempotencyKey: string;
  items: UnifiedCartItem[];
  itemsSubtotal: number;
  deliveryFee: number;
  depositTotal: number;
  platformCommission: number;
  vendorNetAmount: number;
  grandTotalCharged: number;
  paymentMethod: PaymentMethodType;
  paymentStatus: PaymentStatus;
  fulfillmentStatus: FulfillmentStatus;
  payerLabel: string;
  deliveryZoneId?: string;
  deliveryZoneLabel?: string;
  deliveryAddress?: string;
  ussdPushRef?: string;
  ussdDialCode?: string;
  vendorSplits?: MarketplaceVendorSplit[];
  timestamp: string;
  receiptHash: string;
  refundReason?: string;
  refundedAtLabel?: string;
  pointsDiscountXaf?: number;
  pointsRedeemed?: number;
  pointsTierId?: string;
  createdAtMs?: number;
}

export type VendorListingKind = 'activity' | 'product' | 'rental';
export type VendorListingModerationStatus = 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED';

export interface VendorListing {
  id: string;
  ownerUserId: string;
  ownerName: string;
  ownerRole?: 'pro' | 'store';
  listingKind: VendorListingKind;
  title: string;
  category: string;
  productCategory?: StoreProductCategory;
  rentalCategory?: RentalItem['category'];
  storeId?: string;
  storeName?: string;
  specialtyTag?: string;
  deliveryAvailable?: boolean;
  location: string;
  locationEnabled?: boolean;
  lat?: number;
  lng?: number;
  price: number;
  depositAmount?: number;
  stockOrCapacity: number;
  description: string;
  specs?: string[];
  imageUrl?: string;
  imageStoragePath?: string;
  status: 'ACTIVE' | 'PAUSED';
  moderationStatus?: VendorListingModerationStatus;
  moderationReason?: string;
  moderatedBy?: string;
  moderatedAtLabel?: string;
  likesCount?: number;
  createdAtLabel: string;
  createdAtMs?: number;
}

export type AppWorkspaceMode = 'explorer' | 'professional' | 'store';

export type ProTabType = 'pro_dashboard' | 'pro_offers' | 'pro_bookings' | 'pro_profile';

export type StoreTabType = 'store_dashboard' | 'store_catalog' | 'store_rentals' | 'store_orders' | 'store_profile';

export type ProfessionalSpecialty =
  | 'guide_anpn'
  | 'ornithologue'
  | 'botaniste'
  | 'pisteur'
  | 'photographe'
  | 'ecoguide'
  | 'operateur'
  | 'autre';

export interface ProfessionalProfile {
  id: string;
  ownerUserId: string;
  displayName: string;
  specialty: ProfessionalSpecialty;
  customSpecialty?: string;
  title: string;
  anpnCertified?: boolean;
  anpnLicense?: string;
  outingsCount?: number;
  certifications: string[];
  parks: string[];
  languages: string[];
  expertiseTags: string[];
  dayRate: number;
  availability: 'DISPONIBLE' | 'SUR_DEMANDE_24H' | 'COMPLET';
  availabilityNote?: string;
  availableDates?: string[];
  bio: string;
  photoUrl?: string;
  status: 'ACTIVE' | 'PAUSED';
  createdAtLabel: string;
  createdAtMs?: number;
}

export type StoreCategory =
  | 'outdoor_shop'
  | 'rental_agency'
  | 'optique_photo'
  | 'marine_nautique'
  | 'multi_sport';

export interface StoreProfile {
  id: string;
  ownerUserId: string;
  storeName: string;
  storeType: StoreCategory;
  cityZone: string;
  pickupAddress: string;
  openingHours: string;
  deliveryAvailable: boolean;
  deliveryFee: number;
  deliveryZones?: string;
  description: string;
  logoUrl?: string;
  status: 'ACTIVE' | 'PAUSED';
  createdAtLabel: string;
  createdAtMs?: number;
}

export interface BusinessSettlementSettings {
  id: 'professional' | 'store';
  userId: string;
  payoutOperator: 'AIRTEL' | 'MOOV' | 'GHETTOPAY' | 'BANK';
  payoutAccountPhone: string;
  businessRegNumber?: string;
  emergencyContact?: string;
  autoAcceptBookings: boolean;
  updatedAtLabel?: string;
}

export interface PublicExplorerProfile {
  uid: string;
  displayName: string;
  accountType?: AccountType;
  role?: string;
  bio?: string;
  homeCity?: string;
  favoritePark?: string;
  avatarUrl?: string;
  totemAnimal?: TotemAnimalId;
  totemNickname?: string;
  totemStage?: 1 | 2 | 3 | 4 | 5;
  ecoPoints: number;
  contributionsCount: number;
  isDiscoverable: boolean;
  identityVerified?: boolean;
  verificationStatus?: VerificationStatus;
  referralCode?: string;
  monthlyEcoPoints?: number;
  monthlyKey?: string;
  monthlyContributionsCount?: number;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export type SiteContributionType = 'PHOTO' | 'OBSERVATION' | 'TRAIL_TIP' | 'CAMP_INFO';

export interface SiteContribution {
  id: string;
  userId: string;
  authorName: string;
  authorAvatar?: string;
  parkId: string;
  parkName: string;
  zoneLabel?: string;
  contributionType: SiteContributionType;
  title: string;
  description: string;
  photoUrl?: string;
  storagePath?: string;
  createdAtLabel: string;
  createdAtMs?: number;
}

export type SubmittedSiteType =
  | 'PARC_NATIONAL'
  | 'RESERVE_NATURELLE'
  | 'CASCADE_CHUTE'
  | 'PLAGE_LAGUNE'
  | 'MONTAGNE_SOMMET'
  | 'SENTIER_FORET'
  | 'MANGROVE_ZONE_HUMIDE'
  | 'ECOLODGE_CAMP'
  | 'HOTEL'
  | 'MAISON_DHOTES'
  | 'SITE_CULTUREL';

export type SubmittedSiteDifficulty = 'Facile' | 'Modéré' | 'Difficile';

export interface SubmittedSite {
  id: string;
  userId: string;
  authorName: string;
  authorAvatar?: string;
  siteName: string;
  siteType: SubmittedSiteType;
  province: string;
  locationLabel?: string;
  touristZoneType?: TouristZoneType;
  touristZoneName?: string;
  difficulty: SubmittedSiteDifficulty;
  description: string;
  photoUrl?: string;
  storagePath?: string;
  status: 'PENDING_REVIEW' | 'PUBLISHED';
  createdAtLabel: string;
  createdAtMs?: number;
}

export interface DirectChat {
  id: string;
  participantUids: [string, string];
  participantAId: string;
  participantBId: string;
  participantAName: string;
  participantBName: string;
  participantAAvatar?: string;
  participantBAvatar?: string;
  lastMessageText: string;
  lastMessageSenderId: string;
  lastMessageAtLabel: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface DirectChatMessage {
  id: string;
  chatId: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  participantUids: [string, string];
  text: string;
  photoUrl?: string;
  storagePath?: string;
  createdAtLabel: string;
  createdAtMs?: number;
}

export type StoreVisitSource = 'STOREFRONT' | 'PRODUCT' | 'RENTAL';

export interface StoreVisit {
  id: string;
  storeId: string;
  storeName: string;
  storeOwnerId: string;
  visitorUid: string;
  visitorName: string;
  visitorAvatar?: string;
  dayKey: string;
  visitCount: number;
  lastSource: StoreVisitSource;
  lastItemTitle?: string;
  visitedAtLabel: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface ListingLike {
  id: string;
  listingId: string;
  listingTitle: string;
  listingKind: VendorListingKind;
  listingPrice: number;
  listingImageUrl?: string;
  storeId?: string;
  storeName?: string;
  storeOwnerId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  likedAtLabel: string;
  createdAtMs?: number;
}

export type StoreOfferStatus = 'ACTIVE' | 'ACCEPTED' | 'DECLINED' | 'CANCELLED';

export interface StoreOffer {
  id: string;
  storeId?: string;
  storeName: string;
  storeOwnerId: string;
  recipientUserId: string;
  recipientName: string;
  recipientAvatar?: string;
  listingId: string;
  listingTitle: string;
  listingKind: 'product' | 'rental';
  listingImageUrl?: string;
  originalPrice: number;
  offerPrice: number;
  discountPercent: number;
  message: string;
  status: StoreOfferStatus;
  validDays: number;
  expiresAtMs: number;
  expiresAtLabel: string;
  createdAtLabel: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export type LiveLocationStatus = 'ACTIVE' | 'PAUSED' | 'SOS' | 'ENDED';

export interface ActivityLiveLocation {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  activityId: string;
  activityTitle: string;
  parkName: string;
  lat: number;
  lng: number;
  accuracyM?: number;
  speedKmh?: number;
  headingDeg?: number;
  status: LiveLocationStatus;
  note?: string;
  updatedAtLabel: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export type LocationVisibilityMode = 'ALL_FRIENDS' | 'SELECTED_FRIENDS' | 'NONE';

export type GhostModeDuration = '2H' | '4H' | '24H' | 'INDEFINITE';

export type LocationRefreshContextType = 'PARCOURS' | 'ACTIVITE' | 'CHALLENGE' | 'MANUAL';

export interface UserLocationPrivacySettings {
  visibilityMode: LocationVisibilityMode;
  selectedFriendUids: string[];
  ghostMode: boolean;
  ghostDuration: GhostModeDuration;
  ghostUntilMs: number;
  updatedAtLabel?: string;
}

export interface FriendLocationShare {
  userId: string;
  userName: string;
  userAvatar?: string;
  lat: number;
  lng: number;
  accuracyM?: number;
  visibilityMode: LocationVisibilityMode;
  ghostActive: boolean;
  visibleToUids: string[];
  lastContextType: LocationRefreshContextType;
  lastContextTitle?: string;
  updatedAtLabel: string;
  updatedAtMs?: number;
}

export type TrailDifficultyLevel = 'Facile' | 'Modéré' | 'Sportif';

export interface CommunityTrail {
  id: string;
  userId: string;
  authorName: string;
  authorAvatar?: string;
  parkId: string;
  parkName: string;
  name: string;
  difficulty: TrailDifficultyLevel;
  distanceKm: number;
  elevationM?: number;
  description: string;
  coords: [number, number][];
  color: string;
  createdAtLabel: string;
  createdAtMs?: number;
}

export type MapFieldMarkerKind = 'RIVER' | 'WILDLIFE' | 'TREE';

export interface MapFieldMarker {
  id: string;
  userId: string;
  authorName: string;
  authorAvatar?: string;
  kind: MapFieldMarkerKind;
  parkId: string;
  parkName: string;
  title: string;
  subLabel?: string;
  description: string;
  coords: [number, number];
  photoUrl?: string;
  storagePath?: string;
  createdAtLabel: string;
  createdAtMs?: number;
}

export type RangerMessageSenderRole = 'USER' | 'RANGER_AGENT' | 'HUMAN_RANGER';

export type RangerTopic = 'WEATHER' | 'TRAIL' | 'WILDLIFE' | 'EMERGENCY' | 'GENERAL';

export type RangerChannelId =
  | 'dispatch'
  | 'mondah'
  | 'ivindo'
  | 'pongara'
  | 'cristal'
  | 'loango'
  | 'lope';

export interface RangerChatMessage {
  id: string;
  userId: string;
  channelId: RangerChannelId;
  senderRole: RangerMessageSenderRole;
  senderName: string;
  senderBadge?: string;
  topic: RangerTopic;
  text: string;
  suggestedPrompts?: string[];
  createdAtLabel: string;
  createdAtMs?: number;
}

export type EcoOrgPillar =
  | 'WILDLIFE_PROTECTION'
  | 'ECOLOGY'
  | 'CLEANUP'
  | 'SUSTAINABLE_TOURISM';

export type EcoOrgKind =
  | 'PUBLIC_AGENCY'
  | 'INTERNATIONAL_NGO'
  | 'LOCAL_NGO'
  | 'ASSOCIATION'
  | 'COMMUNITY_PROGRAM';

export interface EcoOrganizationActivity {
  id: string;
  pillar: EcoOrgPillar;
  title: string;
  titleEn: string;
  titleAr: string;
  description: string;
  descriptionEn: string;
  descriptionAr: string;
  schedule: string;
  scheduleEn: string;
  scheduleAr: string;
  parkId: string;
  locationLabel: string;
  participationNote: string;
  participationNoteEn: string;
  participationNoteAr: string;
  actionType: 'MAP_PARK' | 'EXPEDITIONS' | 'ECO_CHALLENGES' | 'SAFETY_RANGERS';
  coords?: [number, number];
}

export interface EcoOrganization {
  id: string;
  acronym: string;
  name: string;
  nameEn: string;
  nameAr: string;
  orgKind: EcoOrgKind;
  pillars: EcoOrgPillar[];
  missionSummary: string;
  missionSummaryEn: string;
  missionSummaryAr: string;
  headquarters: string;
  activeParkIds: string[];
  activeZoneLabels: string[];
  impactHeadline: string;
  impactHeadlineEn: string;
  impactHeadlineAr: string;
  visitorGuidelines: string[];
  visitorGuidelinesEn: string[];
  visitorGuidelinesAr: string[];
  websiteUrl?: string;
  contactPhone?: string;
  contactEmail?: string;
  activities: EcoOrganizationActivity[];
  createdByUid?: string;
  isCommunitySubmitted?: boolean;
  createdAtLabel?: string;
  createdAtMs?: number;
  isSynced?: boolean;
}

export interface EcoOrgParticipation {
  id: string;
  orgId: string;
  orgAcronym: string;
  activityId: string;
  activityTitle: string;
  userId: string;
  participantName: string;
  participantAvatar?: string;
  roleLabel: string;
  proofPhotoUrl?: string;
  proofStoragePath?: string;
  ecoPointsAwarded?: number;
  badgeId?: string;
  badgeName?: string;
  monthKey?: string;
  createdAtLabel: string;
  createdAtMs?: number;
  isSynced?: boolean;
}

export interface SubmittedEcoOrgInput {
  acronym: string;
  name: string;
  orgKind: EcoOrgKind;
  pillars: EcoOrgPillar[];
  headquarters: string;
  zoneLabel: string;
  parkId: string;
  missionSummary: string;
  impactHeadline: string;
  websiteUrl?: string;
  activityTitle?: string;
  activitySchedule?: string;
  activityPillar?: EcoOrgPillar;
}

export type BoardingCheckinMethod = 'QR_CAMERA' | 'MANUAL_REF' | 'OFFLINE_SYNC';

export interface BoardingCheckinRecord {
  id: string;
  refNumber: string;
  targetOwnerId?: string;
  shuttleId?: string;
  eventTitle: string;
  passengerLabel: string;
  validatedByUid: string;
  validatedByName: string;
  method: BoardingCheckinMethod;
  validatedAtLabel: string;
  createdAtMs?: number;
}

export type RentalDepositStatus = 'HELD' | 'RELEASED' | 'PARTIAL_RETAINED';

export interface RentalConditionInspection {
  id: string;
  orderId: string;
  refNumber: string;
  itemRefId: string;
  itemTitle: string;
  ownerUserId: string;
  renterUserId: string;
  depositAmount: number;
  depositStatus: RentalDepositStatus;
  retainedAmount?: number;
  pickupPhotoUrl?: string;
  pickupStoragePath?: string;
  pickupNotes?: string;
  pickupAtLabel?: string;
  returnPhotoUrl?: string;
  returnStoragePath?: string;
  returnNotes?: string;
  returnAtLabel?: string;
  resolutionNote?: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export type SafetyCheckinStatus = 'ACTIVE' | 'CHECKED_IN' | 'OVERDUE_ALERTED' | 'CANCELLED';

export interface SafetyCheckinSession {
  id: string;
  userId: string;
  trailName: string;
  parkName: string;
  deadlineAtMs: number;
  deadlineLabel: string;
  status: SafetyCheckinStatus;
  lastLat?: number;
  lastLng?: number;
  notes?: string;
  notifiedContactCount?: number;
  alertedAtLabel?: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export type ReferralClaimStatus = 'PENDING_FIRST_OUTING' | 'REWARDED';

export interface ReferralClaimRecord {
  id: string;
  inviteeUid: string;
  inviteeName: string;
  sponsorUid: string;
  sponsorName: string;
  sponsorCode: string;
  rewardPoints: number;
  status: ReferralClaimStatus;
  createdAtLabel: string;
  rewardedAtLabel?: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}
