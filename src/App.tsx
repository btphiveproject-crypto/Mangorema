/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import {
  TabType,
  ExpeditionEvent,
  ShuttleService,
  SafetyIncident,
  Booking,
  UserProfile,
  ExpeditionPhoto,
  ExpertGuide,
  RentalItem,
  ExpeditionReview,
  ProReview,
  EcoChallengeDefinition,
  EcoChallengeCompletion,
  EcoLogEntry,
  TrustedContact,
  CommunityActivity,
  CommunityActivityType,
  CommunityChatMessage,
  ChatRoomId,
  AppLanguage,
  MarketplaceOrder,
  VendorListing,
  VendorListingKind,
  FulfillmentStatus,
  StoreProduct,
  StoreProductCategory,
  AppWorkspaceMode,
  ProTabType,
  StoreTabType,
  ProfessionalProfile,
  StoreProfile,
  BusinessSettlementSettings,
  VendorOrderFulfillment,
  PublicExplorerProfile,
  SiteContribution,
  SubmittedSite,
  DirectChat,
  DirectChatMessage,
  IdentityVerification,
  AccountType,
  StoreVisit,
  StoreVisitSource,
  ListingLike,
  StoreOffer,
  ActivityLiveLocation,
  LiveLocationStatus,
  LocationRefreshContextType,
  UserLocationPrivacySettings,
  FriendLocationShare,
  CommunityTrail,
  MapFieldMarker,
  ShuttleLiveLocation,
  ShuttleStopOption,
  BoardingCheckinRecord,
  BoardingCheckinMethod,
  RentalConditionInspection,
  SafetyCheckinSession,
  ReferralClaimRecord,
  EcoOrgParticipation,
  EcoOrganization,
  SubmittedEcoOrgInput,
  StoreReview,
} from './types';
import { GABON_ECO_ORGANIZATIONS } from './data/ecoOrganizations';
import type { ProfileSubTab } from './components/views/ProfileView';
import type { SocialSubTab } from './components/views/SocialView';
import type { SiteContributionDraftInput } from './components/SiteContributionsSection';
import type { SubmittedSiteDraftInput } from './components/SubmitSiteSection';
import type { MapMarkerDraftInput, TrailDraftInput } from './components/MapFieldComposerModal';
import type { ChatRecipientTarget } from './components/PrivateChatSection';
import type { SubmitIdentityDraftInput } from './components/ProfileVerificationModal';
import type {
  ResolveRentalDepositInput,
  SaveRentalInspectionPhotoInput,
} from './components/RentalInspectionPanel';
import type { StartSafetyCheckinInput } from './components/TrailSafetyCheckinCard';
import { useLanguage } from './contexts/LanguageContext';
import { useCart } from './contexts/CartContext';
import { TRANSLATIONS } from './i18n/translations';
import { INITIAL_EVENTS, INITIAL_SHUTTLES, INITIAL_INCIDENTS, INITIAL_USER, INITIAL_EXPEDITION_PHOTOS, INITIAL_EXPERTS, INITIAL_PRO_REVIEWS, INITIAL_RENTALS, INITIAL_EXPEDITION_REVIEWS } from './data/mockData';
import { computeProRatingSummary } from './utils/proDirectory';
import { SEEDED_PARTNER_STORES } from './data/partnerShops';
import { ECO_CHALLENGES_CATALOG, computeEcoProgress, getEcoChallengeByEventId } from './data/ecoChallenges';
import {
  ACTIVITY_POINT_REWARDS,
  AD_FREE_PASS_DAYS,
  AD_FREE_PASS_DURATION_MS,
  AD_FREE_PASS_POINTS_COST,
  REFERRAL_INVITEE_BONUS,
  REFERRAL_SPONSOR_BONUS,
  buildExplorerReferralCode,
  computeUpdatedEcoPoints,
  formatActivityPointsLabel,
  getCommunityPostPoints,
  getContributionPoints,
  getCurrentMonthKey,
  getEventActivityPoints,
  getMapMarkerPoints,
  getMarketplaceOrderActivityPoints,
  getSiteSubmissionPoints,
  getTrailActivityPoints,
  isAdFreeUnlocked,
  normalizeReferralCodeInput,
} from './data/activityPoints';
import {
  computeVolunteerPoints,
  getMonthKeyFromMs,
  resolveVolunteerBadgeForPillar,
} from './utils/volunteerGamification';
import {
  computeTotemProgression,
  loadLastSeenTotemStage,
  saveLastSeenTotemStage,
  shouldTriggerTotemLevelUp,
} from './data/totemAnimals';
import { Header } from './components/Header';
import { Navigation } from './components/Navigation';
import { HomeView } from './components/views/HomeView';
import { MultiServiceCartModal } from './components/MultiServiceCartModal';
import { UnifiedCartModal } from './components/UnifiedCartModal';
import { ActivityDetailModal } from './components/ActivityDetailModal';
import { ShuttleBookingModal } from './components/ShuttleBookingModal';
import { SOSModal } from './components/SOSModal';
import { GPSTrackerModal } from './components/GPSTrackerModal';
import { CapacitorGuideModal } from './components/CapacitorGuideModal';
import { ChecklistModal } from './components/ChecklistModal';
import { FavoritePhotosModal } from './components/FavoritePhotosModal';
import { TopThreePhotosModal } from './components/TopThreePhotosModal';
import { ExpertBookingModal } from './components/ExpertBookingModal';
import { RentalModal } from './components/RentalModal';
import {
  NotificationCenterModal,
  type NotificationQuickAction,
} from './components/NotificationCenterModal';
import { EcoChallengeValidationModal } from './components/EcoChallengesSection';
import { ExpeditionShareModal } from './components/ExpeditionShareModal';
import { GoogleAuthHelpModal } from './components/GoogleAuthHelpModal';
import { SplashScreen } from './components/SplashScreen';
import { WorkspaceModeBar } from './components/WorkspaceModeBar';
import {
  AdInterstitialModal,
  AdSimulatorModal,
  SimulatedAdStrip,
} from './components/AdSimulationSuite';
import {
  AD_SIM_OPEN_EVENT,
  AD_SIM_REWARDED_POINTS,
  AD_SIM_UPDATED_EVENT,
  loadAdSimMetrics,
  loadAdSimSettings,
  saveAdSimSettings,
  type AdSimMetricsMap,
  type AdSimulationSettings,
} from './utils/adSimulation';
import type { SponsoredAdItem } from './data/sponsoredAds';
import {
  AccessIdentificationScreen,
  type IdentificationStarterDraft,
} from './components/AccessIdentificationScreen';
import {
  accountTypeToWorkspaceMode,
  getAccountTypeLabel,
  getAccountTypeMeta,
  getAccountTypeShortLabel,
} from './data/accountTypes';
import {
  localizeEcoChallenge,
  localizeEvent,
  localizeGabonLandscape,
  localizeShuttle,
} from './i18n/catalogTranslations';
import { proProfileToExpertGuide, PRO_SPECIALTIES } from './data/partnerSpecialties';
import {
  GABON_LANDSCAPES,
  LandscapePreference,
  getStoredLandscapePreference,
  saveLandscapePreference,
  resolveLandscapeForContext,
} from './data/gabonLandscapes';

const ExplorerView = React.lazy(() =>
  import('./components/views/ExplorerView').then((m) => ({ default: m.ExplorerView }))
);
const SortiesView = React.lazy(() =>
  import('./components/views/SortiesView').then((m) => ({ default: m.SortiesView }))
);
const EquipementView = React.lazy(() =>
  import('./components/views/EquipementView').then((m) => ({ default: m.EquipementView }))
);
const TransportsView = React.lazy(() =>
  import('./components/views/TransportsView').then((m) => ({ default: m.TransportsView }))
);
const SafetyView = React.lazy(() =>
  import('./components/views/SafetyView').then((m) => ({ default: m.SafetyView }))
);
const PhotoGalleryView = React.lazy(() =>
  import('./components/views/PhotoGalleryView').then((m) => ({ default: m.PhotoGalleryView }))
);
const SocialView = React.lazy(() =>
  import('./components/views/SocialView').then((m) => ({ default: m.SocialView }))
);
const ProfileView = React.lazy(() =>
  import('./components/views/ProfileView').then((m) => ({ default: m.ProfileView }))
);
const ProfessionalWorkspace = React.lazy(() =>
  import('./components/pro/ProfessionalWorkspace').then((m) => ({ default: m.ProfessionalWorkspace }))
);
const StoreWorkspace = React.lazy(() =>
  import('./components/store/StoreWorkspace').then((m) => ({ default: m.StoreWorkspace }))
);
const OfflineMapsModal = React.lazy(() =>
  import('./components/OfflineMapsModal').then((m) => ({ default: m.OfflineMapsModal }))
);
const CommunityHubModal = React.lazy(() =>
  import('./components/CommunityHubModal').then((m) => ({ default: m.CommunityHubModal }))
);
const VendorPortalModal = React.lazy(() =>
  import('./components/VendorPortalModal').then((m) => ({ default: m.VendorPortalModal }))
);
const ProfileVerificationModal = React.lazy(() =>
  import('./components/ProfileVerificationModal').then((m) => ({ default: m.ProfileVerificationModal }))
);
const StoreModerationModal = React.lazy(() =>
  import('./components/store/StoreModerationModal').then((m) => ({ default: m.StoreModerationModal }))
);
const GlobalSearchModal = React.lazy(() =>
  import('./components/GlobalSearchModal').then((m) => ({ default: m.GlobalSearchModal }))
);
const SuperadminLiveTrackingModal = React.lazy(() =>
  import('./components/SuperadminLiveTrackingModal').then((m) => ({
    default: m.SuperadminLiveTrackingModal,
  }))
);
const MapPrivacySettingsModal = React.lazy(() =>
  import('./components/MapPrivacySettingsModal').then((m) => ({
    default: m.MapPrivacySettingsModal,
  }))
);
const TotemLevelUpModal = React.lazy(() =>
  import('./components/TotemLevelUpModal').then((m) => ({
    default: m.TotemLevelUpModal,
  }))
);
import {
  WifiOff,
  CheckCircle2,
  BellRing,
  X,
  ArrowRight,
  Radio,
  Pause,
  Play,
  AlertTriangle,
  Square,
} from 'lucide-react';
import { useLiveActivityTracking } from './hooks/useLiveActivityTracking';
import { SUPERADMIN_EMAIL, sortActivityLiveLocations } from './utils/liveLocation';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  getStoredNotifications,
  checkDueNotifications,
  triggerContextualPushAlert,
} from './utils/notificationService';
import {
  setExplorerOfflineMode,
  hydrateOfflineMapsFromIndexedDB,
} from './utils/offlineMapStorage';
import {
  ThemeMode,
  ThemeSchedule,
  getStoredThemeMode,
  saveThemeMode,
  getStoredThemeSchedule,
  saveThemeSchedule,
  resolveIsDarkTheme,
  applyThemeToDocument,
  formatHourLabel,
} from './utils/themeService';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  auth,
  signInWithGoogle,
  signInWithGoogleRedirect,
  consumeGoogleRedirectResult,
  GoogleAuthDiagnosticError,
  GoogleAuthIssueInfo,
  logoutUser,
  loadOrCreateUserProfile,
  updateUserProfileFields,
  updateUserAccountType,
  saveBookingToFirestore,
  subscribeUserBookings,
  saveIncidentToFirestore,
  subscribeUserIncidents,
  saveExpeditionReviewToFirestore,
  deleteExpeditionReviewFromFirestore,
  subscribeExpeditionReviews,
  saveProReviewToFirestore,
  deleteProReviewFromFirestore,
  subscribeProReviews,
  saveStoreReviewToFirestore,
  deleteStoreReviewFromFirestore,
  subscribeStoreReviews,
  saveEcoOrganizationToFirestore,
  deleteEcoOrganizationFromFirestore,
  subscribeEcoOrganizations,
  joinEcoOrgActivityInFirestore,
  leaveEcoOrgActivityInFirestore,
  subscribeEcoOrgParticipations,
  saveEcoChallengeAndSyncProfile,
  deleteEcoChallengeAndSyncProfile,
  subscribeUserEcoChallenges,
  saveEcoLogToFirestore,
  updateEcoLogInFirestore,
  deleteEcoLogFromFirestore,
  subscribeUserEcoLogs,
  saveTrustedContactToFirestore,
  updateTrustedContactPreferences,
  deleteTrustedContactFromFirestore,
  subscribeTrustedContacts,
  publishCommunityActivity,
  uploadCommunityActivityPhoto,
  deleteCommunityActivity,
  subscribeCommunityActivities,
  sendCommunityChatMessage,
  deleteCommunityChatMessage,
  subscribeCommunityChatMessages,
  updateFollowedFriendUidsInFirestore,
  clearGoogleAccessToken,
  saveMarketplaceOrderToFirestore,
  updateMarketplaceOrderStatusInFirestore,
  subscribeUserMarketplaceOrders,
  uploadVendorListingPhoto,
  saveVendorListingToFirestore,
  updateVendorListingStockOrStatusInFirestore,
  updateVendorListingInFirestore,
  moderateVendorListingInFirestore,
  deleteVendorListingFromFirestore,
  subscribeVendorListings,
  saveProProfileToFirestore,
  subscribeProProfiles,
  saveStoreProfileToFirestore,
  subscribeStoreProfiles,
  saveBusinessSettingsToFirestore,
  subscribeBusinessSettings,
  getCurrentIdToken,
  uploadProfileAvatarPhoto,
  syncPublicExplorerProfile,
  subscribePublicProfiles,
  uploadSiteContributionPhoto,
  saveSiteContributionToFirestore,
  deleteSiteContributionFromFirestore,
  subscribeSiteContributions,
  uploadSubmittedSitePhoto,
  saveSubmittedSiteToFirestore,
  deleteSubmittedSiteFromFirestore,
  subscribeSubmittedSites,
  buildDirectChatId,
  uploadDirectChatPhoto,
  sendDirectChatMessage,
  deleteDirectChatMessage,
  subscribeUserDirectChats,
  uploadIdentityDocumentPhoto,
  requestPhoneVerificationOtp,
  confirmPhoneVerificationOtp,
  savePhoneVerifiedStatus,
  submitIdentityVerification,
  subscribeMyIdentityVerification,
  subscribeAllIdentityVerifications,
  reviewIdentityVerification,
  recordStoreVisitToFirestore,
  subscribeStoreVisitsForOwner,
  toggleListingLikeInFirestore,
  subscribeListingLikesForStoreOwner,
  subscribeMyListingLikes,
  createStoreOfferInFirestore,
  updateStoreOfferStatusInFirestore,
  subscribeStoreOffersForOwner,
  subscribeMyReceivedStoreOffers,
  adminUpdateActivityLiveLocationStatus,
  deleteActivityLiveLocation,
  subscribeAllActivityLiveLocations,
  saveUserLocationPrivacyToFirestore,
  subscribeUserLocationPrivacy,
  syncFriendLocationVisibilityOnly,
  upsertFriendLocationShare,
  subscribeVisibleFriendLocations,
  uploadMapFieldMarkerPhoto,
  saveCommunityTrailToFirestore,
  deleteCommunityTrailFromFirestore,
  subscribeCommunityTrails,
  saveMapFieldMarkerToFirestore,
  deleteMapFieldMarkerFromFirestore,
  subscribeMapFieldMarkers,
  upsertShuttleScheduleInFirestore,
  deleteShuttleScheduleInFirestore,
  incrementShuttleBookedSeatsInFirestore,
  subscribeShuttleSchedules,
  upsertShuttleLiveLocationInFirestore,
  stopShuttleLiveLocationInFirestore,
  subscribeShuttleLiveLocations,
  markBookingUsedInFirestore,
  saveBoardingCheckinToFirestore,
  subscribeBoardingCheckins,
  uploadRentalInspectionPhoto,
  upsertRentalInspectionInFirestore,
  subscribeRenterRentalInspections,
  subscribeOwnerRentalInspections,
  upsertSafetyCheckinInFirestore,
  subscribeUserSafetyCheckins,
  createReferralClaimInFirestore,
  markReferralClaimRewardedInFirestore,
  subscribeMyReferralClaim,
  subscribeSponsorReferralClaims,
} from './firebase';
import {
  extractRefFromQrInput,
  isRefCheckedIn,
  normalizeCheckinDocId,
} from './utils/qrCheckin';
import {
  buildRentalInspectionId,
  mergeRentalInspections,
} from './utils/rentalInspections';
import {
  buildOverdueAlertPayload,
  computeDeadlineTimestamp,
  formatDeadlineClockLabel,
  isSafetySessionOverdue,
} from './utils/safetyCheckin';
import { getGuestOrderControlToken } from './utils/guestOrderTokens';
import {
  calculateTrailDistanceKm,
  getStoredActivityLocationsEnabled,
  saveStoredActivityLocationsEnabled,
  getStoredUserGpsCoords,
  saveStoredUserGpsCoords,
  resolveParkCoords,
  isValidCoords,
} from './utils/activityLocation';
import {
  FOLLOWED_FRIENDS_UPDATED_EVENT,
  isGhostModeCurrentlyActive,
  loadFollowedFriendUids,
  loadStoredLocationPrivacy,
  mergeFollowedFriendUids,
  resolveEffectiveGhostSettings,
  saveFollowedFriendUids,
  saveStoredLocationPrivacy,
} from './utils/locationPrivacy';
import {
  blobToCompressedDataUrl,
  dataUrlToBlob,
  enqueueOfflineAction,
  getOfflineQueue,
  loadOfflinePassesCache,
  removeOfflineQueueItem,
  saveOfflinePassesCache,
} from './utils/offlineSyncQueue';
import {
  computeShuttleSegmentPrice,
  resolveShuttleStopOption,
} from './utils/shuttleFilters';

export default function App() {
  const isOnline = useOnlineStatus();
  const { lang, locale, t, tr } = useLanguage();
  const { addEventToCart, addProductToCart, addRentalToCart, setIsCartOpen } = useCart();

  // Theme & Time-of-Day Automatic Mode State
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => getStoredThemeMode());
  const [themeSchedule, setThemeSchedule] = useState<ThemeSchedule>(() => getStoredThemeSchedule());
  const [clockTick, setClockTick] = useState<Date>(() => new Date());
  const isDarkMode = resolveIsDarkTheme(themeMode, themeSchedule, clockTick);

  useEffect(() => {
    applyThemeToDocument(isDarkMode);
    const capPlugins = (
      window as unknown as {
        Capacitor?: {
          isNativePlatform?: () => boolean;
          Plugins?: { SystemBars?: { setStyle?: (opts: { style: string }) => Promise<void> } };
        };
      }
    ).Capacitor;
    if (capPlugins?.isNativePlatform?.() && capPlugins.Plugins?.SystemBars?.setStyle) {
      void capPlugins.Plugins.SystemBars.setStyle({
        style: isDarkMode ? 'DARK' : 'LIGHT',
      }).catch(() => {});
    }
  }, [isDarkMode]);

  useEffect(() => {
    if (themeMode !== 'auto') return;

    const refreshClock = () => setClockTick(new Date());
    refreshClock();

    const interval = setInterval(refreshClock, 30000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshClock();
      }
    };
    window.addEventListener('focus', refreshClock);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', refreshClock);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [themeMode, themeSchedule]);

  // Core Data States
  const getStoredAccountType = (): AccountType => {
    try {
      const saved = localStorage.getItem('mangorema_account_type_v1');
      if (saved === 'COMMERCE' || saved === 'PROFESSION_GUIDE' || saved === 'PARTICULIER') {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return 'PARTICULIER';
  };

  const selectedAccountTypeRef = React.useRef<AccountType>(getStoredAccountType());
  const pendingIdentificationDraftRef = React.useRef<IdentificationStarterDraft | null>(null);

  const [events] = useState<ExpeditionEvent[]>(INITIAL_EVENTS);
  const [shuttles, setShuttles] = useState<ShuttleService[]>(INITIAL_SHUTTLES);
  const [shuttleLiveLocations, setShuttleLiveLocations] = useState<ShuttleLiveLocation[]>([]);
  const [activeDriverTrackingShuttleId, setActiveDriverTrackingShuttleId] = useState<string | null>(null);
  const driverGpsWatchIdRef = React.useRef<number | null>(null);
  const [incidents, setIncidents] = useState<SafetyIncident[]>(INITIAL_INCIDENTS);
  const [user, setUser] = useState<UserProfile>(() => ({
    ...INITIAL_USER,
    accountType: selectedAccountTypeRef.current,
  }));
  const userRef = React.useRef(user);
  userRef.current = user;
  const [bookings, setBookings] = useState<Booking[]>([
    {
      id: 'bk-default-1',
      refNumber: 'MANG-AIRTEL-782194',
      eventId: 'evt-1',
      eventTitle: 'Bivouac & Canopée Mondah',
      eventDate: 'Samedi 12 Déc 2026',
      location: 'Parc Nat. Mondah',
      shuttleIncluded: true,
      shuttleDetail: 'Navette Charbonnages 06h30',
      tentIncluded: true,
      guideIncluded: true,
      totalAmount: 22500,
      paymentMethod: 'AIRTEL',
      payerPhone: '+241 74 12 34 56',
      timestamp: '06 Déc 2026, 14:32',
      status: 'CONFIRMED',
      qrCodeSeed: 'MANGOREMA-PASS:MANG-AIRTEL-782194:22500:GABON',
    },
  ]);

  // Photos, Reviews & Ecological Zero-Waste Challenges State
  const [photos, setPhotos] = useState<ExpeditionPhoto[]>(INITIAL_EXPEDITION_PHOTOS);
  const [reviews, setReviews] = useState<ExpeditionReview[]>(INITIAL_EXPEDITION_REVIEWS);
  const [proReviews, setProReviews] = useState<ProReview[]>(INITIAL_PRO_REVIEWS);
  const [customEcoOrgs, setCustomEcoOrgs] = useState<EcoOrganization[]>([]);
  const [ecoOrgParticipations, setEcoOrgParticipations] = useState<EcoOrgParticipation[]>([]);
  const mergedEcoOrganizations = useMemo(
    () => [...customEcoOrgs, ...GABON_ECO_ORGANIZATIONS],
    [customEcoOrgs]
  );
  const [ecoChallenges, setEcoChallenges] = useState<EcoChallengeCompletion[]>([]);
  const [ecoLogs, setEcoLogs] = useState<EcoLogEntry[]>([]);
  const [trustedContacts, setTrustedContacts] = useState<TrustedContact[]>([]);
  const [communityActivities, setCommunityActivities] = useState<CommunityActivity[]>([]);
  const [communityChatMessages, setCommunityChatMessages] = useState<CommunityChatMessage[]>([]);
  const [siteContributions, setSiteContributions] = useState<SiteContribution[]>([]);
  const [submittedSites, setSubmittedSites] = useState<SubmittedSite[]>([]);
  const [communityTrails, setCommunityTrails] = useState<CommunityTrail[]>([]);
  const [mapFieldMarkers, setMapFieldMarkers] = useState<MapFieldMarker[]>([]);
  const [publicProfiles, setPublicProfiles] = useState<PublicExplorerProfile[]>([]);
  const [directChats, setDirectChats] = useState<DirectChat[]>([]);
  const [profileSubTab, setProfileSubTab] = useState<ProfileSubTab>('apercu');
  const [initialChatRecipient, setInitialChatRecipient] = useState<ChatRecipientTarget | null>(null);
  const [isCommunityModalOpen, setIsCommunityModalOpen] = useState(false);
  const [communityModalTab, setCommunityModalTab] = useState<'activities' | 'chat'>('activities');
  const [socialSubTab, setSocialSubTab] = useState<SocialSubTab | undefined>(undefined);
  const [selectedEcoChallengeForModal, setSelectedEcoChallengeForModal] = useState<EcoChallengeDefinition | null>(null);
  const [bookingToShareFromCheckout, setBookingToShareFromCheckout] = useState<Booking | null>(null);
  const [isFavoritePhotosModalOpen, setIsFavoritePhotosModalOpen] = useState(false);
  const [isTopThreeModalOpen, setIsTopThreeModalOpen] = useState(false);
  const [dismissedAdIds, setDismissedAdIds] = useState<string[]>([]);
  const [adSimSettings, setAdSimSettings] = useState<AdSimulationSettings>(() => loadAdSimSettings());
  const [adSimMetrics, setAdSimMetrics] = useState<AdSimMetricsMap>(() => loadAdSimMetrics());
  const [isAdSimulatorOpen, setIsAdSimulatorOpen] = useState(false);
  const [activeInterstitialAd, setActiveInterstitialAd] = useState<{
    ad: SponsoredAdItem;
    mode: 'interstitial' | 'rewarded';
  } | null>(null);
  const [isStickyStripHidden, setIsStickyStripHidden] = useState(false);

  useEffect(() => {
    const syncAdSim = () => {
      setAdSimSettings(loadAdSimSettings());
      setAdSimMetrics(loadAdSimMetrics());
    };
    const openAdSim = () => setIsAdSimulatorOpen(true);
    window.addEventListener(AD_SIM_UPDATED_EVENT, syncAdSim);
    window.addEventListener(AD_SIM_OPEN_EVENT, openAdSim);
    return () => {
      window.removeEventListener(AD_SIM_UPDATED_EVENT, syncAdSim);
      window.removeEventListener(AD_SIM_OPEN_EVENT, openAdSim);
    };
  }, []);

  // Experts, Rentals & Marketplace State
  const [experts] = useState<ExpertGuide[]>(INITIAL_EXPERTS);
  const [rentals] = useState<RentalItem[]>(INITIAL_RENTALS);
  const [storeReviews, setStoreReviews] = useState<StoreReview[]>([]);
  const [selectedExpertForBooking, setSelectedExpertForBooking] = useState<ExpertGuide | null>(null);
  const [selectedExpertBookingDate, setSelectedExpertBookingDate] = useState<string | null>(null);
  const [isRentalModalOpen, setIsRentalModalOpen] = useState(false);
  const [isOfflineMapsModalOpen, setIsOfflineMapsModalOpen] = useState(false);
  const [myIdentityVerification, setMyIdentityVerification] = useState<IdentityVerification | null>(null);
  const [allIdentityVerifications, setAllIdentityVerifications] = useState<IdentityVerification[]>([]);
  const [isVerificationModalOpen, setIsVerificationModalOpen] = useState(false);
  const [isStoreModerationModalOpen, setIsStoreModerationModalOpen] = useState(false);
  const [isSuperadminLiveModalOpen, setIsSuperadminLiveModalOpen] = useState(false);
  const [liveLocationsFirestore, setLiveLocationsFirestore] = useState<ActivityLiveLocation[]>([]);
  const [liveLocationsWsMap, setLiveLocationsWsMap] = useState<Record<string, ActivityLiveLocation>>({});
  const [liveWsConnected, setLiveWsConnected] = useState(false);
  const [marketplaceOrders, setMarketplaceOrders] = useState<MarketplaceOrder[]>([]);
  const [vendorListings, setVendorListings] = useState<VendorListing[]>([]);
  const [liveStockMap, setLiveStockMap] = useState<Record<string, number>>({});
  const [vendorOrders, setVendorOrders] = useState<VendorOrderFulfillment[]>([]);
  const [storeVisits, setStoreVisits] = useState<StoreVisit[]>([]);
  const [storeListingLikes, setStoreListingLikes] = useState<ListingLike[]>([]);
  const [myListingLikes, setMyListingLikes] = useState<ListingLike[]>([]);
  const [storeOffers, setStoreOffers] = useState<StoreOffer[]>([]);
  const [myReceivedStoreOffers, setMyReceivedStoreOffers] = useState<StoreOffer[]>([]);
  const storeVisitThrottleRef = React.useRef<Map<string, number>>(new Map());
  const [offlineQueueCount, setOfflineQueueCount] = useState<number>(() => getOfflineQueue().length);
  const [boardingCheckins, setBoardingCheckins] = useState<BoardingCheckinRecord[]>(() => {
    return getOfflineQueue()
      .filter((q) => q.kind === 'QR_BOARDING_CHECKIN')
      .map((q) => ({
        id: normalizeCheckinDocId(q.payload.refNumber),
        refNumber: q.payload.refNumber,
        shuttleId: q.payload.shuttleId,
        eventTitle: q.payload.eventTitle,
        passengerLabel: q.payload.passengerLabel,
        validatedByUid: 'local',
        validatedByName: 'Équipe Pro (hors-ligne)',
        method: 'OFFLINE_SYNC' as BoardingCheckinMethod,
        validatedAtLabel: q.payload.validatedAtLabel,
        createdAtMs: q.createdAtMs,
      }));
  });
  const [renterRentalInspections, setRenterRentalInspections] = useState<RentalConditionInspection[]>([]);
  const [ownerRentalInspections, setOwnerRentalInspections] = useState<RentalConditionInspection[]>([]);
  const rentalInspections = useMemo(
    () => mergeRentalInspections(renterRentalInspections, ownerRentalInspections),
    [renterRentalInspections, ownerRentalInspections]
  );
  const [safetyCheckins, setSafetyCheckins] = useState<SafetyCheckinSession[]>([]);
  const activeSafetyCheckin = useMemo(
    () =>
      safetyCheckins.find((s) => s.status === 'ACTIVE' || s.status === 'OVERDUE_ALERTED') || null,
    [safetyCheckins]
  );
  const [myReferralClaim, setMyReferralClaim] = useState<ReferralClaimRecord | null>(null);
  const [sponsorReferralClaims, setSponsorReferralClaims] = useState<ReferralClaimRecord[]>([]);
  const overdueProcessingRef = React.useRef<Set<string>>(new Set());
  const [proProfiles, setProProfiles] = useState<ProfessionalProfile[]>(() => {
    try {
      const raw = localStorage.getItem('mangorema_preview_pro_profile_v1');
      if (!raw) return [];
      const parsed = JSON.parse(raw) as ProfessionalProfile;
      return parsed?.id ? [parsed] : [];
    } catch {
      return [];
    }
  });
  const [storeProfiles, setStoreProfiles] = useState<StoreProfile[]>(() => {
    try {
      const raw = localStorage.getItem('mangorema_preview_store_profile_v1');
      if (!raw) return [];
      const parsed = JSON.parse(raw) as StoreProfile;
      return parsed?.id ? [parsed] : [];
    } catch {
      return [];
    }
  });
  const [businessSettings, setBusinessSettings] = useState<
    Partial<Record<'professional' | 'store', BusinessSettlementSettings>>
  >({});
  const [workspaceMode, setWorkspaceMode] = useState<AppWorkspaceMode>(() => {
    try {
      const saved = localStorage.getItem('mangorema_workspace_mode_v1');
      if (saved === 'professional' || saved === 'store') return saved;
      return 'explorer';
    } catch {
      return 'explorer';
    }
  });
  const [activeProTab, setActiveProTab] = useState<ProTabType>('pro_dashboard');
  const [activeStoreTab, setActiveStoreTab] = useState<StoreTabType>('store_dashboard');
  const [selectedEventForDetail, setSelectedEventForDetail] = useState<ExpeditionEvent | null>(null);
  const [isVendorPortalOpen, setIsVendorPortalOpen] = useState(false);
  const [showActivityLocations, setShowActivityLocations] = useState<boolean>(() =>
    getStoredActivityLocationsEnabled()
  );
  const [userGpsCoords, setUserGpsCoords] = useState<[number, number] | null>(() =>
    getStoredUserGpsCoords()
  );
  const [isLocatingUser, setIsLocatingUser] = useState(false);
  const [focusedMapEventId, setFocusedMapEventId] = useState<string | null>(null);
  const [isMapPrivacyModalOpen, setIsMapPrivacyModalOpen] = useState(false);
  const [followedFriendUids, setFollowedFriendUids] = useState<string[]>(() =>
    loadFollowedFriendUids(null)
  );
  const [locationPrivacy, setLocationPrivacy] = useState<UserLocationPrivacySettings>(() =>
    loadStoredLocationPrivacy(null)
  );
  const [visibleFriendLocations, setVisibleFriendLocations] = useState<FriendLocationShare[]>([]);
  const [isRefreshingFriendPosition, setIsRefreshingFriendPosition] = useState(false);
  const [lastOwnFriendLocation, setLastOwnFriendLocation] = useState<{
    lat: number;
    lng: number;
    lastContextType: LocationRefreshContextType;
    lastContextTitle?: string;
    updatedAtLabel: string;
  } | null>(null);
  const locationPrivacyRef = React.useRef(locationPrivacy);
  locationPrivacyRef.current = locationPrivacy;
  const followedFriendUidsRef = React.useRef(followedFriendUids);
  followedFriendUidsRef.current = followedFriendUids;
  const lastFriendGpsRefreshRef = React.useRef<{ key: string; at: number } | null>(null);
  const [favoriteEventIds, setFavoriteEventIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('mangorema_favorite_events_v1');
      if (!raw) return ['evt-1'];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as string[]) : ['evt-1'];
    } catch {
      return ['evt-1'];
    }
  });

  // Local Notifications (API Web Notification + Service Worker) & Global Search State
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [isNotificationCenterOpen, setIsNotificationCenterOpen] = useState(false);
  const [isGlobalSearchOpen, setIsGlobalSearchOpen] = useState(false);
  const [activeAlertBanner, setActiveAlertBanner] = useState<{ title: string; body: string } | null>(null);
  const [activeAlertsCount, setActiveAlertsCount] = useState<number>(1);
  const knownDirectChatTimestampsRef = React.useRef<Map<string, number> | null>(null);
  const knownOfferIdsRef = React.useRef<Set<string> | null>(null);

  // Hydrate offline park maps from IndexedDB & register Ctrl/Cmd + K global search shortcut
  useEffect(() => {
    void hydrateOfflineMapsFromIndexedDB();

    const handleGmpQuotaExceeded = () => {
      setMapsQuotaExceeded(true);
    };
    window.addEventListener('gmp-quota-exceeded', handleGmpQuotaExceeded);

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName?.toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
          return;
        }
        e.preventDefault();
        setIsGlobalSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleGmpQuotaExceeded);
      window.removeEventListener('keydown', handleGlobalKeyDown);
    };
  }, []);

  // Background check for due notifications (every 20s & on focus)
  useEffect(() => {
    const refreshCount = () => {
      const notifs = getStoredNotifications();
      setActiveAlertsCount(notifs.filter((n) => n.enabled).length);
    };

    const runNotificationCheck = () => {
      const updated = checkDueNotifications((triggered) => {
        setActiveAlertBanner({
          title: triggered.title,
          body: triggered.body,
        });
      });
      setActiveAlertsCount(updated.filter((n) => n.enabled).length);
    };

    refreshCount();
    runNotificationCheck();

    const interval = setInterval(runNotificationCheck, 20000);
    window.addEventListener('focus', runNotificationCheck);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', runNotificationCheck);
    };
  }, [bookings, shuttles]);

  // Firebase Auth & Cloud Firestore Sync State
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [googleAuthIssue, setGoogleAuthIssue] = useState<GoogleAuthIssueInfo | null>(null);
  const lastPublicTotemSyncSigRef = React.useRef<string>('');

  const ownContributionsCount = useMemo(
    () =>
      firebaseUser?.uid
        ? siteContributions.filter((c) => c.userId === firebaseUser.uid).length
        : 0,
    [firebaseUser?.uid, siteContributions]
  );

  const currentTotemProgression = useMemo(
    () =>
      computeTotemProgression({
        user,
        bookingsCount: bookings.length,
        ecoChallengesCount: ecoChallenges.length,
        ecoLogsCount: ecoLogs.length,
        contributionsCount: ownContributionsCount,
      }),
    [user, bookings.length, ecoChallenges.length, ecoLogs.length, ownContributionsCount]
  );

  const [totemLevelUpModalState, setTotemLevelUpModalState] = useState<{
    isOpen: boolean;
    previousStage: 1 | 2 | 3 | 4 | 5;
  }>({ isOpen: false, previousStage: 1 });
  const totemLevelHydratedRef = React.useRef<{ uid: string; readyAtMs: number } | null>(null);
  const lastObservedTotemStageRef = React.useRef<number | null>(null);

  useEffect(() => {
    const uidKey = firebaseUser?.uid || 'guest';
    const currentStage = currentTotemProgression.stageInfo.stage;

    if (!totemLevelHydratedRef.current || totemLevelHydratedRef.current.uid !== uidKey) {
      const storedStage = loadLastSeenTotemStage(firebaseUser?.uid || null);
      lastObservedTotemStageRef.current = storedStage ?? currentStage;
      totemLevelHydratedRef.current = { uid: uidKey, readyAtMs: Date.now() + 1800 };
      saveLastSeenTotemStage(firebaseUser?.uid || null, currentStage);
      return;
    }

    const prevStage = lastObservedTotemStageRef.current;
    if (
      Date.now() >= totemLevelHydratedRef.current.readyAtMs &&
      shouldTriggerTotemLevelUp(prevStage, currentStage)
    ) {
      const safePrev =
        prevStage && prevStage >= 1 && prevStage <= 5 ? (prevStage as 1 | 2 | 3 | 4 | 5) : 1;
      setTotemLevelUpModalState({
        isOpen: true,
        previousStage: safePrev,
      });
    }
    lastObservedTotemStageRef.current = currentStage;
    saveLastSeenTotemStage(firebaseUser?.uid || null, currentStage);
  }, [firebaseUser?.uid, currentTotemProgression.stageInfo.stage]);

  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) return;
    const sig = [
      firebaseUser.uid,
      user.totemAnimal || 'panthere_gabon',
      user.totemNickname || '',
      currentTotemProgression.stageInfo.stage,
      user.avatar || firebaseUser.photoURL || '',
      user.ecoPoints ?? 0,
    ].join('|');
    if (lastPublicTotemSyncSigRef.current === sig) return;
    lastPublicTotemSyncSigRef.current = sig;
    void syncPublicExplorerProfile(
      firebaseUser.uid,
      user,
      ownContributionsCount,
      currentTotemProgression.stageInfo.stage
    ).catch(() => undefined);
  }, [
    firebaseUser,
    authReady,
    user,
    ownContributionsCount,
    currentTotemProgression.stageInfo.stage,
  ]);

  useEffect(() => {
    void consumeGoogleRedirectResult().then(({ user: redirectedUser, error }) => {
      if (redirectedUser) {
        setGoogleAuthIssue(null);
        showToast(
          tr('Connexion Google Réussie', 'Google Sign-In Successful', 'تم تسجيل الدخول عبر Google بنجاح'),
          tr(
            `Bienvenue ${redirectedUser.displayName || redirectedUser.email} ! Données synchronisées.`,
            `Welcome ${redirectedUser.displayName || redirectedUser.email}! Data synced.`,
            `مرحبًا ${redirectedUser.displayName || redirectedUser.email}! تمت مزامنة البيانات.`
          )
        );
      } else if (error) {
        setGoogleAuthIssue(error.info);
        showToast(tr('Connexion Google', 'Google Sign-In', 'تسجيل الدخول عبر Google'), error.message);
      }
    });

    let unsubBookings: (() => void) | null = null;
    let unsubIncidents: (() => void) | null = null;
    let unsubEcoChallenges: (() => void) | null = null;
    let unsubCommunityActivities: (() => void) | null = null;
    let unsubOrders: (() => void) | null = null;
    let unsubVendorListings: (() => void) | null = null;
    let unsubProProfiles: (() => void) | null = null;
    let unsubStoreProfiles: (() => void) | null = null;
    let unsubDirectChats: (() => void) | null = null;
    let unsubMyKyc: (() => void) | null = null;
    let unsubMyLikes: (() => void) | null = null;
    let unsubMyReceivedOffers: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      if (unsubBookings) {
        unsubBookings();
        unsubBookings = null;
      }
      if (unsubIncidents) {
        unsubIncidents();
        unsubIncidents = null;
      }
      if (unsubEcoChallenges) {
        unsubEcoChallenges();
        unsubEcoChallenges = null;
      }
      if (unsubCommunityActivities) {
        unsubCommunityActivities();
        unsubCommunityActivities = null;
      }
      if (unsubOrders) {
        unsubOrders();
        unsubOrders = null;
      }
      if (unsubVendorListings) {
        unsubVendorListings();
        unsubVendorListings = null;
      }
      if (unsubProProfiles) {
        unsubProProfiles();
        unsubProProfiles = null;
      }
      if (unsubStoreProfiles) {
        unsubStoreProfiles();
        unsubStoreProfiles = null;
      }
      if (unsubDirectChats) {
        unsubDirectChats();
        unsubDirectChats = null;
      }
      if (unsubMyKyc) {
        unsubMyKyc();
        unsubMyKyc = null;
      }
      if (unsubMyLikes) {
        unsubMyLikes();
        unsubMyLikes = null;
      }
      if (unsubMyReceivedOffers) {
        unsubMyReceivedOffers();
        unsubMyReceivedOffers = null;
      }

      if (!fbUser) {
        clearGoogleAccessToken();
        setMyIdentityVerification(null);
        setAllIdentityVerifications([]);
        setStoreVisits([]);
        setStoreListingLikes([]);
        setMyListingLikes([]);
        setStoreOffers([]);
        setMyReceivedStoreOffers([]);
      }

      setFirebaseUser(fbUser);
      setAuthReady(true);

      if (fbUser && fbUser.emailVerified) {
        try {
          const fallbackWithAccountType: UserProfile = {
            ...INITIAL_USER,
            accountType: selectedAccountTypeRef.current,
          };
          const syncedProfile = await loadOrCreateUserProfile(fbUser, fallbackWithAccountType);
          const resolvedType: AccountType = syncedProfile.accountType || selectedAccountTypeRef.current;
          selectedAccountTypeRef.current = resolvedType;
          try {
            localStorage.setItem('mangorema_account_type_v1', resolvedType);
          } catch {
            // Ignore storage errors
          }

          let pendingDraft = pendingIdentificationDraftRef.current;
          if (!pendingDraft) {
            try {
              const rawDraft = sessionStorage.getItem('mangorema_pending_id_draft_v1');
              if (rawDraft) {
                pendingDraft = JSON.parse(rawDraft) as IdentificationStarterDraft;
              }
            } catch {
              pendingDraft = null;
            }
          }

          const localFollowed = loadFollowedFriendUids(fbUser.uid);
          const mergedFollowed = mergeFollowedFriendUids(
            syncedProfile.followedFriendUids,
            localFollowed,
            fbUser.uid
          );
          const syncedProfileWithFollows: UserProfile = {
            ...syncedProfile,
            followedFriendUids: mergedFollowed,
          };
          setFollowedFriendUids(mergedFollowed);
          saveFollowedFriendUids(fbUser.uid, mergedFollowed);
          const cloudOnly = syncedProfile.followedFriendUids || [];
          if (
            mergedFollowed.length !== cloudOnly.length ||
            mergedFollowed.some((id, idx) => cloudOnly[idx] !== id)
          ) {
            void updateFollowedFriendUidsInFirestore(fbUser.uid, mergedFollowed).catch(() => undefined);
          }

          if (pendingDraft) {
            pendingIdentificationDraftRef.current = null;
            await applyIdentificationDraft(pendingDraft, fbUser, syncedProfileWithFollows);
          } else {
            setUser(syncedProfileWithFollows);
          }

          unsubBookings = subscribeUserBookings(
            fbUser.uid,
            (cloudBookings) => {
              setBookings((prev) => {
                const cloudIds = new Set(cloudBookings.map((b) => b.id));
                const defaultOnly = prev.filter((b) => b.id === 'bk-default-1' && !cloudIds.has(b.id));
                return [...cloudBookings, ...defaultOnly];
              });
            },
            (err) => console.error('Firestore bookings sync error:', err)
          );

          unsubIncidents = subscribeUserIncidents(
            fbUser.uid,
            (cloudIncidents) => {
              const cloudIds = new Set(cloudIncidents.map((i) => i.id));
              const initialRemaining = INITIAL_INCIDENTS.filter((i) => !cloudIds.has(i.id));
              setIncidents([...cloudIncidents, ...initialRemaining]);
            },
            (err) => console.error('Firestore incidents sync error:', err)
          );

          unsubEcoChallenges = subscribeUserEcoChallenges(
            fbUser.uid,
            (cloudChallenges) => {
              setEcoChallenges(cloudChallenges);
              const progress = computeEcoProgress(cloudChallenges);
              setUser((prev) => ({
                ...prev,
                ecoPoints: Math.max(prev.ecoPoints ?? 0, progress.ecoPoints),
                zeroWasteExpeditionsCount: progress.zeroWasteExpeditionsCount,
                unlockedBadgeIds: progress.unlockedBadgeIds,
              }));
            },
            (err) => console.error('Firestore eco challenges sync error:', err)
          );

          unsubCommunityActivities = subscribeCommunityActivities(
            (cloudActivities) => {
              setCommunityActivities(cloudActivities);
            },
            (err) => console.error('Firestore community activities sync error:', err)
          );

          unsubOrders = subscribeUserMarketplaceOrders(
            fbUser.uid,
            (cloudOrders) => {
              setMarketplaceOrders(cloudOrders);
            },
            (err) => console.error('Firestore orders sync error:', err)
          );

          unsubVendorListings = subscribeVendorListings(
            (cloudListings) => {
              setVendorListings(cloudListings);
              // Synchronize vendor-published items owned by the verified user into authoritative checkout catalog
              if (fbUser.emailVerified) {
                void getCurrentIdToken().then((idToken) => {
                  if (!idToken) return;
                  cloudListings.forEach((l) => {
                    const isAllowedForCatalog =
                      l.status === 'ACTIVE' &&
                      (l.listingKind === 'activity' || l.moderationStatus === 'APPROVED');
                    if (
                      isAllowedForCatalog &&
                      (l.ownerUserId === fbUser.uid || fbUser.email === 'stephaneakagah@gmail.com')
                    ) {
                      fetch('/api/payments/register-listing', {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                          Authorization: `Bearer ${idToken}`,
                        },
                        body: JSON.stringify({
                          id: l.id,
                          listingKind: l.listingKind,
                          title: l.title,
                          price: l.price,
                          depositAmount: l.depositAmount,
                          stockOrCapacity: l.stockOrCapacity,
                          ownerName: l.ownerName,
                          storeId: l.storeId,
                          storeName: l.storeName,
                          deliveryAvailable: l.deliveryAvailable,
                          moderationStatus: l.moderationStatus,
                        }),
                      }).catch(() => {});
                    }
                  });
                });
              }
            },
            (err) => console.error('Firestore vendor listings sync error:', err)
          );

          unsubProProfiles = subscribeProProfiles(
            (cloudPros) => {
              setProProfiles(cloudPros);
            },
            (err) => console.error('Firestore pro profiles sync error:', err)
          );

          unsubStoreProfiles = subscribeStoreProfiles(
            (cloudStores) => {
              setStoreProfiles(cloudStores);
            },
            (err) => console.error('Firestore store profiles sync error:', err)
          );

          unsubDirectChats = subscribeUserDirectChats(
            fbUser.uid,
            (cloudChats) => {
              const prevMap = knownDirectChatTimestampsRef.current;
              const nextMap = new Map<string, number>();
              for (const chat of cloudChats) {
                const stamp = chat.updatedAtMs || chat.createdAtMs || 0;
                nextMap.set(chat.id, stamp);
                if (
                  prevMap &&
                  stamp > (prevMap.get(chat.id) || 0) &&
                  chat.lastMessageSenderId &&
                  chat.lastMessageSenderId !== fbUser.uid
                ) {
                  const senderName =
                    (chat.lastMessageSenderId === chat.participantAId
                      ? chat.participantAName
                      : chat.participantBName) || 'Explorateur MANGOREMA';
                  triggerContextualPushAlert({
                    type: 'DIRECT_MESSAGE',
                    title: `💬 ${senderName}`,
                    body: chat.lastMessageText || 'Nouveau message reçu sur MANGOREMA',
                    tag: `${chat.id}-${stamp}`,
                  });
                }
              }
              knownDirectChatTimestampsRef.current = nextMap;
              setDirectChats(cloudChats);
            },
            (err) => console.error('Firestore direct chats sync error:', err)
          );

          unsubMyKyc = subscribeMyIdentityVerification(
            fbUser.uid,
            (dossier) => {
              setMyIdentityVerification(dossier);
              if (dossier) {
                setUser((prev) => ({
                  ...prev,
                  phoneVerified: prev.phoneVerified || dossier.phoneVerified,
                  identityVerified: dossier.status === 'VERIFIED',
                  verificationStatus: dossier.status,
                }));
              }
            },
            (err) => console.error('Firestore KYC sync error:', err)
          );

          unsubMyLikes = subscribeMyListingLikes(
            fbUser.uid,
            (likes) => setMyListingLikes(likes),
            (err) => console.error('Firestore my likes sync error:', err)
          );

          unsubMyReceivedOffers = subscribeMyReceivedStoreOffers(
            fbUser.uid,
            (offers) => {
              const prevIds = knownOfferIdsRef.current;
              const nextIds = new Set<string>(offers.map((o) => o.id));
              if (prevIds) {
                for (const offer of offers) {
                  if (!prevIds.has(offer.id) && offer.status === 'ACTIVE') {
                    triggerContextualPushAlert({
                      type: 'STORE_OFFER',
                      title: `🎁 Offre -${offer.discountPercent}% · ${offer.storeName}`,
                      body: `${offer.listingTitle} à ${offer.offerPrice.toLocaleString('fr-FR')} F CFA`,
                      tag: offer.id,
                    });
                  }
                }
              }
              knownOfferIdsRef.current = nextIds;
              setMyReceivedStoreOffers(offers);
            },
            (err) => console.error('Firestore received offers sync error:', err)
          );
        } catch (err) {
          console.error('Erreur chargement profil Firestore:', err);
        }
      }
    });

    return () => {
      unsubAuth();
      if (unsubBookings) unsubBookings();
      if (unsubIncidents) unsubIncidents();
      if (unsubEcoChallenges) unsubEcoChallenges();
      if (unsubCommunityActivities) unsubCommunityActivities();
      if (unsubOrders) unsubOrders();
      if (unsubVendorListings) unsubVendorListings();
      if (unsubProProfiles) unsubProProfiles();
      if (unsubStoreProfiles) unsubStoreProfiles();
      if (unsubDirectChats) unsubDirectChats();
      if (unsubMyKyc) unsubMyKyc();
      if (unsubMyLikes) unsubMyLikes();
      if (unsubMyReceivedOffers) unsubMyReceivedOffers();
    };
  }, []);

  const handleSignInGoogle = async () => {
    setIsAuthLoading(true);
    setGoogleAuthIssue(null);
    try {
      const signedIn = await signInWithGoogle();
      if (signedIn) {
        showToast(
          tr('Connexion Google Réussie', 'Google Sign-In Successful', 'تم تسجيل الدخول عبر Google بنجاح'),
          tr(
            `Bienvenue ${signedIn.displayName || signedIn.email} ! Données synchronisées.`,
            `Welcome ${signedIn.displayName || signedIn.email}! Data synced.`,
            `مرحبًا ${signedIn.displayName || signedIn.email}! تمت مزامنة البيانات.`
          )
        );
      } else {
        showToast(
          tr('Connexion Google', 'Google Sign-In', 'تسجيل الدخول عبر Google'),
          tr(
            'Redirection vers Google en cours pour validation...',
            'Redirecting to Google for verification...',
            'جارٍ إعادة التوجيه إلى Google للتحقق...'
          )
        );
      }
    } catch (err: unknown) {
      if (err instanceof GoogleAuthDiagnosticError) {
        const code = err.info.code;
        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
          showToast(tr('Connexion Google', 'Google Sign-In', 'تسجيل الدخول عبر Google'), err.message);
        } else {
          setGoogleAuthIssue(err.info);
          showToast(
            tr('Connexion Google impossible', 'Google Sign-In Unavailable', 'تعذر تسجيل الدخول عبر Google'),
            err.message
          );
        }
      } else {
        const msg =
          err instanceof Error
            ? err.message
            : tr('Connexion annulée.', 'Sign-in cancelled.', 'تم إلغاء تسجيل الدخول.');
        showToast(tr('Connexion Google', 'Google Sign-In', 'تسجيل الدخول عبر Google'), msg);
      }
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleRetryGoogleRedirect = async () => {
    setIsAuthLoading(true);
    try {
      await signInWithGoogleRedirect();
    } catch (err: unknown) {
      if (err instanceof GoogleAuthDiagnosticError) {
        setGoogleAuthIssue(err.info);
        showToast(tr('Connexion Google', 'Google Sign-In', 'تسجيل الدخول عبر Google'), err.message);
      } else {
        const msg =
          err instanceof Error
            ? err.message
            : tr(
                'Impossible de lancer la redirection Google.',
                'Unable to launch Google redirect.',
                'تعذر بدء إعادة التوجيه إلى Google.'
              );
        showToast(tr('Connexion Google', 'Google Sign-In', 'تسجيل الدخول عبر Google'), msg);
      }
      setIsAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      pendingIdentificationDraftRef.current = null;
      try {
        sessionStorage.removeItem('mangorema_pending_id_draft_v1');
      } catch {
        // Ignore storage errors
      }
      await logoutUser();
      setUser({ ...INITIAL_USER, accountType: selectedAccountTypeRef.current });
      setIncidents(INITIAL_INCIDENTS);
      setReviews(INITIAL_EXPEDITION_REVIEWS);
      setEcoChallenges([]);
      setEcoLogs([]);
      setTrustedContacts([]);
      setCommunityActivities([]);
      setCommunityChatMessages([]);
      setMarketplaceOrders([]);
      setVendorListings([]);
      setBoardingCheckins([]);
      setVendorOrders([]);
      setPublicProfiles([]);
      setSiteContributions([]);
      setSubmittedSites([]);
      setDirectChats([]);
      setMyIdentityVerification(null);
      setAllIdentityVerifications([]);
      setInitialChatRecipient(null);
      setVisibleFriendLocations([]);
      setLastOwnFriendLocation(null);
      setLocationPrivacy(loadStoredLocationPrivacy(null));
      setFollowedFriendUids(loadFollowedFriendUids(null));
      showToast(
        tr('Déconnecté', 'Signed Out', 'تم تسجيل الخروج'),
        tr(
          'Session Google fermée. Vos données restent sauvegardées sur Firestore.',
          'Google session closed. Your data remains safely stored in Firestore.',
          'تم إنهاء جلسة Google. تبقى بياناتك محفوظة في Firestore.'
        )
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : tr('Erreur lors de la déconnexion.', 'Error while signing out.', 'حدث خطأ أثناء تسجيل الخروج.');
      showToast(tr('Erreur Déconnexion', 'Sign-Out Error', 'خطأ في تسجيل الخروج'), msg);
    }
  };

  const handleOpenCommunity = (tab: 'activities' | 'chat' = 'activities') => {
    handleChangeWorkspaceMode('explorer');
    setSocialSubTab(tab === 'chat' ? 'rooms' : 'feed');
    setActiveTab('social');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const awardActivityPoints = (delta: number): number => {
    const safeDelta = Math.round(delta);
    if (!Number.isFinite(safeDelta) || safeDelta === 0) return userRef.current.ecoPoints ?? 0;
    const nextPoints = computeUpdatedEcoPoints(userRef.current.ecoPoints ?? 0, safeDelta);
    const monthKey = getCurrentMonthKey();
    const isSameMonth = userRef.current.monthlyKey === monthKey;
    const prevMonthlyPts = isSameMonth ? Math.max(0, Math.round(userRef.current.monthlyEcoPoints ?? 0)) : 0;
    const prevMonthlyCount = isSameMonth ? Math.max(0, Math.floor(userRef.current.monthlyContributionsCount ?? 0)) : 0;
    const updatedProfile: UserProfile = {
      ...userRef.current,
      ecoPoints: nextPoints,
      monthlyKey: monthKey,
      monthlyEcoPoints: safeDelta > 0 ? prevMonthlyPts + safeDelta : prevMonthlyPts,
      monthlyContributionsCount: safeDelta > 0 ? prevMonthlyCount + 1 : prevMonthlyCount,
    };
    userRef.current = updatedProfile;
    setUser(updatedProfile);
    if (firebaseUser && firebaseUser.emailVerified && authReady) {
      void updateUserProfileFields(firebaseUser.uid, updatedProfile).catch((err) =>
        console.error('Erreur mise à jour points activité Firestore:', err)
      );
    }
    return nextPoints;
  };

  const handlePublishCommunityActivity = async (payload: {
    parkName: string;
    activityType: CommunityActivityType;
    title: string;
    description: string;
    photoUrl?: string;
    photoBlob?: Blob | null;
    onUploadProgress?: (pct: number) => void;
    distanceKm?: number;
    elevationM?: number;
  }) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr(
          'Veuillez vous connecter avec Google pour publier une activité.',
          'Please sign in with Google to publish an activity.',
          'يرجى تسجيل الدخول عبر Google لنشر نشاط.'
        )
      );
    }
    const activityId = `act-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const createdAtLabel = new Date().toLocaleDateString(locale, {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });

    let resolvedPhotoUrl = payload.photoUrl;
    let resolvedStoragePath: string | undefined;
    if (payload.photoBlob) {
      const uploaded = await uploadCommunityActivityPhoto(
        firebaseUser.uid,
        activityId,
        payload.photoBlob,
        payload.onUploadProgress
      );
      resolvedPhotoUrl = uploaded.downloadUrl;
      resolvedStoragePath = uploaded.storagePath;
    }

    await publishCommunityActivity(firebaseUser.uid, {
      id: activityId,
      authorName: user.name || firebaseUser.displayName || 'Explorateur MANGOREMA',
      authorAvatar: user.avatar || firebaseUser.photoURL || undefined,
      parkName: payload.parkName,
      activityType: payload.activityType,
      title: payload.title,
      description: payload.description,
      photoUrl: resolvedPhotoUrl,
      storagePath: resolvedStoragePath,
      distanceKm: payload.distanceKm,
      elevationM: payload.elevationM,
      createdAtLabel,
    });
    const pts = getCommunityPostPoints(Boolean(resolvedPhotoUrl));
    awardActivityPoints(pts);
    showToast(
      tr(
        `Activité Publiée ! (${formatActivityPointsLabel(pts, lang)})`,
        `Activity Published! (${formatActivityPointsLabel(pts, lang)})`,
        `تم نشر النشاط! (${formatActivityPointsLabel(pts, lang)})`
      ),
      tr(
        'Votre sortie est visible sur le fil et vos points ont été ajoutés.',
        'Your outing is live on the feed and your points have been added.',
        'أصبحت رحلتك مرئية الآن وتمت إضافة نقاطك.'
      )
    );
  };

  const handleDeleteCommunityActivity = async (activityId: string, storagePath?: string) => {
    await deleteCommunityActivity(activityId, storagePath);
    showToast(
      tr('Activité Supprimée', 'Activity Deleted', 'تم حذف النشاط'),
      tr(
        'Votre publication a été retirée du fil communautaire.',
        'Your post has been removed from the community feed.',
        'تمت إزالة منشورك من موجز المجتمع.'
      )
    );
  };

  const handleSendCommunityChatMessage = async (payload: {
    roomId: ChatRoomId;
    text: string;
  }): Promise<CommunityChatMessage> => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr(
          'Veuillez vous connecter avec Google pour envoyer un message.',
          'Please sign in with Google to send a message.',
          'يرجى تسجيل الدخول عبر Google لإرسال رسالة.'
        )
      );
    }
    const messageId = `msg-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const createdAtLabel = new Date().toLocaleTimeString(locale, {
      hour: '2-digit',
      minute: '2-digit',
    });

    const outgoing: CommunityChatMessage = {
      id: messageId,
      roomId: payload.roomId,
      userId: firebaseUser.uid,
      authorName: user.name || firebaseUser.displayName || 'Explorateur MANGOREMA',
      authorAvatar: user.avatar || firebaseUser.photoURL || undefined,
      text: payload.text,
      createdAtLabel,
      createdAtMs: Date.now(),
    };

    await sendCommunityChatMessage(firebaseUser.uid, outgoing);
    return outgoing;
  };

  const handleDeleteCommunityChatMessage = async (messageId: string) => {
    await deleteCommunityChatMessage(messageId);
  };

  const handleAddExpeditionReview = async (payload: {
    eventId: string;
    rating: number;
    comment: string;
    photoUrl?: string;
  }) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr(
          'Veuillez vous connecter avec Google pour publier un avis sur Firestore.',
          'Please sign in with Google to post a review.',
          'يرجى تسجيل الدخول عبر Google لنشر تقييم.'
        )
      );
    }
    const reviewId = `rev-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const createdAtLabel = new Date().toLocaleDateString(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    await saveExpeditionReviewToFirestore(firebaseUser.uid, {
      id: reviewId,
      eventId: payload.eventId,
      authorName: user.name || firebaseUser.displayName || 'Explorateur MANGOREMA',
      authorAvatar: user.avatar || firebaseUser.photoURL || undefined,
      rating: payload.rating,
      comment: payload.comment,
      photoUrl: payload.photoUrl,
      createdAtLabel,
    });

    const reviewPts = ACTIVITY_POINT_REWARDS.EXPEDITION_REVIEW;
    awardActivityPoints(reviewPts);
    showToast(
      tr(
        `Avis Publié ! (${formatActivityPointsLabel(reviewPts, lang)})`,
        `Review Published! (${formatActivityPointsLabel(reviewPts, lang)})`,
        `تم نشر التقييم! (${formatActivityPointsLabel(reviewPts, lang)})`
      ),
      tr(
        'Votre note, commentaire et points ont été synchronisés avec Firestore.',
        'Your rating, review, and points have been saved.',
        'تمت مزامنة تقييمك ونقاطك بنجاح.'
      )
    );
  };

  const handleDeleteExpeditionReview = async (reviewId: string) => {
    await deleteExpeditionReviewFromFirestore(reviewId);
    showToast(
      tr('Avis Supprimé', 'Review Deleted', 'تم حذف التقييم'),
      tr(
        'Votre commentaire a été retiré de Firestore.',
        'Your review has been removed.',
        'تمت إزالة تعليقك.'
      )
    );
  };

  const handleAddProReview = async (payload: {
    expertId: string;
    rating: number;
    comment: string;
    outingDate?: string;
  }) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr(
          'Veuillez vous connecter avec Google pour noter ou commenter un professionnel.',
          'Please sign in with Google to rate or comment on a professional.',
          'يرجى تسجيل الدخول عبر Google لتقييم أو التعليق على محترف.'
        )
      );
    }
    const reviewId = `prorev-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const createdAtLabel = new Date().toLocaleDateString(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    await saveProReviewToFirestore(firebaseUser.uid, {
      id: reviewId,
      expertId: payload.expertId,
      authorName: user.name || firebaseUser.displayName || 'Explorateur MANGOREMA',
      authorAvatar: user.avatar || firebaseUser.photoURL || undefined,
      rating: payload.rating,
      comment: payload.comment,
      outingDate: payload.outingDate,
      createdAtLabel,
    });

    showToast(
      tr('Avis Professionnel Publié', 'Professional Review Published', 'تم نشر تقييم المحترف'),
      tr(
        'Votre note et commentaire ont été enregistrés dans l’annuaire.',
        'Your rating and comment have been saved to the directory.',
        'تم حفظ تقييمك وتعليقك في الدليل.'
      )
    );
  };

  const handleDeleteProReview = async (reviewId: string) => {
    await deleteProReviewFromFirestore(reviewId);
    showToast(
      tr('Commentaire Supprimé', 'Comment Deleted', 'تم حذف التعليق'),
      tr(
        'Votre avis a été retiré de l’annuaire.',
        'Your review has been removed from the directory.',
        'تمت إزالة تقييمك من الدليل.'
      )
    );
  };

  const handleAddStoreReview = async (payload: {
    targetId: string;
    targetKind: 'STORE' | 'RENTAL';
    targetName: string;
    rating: number;
    comment: string;
  }) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr(
          'Veuillez vous connecter avec Google pour noter une boutique ou location.',
          'Please sign in with Google to review a store or rental.',
          'يرجى تسجيل الدخول عبر Google لإضافة تقييم.'
        )
      );
    }
    const reviewId = `storerev-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const createdAtLabel = new Date().toLocaleDateString(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    await saveStoreReviewToFirestore(firebaseUser.uid, {
      id: reviewId,
      targetId: payload.targetId,
      targetKind: payload.targetKind,
      authorName: user.name || firebaseUser.displayName || 'Explorateur MANGOREMA',
      authorAvatar: user.avatar || firebaseUser.photoURL || undefined,
      rating: payload.rating,
      comment: payload.comment,
      createdAtLabel,
    });

    showToast(
      tr('Avis Client Publié', 'Customer Review Published', 'تم نشر التقييم'),
      tr(
        `Votre note sur ${payload.targetName} a été enregistrée.`,
        `Your rating for ${payload.targetName} has been saved.`,
        `تم حفظ تقييمك على ${payload.targetName}.`
      )
    );
  };

  const handleDeleteStoreReview = async (reviewId: string) => {
    await deleteStoreReviewFromFirestore(reviewId);
    showToast(
      tr('Avis Supprimé', 'Review Deleted', 'تم حذف التقييم'),
      tr(
        'Votre commentaire client a été retiré.',
        'Your customer review has been removed.',
        'تمت إزالة تقييمك.'
      )
    );
  };

  const handleSubmitEcoOrganization = async (input: SubmittedEcoOrgInput) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr(
          'Veuillez vous connecter avec Google pour référencer une ONG ou association.',
          'Please sign in with Google to register an NGO or association.',
          'يرجى تسجيل الدخول عبر Google لإضافة منظمة أو جمعية.'
        )
      );
    }
    const orgId = `org-comm-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const createdAtLabel = new Date().toLocaleDateString(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    await saveEcoOrganizationToFirestore(firebaseUser.uid, {
      ...input,
      id: orgId,
      createdAtLabel,
    });

    showToast(
      tr('Organisation Ajoutée', 'Organization Listed', 'تمت إضافة المنظمة'),
      tr(
        `${input.acronym} est maintenant visible dans l’annuaire Conservation & Tourisme.`,
        `${input.acronym} is now live in the Conservation & Tourism directory.`,
        `أصبحت ${input.acronym} ظاهرة الآن في الدليل.`
      )
    );
  };

  const handleDeleteEcoOrganization = async (orgId: string) => {
    await deleteEcoOrganizationFromFirestore(orgId);
    showToast(
      tr('Organisation Retirée', 'Organization Removed', 'تمت إزالة المنظمة'),
      tr(
        'La fiche a été retirée de l’annuaire.',
        'The organization listing was removed.',
        'تمت إزالة البطاقة من الدليل.'
      )
    );
  };

  const handleJoinEcoOrgActivity = async (payload: {
    org: EcoOrganization;
    activity: { id: string; title: string };
    proofPhotoUrl?: string;
    proofStoragePath?: string;
  }) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr(
          'Veuillez vous connecter avec Google pour rejoindre cette action bénévole.',
          'Please sign in with Google to join this volunteer action.',
          'يرجى تسجيل الدخول عبر Google للانضمام إلى هذا النشاط التطوعي.'
        )
      );
    }
    const createdAtLabel = new Date().toLocaleDateString(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const resolvedBadge = resolveVolunteerBadgeForPillar(
      payload.org.pillars?.[0],
      payload.activity.title
    );
    const pointsAwarded = computeVolunteerPoints(Boolean(payload.proofPhotoUrl));
    const monthKey = getMonthKeyFromMs();
    const badgeLabel = resolvedBadge.badgeName;

    await joinEcoOrgActivityInFirestore(firebaseUser.uid, {
      orgId: payload.org.id,
      orgAcronym: payload.org.acronym,
      activityId: payload.activity.id,
      activityTitle: payload.activity.title,
      participantName: user.name || firebaseUser.displayName || 'Explorateur MANGOREMA',
      participantAvatar: user.avatar || firebaseUser.photoURL || undefined,
      roleLabel: tr('Bénévole terrain', 'Field volunteer', 'متطوع ميداني'),
      createdAtLabel,
      proofPhotoUrl: payload.proofPhotoUrl,
      proofStoragePath: payload.proofStoragePath,
      ecoPointsAwarded: pointsAwarded,
      badgeId: resolvedBadge.badgeId,
      badgeName: badgeLabel,
      monthKey,
    });

    const isSameMonth = userRef.current.monthlyKey === monthKey;
    const prevMonthlyPts = isSameMonth
      ? Math.max(0, Math.round(userRef.current.monthlyEcoPoints ?? 0))
      : 0;
    const prevMonthlyCount = isSameMonth
      ? Math.max(0, Math.floor(userRef.current.monthlyContributionsCount ?? 0))
      : 0;
    const nextEcoPoints = computeUpdatedEcoPoints(
      userRef.current.ecoPoints ?? 0,
      pointsAwarded
    );
    const existingBadges = Array.isArray(userRef.current.unlockedBadgeIds)
      ? userRef.current.unlockedBadgeIds
      : [];
    const nextBadges = existingBadges.includes(resolvedBadge.badgeId)
      ? existingBadges
      : [...existingBadges, resolvedBadge.badgeId];

    const updatedProfile: UserProfile = {
      ...userRef.current,
      ecoPoints: nextEcoPoints,
      unlockedBadgeIds: nextBadges,
      monthlyKey: monthKey,
      monthlyEcoPoints: prevMonthlyPts + pointsAwarded,
      monthlyContributionsCount: prevMonthlyCount + 1,
    };
    userRef.current = updatedProfile;
    setUser(updatedProfile);
    void updateUserProfileFields(firebaseUser.uid, updatedProfile).catch((err) =>
      console.error('Erreur synchronisation points bénévole Firestore:', err)
    );

    showToast(
      tr(
        `+${pointsAwarded} pts Éco · ${badgeLabel}`,
        `+${pointsAwarded} Eco Pts · ${badgeLabel}`,
        `+${pointsAwarded} نقطة بيئية · ${badgeLabel}`
      ),
      payload.proofPhotoUrl
        ? tr(
            `Engagement avec ${payload.org.acronym} validé avec photo preuve.`,
            `Volunteer action with ${payload.org.acronym} verified with proof photo.`,
            `تم توثيق مشاركتك مع ${payload.org.acronym} بالصورة.`
          )
        : tr(
            `Vous participez avec ${payload.org.acronym} et débloquez un badge bénévole.`,
            `Joined ${payload.org.acronym} and unlocked a volunteer badge.`,
            `انضممت إلى ${payload.org.acronym} وفتحت شارة التطوع.`
          )
    );
  };

  const handleLeaveEcoOrgActivity = async (participationId: string) => {
    await leaveEcoOrgActivityInFirestore(participationId);
    showToast(
      tr('Désinscription Effectuée', 'Volunteer Cancelled', 'تم إلغاء المشاركة'),
      tr(
        'Votre inscription bénévole a été retirée.',
        'Your volunteer registration was removed.',
        'تمت إزالة تسجيلك التطوعي.'
      )
    );
  };

  const handleCompleteEcoChallenge = async (payload: {
    challenge: EcoChallengeDefinition;
    wasteNote?: string;
    proofPhotoUrl?: string;
    proofStoragePath?: string;
  }) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr(
          'Veuillez vous connecter avec Google pour valider ce défi sur Firestore.',
          'Please sign in with Google to validate this challenge.',
          'يرجى تسجيل الدخول عبر Google لتأكيد هذا التحدي.'
        )
      );
    }

    const completedAtLabel = new Date().toLocaleDateString(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const newCompletion: EcoChallengeCompletion = {
      id: payload.challenge.challengeId,
      userId: firebaseUser.uid,
      eventId: payload.challenge.eventId,
      eventTitle: payload.challenge.eventTitle,
      parkName: payload.challenge.parkName,
      badgeId: payload.challenge.badge.id,
      badgeName: payload.challenge.badge.name,
      badgeIcon: payload.challenge.badge.icon,
      wasteBagReturned: true,
      leaveNoTracePledge: true,
      wasteNote: payload.wasteNote,
      proofPhotoUrl: payload.proofPhotoUrl,
      proofStoragePath: payload.proofStoragePath,
      ecoPoints: payload.challenge.ecoPoints,
      completedAtLabel,
    };

    const existingMatch = ecoChallenges.find((c) => c.id === newCompletion.id);
    const nextList = [
      newCompletion,
      ...ecoChallenges.filter((c) => c.id !== newCompletion.id),
    ];
    const progress = computeEcoProgress(nextList);
    const deltaPts = existingMatch ? 0 : newCompletion.ecoPoints;
    const nextTotalPoints = Math.max(
      progress.ecoPoints,
      computeUpdatedEcoPoints(userRef.current.ecoPoints ?? 0, deltaPts)
    );

    await saveEcoChallengeAndSyncProfile(
      firebaseUser.uid,
      newCompletion,
      nextList,
      nextTotalPoints
    );
    setEcoChallenges(nextList);
    setUser((prev) => ({
      ...prev,
      ecoPoints: nextTotalPoints,
      zeroWasteExpeditionsCount: progress.zeroWasteExpeditionsCount,
      unlockedBadgeIds: progress.unlockedBadgeIds,
    }));
    const localizedChallenge = localizeEcoChallenge(payload.challenge, lang);
    showToast(
      tr(
        `Badge Débloqué : ${localizedChallenge.badge.name}`,
        `Badge Unlocked: ${localizedChallenge.badge.name}`,
        `تم فتح الشارة: ${localizedChallenge.badge.name}`
      ),
      payload.proofPhotoUrl
        ? tr(
            `+${payload.challenge.ecoPoints} pts + preuve photo synchronisés sur Firebase.`,
            `+${payload.challenge.ecoPoints} pts + photo proof synced to Firebase.`,
            `+${payload.challenge.ecoPoints} نقطة + إثبات الصورة تمت مزامنتها.`
          )
        : tr(
            `+${payload.challenge.ecoPoints} pts synchronisés avec votre profil Firebase.`,
            `+${payload.challenge.ecoPoints} pts synced with your Firebase profile.`,
            `+${payload.challenge.ecoPoints} نقطة تمت مزامنتها مع ملفك.`
          )
    );
  };

  const handleRemoveEcoChallenge = async (challengeId: string) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr(
          'Veuillez vous connecter avec Google pour modifier vos défis.',
          'Please sign in with Google to edit your challenges.',
          'يرجى تسجيل الدخول عبر Google لتعديل تحدياتك.'
        )
      );
    }

    const target = ecoChallenges.find((c) => c.id === challengeId);
    const remaining = ecoChallenges.filter((c) => c.id !== challengeId);
    const progress = computeEcoProgress(remaining);
    const nextTotalPoints = Math.max(
      progress.ecoPoints,
      computeUpdatedEcoPoints(userRef.current.ecoPoints ?? 0, -(target?.ecoPoints ?? 0))
    );
    await deleteEcoChallengeAndSyncProfile(
      firebaseUser.uid,
      challengeId,
      remaining,
      target?.proofStoragePath,
      nextTotalPoints
    );
    setEcoChallenges(remaining);
    setUser((prev) => ({
      ...prev,
      ecoPoints: nextTotalPoints,
      zeroWasteExpeditionsCount: progress.zeroWasteExpeditionsCount,
      unlockedBadgeIds: progress.unlockedBadgeIds,
    }));
    showToast(
      tr('Défi Retiré', 'Challenge Removed', 'تمت إزالة التحدي'),
      tr(
        'Validation Zéro Déchet supprimée de votre profil Firestore.',
        'Zero-Waste validation removed from your profile.',
        'تمت إزالة تأكيد صفر نفايات من ملفك.'
      )
    );
  };

  const handleAddEcoLog = async (
    entry: Omit<EcoLogEntry, 'id' | 'userId' | 'createdAtMs'>
  ) => {
    if (!isOnline) {
      const offlineId = `ecolog-offline-${Date.now()}`;
      setEcoLogs((prev) => [
        {
          ...entry,
          id: offlineId,
          userId: firebaseUser?.uid || 'offline_local',
          createdAtMs: Date.now(),
        },
        ...prev,
      ]);
      enqueueOfflineAction({
        kind: 'ECOLOG',
        payload: {
          speciesName: entry.speciesName,
          category: entry.category,
          parkName: entry.parkName,
          observedAt: entry.observedAt,
          notes: entry.notes,
          weatherOrContext: entry.weatherOrContext,
        },
      });
      setOfflineQueueCount(getOfflineQueue().length);
      showToast(
        tr('Observation Hors-Ligne', 'Offline Observation', 'رصد دون اتصال'),
        tr(
          `"${entry.speciesName}" sera synchronisée dès le retour du réseau.`,
          `"${entry.speciesName}" will sync automatically once back online.`,
          `ستتم مزامنة "${entry.speciesName}" فور عودة الاتصال.`
        )
      );
      return;
    }
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr(
          'Veuillez vous connecter avec Google pour enregistrer une observation.',
          'Please sign in with Google to save an observation.',
          'يرجى تسجيل الدخول عبر Google لحفظ الملاحظة.'
        )
      );
    }
    const logId = `ecolog-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    await saveEcoLogToFirestore(firebaseUser.uid, {
      ...entry,
      id: logId,
    });
    const logPts = ACTIVITY_POINT_REWARDS.ECO_LOG;
    awardActivityPoints(logPts);
    showToast(
      tr(
        `Observation Enregistrée (${formatActivityPointsLabel(logPts, lang)})`,
        `Observation Saved (${formatActivityPointsLabel(logPts, lang)})`,
        `تم حفظ الملاحظة (${formatActivityPointsLabel(logPts, lang)})`
      ),
      tr(
        `"${entry.speciesName}" ajoutée à votre Carnet Éco-Log.`,
        `"${entry.speciesName}" added to your Eco-Logbook.`,
        `تمت إضافة "${entry.speciesName}" إلى سجل الطبيعة.`
      )
    );
  };

  const handleUpdateEcoLog = async (entry: EcoLogEntry) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr(
          'Veuillez vous connecter avec Google pour modifier cette observation.',
          'Please sign in with Google to update this observation.',
          'يرجى تسجيل الدخول عبر Google لتعديل هذه الملاحظة.'
        )
      );
    }
    await updateEcoLogInFirestore(firebaseUser.uid, entry);
    showToast(
      tr('Carnet Mis à Jour', 'Logbook Updated', 'تم تحديث السجل'),
      tr(
        `"${entry.speciesName}" actualisée sur Firestore.`,
        `"${entry.speciesName}" updated in Firestore.`,
        `تم تحديث "${entry.speciesName}".`
      )
    );
  };

  const handleDeleteEcoLog = async (logId: string) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr(
          'Veuillez vous connecter avec Google pour supprimer cette observation.',
          'Please sign in with Google to delete this observation.',
          'يرجى تسجيل الدخول عبر Google لحذف هذه الملاحظة.'
        )
      );
    }
    await deleteEcoLogFromFirestore(firebaseUser.uid, logId);
    showToast(
      tr('Observation Supprimée', 'Observation Deleted', 'تم حذف الملاحظة'),
      tr(
        'Entrée retirée de votre Carnet Éco-Log.',
        'Entry removed from your Eco-Logbook.',
        'تمت إزالة الإدخال من سجل الطبيعة.'
      )
    );
  };

  const handleSaveTrustedContact = async (
    contact: Omit<TrustedContact, 'id' | 'userId' | 'createdAtMs'>
  ) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr(
          'Veuillez vous connecter avec Google pour synchroniser ce contact.',
          'Please sign in with Google to sync this contact.',
          'يرجى تسجيل الدخول عبر Google لمزامنة جهة الاتصال.'
        )
      );
    }
    await saveTrustedContactToFirestore(firebaseUser.uid, contact);
    showToast(
      tr('Proche Synchronisé', 'Contact Synced', 'تمت مزامنة جهة الاتصال'),
      tr(
        `${contact.displayName} enregistré(e) dans vos contacts de confiance.`,
        `${contact.displayName} saved in your trusted contacts.`,
        `تم حفظ ${contact.displayName} ضمن جهات الاتصال الموثوقة.`
      )
    );
  };

  const handleUpdateTrustedContact = async (contact: TrustedContact) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr(
          'Veuillez vous connecter avec Google pour modifier ce contact.',
          'Please sign in with Google to update this contact.',
          'يرجى تسجيل الدخول عبر Google لتعديل جهة الاتصال.'
        )
      );
    }
    await updateTrustedContactPreferences(firebaseUser.uid, contact);
  };

  const handleDeleteTrustedContact = async (contactId: string) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr(
          'Veuillez vous connecter avec Google pour retirer ce contact.',
          'Please sign in with Google to remove this contact.',
          'يرجى تسجيل الدخول عبر Google لإزالة جهة الاتصال.'
        )
      );
    }
    await deleteTrustedContactFromFirestore(firebaseUser.uid, contactId);
    showToast(
      tr('Proche Retiré', 'Contact Removed', 'تمت إزالة جهة الاتصال'),
      tr(
        'Contact supprimé de votre liste Firestore.',
        'Contact removed from your trusted list.',
        'تم حذف جهة الاتصال من قائمتك.'
      )
    );
  };

  // Tab, Landscape & Modals Navigation
  const [activeTab, setActiveTab] = useState<TabType>('accueil');
  const [landscapePref, setLandscapePref] = useState<LandscapePreference>(() =>
    getStoredLandscapePreference()
  );
  const resolvedLandscape = useMemo(
    () => resolveLandscapeForContext(landscapePref, workspaceMode, activeTab),
    [landscapePref, workspaceMode, activeTab]
  );
  const handleChangeLandscape = (pref: LandscapePreference) => {
    setLandscapePref(pref);
    saveLandscapePreference(pref);
    const rawChosen =
      pref === 'auto'
        ? resolveLandscapeForContext('auto', workspaceMode, activeTab)
        : GABON_LANDSCAPES.find((l) => l.id === pref) || resolvedLandscape;
    const chosen = localizeGabonLandscape(rawChosen, lang);
    showToast(
      pref === 'auto'
        ? tr('Ambiance Gabon Dynamique', 'Dynamic Gabon Ambiance', 'أجواء الغابون التلقائية')
        : `${tr('Paysage :', 'Landscape:', 'المنظر:')} ${chosen.name}`,
      pref === 'auto'
        ? tr(
            'Le décor naturel s’adapte automatiquement à chaque espace.',
            'The natural backdrop automatically adapts to each space.',
            'تتكيّف الخلفية الطبيعية تلقائيًا مع كل مساحة.'
          )
        : tr(
            `${chosen.province} affiché en toile de fond.`,
            `${chosen.province} displayed as backdrop.`,
            `تم عرض ${chosen.province} كخلفية.`
          )
    );
  };
  const [selectedEventForCart, setSelectedEventForCart] = useState<ExpeditionEvent | null>(null);
  const [isShuttleModalOpen, setIsShuttleModalOpen] = useState(false);
  const [focusedShuttleId, setFocusedShuttleId] = useState<string | null>(null);
  const [isSOSModalOpen, setIsSOSModalOpen] = useState(false);
  const [isGPSTrackerOpen, setIsGPSTrackerOpen] = useState(false);
  const [isCapacitorGuideOpen, setIsCapacitorGuideOpen] = useState(false);
  const [isChecklistOpen, setIsChecklistOpen] = useState(false);
  const [showSplash, setShowSplash] = useState(false); // Triggered via Presentation / Replay Onboarding
  const [showIdentificationGate, setShowIdentificationGate] = useState(true);

  // Context-scoped Firestore listeners (lazy activation by active view/workspace/modal)
  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) return;
    if (activeTab !== 'explorer' && activeTab !== 'galerie' && !selectedEventForDetail) return;
    const unsub = subscribeExpeditionReviews(
      (cloudReviews) => {
        const cloudIds = new Set(cloudReviews.map((r) => r.id));
        const seedRemaining = INITIAL_EXPEDITION_REVIEWS.filter((r) => !cloudIds.has(r.id));
        setReviews([...cloudReviews, ...seedRemaining]);
      },
      (err) => console.error('Firestore reviews sync error:', err)
    );
    return () => unsub();
  }, [firebaseUser, authReady, activeTab, selectedEventForDetail]);

  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) return;
    if (activeTab !== 'explorer' && !selectedExpertForBooking) return;
    const unsub = subscribeProReviews(
      (cloudReviews) => {
        const cloudIds = new Set(cloudReviews.map((r) => r.id));
        const seedRemaining = INITIAL_PRO_REVIEWS.filter((r) => !cloudIds.has(r.id));
        setProReviews([...cloudReviews, ...seedRemaining]);
      },
      (err) => console.error('Firestore pro reviews sync error:', err)
    );
    return () => unsub();
  }, [firebaseUser, authReady, activeTab, selectedExpertForBooking]);

  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) return;
    if (activeTab !== 'equipement' && !isRentalModalOpen) return;
    const unsub = subscribeStoreReviews(
      (cloudReviews) => setStoreReviews(cloudReviews),
      (err) => console.error('Firestore store reviews sync error:', err)
    );
    return () => unsub();
  }, [firebaseUser, authReady, activeTab, isRentalModalOpen]);

  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) return;
    if (activeTab !== 'accueil' && activeTab !== 'explorer' && !isGlobalSearchOpen) return;
    const unsubOrgs = subscribeEcoOrganizations(
      (cloudOrgs) => setCustomEcoOrgs(cloudOrgs),
      (err) => console.error('Firestore eco organizations sync error:', err)
    );
    const unsubParticipations = subscribeEcoOrgParticipations(
      (cloudParticipations) => setEcoOrgParticipations(cloudParticipations),
      (err) => console.error('Firestore eco participations sync error:', err)
    );
    return () => {
      unsubOrgs();
      unsubParticipations();
    };
  }, [firebaseUser, authReady, activeTab, isGlobalSearchOpen]);

  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) return;
    if (activeTab !== 'social' && !isCommunityModalOpen) return;
    const unsub = subscribeCommunityChatMessages(
      (cloudMessages) => setCommunityChatMessages(cloudMessages),
      (err) => console.error('Firestore community chat sync error:', err)
    );
    return () => unsub();
  }, [firebaseUser, authReady, activeTab, isCommunityModalOpen]);

  useEffect(() => {
    const uid = firebaseUser?.uid || null;
    setLocationPrivacy(loadStoredLocationPrivacy(uid));
    setFollowedFriendUids(loadFollowedFriendUids(uid));

    const handleFollowedSync = () => {
      setFollowedFriendUids(loadFollowedFriendUids(uid));
    };
    window.addEventListener(FOLLOWED_FRIENDS_UPDATED_EVENT, handleFollowedSync);

    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      setVisibleFriendLocations([]);
      return () => {
        window.removeEventListener(FOLLOWED_FRIENDS_UPDATED_EVENT, handleFollowedSync);
      };
    }

    const unsubPrivacy = subscribeUserLocationPrivacy(
      firebaseUser.uid,
      (cloudPrivacy) => {
        if (cloudPrivacy) {
          setLocationPrivacy(cloudPrivacy);
          saveStoredLocationPrivacy(firebaseUser.uid, cloudPrivacy);
        }
      },
      (err) => console.error('Firestore location privacy sync error:', err)
    );

    const unsubFriendsLoc = subscribeVisibleFriendLocations(
      firebaseUser.uid,
      (locations) => setVisibleFriendLocations(locations),
      (err) => console.error('Firestore friend locations sync error:', err)
    );

    return () => {
      window.removeEventListener(FOLLOWED_FRIENDS_UPDATED_EVENT, handleFollowedSync);
      unsubPrivacy();
      unsubFriendsLoc();
    };
  }, [firebaseUser, authReady]);

  useEffect(() => {
    const checkGhostExpiry = () => {
      const current = locationPrivacyRef.current;
      const resolved = resolveEffectiveGhostSettings(current);
      if (current.ghostMode && !resolved.ghostMode) {
        setLocationPrivacy(resolved);
        saveStoredLocationPrivacy(firebaseUser?.uid || null, resolved);
        if (firebaseUser && firebaseUser.emailVerified && authReady) {
          void saveUserLocationPrivacyToFirestore(firebaseUser.uid, resolved).catch(() => undefined);
          void syncFriendLocationVisibilityOnly(firebaseUser.uid, {
            settings: resolved,
            allFriendUids: followedFriendUidsRef.current,
            userName: user.name || firebaseUser.displayName || 'Explorateur',
            userAvatar: user.avatar || firebaseUser.photoURL || undefined,
          }).catch(() => undefined);
        }
      }
    };

    checkGhostExpiry();
    const timer = setInterval(checkGhostExpiry, 30_000);
    return () => clearInterval(timer);
  }, [firebaseUser, authReady, user.name, user.avatar]);

  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) return;
    const needsDirectory =
      activeTab === 'social' ||
      activeTab === 'explorer' ||
      activeTab === 'profil' ||
      isMapPrivacyModalOpen ||
      workspaceMode === 'store' ||
      workspaceMode === 'professional';
    if (!needsDirectory) return;
    const unsub = subscribePublicProfiles(
      (cloudProfiles) => setPublicProfiles(cloudProfiles),
      (err) => console.error('Firestore public profiles sync error:', err)
    );
    return () => unsub();
  }, [firebaseUser, authReady, activeTab, workspaceMode, isMapPrivacyModalOpen]);

  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) return;
    const needsContributions =
      activeTab === 'social' ||
      activeTab === 'explorer' ||
      activeTab === 'galerie' ||
      activeTab === 'profil';
    if (!needsContributions) return;
    const unsub = subscribeSiteContributions(
      (cloudContribs) => setSiteContributions(cloudContribs),
      (err) => console.error('Firestore site contributions sync error:', err)
    );
    return () => unsub();
  }, [firebaseUser, authReady, activeTab]);

  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) return;
    if (activeTab !== 'explorer' && activeTab !== 'safety') return;
    const unsubTrails = subscribeCommunityTrails(
      (cloudTrails) => setCommunityTrails(cloudTrails),
      (err) => console.error('Firestore community trails sync error:', err)
    );
    const unsubMarkers = subscribeMapFieldMarkers(
      (cloudMarkers) => setMapFieldMarkers(cloudMarkers),
      (err) => console.error('Firestore map field markers sync error:', err)
    );
    return () => {
      unsubTrails();
      unsubMarkers();
    };
  }, [firebaseUser, authReady, activeTab]);

  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) return;
    const unsubShuttles = subscribeShuttleSchedules(
      (cloudShuttles) => {
        setShuttles((prev) => {
          const fsMap = new Map(cloudShuttles.map((s) => [s.id, s]));
          const mergedInitial = INITIAL_SHUTTLES.map((base) => {
            const remote = fsMap.get(base.id);
            if (remote) return remote;
            const existingLocal = prev.find((p) => p.id === base.id);
            return existingLocal || base;
          });
          const customRemote = cloudShuttles.filter(
            (s) => !INITIAL_SHUTTLES.some((b) => b.id === s.id)
          );
          return [...customRemote, ...mergedInitial];
        });

        void getCurrentIdToken().then((idToken) => {
          if (!idToken) return;
          cloudShuttles.forEach((s) => {
            if (
              s.partnerOwnerId === firebaseUser.uid ||
              firebaseUser.email === SUPERADMIN_EMAIL
            ) {
              void fetch('/api/shuttles/register', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${idToken}`,
                },
                body: JSON.stringify({
                  id: s.id,
                  title: `Navette ${s.type} -> ${s.destination}`,
                  ownerName: s.partnerName || s.driverName,
                  partnerOwnerId: s.partnerOwnerId || firebaseUser.uid,
                  price: s.price,
                  totalSeats: s.totalSeats,
                  pickupStopsDetail: s.pickupStopsDetail || [],
                }),
              }).catch(() => {});
            }
          });
        });
      },
      (err) => console.error('Firestore shuttle schedules sync error:', err)
    );
    const unsubShuttleGps = subscribeShuttleLiveLocations(
      (locations) => setShuttleLiveLocations(locations),
      (err) => console.error('Firestore shuttle live locations sync error:', err)
    );
    const unsubBoardingCheckins = subscribeBoardingCheckins(
      (cloudCheckins) => {
        const offlinePending = getOfflineQueue()
          .filter((q) => q.kind === 'QR_BOARDING_CHECKIN')
          .map((q) => ({
            id: normalizeCheckinDocId(q.payload.refNumber),
            refNumber: q.payload.refNumber,
            shuttleId: q.payload.shuttleId,
            eventTitle: q.payload.eventTitle,
            passengerLabel: q.payload.passengerLabel,
            validatedByUid: firebaseUser.uid,
            validatedByName: userRef.current.name || 'Guide / Transporteur',
            method: 'OFFLINE_SYNC' as BoardingCheckinMethod,
            validatedAtLabel: q.payload.validatedAtLabel,
            createdAtMs: q.createdAtMs,
          }));
        const seenIds = new Set(cloudCheckins.map((c) => c.id));
        const merged = [...offlinePending.filter((o) => !seenIds.has(o.id)), ...cloudCheckins];
        setBoardingCheckins(merged);
      },
      (err) => console.error('Firestore boarding checkins sync error:', err)
    );
    const unsubRenterInspections = subscribeRenterRentalInspections(
      firebaseUser.uid,
      (list) => setRenterRentalInspections(list),
      (err) => console.error('Firestore renter inspections sync error:', err)
    );
    const unsubOwnerInspections = subscribeOwnerRentalInspections(
      firebaseUser.uid,
      (list) => setOwnerRentalInspections(list),
      (err) => console.error('Firestore owner inspections sync error:', err)
    );
    const unsubSafetyCheckins = subscribeUserSafetyCheckins(
      firebaseUser.uid,
      (sessions) => setSafetyCheckins(sessions),
      (err) => console.error('Firestore safety checkins sync error:', err)
    );
    const unsubMyReferralClaim = subscribeMyReferralClaim(
      firebaseUser.uid,
      (claim) => setMyReferralClaim(claim),
      (err) => console.error('Firestore my referral claim sync error:', err)
    );
    const unsubSponsorReferralClaims = subscribeSponsorReferralClaims(
      firebaseUser.uid,
      (claims) => setSponsorReferralClaims(claims),
      (err) => console.error('Firestore sponsor referral claims sync error:', err)
    );
    return () => {
      unsubShuttles();
      unsubShuttleGps();
      unsubBoardingCheckins();
      unsubRenterInspections();
      unsubOwnerInspections();
      unsubSafetyCheckins();
      unsubMyReferralClaim();
      unsubSponsorReferralClaims();
    };
  }, [firebaseUser, authReady]);

  // Monitor active Trail Safety Check-in deadlines & auto-dispatch GPS alert when overdue
  useEffect(() => {
    if (!activeSafetyCheckin || activeSafetyCheckin.status !== 'ACTIVE') return;
    const checkOverdue = () => {
      if (!isSafetySessionOverdue(activeSafetyCheckin)) return;
      if (overdueProcessingRef.current.has(activeSafetyCheckin.id)) return;
      overdueProcessingRef.current.add(activeSafetyCheckin.id);

      const coords: [number, number] =
        userGpsCoords && isValidCoords(userGpsCoords)
          ? userGpsCoords
          : typeof activeSafetyCheckin.lastLat === 'number' &&
            typeof activeSafetyCheckin.lastLng === 'number'
          ? [activeSafetyCheckin.lastLat, activeSafetyCheckin.lastLng]
          : [0.4162, 9.4673];

      const alertedAtLabel = new Date().toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const updatedSession: SafetyCheckinSession = {
        ...activeSafetyCheckin,
        status: 'OVERDUE_ALERTED',
        lastLat: coords[0],
        lastLng: coords[1],
        notifiedContactCount: trustedContacts.length,
        alertedAtLabel,
      };
      setSafetyCheckins((prev) =>
        prev.map((s) => (s.id === updatedSession.id ? updatedSession : s))
      );

      if (firebaseUser && firebaseUser.emailVerified && authReady) {
        void upsertSafetyCheckinInFirestore(firebaseUser.uid, updatedSession).catch((err) =>
          console.error('Erreur mise à jour alerte check-in Firestore:', err)
        );
      }

      const payload = buildOverdueAlertPayload({
        session: updatedSession,
        explorerName: user.name || firebaseUser?.displayName || 'Explorateur MANGOREMA',
        lastCoords: coords,
      });

      handleAddIncident({
        title: payload.incidentTitle,
        description: payload.incidentDescription,
        type: 'medical',
        severity: 'high',
        coords,
        verifiedByANPN: false,
      });

      setActiveAlertBanner({
        title: tr(
          'Alerte Check-in Sentier Dépassé',
          'Overdue Trail Check-in Alert',
          'تنبيه تأخر العودة من المسار'
        ),
        body: payload.incidentDescription,
      });
      showToast(
        tr('Alerte sécurité déclenchée', 'Safety Alert Dispatched', 'تم إرسال تنبيه السلامة'),
        tr(
          `Dernier point GPS partagé (${trustedContacts.length} proche(s) + Écogardes 1404).`,
          `Last GPS shared (${trustedContacts.length} contact(s) + Rangers 1404).`,
          `تمت مشاركة آخر GPS (${trustedContacts.length} جهات + 1404).`
        )
      );
    };

    checkOverdue();
    const timer = window.setInterval(checkOverdue, 15000);
    return () => window.clearInterval(timer);
  }, [activeSafetyCheckin, authReady, firebaseUser, trustedContacts.length, user.name, userGpsCoords]);

  // Auto-reward invitee & sponsor referrals upon first confirmed outing or order
  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) return;
    const hasConfirmedOuting =
      bookings.length > 0 ||
      marketplaceOrders.some((o) => o.paymentStatus === 'CONFIRMED') ||
      communityTrails.some((tItem) => tItem.userId === firebaseUser.uid);

    if (myReferralClaim && myReferralClaim.status === 'PENDING_FIRST_OUTING' && hasConfirmedOuting) {
      void markReferralClaimRewardedInFirestore(myReferralClaim.id)
        .then(() => {
          awardActivityPoints(REFERRAL_INVITEE_BONUS);
          showToast(
            tr('Bonus Parrainage Débloqué !', 'Referral Bonus Unlocked!', 'تم تفعيل مكافأة الإحالة!'),
            tr(
              `+${REFERRAL_INVITEE_BONUS} pts offerts suite à votre 1ère sortie confirmée.`,
              `+${REFERRAL_INVITEE_BONUS} pts awarded for your 1st confirmed outing.`,
              `تمت إضافة +${REFERRAL_INVITEE_BONUS} نقطة لأول رحلة مؤكدة.`
            )
          );
        })
        .catch(() => {});
    }

    if (sponsorReferralClaims.length > 0) {
      const storageKey = `mangorema_credited_sponsor_claims_${firebaseUser.uid}`;
      let credited: string[] = [];
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) credited = JSON.parse(raw) as string[];
      } catch {
        credited = [];
      }
      const creditedSet = new Set(credited);
      const newlyRewarded = sponsorReferralClaims.filter(
        (c) => c.status === 'REWARDED' && !creditedSet.has(c.id)
      );
      if (newlyRewarded.length > 0) {
        const totalBonus = newlyRewarded.length * REFERRAL_SPONSOR_BONUS;
        newlyRewarded.forEach((c) => creditedSet.add(c.id));
        try {
          localStorage.setItem(storageKey, JSON.stringify(Array.from(creditedSet)));
        } catch {
          // ignore storage quota errors
        }
        awardActivityPoints(totalBonus);
        showToast(
          tr('Parrainage validé !', 'Referral Rewarded!', 'تمت مكافأة الإحالة!'),
          tr(
            `+${totalBonus} pts gagnés grâce à vos filleuls.`,
            `+${totalBonus} pts earned from your invited explorers.`,
            `تم كسب +${totalBonus} نقطة من المدعوين.`
          )
        );
      }
    }
  }, [
    authReady,
    bookings.length,
    communityTrails,
    firebaseUser,
    marketplaceOrders,
    myReferralClaim,
    sponsorReferralClaims,
  ]);

  useEffect(() => {
    const uidKey = firebaseUser?.uid || 'guest';
    const snapshot = loadOfflinePassesCache(uidKey);
    if (!snapshot) return;

    if (snapshot.bookings.length > 0) {
      setBookings((prev) => {
        const seen = new Set(prev.map((b) => b.id));
        const missing = snapshot.bookings.filter((b) => !seen.has(b.id));
        return missing.length > 0 ? [...prev, ...missing] : prev;
      });
    }
    if (snapshot.marketplaceOrders.length > 0) {
      setMarketplaceOrders((prev) => {
        const seen = new Set(prev.map((o) => o.id));
        const missing = snapshot.marketplaceOrders.filter((o) => !seen.has(o.id));
        return missing.length > 0 ? [...prev, ...missing] : prev;
      });
    }
    if (snapshot.shuttles.length > 0 && !isOnline) {
      setShuttles((prev) => {
        const seen = new Set(prev.map((s) => s.id));
        const missing = snapshot.shuttles.filter((s) => !seen.has(s.id));
        return missing.length > 0 ? [...missing, ...prev] : prev;
      });
    }
    if (snapshot.communityTrails.length > 0 && !isOnline) {
      setCommunityTrails((prev) => {
        const seen = new Set(prev.map((tItem) => tItem.id));
        const missing = snapshot.communityTrails.filter((tItem) => !seen.has(tItem.id));
        return missing.length > 0 ? [...prev, ...missing] : prev;
      });
    }
  }, [firebaseUser?.uid, isOnline]);

  useEffect(() => {
    const uidKey = firebaseUser?.uid || 'guest';
    saveOfflinePassesCache(uidKey, {
      bookings,
      marketplaceOrders,
      shuttles,
      communityTrails,
    });
  }, [firebaseUser?.uid, bookings, marketplaceOrders, shuttles, communityTrails]);

  useEffect(() => {
    return () => {
      if (driverGpsWatchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.clearWatch(driverGpsWatchIdRef.current);
        driverGpsWatchIdRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) return;
    if (activeTab !== 'profil') return;
    const unsubSites = subscribeSubmittedSites(
      (cloudSites) => setSubmittedSites(cloudSites),
      (err) => console.error('Firestore submitted sites sync error:', err)
    );
    const unsubLogs = subscribeUserEcoLogs(
      firebaseUser.uid,
      (cloudLogs) => setEcoLogs(cloudLogs),
      (err) => console.error('Firestore eco logs sync error:', err)
    );
    return () => {
      unsubSites();
      unsubLogs();
    };
  }, [firebaseUser, authReady, activeTab]);

  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) return;
    if (
      activeTab !== 'profil' &&
      activeTab !== 'safety' &&
      !isSOSModalOpen &&
      safetyCheckins.length === 0
    ) {
      return;
    }
    const unsub = subscribeTrustedContacts(
      firebaseUser.uid,
      (cloudContacts) => setTrustedContacts(cloudContacts),
      (err) => console.error('Firestore trusted contacts sync error:', err)
    );
    return () => unsub();
  }, [firebaseUser, authReady, activeTab, isSOSModalOpen, safetyCheckins.length]);

  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) return;
    if (workspaceMode !== 'professional' && workspaceMode !== 'store' && !isVendorPortalOpen) return;
    const unsub = subscribeBusinessSettings(
      firebaseUser.uid,
      (cloudSettings) => setBusinessSettings(cloudSettings),
      (err) => console.error('Firestore business settings sync error:', err)
    );
    return () => unsub();
  }, [firebaseUser, authReady, workspaceMode, isVendorPortalOpen]);

  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) return;
    if (workspaceMode !== 'store') return;
    const unsubVisits = subscribeStoreVisitsForOwner(
      firebaseUser.uid,
      (visits) => setStoreVisits(visits),
      (err) => console.error('Firestore store visits sync error:', err)
    );
    const unsubLikes = subscribeListingLikesForStoreOwner(
      firebaseUser.uid,
      (likes) => setStoreListingLikes(likes),
      (err) => console.error('Firestore store likes sync error:', err)
    );
    const unsubOffers = subscribeStoreOffersForOwner(
      firebaseUser.uid,
      (offers) => {
        setStoreOffers(offers);
        void getCurrentIdToken().then((idToken) => {
          if (!idToken) return;
          offers.forEach((offer) => {
            if (offer.status === 'ACTIVE' && offer.expiresAtMs > Date.now()) {
              fetch('/api/payments/register-offer', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${idToken}`,
                },
                body: JSON.stringify({
                  id: offer.id,
                  listingId: offer.listingId,
                  recipientUserId: offer.recipientUserId,
                  offerPrice: offer.offerPrice,
                  discountPercent: offer.discountPercent,
                  status: offer.status,
                  expiresAtMs: offer.expiresAtMs,
                }),
              }).catch(() => {});
            }
          });
        });
      },
      (err) => console.error('Firestore store offers sync error:', err)
    );
    return () => {
      unsubVisits();
      unsubLikes();
      unsubOffers();
    };
  }, [firebaseUser, authReady, workspaceMode]);

  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      setAllIdentityVerifications([]);
      return;
    }
    if (firebaseUser.email !== 'stephaneakagah@gmail.com') {
      setAllIdentityVerifications([]);
      return;
    }
    if (activeTab !== 'profil' && !isVerificationModalOpen) return;
    const unsub = subscribeAllIdentityVerifications(
      (list) => setAllIdentityVerifications(list),
      (err) => console.error('Firestore admin KYC list error:', err)
    );
    return () => unsub();
  }, [firebaseUser, authReady, activeTab, isVerificationModalOpen]);

  const isSuperadmin = Boolean(
    firebaseUser?.emailVerified && firebaseUser.email === SUPERADMIN_EMAIL
  );

  // Superadmin-only real-time GPS tracking subscription (Firestore + sub-second WS relay)
  useEffect(() => {
    if (!isSuperadmin || !authReady) {
      setLiveLocationsFirestore([]);
      setLiveLocationsWsMap({});
      setLiveWsConnected(false);
      return;
    }

    const unsub = subscribeAllActivityLiveLocations(
      (list) => setLiveLocationsFirestore(list),
      (err) => console.error('Firestore superadmin live locations sync error:', err)
    );

    let disposed = false;
    let ws: WebSocket | null = null;

    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      ws = new WebSocket(`${protocol}//${window.location.host}/ws/community`);

      ws.onopen = async () => {
        if (disposed || !ws) return;
        const token = await getCurrentIdToken();
        if (!token || disposed || ws.readyState !== WebSocket.OPEN) return;
        ws.send(
          JSON.stringify({
            type: 'JOIN_TELEMETRY',
            token,
            displayName: user.name,
          })
        );
        setLiveWsConnected(true);
      };

      ws.onmessage = (event) => {
        if (disposed) return;
        try {
          const msg = JSON.parse(event.data) as {
            type?: string;
            locations?: ActivityLiveLocation[];
            location?: ActivityLiveLocation;
            locationId?: string;
          };
          if (msg.type === 'LIVE_LOCATION_SNAPSHOT' && Array.isArray(msg.locations)) {
            const nextMap: Record<string, ActivityLiveLocation> = {};
            for (const loc of msg.locations) {
              if (loc && typeof loc.id === 'string') {
                nextMap[loc.id] = loc;
              }
            }
            setLiveLocationsWsMap(nextMap);
          } else if (msg.type === 'LIVE_LOCATION_PING' && msg.location?.id) {
            const loc = msg.location;
            setLiveLocationsWsMap((prev) => ({ ...prev, [loc.id]: loc }));
          } else if (msg.type === 'LIVE_LOCATION_REMOVE' && msg.locationId) {
            const removedId = msg.locationId;
            setLiveLocationsWsMap((prev) => {
              if (!(removedId in prev)) return prev;
              const copy = { ...prev };
              delete copy[removedId];
              return copy;
            });
          }
        } catch {
          // Ignore malformed telemetry frames
        }
      };

      ws.onclose = () => {
        if (!disposed) setLiveWsConnected(false);
      };
      ws.onerror = () => {
        if (!disposed) setLiveWsConnected(false);
      };
    } catch {
      setLiveWsConnected(false);
    }

    return () => {
      disposed = true;
      unsub();
      if (ws) {
        try {
          ws.close();
        } catch {
          // ignore
        }
      }
      setLiveWsConnected(false);
    };
  }, [isSuperadmin, authReady, user.name]);

  const mergedSuperadminLiveLocations = useMemo(() => {
    const byId = new Map<string, ActivityLiveLocation>();
    for (const item of liveLocationsFirestore) {
      byId.set(item.id, item);
    }
    for (const item of Object.values(liveLocationsWsMap)) {
      const existing = byId.get(item.id);
      if (!existing || (item.updatedAtMs || 0) >= (existing.updatedAtMs || 0)) {
        byId.set(item.id, item);
      }
    }
    return sortActivityLiveLocations(Array.from(byId.values()));
  }, [liveLocationsFirestore, liveLocationsWsMap]);

  const activeLiveTrackingCount = useMemo(
    () => mergedSuperadminLiveLocations.filter((l) => l.status !== 'ENDED').length,
    [mergedSuperadminLiveLocations]
  );

  const sosLiveTrackingCount = useMemo(
    () => mergedSuperadminLiveLocations.filter((l) => l.status === 'SOS').length,
    [mergedSuperadminLiveLocations]
  );

  // Toast feedback
  const [toastMsg, setToastMsg] = useState<{ title: string; desc: string } | null>(null);

  const showToast = (title: string, desc: string) => {
    setToastMsg({ title, desc });
    setTimeout(() => setToastMsg(null), 3500);
  };

  const liveTracking = useLiveActivityTracking({
    uid: firebaseUser?.uid,
    emailVerified: firebaseUser?.emailVerified,
    userName: user.name,
    userAvatar: user.avatar,
  });

  const handleStartLiveShareForEvent = (evt: ExpeditionEvent) => {
    if (!firebaseUser || !firebaseUser.emailVerified) {
      showToast(
        tr('Connexion Google requise', 'Google Sign-In Required', 'تسجيل الدخول عبر Google مطلوب'),
        tr(
          'Connectez-vous avec Google pour partager votre position GPS en direct pendant une activité.',
          'Sign in with Google to share your live GPS location during an activity.',
          'سجّل الدخول عبر Google لمشاركة موقعك المباشر خلال النشاط.'
        )
      );
      setShowIdentificationGate(true);
      return;
    }
    liveTracking.startSharing({
      activityId: evt.id,
      activityTitle: evt.title,
      parkName: evt.parkName,
    });
    showToast(
      tr('GPS Live activé', 'Live GPS Enabled', 'تم تفعيل GPS المباشر'),
      tr(
        `Votre position pendant « ${evt.title} » est désormais visible par la supervision superadmin.`,
        `Your live position during "${evt.title}" is now visible to superadmin supervision.`,
        `أصبح موقعك خلال "${evt.title}" مرئيًا الآن لإشراف المشرف الأعلى.`
      )
    );
  };

  const handleStopLiveShare = async () => {
    await liveTracking.stopSharing();
    showToast(
      tr('Partage GPS arrêté', 'Live GPS Stopped', 'تم إيقاف مشاركة GPS'),
      tr(
        'Votre localisation en temps réel n’est plus diffusée.',
        'Your real-time location is no longer being broadcast.',
        'لم يعد يتم بث موقعك الفوري.'
      )
    );
  };

  const handleToggleDarkMode = () => {
    const nextMode: ThemeMode = isDarkMode ? 'light' : 'dark';
    setThemeMode(nextMode);
    saveThemeMode(nextMode);
    showToast(
      nextMode === 'dark'
        ? tr('Mode Sombre Activé', 'Dark Mode Enabled', 'تم تفعيل الوضع الداكن')
        : tr('Mode Clair Activé', 'Light Mode Enabled', 'تم تفعيل الوضع الفاتح'),
      nextMode === 'dark'
        ? tr(
            'Affichage sombre activé manuellement pour la lecture nocturne.',
            'Dark display manually enabled for night reading.',
            'تم تفعيل العرض الداكن يدويًا للقراءة الليلية.'
          )
        : tr(
            'Affichage clair activé manuellement pour une lisibilité optimale en plein jour.',
            'Light display manually enabled for crisp daylight readability.',
            'تم تفعيل العرض الفاتح يدويًا لوضوح مثالي في النهار.'
          )
    );
  };

  const handleSetThemeMode = (mode: ThemeMode) => {
    setThemeMode(mode);
    saveThemeMode(mode);
    setClockTick(new Date());
    if (mode === 'auto') {
      showToast(
        tr('Bascule Automatique Activée', 'Auto Schedule Enabled', 'تم تفعيل التبديل التلقائي'),
        tr(
          `Mode Clair dès ${formatHourLabel(themeSchedule.dayStartHour)} · Mode Sombre dès ${formatHourLabel(themeSchedule.nightStartHour)}.`,
          `Light from ${formatHourLabel(themeSchedule.dayStartHour)} · Dark from ${formatHourLabel(themeSchedule.nightStartHour)}.`,
          `فاتح من ${formatHourLabel(themeSchedule.dayStartHour)} · داكن من ${formatHourLabel(themeSchedule.nightStartHour)}.`
        )
      );
    } else {
      showToast(
        mode === 'dark'
          ? tr('Mode Sombre Manuel', 'Manual Dark Mode', 'الوضع الداكن اليدوي')
          : tr('Mode Clair Manuel', 'Manual Light Mode', 'الوضع الفاتح اليدوي'),
        tr(
          'Votre préférence d’affichage a été enregistrée.',
          'Your display preference has been saved.',
          'تم حفظ تفضيل العرض الخاص بك.'
        )
      );
    }
  };

  const handleUpdateThemeSchedule = (nextSchedule: ThemeSchedule) => {
    const saved = saveThemeSchedule(nextSchedule);
    setThemeSchedule(saved);
    setThemeMode('auto');
    saveThemeMode('auto');
    setClockTick(new Date());
    showToast(
      tr('Horaires Automatiques Enregistrés', 'Auto Schedule Saved', 'تم حفظ المواعيد التلقائية'),
      tr(
        `Clair à ${formatHourLabel(saved.dayStartHour)} · Sombre à ${formatHourLabel(saved.nightStartHour)}.`,
        `Light at ${formatHourLabel(saved.dayStartHour)} · Dark at ${formatHourLabel(saved.nightStartHour)}.`,
        `فاتح عند ${formatHourLabel(saved.dayStartHour)} · داكن عند ${formatHourLabel(saved.nightStartHour)}.`
      )
    );
  };

  const handleBookingConfirmed = (newBooking: Booking) => {
    const stampedBooking: Booking = {
      ...newBooking,
      createdAtMs: newBooking.createdAtMs ?? Date.now(),
    };
    setBookings((prev) => [stampedBooking, ...prev]);
    if (firebaseUser && authReady) {
      saveBookingToFirestore(firebaseUser.uid, stampedBooking).catch((err) =>
        console.error('Erreur sauvegarde billet Firestore:', err)
      );
    }
    const matchedEvt = dynamicEvents.find(
      (evt) => evt.id === stampedBooking.eventId || evt.title === stampedBooking.eventTitle
    );
    const pts = matchedEvt
      ? getEventActivityPoints(matchedEvt)
      : ACTIVITY_POINT_REWARDS.SHUTTLE_RENTAL_BOOKING;
    awardActivityPoints(pts);
    showToast(
      tr(
        `Réservation Validée ! (${formatActivityPointsLabel(pts, lang)})`,
        `Booking Confirmed! (${formatActivityPointsLabel(pts, lang)})`,
        `تم تأكيد الحجز! (${formatActivityPointsLabel(pts, lang)})`
      ),
      tr(
        `Pass ${stampedBooking.refNumber} généré et points ajoutés à votre profil.`,
        `Pass ${stampedBooking.refNumber} generated and points added to your profile.`,
        `تم إنشاء البطاقة ${stampedBooking.refNumber} وإضافة النقاط إلى ملفك.`
      )
    );
  };

  const applyShuttleBookedSeatsIncrement = (shuttleId: string, qty: number) => {
    const safeQty = Math.max(1, Math.round(qty));
    setShuttles((prev) =>
      prev.map((s) => {
        if (s.id !== shuttleId) return s;
        const nextBooked = Math.min(s.totalSeats, s.bookedSeats + safeQty);
        const seatsLeft = Math.max(0, s.totalSeats - nextBooked);
        const nextStatus: ShuttleService['vehicleStatus'] =
          seatsLeft <= 0 ? 'Complet' : seatsLeft <= 3 ? 'Dernières places' : 'Confirmé';
        return { ...s, bookedSeats: nextBooked, vehicleStatus: nextStatus };
      })
    );
    if (isOnline && firebaseUser && firebaseUser.emailVerified && authReady) {
      void incrementShuttleBookedSeatsInFirestore(shuttleId, safeQty);
    }
  };

  const handleBookShuttle = (shuttle: ShuttleService, selectedStop?: ShuttleStopOption) => {
    applyShuttleBookedSeatsIncrement(shuttle.id, 1);

    const locShuttle = localizeShuttle(shuttle, lang);
    const resolvedStop = resolveShuttleStopOption(shuttle, selectedStop?.id);
    const stopName = resolvedStop?.name || locShuttle.departurePoint;
    const stopPickupTime = resolvedStop?.pickupTime || shuttle.departureTime;
    const effectiveFare = computeShuttleSegmentPrice(shuttle, resolvedStop?.id);

    const ref = `MANG-NAV-${Math.floor(100000 + Math.random() * 900000)}`;
    const shuttleBooking: Booking = {
      id: `bk-shut-${Date.now()}`,
      refNumber: ref,
      eventId: shuttle.id,
      eventTitle: `${tr('Navette', 'Shuttle', 'حافلة')} ${locShuttle.type} → ${locShuttle.destination}`,
      eventDate: `${tr('Passage', 'Pickup', 'المرور')} ${stopPickupTime} · ${stopName}`,
      location: `${stopName} → ${locShuttle.destination}`,
      shuttleIncluded: true,
      shuttleDetail: `${locShuttle.model} · ${stopName} (${stopPickupTime})`,
      tentIncluded: false,
      guideIncluded: false,
      totalAmount: effectiveFare,
      paymentMethod: 'AIRTEL',
      payerPhone: user.phone,
      timestamp: new Date().toLocaleDateString(locale, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      status: 'CONFIRMED',
      qrCodeSeed: `MANGOREMA-SHUTTLE:${ref}:${shuttle.id}:${resolvedStop?.id || 'hub'}:${effectiveFare}`,
      createdAtMs: Date.now(),
    };

    setBookings((prev) => [shuttleBooking, ...prev]);
    if (firebaseUser && authReady) {
      saveBookingToFirestore(firebaseUser.uid, shuttleBooking).catch((err) =>
        console.error('Erreur sauvegarde billet navette Firestore:', err)
      );
    }

    const shuttlePts = ACTIVITY_POINT_REWARDS.SHUTTLE_RENTAL_BOOKING;
    awardActivityPoints(shuttlePts);
    showToast(
      tr(
        `Navette Confirmée (${formatActivityPointsLabel(shuttlePts, lang)})`,
        `Shuttle Confirmed (${formatActivityPointsLabel(shuttlePts, lang)})`,
        `تم تأكيد الحافلة (${formatActivityPointsLabel(shuttlePts, lang)})`
      ),
      tr(
        `Embarquement à ${stopName} (${stopPickupTime}) · ${effectiveFare.toLocaleString(locale)} F · Pass ${ref}.`,
        `Boarding at ${stopName} (${stopPickupTime}) · ${effectiveFare.toLocaleString(locale)} F · Pass ${ref}.`,
        `الصعود من ${stopName} (${stopPickupTime}) · ${effectiveFare.toLocaleString(locale)} F · التذكرة ${ref}.`
      )
    );
  };

  const handleAddIncident = (newInc: Omit<SafetyIncident, 'id' | 'reportedAt'>) => {
    const created: SafetyIncident = {
      ...newInc,
      id: `inc-${Date.now()}`,
      reportedAt: isOnline
        ? tr("À l'instant", 'Just now', 'الآن')
        : tr('En attente de réseau', 'Pending network', 'بانتظار الشبكة'),
    };
    setIncidents((prev) => [created, ...prev]);
    if (!isOnline) {
      enqueueOfflineAction({ kind: 'INCIDENT', payload: newInc });
      setOfflineQueueCount(getOfflineQueue().length);
      showToast(
        tr('Signalement Hors-Ligne', 'Offline Report', 'بلاغ دون اتصال'),
        tr(
          'Enregistré localement, synchronisation auto dès retour réseau.',
          'Saved locally, auto-syncing once back online.',
          'تم الحفظ محليًا، ستتم المزامنة تلقائيًا عند عودة الشبكة.'
        )
      );
      return;
    }
    if (firebaseUser && authReady) {
      saveIncidentToFirestore(firebaseUser.uid, created).catch((err) =>
        console.error('Erreur sauvegarde incident Firestore:', err)
      );
    }
    showToast(
      tr('Signalement Transmis', 'Report Submitted', 'تم إرسال البلاغ'),
      tr(
        'Alerte sentier partagée avec les écogardes ANPN.',
        'Trail alert shared with ANPN rangers.',
        'تمت مشاركة تنبيه المسار مع حراس ANPN.'
      )
    );
  };

  const handleSaveRentalInspectionPhoto = async (input: SaveRentalInspectionPhotoInput) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr(
          'Connectez-vous avec Google pour enregistrer une photo d’état des lieux.',
          'Sign in with Google to save inspection photos.',
          'سجّل الدخول عبر Google لحفظ صور فحص الحالة.'
        )
      );
    }
    const inspectionId = buildRentalInspectionId(input.orderId, input.itemRefId);
    const existing = rentalInspections.find((ins) => ins.id === inspectionId);
    const uploaded = await uploadRentalInspectionPhoto(
      firebaseUser.uid,
      inspectionId,
      input.stage,
      input.photoBlob,
      input.onProgress
    );
    const nowLabel = new Date().toLocaleDateString(locale, {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });

    const nextInspection: RentalConditionInspection = {
      id: inspectionId,
      orderId: input.orderId,
      refNumber: input.refNumber,
      itemRefId: input.itemRefId,
      itemTitle: input.itemTitle,
      ownerUserId: input.ownerUserId || existing?.ownerUserId || 'mangorema_official',
      renterUserId: input.renterUserId || existing?.renterUserId || firebaseUser.uid,
      depositAmount: input.depositAmount,
      depositStatus: existing?.depositStatus || 'HELD',
      retainedAmount: existing?.retainedAmount,
      pickupPhotoUrl: input.stage === 'pickup' ? uploaded.downloadUrl : existing?.pickupPhotoUrl,
      pickupStoragePath: input.stage === 'pickup' ? uploaded.storagePath : existing?.pickupStoragePath,
      pickupNotes: input.stage === 'pickup' ? input.notes : existing?.pickupNotes,
      pickupAtLabel: input.stage === 'pickup' ? nowLabel : existing?.pickupAtLabel,
      returnPhotoUrl: input.stage === 'return' ? uploaded.downloadUrl : existing?.returnPhotoUrl,
      returnStoragePath: input.stage === 'return' ? uploaded.storagePath : existing?.returnStoragePath,
      returnNotes: input.stage === 'return' ? input.notes : existing?.returnNotes,
      returnAtLabel: input.stage === 'return' ? nowLabel : existing?.returnAtLabel,
      resolutionNote: existing?.resolutionNote,
      createdAtMs: existing?.createdAtMs || Date.now(),
      updatedAtMs: Date.now(),
    };

    await upsertRentalInspectionInFirestore(nextInspection);
    showToast(
      tr('État des lieux enregistré', 'Inspection Saved', 'تم حفظ فحص الحالة'),
      input.stage === 'pickup'
        ? tr('Photo retrait matériel enregistrée.', 'Pickup condition photo saved.', 'تم حفظ صورة الاستلام.')
        : tr('Photo retour matériel enregistrée.', 'Return condition photo saved.', 'تم حفظ صورة الإرجاع.')
    );
  };

  const handleResolveRentalDeposit = async (input: ResolveRentalDepositInput) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(tr('Connexion Google requise.', 'Google Sign-In required.', 'مطلوب تسجيل الدخول.'));
    }
    const inspectionId = buildRentalInspectionId(input.orderId, input.itemRefId);
    const existing = rentalInspections.find((ins) => ins.id === inspectionId);
    const nextInspection: RentalConditionInspection = {
      id: inspectionId,
      orderId: input.orderId,
      refNumber: input.refNumber,
      itemRefId: input.itemRefId,
      itemTitle: input.itemTitle,
      ownerUserId: input.ownerUserId || existing?.ownerUserId || firebaseUser.uid,
      renterUserId: input.renterUserId || existing?.renterUserId || firebaseUser.uid,
      depositAmount: input.depositAmount,
      depositStatus: input.depositStatus,
      retainedAmount: input.retainedAmount ?? 0,
      pickupPhotoUrl: existing?.pickupPhotoUrl,
      pickupStoragePath: existing?.pickupStoragePath,
      pickupNotes: existing?.pickupNotes,
      pickupAtLabel: existing?.pickupAtLabel,
      returnPhotoUrl: existing?.returnPhotoUrl,
      returnStoragePath: existing?.returnStoragePath,
      returnNotes: existing?.returnNotes,
      returnAtLabel: existing?.returnAtLabel,
      resolutionNote: input.resolutionNote,
      createdAtMs: existing?.createdAtMs || Date.now(),
      updatedAtMs: Date.now(),
    };
    await upsertRentalInspectionInFirestore(nextInspection);
    showToast(
      tr('Décision caution enregistrée', 'Deposit Decision Saved', 'تم تحديث قرار التأمين'),
      input.depositStatus === 'RELEASED'
        ? tr('Caution restituée à 100% au locataire.', 'Deposit 100% released to renter.', 'تم رد التأمين 100%.')
        : tr('Retenue partielle enregistrée sur la caution.', 'Partial deposit retention recorded.', 'تم تسجيل اقتطاع جزئي.')
    );
  };

  const handleStartSafetyCheckin = async (input: StartSafetyCheckinInput) => {
    const deadlineAtMs =
      input.customDeadlineAtMs || computeDeadlineTimestamp(input.durationMinutes);
    const deadlineLabel = formatDeadlineClockLabel(deadlineAtMs);
    const coords =
      userGpsCoords && isValidCoords(userGpsCoords) ? userGpsCoords : [0.4162, 9.4673];
    const sessionId = `chk-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const session: SafetyCheckinSession = {
      id: sessionId,
      userId: firebaseUser?.uid || 'guest',
      trailName: input.trailName,
      parkName: input.parkName,
      deadlineAtMs,
      deadlineLabel,
      status: 'ACTIVE',
      lastLat: coords[0],
      lastLng: coords[1],
      notes: input.notes,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
    setSafetyCheckins((prev) => [session, ...prev]);
    if (firebaseUser && firebaseUser.emailVerified && authReady) {
      await upsertSafetyCheckinInFirestore(firebaseUser.uid, session);
    }
    showToast(
      tr('Check-in sécurité activé', 'Safety Check-In Active', 'تم تفعيل متابعة السلامة'),
      tr(
        `Heure limite fixée à ${deadlineLabel}.`,
        `Return deadline set for ${deadlineLabel}.`,
        `تم تحديد موعد العودة الساعة ${deadlineLabel}.`
      )
    );
  };

  const handleConfirmSafeReturn = async (session: SafetyCheckinSession) => {
    const updated: SafetyCheckinSession = {
      ...session,
      status: 'CHECKED_IN',
      updatedAtMs: Date.now(),
    };
    setSafetyCheckins((prev) => prev.map((s) => (s.id === session.id ? updated : s)));
    if (firebaseUser && firebaseUser.emailVerified && authReady) {
      await upsertSafetyCheckinInFirestore(firebaseUser.uid, updated);
    }
    showToast(
      tr('Retour confirmé !', 'Safe Return Confirmed!', 'تم تأكيد العودة بأمان!'),
      tr('Vos proches sont rassurés. Bonne récupération.', 'Check-in closed safely.', 'تم إغلاق المتابعة بأمان.')
    );
  };

  const handleCancelSafetyCheckin = async (session: SafetyCheckinSession) => {
    const updated: SafetyCheckinSession = {
      ...session,
      status: 'CANCELLED',
      updatedAtMs: Date.now(),
    };
    setSafetyCheckins((prev) => prev.map((s) => (s.id === session.id ? updated : s)));
    if (firebaseUser && firebaseUser.emailVerified && authReady) {
      await upsertSafetyCheckinInFirestore(firebaseUser.uid, updated);
    }
  };

  const handleClaimReferralCode = async (rawCode: string) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr('Connectez-vous avec Google pour appliquer un code de parrainage.', 'Sign in with Google to redeem a referral code.', 'سجّل الدخول عبر Google لتفعيل رمز الإحالة.')
      );
    }
    const cleanCode = normalizeReferralCodeInput(rawCode);
    const myCode =
      user.referralCode || buildExplorerReferralCode(firebaseUser.uid, user.name);
    if (cleanCode === myCode) {
      throw new Error(tr('Vous ne pouvez pas saisir votre propre code.', 'You cannot redeem your own code.', 'لا يمكنك استخدام رمزك الخاص.'));
    }
    const sponsor = publicProfiles.find(
      (p) =>
        (p.referralCode || buildExplorerReferralCode(p.uid, p.displayName)).toUpperCase() ===
        cleanCode
    );
    if (!sponsor || sponsor.uid === firebaseUser.uid) {
      throw new Error(
        tr(
          'Code parrain introuvable dans l’annuaire des explorateurs.',
          'Referral code not found in explorer directory.',
          'لم يتم العثور على رمز الإحالة.'
        )
      );
    }
    const hasConfirmedOutingAlready =
      bookings.length > 0 ||
      marketplaceOrders.some((o) => o.paymentStatus === 'CONFIRMED') ||
      communityTrails.some((tItem) => tItem.userId === firebaseUser.uid);

    const claim = await createReferralClaimInFirestore({
      inviteeUid: firebaseUser.uid,
      inviteeName: user.name || firebaseUser.displayName || 'Explorateur',
      sponsorUid: sponsor.uid,
      sponsorName: sponsor.displayName,
      sponsorCode: cleanCode,
      hasConfirmedOutingAlready,
    });
    setMyReferralClaim(claim);
    const nextProfile: UserProfile = {
      ...userRef.current,
      referredByUid: sponsor.uid,
      referredByCode: cleanCode,
    };
    userRef.current = nextProfile;
    setUser(nextProfile);
    void updateUserProfileFields(firebaseUser.uid, nextProfile).catch(() => {});

    if (hasConfirmedOutingAlready) {
      awardActivityPoints(REFERRAL_INVITEE_BONUS);
    }
  };

  const handleFinishGPSActivity = (stats: { km: number; ascent: number; durationSeconds: number }) => {
    setUser((prev) => {
      const updated: UserProfile = {
        ...prev,
        totalKm: Number((prev.totalKm + stats.km).toFixed(1)),
        totalAscent: prev.totalAscent + stats.ascent,
        stepsCount: prev.stepsCount + Math.floor(stats.km * 1400),
      };
      if (firebaseUser && authReady) {
        updateUserProfileFields(firebaseUser.uid, updated).catch((err) =>
          console.error('Erreur mise à jour stats Firestore:', err)
        );
      }
      return updated;
    });
    showToast(
      tr('Sortie Enregistrée', 'Outing Recorded', 'تم تسجيل الرحلة'),
      tr(
        `+${stats.km} km ajoutés à vos statistiques.`,
        `+${stats.km} km added to your stats.`,
        `تمت إضافة +${stats.km} كم إلى إحصائياتك.`
      )
    );
  };

  const handleSaveFavoritePhotos = (newFavoriteIds: string[], updatedPhotos: ExpeditionPhoto[]) => {
    setPhotos(updatedPhotos);
    setUser((prev) => {
      const updated = {
        ...prev,
        favoritePhotoIds: newFavoriteIds,
      };
      if (firebaseUser && authReady) {
        updateUserProfileFields(firebaseUser.uid, updated).catch((err) =>
          console.error('Erreur sauvegarde favoris Firestore:', err)
        );
      }
      return updated;
    });
    showToast(
      tr('Photos Coup de Cœur Mises à Jour', 'Favorite Photos Updated', 'تم تحديث الصور المفضلة'),
      tr(
        `${newFavoriteIds.length} photo(s) affichée(s) sur votre profil.`,
        `${newFavoriteIds.length} photo(s) displayed on your profile.`,
        `يتم عرض ${newFavoriteIds.length} صورة في ملفك الشخصي.`
      )
    );
  };

  const handleSaveTopThreePhotos = (newTopThreeIds: string[], updatedPhotos?: ExpeditionPhoto[]) => {
    if (updatedPhotos) {
      setPhotos(updatedPhotos);
    }
    setUser((prev) => {
      const updated = {
        ...prev,
        topThreePhotoIds: newTopThreeIds,
      };
      if (firebaseUser && authReady) {
        updateUserProfileFields(firebaseUser.uid, updated).catch((err) =>
          console.error('Erreur sauvegarde Top 3 Firestore:', err)
        );
      }
      return updated;
    });
    showToast(
      tr('Top 3 Mis à Jour', 'Top 3 Updated', 'تم تحديث أفضل 3 صور'),
      tr(
        'Vos 3 photos d\'expéditions favorites sont affichées en tête de profil.',
        'Your top 3 expedition photos are now featured at the top of your profile.',
        'يتم عرض أفضل 3 صور رحلات في أعلى ملفك الشخصي.'
      )
    );
  };

  const handleToggleFavoriteSinglePhoto = (photoId: string) => {
    setUser((prev) => {
      const exists = prev.favoritePhotoIds.includes(photoId);
      const nextFavIds = exists
        ? prev.favoritePhotoIds.filter((id) => id !== photoId)
        : [...prev.favoritePhotoIds, photoId];
      const updated = {
        ...prev,
        favoritePhotoIds: nextFavIds,
      };
      if (firebaseUser && authReady) {
        updateUserProfileFields(firebaseUser.uid, updated).catch((err) =>
          console.error('Erreur sauvegarde favori Firestore:', err)
        );
      }
      return updated;
    });
  };

  const handleAddPersonalPhoto = (newPhoto: ExpeditionPhoto) => {
    setPhotos((prev) => [newPhoto, ...prev]);
    setUser((prev) => {
      const nextFavIds = prev.favoritePhotoIds.includes(newPhoto.id)
        ? prev.favoritePhotoIds
        : [newPhoto.id, ...prev.favoritePhotoIds];
      const updated = {
        ...prev,
        favoritePhotoIds: nextFavIds,
      };
      if (firebaseUser && authReady) {
        updateUserProfileFields(firebaseUser.uid, updated).catch((err) =>
          console.error('Erreur sauvegarde photo Firestore:', err)
        );
      }
      return updated;
    });
  };

  const handleOpenPrivateChat = (target?: ChatRecipientTarget) => {
    handleChangeWorkspaceMode('explorer');
    if (target) {
      setInitialChatRecipient(target);
    }
    setSocialSubTab('messages');
    setActiveTab('social');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateProfileDetails = async (patch: {
    name: string;
    role: string;
    accountType?: AccountType;
    phone: string;
    bio?: string;
    homeCity?: string;
    favoritePark?: string;
    publicDiscoverable?: boolean;
    avatarBlob?: Blob | null;
    onAvatarProgress?: (pct: number) => void;
  }) => {
    let nextAvatar = user.avatar;
    if (patch.avatarBlob) {
      if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
        throw new Error(
          tr(
            'Connectez-vous avec Google pour téléverser une nouvelle photo de profil.',
            'Sign in with Google to upload a new profile photo.',
            'سجّل الدخول عبر Google لرفع صورة ملف شخصي جديدة.'
          )
        );
      }
      const uploaded = await uploadProfileAvatarPhoto(
        firebaseUser.uid,
        patch.avatarBlob,
        patch.onAvatarProgress
      );
      nextAvatar = uploaded.downloadUrl;
    }

    const nextAccountType: AccountType = patch.accountType || user.accountType || 'PARTICULIER';
    const updatedProfile: UserProfile = {
      ...user,
      name: patch.name,
      role: patch.role,
      accountType: nextAccountType,
      phone: patch.phone,
      bio: patch.bio,
      homeCity: patch.homeCity,
      favoritePark: patch.favoritePark,
      publicDiscoverable: patch.publicDiscoverable,
      avatar: nextAvatar,
    };

    selectedAccountTypeRef.current = nextAccountType;
    try {
      localStorage.setItem('mangorema_account_type_v1', nextAccountType);
    } catch {
      // Ignore storage errors
    }

    setUser(updatedProfile);
    if (firebaseUser && firebaseUser.emailVerified && authReady) {
      await updateUserProfileFields(
        firebaseUser.uid,
        updatedProfile,
        currentTotemProgression.stageInfo.stage
      );
    }
    if (patch.accountType && patch.accountType !== user.accountType) {
      handleChangeWorkspaceMode(accountTypeToWorkspaceMode(patch.accountType));
    }
    showToast(
      tr('Profil Mis à Jour', 'Profile Updated', 'تم تحديث الملف الشخصي'),
      tr(
        'Vos informations et votre fiche publique sont enregistrées.',
        'Your details and public card have been saved.',
        'تم حفظ معلوماتك وبطاقتك العامة.'
      )
    );
  };

  const handleUploadProfileAvatarDirect = async (
    avatarBlob: Blob,
    onProgress?: (pct: number) => void
  ) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr(
          'Connectez-vous avec Google pour modifier votre photo de profil.',
          'Sign in with Google to update your profile photo.',
          'سجّل الدخول عبر Google لتحديث صورة ملفك الشخصي.'
        )
      );
    }
    const uploaded = await uploadProfileAvatarPhoto(
      firebaseUser.uid,
      avatarBlob,
      onProgress
    );
    const updatedProfile: UserProfile = {
      ...user,
      avatar: uploaded.downloadUrl,
    };
    setUser(updatedProfile);
    await updateUserProfileFields(
      firebaseUser.uid,
      updatedProfile,
      currentTotemProgression.stageInfo.stage
    );
    showToast(
      tr('Photo de profil mise à jour', 'Profile Photo Updated', 'تم تحديث صورة الملف الشخصي'),
      tr(
        'Votre nouvelle photo est visible dans votre profil et votre espace social.',
        'Your new photo is now visible on your profile and in Social.',
        'صورتك الجديدة ظاهرة الآن في ملفك الشخصي والمجتمع.'
      )
    );
  };

  const handleUpdateAccountEnhancements = async (
    patch: Partial<Pick<UserProfile, 'biometrics' | 'totemAnimal' | 'totemNickname' | 'googleFit' | 'socialLinks'>>
  ) => {
    const nextProfile: UserProfile = {
      ...user,
      ...patch,
    };
    setUser(nextProfile);
    if (firebaseUser && firebaseUser.emailVerified && authReady) {
      await updateUserProfileFields(
        firebaseUser.uid,
        nextProfile,
        currentTotemProgression.stageInfo.stage
      );
    }
    showToast(
      tr('Paramètres enregistrés', 'Settings Saved', 'تم حفظ الإعدادات'),
      tr(
        'Vos préférences de compte ont été mises à jour.',
        'Your account settings have been updated.',
        'تم تحديث إعدادات حسابك.'
      )
    );
  };

  const handleRequestPhoneOtp = async (phone: string) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr(
          'Connectez-vous avec Google pour vérifier votre numéro de téléphone.',
          'Sign in with Google to verify your phone number.',
          'سجّل الدخول عبر Google للتحقق من رقم هاتفك.'
        )
      );
    }
    return requestPhoneVerificationOtp(phone);
  };

  const handleConfirmPhoneOtp = async (phone: string, code: string) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr(
          'Connectez-vous avec Google pour confirmer votre numéro.',
          'Sign in with Google to confirm your phone number.',
          'سجّل الدخول عبر Google لتأكيد رقمك.'
        )
      );
    }
    const res = await confirmPhoneVerificationOtp(phone, code);
    await savePhoneVerifiedStatus(firebaseUser.uid, user.verificationStatus, res.verifiedPhone);
    setUser((prev) => ({
      ...prev,
      phone: res.verifiedPhone,
      phoneVerified: true,
      verificationStatus:
        prev.verificationStatus === 'VERIFIED' || prev.verificationStatus === 'PENDING_REVIEW'
          ? prev.verificationStatus
          : 'PHONE_VERIFIED',
    }));
    showToast(
      tr('Téléphone Confirmé', 'Phone Verified', 'تم تأكيد الهاتف'),
      tr(
        `Numéro ${res.verifiedPhone} vérifié par SMS.`,
        `Number ${res.verifiedPhone} verified via SMS.`,
        `تم التحقق من الرقم ${res.verifiedPhone} عبر رسالة قصيرة.`
      )
    );
    return res;
  };

  const handleSubmitIdentityDossier = async (input: SubmitIdentityDraftInput) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr(
          'Connectez-vous avec Google pour soumettre votre dossier d’identité.',
          'Sign in with Google to submit your identity verification dossier.',
          'سجّل الدخول عبر Google لتقديم ملف التحقق من الهوية.'
        )
      );
    }

    let frontPhotoUrl = myIdentityVerification?.frontPhotoUrl;
    let frontStoragePath = myIdentityVerification?.frontStoragePath;
    if (input.frontBlob) {
      const uploadedFront = await uploadIdentityDocumentPhoto(
        firebaseUser.uid,
        'front',
        input.frontBlob,
        (pct) =>
          input.onUploadProgress?.(
            tr('Recto document', 'Document front', 'أمام الوثيقة'),
            pct
          )
      );
      frontPhotoUrl = uploadedFront.downloadUrl;
      frontStoragePath = uploadedFront.storagePath;
    }

    let backPhotoUrl = myIdentityVerification?.backPhotoUrl;
    let backStoragePath = myIdentityVerification?.backStoragePath;
    if (input.backBlob) {
      const uploadedBack = await uploadIdentityDocumentPhoto(
        firebaseUser.uid,
        'back',
        input.backBlob,
        (pct) =>
          input.onUploadProgress?.(
            tr('Verso document', 'Document back', 'خلف الوثيقة'),
            pct
          )
      );
      backPhotoUrl = uploadedBack.downloadUrl;
      backStoragePath = uploadedBack.storagePath;
    }

    let selfiePhotoUrl = myIdentityVerification?.selfiePhotoUrl;
    let selfieStoragePath = myIdentityVerification?.selfieStoragePath;
    if (input.selfieBlob) {
      const uploadedSelfie = await uploadIdentityDocumentPhoto(
        firebaseUser.uid,
        'selfie',
        input.selfieBlob,
        (pct) =>
          input.onUploadProgress?.(
            tr('Selfie de contrôle', 'Verification selfie', 'صورة سيلفي للتحقق'),
            pct
          )
      );
      selfiePhotoUrl = uploadedSelfie.downloadUrl;
      selfieStoragePath = uploadedSelfie.storagePath;
    }

    if (!frontPhotoUrl || !selfiePhotoUrl) {
      throw new Error(
        tr(
          'Veuillez fournir la photo recto de votre pièce et votre selfie de confirmation.',
          'Please provide the front photo of your ID and your confirmation selfie.',
          'يرجى إرفاق صورة أمامية للوثيقة وصورة سيلفي للتأكيد.'
        )
      );
    }

    const submittedAtLabel = new Date().toLocaleString(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const isPhoneVerified = Boolean(user.phoneVerified || myIdentityVerification?.phoneVerified);

    await submitIdentityVerification(firebaseUser.uid, {
      applicantName: user.name || firebaseUser.displayName || 'Explorateur MANGOREMA',
      applicantEmail: firebaseUser.email || undefined,
      documentType: input.documentType,
      documentNumber: input.documentNumber,
      fullNameOnId: input.fullNameOnId,
      birthDate: input.birthDate,
      nationality: input.nationality,
      phoneNumber: input.phoneNumber,
      phoneVerified: isPhoneVerified,
      phoneVerifiedAtLabel: myIdentityVerification?.phoneVerifiedAtLabel,
      frontPhotoUrl,
      frontStoragePath,
      backPhotoUrl,
      backStoragePath,
      selfiePhotoUrl,
      selfieStoragePath,
      submittedAtLabel,
    });

    setUser((prev) => ({
      ...prev,
      phone: input.phoneNumber,
      verificationStatus: 'PENDING_REVIEW',
    }));
    showToast(
      tr('Dossier Transmis', 'Dossier Submitted', 'تم إرسال الملف'),
      tr(
        'Votre confirmation d’identité est en attente de validation.',
        'Your identity verification is awaiting review.',
        'طلب التحقق من هويتك قيد المراجعة.'
      )
    );
  };

  const handleAdminReviewDossier = async (
    targetUid: string,
    decision: 'VERIFIED' | 'REJECTED',
    rejectionReason?: string
  ) => {
    if (!firebaseUser?.email) {
      throw new Error(
        tr(
          'Session administrateur requise.',
          'Administrator session required.',
          'مطلوب جلسة مشرف.'
        )
      );
    }
    await reviewIdentityVerification(firebaseUser.email, targetUid, decision, rejectionReason);
    showToast(
      decision === 'VERIFIED'
        ? tr('Identité Validée', 'Identity Verified', 'تم التحقق من الهوية')
        : tr('Dossier Refusé', 'Dossier Rejected', 'تم رفض الملف'),
      decision === 'VERIFIED'
        ? tr(
            'Le profil explorateur dispose désormais du statut vérifié.',
            'This explorer profile now holds verified status.',
            'أصبح هذا الملف يحمل حالة موثّق الآن.'
          )
        : tr(
            'Le motif de refus a été transmis au membre.',
            'The rejection reason has been sent to the member.',
            'تم إرسال سبب الرفض إلى العضو.'
          )
    );
  };

  const isFreeTier = user.subscription === 'Gratuit (0 F)' && !isAdFreeUnlocked(user);

  const handleDismissAd = (adId: string) => {
    setDismissedAdIds((prev) => (prev.includes(adId) ? prev : [...prev, adId]));
  };

  const handleUpgradeAdFree = () => {
    handleChangeWorkspaceMode('explorer');
    setProfileSubTab('parametres');
    setActiveTab('profil');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRedeemAdFreePass = async () => {
    const currentPoints = userRef.current.ecoPoints ?? 0;
    if (currentPoints < AD_FREE_PASS_POINTS_COST) {
      showToast(
        tr('Points insuffisants', 'Insufficient points', 'نقاط غير كافية'),
        tr(
          `Il vous faut ${AD_FREE_PASS_POINTS_COST} pts pour débloquer ${AD_FREE_PASS_DAYS} jours sans publicité.`,
          `You need ${AD_FREE_PASS_POINTS_COST} pts to unlock ${AD_FREE_PASS_DAYS} ad-free days.`,
          `تحتاج إلى ${AD_FREE_PASS_POINTS_COST} نقطة لفتح ${AD_FREE_PASS_DAYS} أيام بدون إعلانات.`
        )
      );
      return;
    }

    const nextPoints = computeUpdatedEcoPoints(currentPoints, -AD_FREE_PASS_POINTS_COST);
    const adFreeUntilMs = Date.now() + AD_FREE_PASS_DURATION_MS;
    const updatedProfile: UserProfile = {
      ...userRef.current,
      ecoPoints: nextPoints,
      adFreeUntilMs,
    };
    userRef.current = updatedProfile;
    setUser(updatedProfile);
    if (firebaseUser && firebaseUser.emailVerified && authReady) {
      await updateUserProfileFields(firebaseUser.uid, updatedProfile).catch((err) =>
        console.error('Erreur activation pass 7 jours sans pub Firestore:', err)
      );
    }
    showToast(
      tr('Pass 7 jours sans pub activé !', '7-day Ad-Free Pass Active!', 'تم تفعيل 7 أيام بدون إعلانات!'),
      tr(
        `${AD_FREE_PASS_POINTS_COST} pts convertis : toutes les publicités sont masquées pendant ${AD_FREE_PASS_DAYS} jours.`,
        `${AD_FREE_PASS_POINTS_COST} pts redeemed: all ads hidden for ${AD_FREE_PASS_DAYS} days.`,
        `تم استبدال ${AD_FREE_PASS_POINTS_COST} نقطة: إخفاء جميع الإعلانات لمدة ${AD_FREE_PASS_DAYS} أيام.`
      )
    );
  };

  const handleChangeSubscription = (nextSub: UserProfile['subscription']) => {
    if (nextSub === user.subscription) return;
    const updatedProfile: UserProfile = {
      ...user,
      subscription: nextSub,
    };
    setUser(updatedProfile);
    if (firebaseUser && firebaseUser.emailVerified && authReady) {
      void updateUserProfileFields(firebaseUser.uid, updatedProfile).catch((err) =>
        console.error('Erreur mise à jour formule Firestore:', err)
      );
    }
    const adsCopy = TRANSLATIONS[lang].ads;
    showToast(
      adsCopy.planUpdatedToastTitle,
      nextSub === 'Gratuit (0 F)' ? adsCopy.planFreeToastDesc : adsCopy.planPaidToastDesc
    );
  };

  const handlePublishSiteContribution = async (input: SiteContributionDraftInput) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr(
          'Connectez-vous avec Google pour publier sur les sites du Gabon.',
          'Sign in with Google to post about Gabon sites.',
          'سجّل الدخول عبر Google للنشر عن مواقع الغابون.'
        )
      );
    }
    const contributionId = `sc-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    let photoUrl: string | undefined;
    let storagePath: string | undefined;

    if (input.photoBlob) {
      const uploaded = await uploadSiteContributionPhoto(
        firebaseUser.uid,
        contributionId,
        input.photoBlob,
        input.onUploadProgress
      );
      photoUrl = uploaded.downloadUrl;
      storagePath = uploaded.storagePath;
    }

    const createdAtLabel = new Date().toLocaleDateString(locale, {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });

    await saveSiteContributionToFirestore(firebaseUser.uid, {
      id: contributionId,
      authorName: user.name || firebaseUser.displayName || 'Explorateur MANGOREMA',
      authorAvatar: user.avatar || firebaseUser.photoURL || undefined,
      parkId: input.parkId,
      parkName: input.parkName,
      zoneLabel: input.zoneLabel,
      contributionType: input.contributionType,
      title: input.title,
      description: input.description,
      photoUrl,
      storagePath,
      createdAtLabel,
    });

    const contribPts = getContributionPoints(Boolean(photoUrl));
    const nextPts = awardActivityPoints(contribPts);
    const newOwnCount =
      siteContributions.filter((c) => c.userId === firebaseUser.uid).length + 1;
    void syncPublicExplorerProfile(
      firebaseUser.uid,
      { ...userRef.current, ecoPoints: nextPts },
      newOwnCount
    ).catch(() => undefined);

    showToast(
      tr(
        `Contribution Publiée (${formatActivityPointsLabel(contribPts, lang)})`,
        `Contribution Published (${formatActivityPointsLabel(contribPts, lang)})`,
        `تم نشر المساهمة (${formatActivityPointsLabel(contribPts, lang)})`
      ),
      tr(
        `Partagée sur ${input.parkName}.`,
        `Shared on ${input.parkName}.`,
        `تمت المشاركة في ${input.parkName}.`
      )
    );
  };

  const handleDeleteSiteContribution = async (item: SiteContribution) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) return;
    await deleteSiteContributionFromFirestore(item.id, item.storagePath);
    const nextOwnCount = Math.max(
      0,
      siteContributions.filter((c) => c.userId === firebaseUser.uid && c.id !== item.id).length
    );
    void syncPublicExplorerProfile(firebaseUser.uid, user, nextOwnCount).catch(() => undefined);
    showToast(
      tr('Contribution Supprimée', 'Contribution Deleted', 'تم حذف المساهمة'),
      tr(
        `"${item.title}" retirée du site.`,
        `"${item.title}" removed from the site.`,
        `تمت إزالة "${item.title}" من الموقع.`
      )
    );
  };

  const handleSaveCommunityTrail = async (input: TrailDraftInput) => {
    const trailId = `trail-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const distanceKm = calculateTrailDistanceKm(input.coords);

    if (!isOnline) {
      enqueueOfflineAction({
        kind: 'COMMUNITY_TRAIL',
        payload: {
          parkId: input.parkId,
          parkName: input.parkName,
          name: input.name,
          difficulty: input.difficulty,
          description: input.description,
          coords: input.coords,
          color: input.color,
        },
      });
      setOfflineQueueCount(getOfflineQueue().length);
      const localTrail: CommunityTrail = {
        id: trailId,
        userId: firebaseUser?.uid || 'offline-local',
        authorName: user.name || firebaseUser?.displayName || 'Explorateur MANGOREMA',
        authorAvatar: user.avatar || firebaseUser?.photoURL || undefined,
        parkId: input.parkId,
        parkName: input.parkName,
        name: input.name,
        difficulty: input.difficulty,
        distanceKm,
        elevationM: input.elevationM,
        description: input.description,
        coords: input.coords,
        color: input.color,
        createdAtLabel: tr('En file hors-ligne', 'Offline queue', 'في انتظار الشبكة'),
        createdAtMs: Date.now(),
      };
      setCommunityTrails((prev) => [localTrail, ...prev]);
      showToast(
        tr('Sentier mis en file hors-ligne', 'Trail Queued Offline', 'تم حفظ المسار محليًا'),
        tr(
          `"${input.name}" (${distanceKm} km) sera publié automatiquement dès le retour du réseau.`,
          `"${input.name}" (${distanceKm} km) will auto-publish when back online.`,
          `سيتم نشر "${input.name}" (${distanceKm} كم) تلقائيًا عند عودة الشبكة.`
        )
      );
      return;
    }

    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr(
          'Connectez-vous avec Google pour enregistrer un sentier sur la carte.',
          'Sign in with Google to save a trail on the map.',
          'سجّل الدخول عبر Google لحفظ المسار على الخريطة.'
        )
      );
    }

    const createdAtLabel = new Date().toLocaleDateString(locale, {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });

    await saveCommunityTrailToFirestore(firebaseUser.uid, {
      id: trailId,
      authorName: user.name || firebaseUser.displayName || 'Explorateur MANGOREMA',
      authorAvatar: user.avatar || firebaseUser.photoURL || undefined,
      parkId: input.parkId,
      parkName: input.parkName,
      name: input.name,
      difficulty: input.difficulty,
      distanceKm,
      elevationM: input.elevationM,
      description: input.description,
      coords: input.coords,
      color: input.color,
      createdAtLabel,
    });

    const trailPts = getTrailActivityPoints(distanceKm);
    awardActivityPoints(trailPts);
    void refreshFriendLocationForContext('PARCOURS', input.name);
    showToast(
      tr(
        `Sentier publié (${formatActivityPointsLabel(trailPts, lang)})`,
        `Trail published (${formatActivityPointsLabel(trailPts, lang)})`,
        `تم نشر المسار (${formatActivityPointsLabel(trailPts, lang)})`
      ),
      tr(
        `"${input.name}" (${distanceKm} km) ajouté à ${input.parkName}.`,
        `"${input.name}" (${distanceKm} km) added to ${input.parkName}.`,
        `تمت إضافة "${input.name}" (${distanceKm} كم).`
      )
    );
  };

  const handleDeleteCommunityTrail = async (trail: CommunityTrail) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) return;
    await deleteCommunityTrailFromFirestore(trail.id);
    showToast(
      tr('Sentier supprimé', 'Trail deleted', 'تم حذف المسار'),
      tr(
        `"${trail.name}" retiré de la carte.`,
        `"${trail.name}" removed from the map.`,
        `تمت إزالة "${trail.name}" من الخريطة.`
      )
    );
  };

  const handleSaveMapFieldMarker = async (input: MapMarkerDraftInput) => {
    const markerId = `fmk-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

    if (!isOnline) {
      const photoDataUrl = input.photoBlob
        ? await blobToCompressedDataUrl(input.photoBlob)
        : undefined;
      enqueueOfflineAction({
        kind: 'MAP_FIELD_MARKER',
        payload: {
          markerKind: input.kind,
          parkId: input.parkId,
          parkName: input.parkName,
          title: input.title,
          subLabel: input.subLabel,
          description: input.description,
          coords: input.coords,
          photoDataUrl,
        },
      });
      setOfflineQueueCount(getOfflineQueue().length);
      const localMarker: MapFieldMarker = {
        id: markerId,
        userId: firebaseUser?.uid || 'offline-local',
        authorName: user.name || firebaseUser?.displayName || 'Explorateur MANGOREMA',
        authorAvatar: user.avatar || firebaseUser?.photoURL || undefined,
        kind: input.kind,
        parkId: input.parkId,
        parkName: input.parkName,
        title: input.title,
        subLabel: input.subLabel,
        description: input.description,
        coords: input.coords,
        photoUrl: photoDataUrl,
        createdAtLabel: tr('En file hors-ligne', 'Offline queue', 'في انتظار الشبكة'),
        createdAtMs: Date.now(),
      };
      setMapFieldMarkers((prev) => [localMarker, ...prev]);
      showToast(
        tr('Signalement en file hors-ligne', 'Sighting Queued Offline', 'تم حفظ المعلم محليًا'),
        tr(
          `"${input.title}" enregistré en local, publication auto dès retour réseau.`,
          `"${input.title}" saved locally, auto-publishing when online.`,
          `تم حفظ "${input.title}" محليًا وسيُنشر تلقائيًا عند عودة الشبكة.`
        )
      );
      return;
    }

    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr(
          'Connectez-vous avec Google pour signaler un point terrain.',
          'Sign in with Google to report a field sighting.',
          'سجّل الدخول عبر Google للإبلاغ على الخريطة.'
        )
      );
    }

    let photoUrl: string | undefined;
    let storagePath: string | undefined;

    if (input.photoBlob) {
      const uploaded = await uploadMapFieldMarkerPhoto(
        firebaseUser.uid,
        markerId,
        input.photoBlob,
        input.onUploadProgress
      );
      photoUrl = uploaded.downloadUrl;
      storagePath = uploaded.storagePath;
    }

    const createdAtLabel = new Date().toLocaleDateString(locale, {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });

    await saveMapFieldMarkerToFirestore(firebaseUser.uid, {
      id: markerId,
      authorName: user.name || firebaseUser.displayName || 'Explorateur MANGOREMA',
      authorAvatar: user.avatar || firebaseUser.photoURL || undefined,
      kind: input.kind,
      parkId: input.parkId,
      parkName: input.parkName,
      title: input.title,
      subLabel: input.subLabel,
      description: input.description,
      coords: input.coords,
      photoUrl,
      storagePath,
      createdAtLabel,
    });

    const markerPts = getMapMarkerPoints(Boolean(photoUrl));
    awardActivityPoints(markerPts);
    void refreshFriendLocationForContext('PARCOURS', input.title);
    showToast(
      tr(
        `Signalement ajouté (${formatActivityPointsLabel(markerPts, lang)})`,
        `Field sighting pinned (${formatActivityPointsLabel(markerPts, lang)})`,
        `تم نشر المعلم (${formatActivityPointsLabel(markerPts, lang)})`
      ),
      tr(
        `"${input.title}" enregistré sur ${input.parkName}.`,
        `"${input.title}" pinned in ${input.parkName}.`,
        `تم حفظ "${input.title}" على الخريطة.`
      )
    );
  };

  const handleDeleteMapFieldMarker = async (marker: MapFieldMarker) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) return;
    await deleteMapFieldMarkerFromFirestore(marker.id, marker.storagePath);
    showToast(
      tr('Signalement retiré', 'Sighting removed', 'تمت إزالة المعلم'),
      tr(
        `"${marker.title}" supprimé de la carte.`,
        `"${marker.title}" removed from map.`,
        `تم حذف "${marker.title}" من الخريطة.`
      )
    );
  };

  const handleSubmitNewSite = async (input: SubmittedSiteDraftInput) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr(
          'Connectez-vous avec Google pour soumettre un nouveau site.',
          'Sign in with Google to submit a new site.',
          'سجّل الدخول عبر Google لاقتراح موقع جديد.'
        )
      );
    }
    const siteId = `site-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    let photoUrl: string | undefined;
    let storagePath: string | undefined;

    if (input.photoBlob) {
      const uploaded = await uploadSubmittedSitePhoto(
        firebaseUser.uid,
        siteId,
        input.photoBlob,
        input.onUploadProgress
      );
      photoUrl = uploaded.downloadUrl;
      storagePath = uploaded.storagePath;
    }

    const createdAtLabel = new Date().toLocaleDateString(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    await saveSubmittedSiteToFirestore(firebaseUser.uid, {
      id: siteId,
      authorName: user.name || firebaseUser.displayName || 'Explorateur MANGOREMA',
      authorAvatar: user.avatar || firebaseUser.photoURL || undefined,
      siteName: input.siteName,
      siteType: input.siteType,
      province: input.province,
      locationLabel: input.locationLabel,
      touristZoneType: input.touristZoneType,
      touristZoneName: input.touristZoneName,
      difficulty: input.difficulty,
      description: input.description,
      photoUrl,
      storagePath,
      status: 'PENDING_REVIEW',
      createdAtLabel,
    });

    const sitePts = getSiteSubmissionPoints(Boolean(photoUrl));
    awardActivityPoints(sitePts);
    showToast(
      tr(
        `Site Soumis (${formatActivityPointsLabel(sitePts, lang)})`,
        `Site Submitted (${formatActivityPointsLabel(sitePts, lang)})`,
        `تم إرسال الموقع (${formatActivityPointsLabel(sitePts, lang)})`
      ),
      tr(
        `"${input.siteName}" enregistré avec son type de site.`,
        `"${input.siteName}" saved with its site category.`,
        `تم حفظ "${input.siteName}" مع نوع الموقع.`
      )
    );
  };

  const handleDeleteSubmittedSite = async (site: SubmittedSite) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) return;
    await deleteSubmittedSiteFromFirestore(site.id, site.storagePath);
    showToast(
      tr('Site Supprimé', 'Site Removed', 'تم حذف الموقع'),
      tr(
        `"${site.siteName}" a été retiré.`,
        `"${site.siteName}" has been removed.`,
        `تمت إزالة "${site.siteName}".`
      )
    );
  };

  const handleSendDirectChatMessage = async (params: {
    recipientUid: string;
    recipientName: string;
    recipientAvatar?: string;
    text: string;
    photoBlob?: Blob | null;
    onUploadProgress?: (pct: number) => void;
  }): Promise<string> => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr(
          'Connectez-vous avec Google pour envoyer un message privé.',
          'Sign in with Google to send a private message.',
          'سجّل الدخول عبر Google لإرسال رسالة خاصة.'
        )
      );
    }

    const chatId = buildDirectChatId(firebaseUser.uid, params.recipientUid);
    let photoUrl: string | undefined;
    let storagePath: string | undefined;

    if (params.photoBlob) {
      const uploaded = await uploadDirectChatPhoto(
        chatId,
        firebaseUser.uid,
        params.photoBlob,
        params.onUploadProgress
      );
      photoUrl = uploaded.downloadUrl;
      storagePath = uploaded.storagePath;
    }

    const createdAtLabel = new Date().toLocaleTimeString(locale, {
      hour: '2-digit',
      minute: '2-digit',
    });

    return sendDirectChatMessage({
      senderUid: firebaseUser.uid,
      senderName: user.name || firebaseUser.displayName || 'Explorateur MANGOREMA',
      senderAvatar: user.avatar || firebaseUser.photoURL || undefined,
      recipientUid: params.recipientUid,
      recipientName: params.recipientName,
      recipientAvatar: params.recipientAvatar,
      text: params.text,
      photoUrl,
      storagePath,
      createdAtLabel,
    });
  };

  const handleDeleteDirectChatMessage = async (chatId: string, msg: DirectChatMessage) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) return;
    await deleteDirectChatMessage(chatId, msg.id, msg.storagePath);
  };

  // Marketplace & Favorites Handlers
  const handleToggleFavoriteEvent = (eventId: string) => {
    setFavoriteEventIds((prev) => {
      const next = prev.includes(eventId)
        ? prev.filter((id) => id !== eventId)
        : [eventId, ...prev];
      try {
        localStorage.setItem('mangorema_favorite_events_v1', JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleMarketplaceOrderCompleted = async (order: MarketplaceOrder) => {
    setMarketplaceOrders((prev) => [order, ...prev.filter((o) => o.id !== order.id)]);
    if (firebaseUser && firebaseUser.emailVerified && authReady) {
      try {
        await saveMarketplaceOrderToFirestore(firebaseUser.uid, order);
        const usedOfferIds = Array.from(
          new Set(
            order.items
              .map((it) => it.meta?.offerId)
              .filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
          )
        );
        for (const usedOfferId of usedOfferIds) {
          await updateStoreOfferStatusInFirestore(usedOfferId, 'ACCEPTED').catch(() => {});
        }
      } catch (err) {
        console.error('Erreur sauvegarde commande unifiée Firestore:', err);
      }
    }
    const earnedOrderPts =
      order.paymentStatus === 'CONFIRMED'
        ? getMarketplaceOrderActivityPoints(order, dynamicEvents)
        : 0;
    const redeemedOrderPts =
      order.paymentStatus === 'CONFIRMED'
        ? Math.max(0, Math.round(order.pointsRedeemed || 0))
        : 0;
    const netDelta = earnedOrderPts - redeemedOrderPts;
    if (netDelta !== 0) {
      awardActivityPoints(netDelta);
    }
    if (order.paymentStatus === 'CONFIRMED') {
      order.items.forEach((it) => {
        if (it.kind === 'shuttle') {
          applyShuttleBookedSeatsIncrement(it.refId, it.quantity || 1);
        }
      });
    }
    showToast(
      order.paymentStatus === 'PENDING'
        ? tr('Transaction en attente', 'Pending Transaction', 'معاملة قيد الانتظار')
        : tr(
            `Paiement Vérifié ! (${formatActivityPointsLabel(earnedOrderPts, lang)})`,
            `Payment Verified! (${formatActivityPointsLabel(earnedOrderPts, lang)})`,
            `تم التحقق من الدفع! (${formatActivityPointsLabel(earnedOrderPts, lang)})`
          ),
      tr(
        `Commande ${order.refNumber} enregistrée (${order.grandTotalCharged.toLocaleString(locale)} F).`,
        `Order ${order.refNumber} recorded (${order.grandTotalCharged.toLocaleString(locale)} F).`,
        `تم تسجيل الطلب ${order.refNumber} (${order.grandTotalCharged.toLocaleString(locale)} F).`
      )
    );
  };

  const handleConfirmPendingOrder = async (order: MarketplaceOrder) => {
    const idToken = await getCurrentIdToken();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (idToken) headers.Authorization = `Bearer ${idToken}`;

    const res = await fetch('/api/payments/confirm-pending', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        orderId: order.id,
        orderControlToken: getGuestOrderControlToken(order.id),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(
        tr('Validation USSD', 'USSD Validation', 'التحقق عبر USSD'),
        data.error || tr('Transaction introuvable.', 'Transaction not found.', 'المعاملة غير موجودة.')
      );
      return;
    }
    const updated: MarketplaceOrder = {
      ...order,
      paymentStatus: 'CONFIRMED',
      fulfillmentStatus: 'CONFIRMED',
    };
    setMarketplaceOrders((prev) => prev.map((o) => (o.id === order.id ? updated : o)));
    if (firebaseUser && firebaseUser.emailVerified && authReady) {
      await updateMarketplaceOrderStatusInFirestore(firebaseUser.uid, order.id, {
        paymentStatus: 'CONFIRMED',
        fulfillmentStatus: 'CONFIRMED',
      });
    }
    const confirmedPts = getMarketplaceOrderActivityPoints(updated, dynamicEvents);
    const redeemedPts = Math.max(0, Math.round(order.pointsRedeemed || 0));
    const netDelta = confirmedPts - redeemedPts;
    if (netDelta !== 0) {
      awardActivityPoints(netDelta);
    }
    updated.items.forEach((it) => {
      if (it.kind === 'shuttle') {
        applyShuttleBookedSeatsIncrement(it.refId, it.quantity || 1);
      }
    });
    showToast(
      tr(
        `Paiement Confirmé (${formatActivityPointsLabel(confirmedPts, lang)})`,
        `Payment Confirmed (${formatActivityPointsLabel(confirmedPts, lang)})`,
        `تم تأكيد الدفع (${formatActivityPointsLabel(confirmedPts, lang)})`
      ),
      tr(
        `Commande ${order.refNumber} validée.`,
        `Order ${order.refNumber} confirmed.`,
        `تم اعتماد الطلب ${order.refNumber}.`
      )
    );
  };

  const handleUpsertShuttleSchedule = async (shuttle: ShuttleService) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      showToast(
        tr('Connexion Google requise', 'Google Sign-In Required', 'تسجيل الدخول عبر Google مطلوب'),
        tr(
          'Connectez votre compte partenaire Google pour publier une navette.',
          'Sign in with Google to publish a shuttle schedule.',
          'سجل الدخول عبر Google لنشر جدول الحافلة.'
        )
      );
      return;
    }

    const stamped: ShuttleService = {
      ...shuttle,
      partnerOwnerId: shuttle.partnerOwnerId || firebaseUser.uid,
      partnerName: shuttle.partnerName || myProProfile?.displayName || user.name || shuttle.driverName,
    };

    await upsertShuttleScheduleInFirestore(firebaseUser.uid, stamped);
    setShuttles((prev) => [stamped, ...prev.filter((s) => s.id !== stamped.id)]);

    const idToken = await getCurrentIdToken();
    if (idToken) {
      void fetch('/api/shuttles/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          id: stamped.id,
          title: `Navette ${stamped.type} -> ${stamped.destination}`,
          ownerName: stamped.partnerName || stamped.driverName,
          partnerOwnerId: stamped.partnerOwnerId,
          price: stamped.price,
          totalSeats: stamped.totalSeats,
          pickupStopsDetail: stamped.pickupStopsDetail || [],
        }),
      }).catch(() => {});
    }

    showToast(
      tr('Ligne Navette Publiée', 'Shuttle Line Published', 'تم نشر خط الحافلة'),
      tr(
        `${stamped.departurePoint} → ${stamped.destination} synchronisée sur la carte et les réservations.`,
        `${stamped.departurePoint} → ${stamped.destination} synced to map & bookings.`,
        `${stamped.departurePoint} → ${stamped.destination} متزامنة مع الخريطة والحجوزات.`
      )
    );
  };

  const handleDeleteShuttleSchedule = async (shuttleId: string) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) return;
    if (activeDriverTrackingShuttleId === shuttleId) {
      if (driverGpsWatchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.clearWatch(driverGpsWatchIdRef.current);
        driverGpsWatchIdRef.current = null;
      }
      setActiveDriverTrackingShuttleId(null);
      await stopShuttleLiveLocationInFirestore(shuttleId).catch(() => {});
    }
    await deleteShuttleScheduleInFirestore(shuttleId);
    setShuttles((prev) => prev.filter((s) => s.id !== shuttleId));
    showToast(
      tr('Départ Supprimé', 'Departure Removed', 'تم حذف الرحلة'),
      tr('Horaire retiré du catalogue des navettes.', 'Schedule removed from shuttle directory.', 'تمت إزالة الموعد.')
    );
  };

  const handleToggleShuttleGpsTracking = async (shuttle: ShuttleService, enable: boolean) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) return;

    if (driverGpsWatchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(driverGpsWatchIdRef.current);
      driverGpsWatchIdRef.current = null;
    }

    if (!enable) {
      setActiveDriverTrackingShuttleId(null);
      await stopShuttleLiveLocationInFirestore(shuttle.id).catch(() => {});
      await upsertShuttleScheduleInFirestore(firebaseUser.uid, {
        ...shuttle,
        gpsTrackingEnabled: false,
      }).catch(() => {});
      setShuttles((prev) =>
        prev.map((s) => (s.id === shuttle.id ? { ...s, gpsTrackingEnabled: false } : s))
      );
      showToast(
        tr('Suivi GPS Chauffeur Arrêté', 'Driver GPS Stopped', 'تم إيقاف تتبع GPS'),
        tr(
          `Position temps réel masquée pour ${shuttle.departurePoint} → ${shuttle.destination}.`,
          `Live position hidden for ${shuttle.departurePoint} → ${shuttle.destination}.`,
          `تم إخفاء الموقع المباشر.`
        )
      );
      return;
    }

    const fallbackCoords =
      shuttle.departureCoords ||
      shuttle.routeCoords?.[0] ||
      resolveParkCoords(shuttle.departureHub || shuttle.departurePoint);
    const routeLabel = `${shuttle.departurePoint} → ${shuttle.destination}`;
    const publishPosition = (coords: [number, number], speedKmh?: number, headingDeg?: number) => {
      void upsertShuttleLiveLocationInFirestore(firebaseUser.uid, {
        shuttleId: shuttle.id,
        driverName: shuttle.driverName,
        routeLabel,
        lat: coords[0],
        lng: coords[1],
        speedKmh,
        headingDeg,
        status: 'EN_ROUTE',
        updatedAtLabel: new Date().toLocaleTimeString(locale, {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
    };

    setActiveDriverTrackingShuttleId(shuttle.id);
    publishPosition(fallbackCoords);
    await upsertShuttleScheduleInFirestore(firebaseUser.uid, {
      ...shuttle,
      gpsTrackingEnabled: true,
    }).catch(() => {});
    setShuttles((prev) =>
      prev.map((s) => (s.id === shuttle.id ? { ...s, gpsTrackingEnabled: true } : s))
    );

    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      driverGpsWatchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          const speedKmh =
            typeof pos.coords.speed === 'number' && Number.isFinite(pos.coords.speed)
              ? Math.max(0, Math.round(pos.coords.speed * 3.6))
              : undefined;
          const headingDeg =
            typeof pos.coords.heading === 'number' && Number.isFinite(pos.coords.heading)
              ? Math.max(0, Math.min(360, Math.round(pos.coords.heading)))
              : undefined;
          publishPosition([pos.coords.latitude, pos.coords.longitude], speedKmh, headingDeg);
        },
        () => {
          // Keep initial departure coordinate active if browser GPS permission is blocked
        },
        { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
      );
    }

    showToast(
      tr('Suivi GPS Chauffeur Actif (H-30)', 'Driver GPS Active (T-30m)', 'تتبع السائق المباشر نشط'),
      tr(
        `Les passagers suivent désormais la navette vers ${shuttle.destination} en direct sur la carte.`,
        `Passengers can now track the shuttle to ${shuttle.destination} live on the map.`,
        `يمكن للركاب الآن تتبع الحافلة مباشرة على الخريطة.`
      )
    );
  };

  const handleUpdateOrderFulfillment = async (order: MarketplaceOrder, nextStatus: FulfillmentStatus) => {
    const updated: MarketplaceOrder = { ...order, fulfillmentStatus: nextStatus };
    setMarketplaceOrders((prev) => prev.map((o) => (o.id === order.id ? updated : o)));
    if (firebaseUser && firebaseUser.emailVerified && authReady) {
      await updateMarketplaceOrderStatusInFirestore(firebaseUser.uid, order.id, {
        paymentStatus: order.paymentStatus,
        fulfillmentStatus: nextStatus,
      });
    }
    showToast(
      tr('Statut Logistique Mis à Jour', 'Fulfillment Status Updated', 'تم تحديث حالة التجهيز'),
      `${order.refNumber} → ${nextStatus}`
    );
  };

  const handleRefundOrder = async (order: MarketplaceOrder, reason: string) => {
    const idToken = await getCurrentIdToken();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (idToken) headers.Authorization = `Bearer ${idToken}`;

    const res = await fetch('/api/payments/refund', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        orderId: order.id,
        reason,
        orderControlToken: getGuestOrderControlToken(order.id),
        items: order.items.map((item) => ({
          refId: item.refId,
          kind: item.kind,
          quantity: item.quantity,
          rentalDays: item.rentalDays,
          fulfillmentMode: item.fulfillmentMode,
          meta: item.meta,
        })),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(
        tr('Remboursement', 'Refund', 'استرداد المبلغ'),
        data.error ||
          tr(
            'Impossible de traiter le remboursement.',
            'Unable to process refund.',
            'تعذر معالجة الاسترداد.'
          )
      );
      return;
    }
    const updated: MarketplaceOrder = {
      ...order,
      paymentStatus: 'REFUNDED',
      fulfillmentStatus: 'REFUNDED',
      refundReason: reason,
      refundedAtLabel: data.refundedAtLabel,
    };
    setMarketplaceOrders((prev) => prev.map((o) => (o.id === order.id ? updated : o)));
    if (firebaseUser && firebaseUser.emailVerified && authReady) {
      await updateMarketplaceOrderStatusInFirestore(firebaseUser.uid, order.id, {
        paymentStatus: 'REFUNDED',
        fulfillmentStatus: 'REFUNDED',
        refundReason: reason,
        refundedAtLabel: data.refundedAtLabel,
      });
    }
    void refreshLiveStock();
    showToast(
      tr('Remboursement Effectué', 'Refund Completed', 'تم رد المبلغ'),
      tr(
        `${(data.refundedAmount ?? order.grandTotalCharged).toLocaleString(locale)} F recrédités.`,
        `${(data.refundedAmount ?? order.grandTotalCharged).toLocaleString(locale)} F refunded.`,
        `تمت إعادة ${(data.refundedAmount ?? order.grandTotalCharged).toLocaleString(locale)} F.`
      )
    );
  };

  const refreshLiveStock = async () => {
    try {
      const res = await fetch('/api/marketplace/stock');
      if (!res.ok) return;
      const data = await res.json();
      if (data?.stock && typeof data.stock === 'object') {
        setLiveStockMap(data.stock);
      }
    } catch {
      // Ignore network errors while offline
    }
  };

  const refreshVendorOrders = async () => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      setVendorOrders([]);
      return;
    }
    try {
      const idToken = await getCurrentIdToken();
      if (!idToken) return;
      const res = await fetch('/api/vendor/orders', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data?.orders)) {
        setVendorOrders(data.orders);
      }
    } catch {
      // Ignore network errors while offline
    }
  };

  const handleUpdateVendorOrderStatus = async (orderId: string, nextStatus: FulfillmentStatus) => {
    const idToken = await getCurrentIdToken();
    if (!idToken) {
      showToast(
        tr('Session requise', 'Session Required', 'الجلسة مطلوبة'),
        tr(
          'Reconnectez Google pour mettre à jour ce statut.',
          'Sign in again with Google to update this status.',
          'أعد تسجيل الدخول عبر Google لتحديث هذه الحالة.'
        )
      );
      return;
    }
    const res = await fetch(`/api/vendor/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ fulfillmentStatus: nextStatus }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(
        tr('Mise à jour commande', 'Order Update', 'تحديث الطلب'),
        data.error || tr('Action non autorisée.', 'Action not authorized.', 'إجراء غير مصرح به.')
      );
      return;
    }
    setVendorOrders((prev) =>
      prev.map((vo) => (vo.orderId === orderId ? { ...vo, fulfillmentStatus: nextStatus } : vo))
    );
    setMarketplaceOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, fulfillmentStatus: nextStatus } : o))
    );
    showToast(
      tr('Statut Commande Mis à Jour', 'Order Status Updated', 'تم تحديث حالة الطلب'),
      `${tr('Statut', 'Status', 'الحالة')} → ${nextStatus}`
    );
  };

  useEffect(() => {
    void refreshLiveStock();
  }, []);

  useEffect(() => {
    if (
      firebaseUser?.emailVerified &&
      authReady &&
      (workspaceMode === 'professional' || workspaceMode === 'store' || isVendorPortalOpen)
    ) {
      void refreshVendorOrders();
    } else if (!firebaseUser) {
      setVendorOrders([]);
    }
  }, [firebaseUser, authReady, workspaceMode, isVendorPortalOpen, vendorListings.length]);

  useEffect(() => {
    if (!isOnline || !firebaseUser || !firebaseUser.emailVerified || !authReady) return;
    const queue = getOfflineQueue();
    if (queue.length === 0) return;

    let cancelled = false;
    (async () => {
      let syncedCount = 0;
      for (const item of queue) {
        if (cancelled) break;
        try {
          if (item.kind === 'INCIDENT') {
            await saveIncidentToFirestore(firebaseUser.uid, {
              ...item.payload,
              id: `inc-sync-${item.createdAtMs}`,
              reportedAt: tr('Synchronisé (hors-ligne)', 'Synced (offline)', 'تمت المزامنة (دون اتصال)'),
            });
            removeOfflineQueueItem(item.id);
            syncedCount += 1;
          } else if (item.kind === 'ECOLOG') {
            await saveEcoLogToFirestore(firebaseUser.uid, {
              ...item.payload,
              id: `ecolog-sync-${item.createdAtMs}`,
            });
            awardActivityPoints(ACTIVITY_POINT_REWARDS.ECO_LOG);
            removeOfflineQueueItem(item.id);
            syncedCount += 1;
          } else if (item.kind === 'MAP_FIELD_MARKER') {
            const markerId = `fmk-sync-${item.createdAtMs}`;
            let photoUrl: string | undefined;
            let storagePath: string | undefined;
            if (item.payload.photoDataUrl) {
              const restoredBlob = dataUrlToBlob(item.payload.photoDataUrl);
              if (restoredBlob) {
                const uploaded = await uploadMapFieldMarkerPhoto(
                  firebaseUser.uid,
                  markerId,
                  restoredBlob
                );
                photoUrl = uploaded.downloadUrl;
                storagePath = uploaded.storagePath;
              }
            }
            await saveMapFieldMarkerToFirestore(firebaseUser.uid, {
              id: markerId,
              authorName: user.name || firebaseUser.displayName || 'Explorateur MANGOREMA',
              authorAvatar: user.avatar || firebaseUser.photoURL || undefined,
              kind: item.payload.markerKind,
              parkId: item.payload.parkId,
              parkName: item.payload.parkName,
              title: item.payload.title,
              subLabel: item.payload.subLabel,
              description: item.payload.description,
              coords: item.payload.coords,
              photoUrl,
              storagePath,
              createdAtLabel: tr('Synchronisé (hors-ligne)', 'Synced (offline)', 'تمت المزامنة (دون اتصال)'),
            });
            awardActivityPoints(getMapMarkerPoints(Boolean(photoUrl)));
            removeOfflineQueueItem(item.id);
            syncedCount += 1;
          } else if (item.kind === 'COMMUNITY_TRAIL') {
            const trailId = `trail-sync-${item.createdAtMs}`;
            const distanceKm = calculateTrailDistanceKm(item.payload.coords);
            await saveCommunityTrailToFirestore(firebaseUser.uid, {
              id: trailId,
              authorName: user.name || firebaseUser.displayName || 'Explorateur MANGOREMA',
              authorAvatar: user.avatar || firebaseUser.photoURL || undefined,
              parkId: item.payload.parkId,
              parkName: item.payload.parkName,
              name: item.payload.name,
              difficulty: item.payload.difficulty,
              distanceKm,
              description: item.payload.description,
              coords: item.payload.coords,
              color: item.payload.color,
              createdAtLabel: tr('Synchronisé (hors-ligne)', 'Synced (offline)', 'تمت المزامنة (دون اتصال)'),
            });
            awardActivityPoints(getTrailActivityPoints(distanceKm));
            removeOfflineQueueItem(item.id);
            syncedCount += 1;
          } else if (item.kind === 'QR_BOARDING_CHECKIN') {
            await saveBoardingCheckinToFirestore(firebaseUser.uid, {
              refNumber: item.payload.refNumber,
              shuttleId: item.payload.shuttleId,
              eventTitle: item.payload.eventTitle,
              passengerLabel: item.payload.passengerLabel,
              validatedByName: userRef.current.name || firebaseUser.displayName || 'Guide / Transporteur',
              method: 'OFFLINE_SYNC',
              validatedAtLabel: item.payload.validatedAtLabel,
            });
            removeOfflineQueueItem(item.id);
            syncedCount += 1;
          }
        } catch {
          // Retry on next reconnect
        }
      }
      if (!cancelled) {
        setOfflineQueueCount(getOfflineQueue().length);
        if (syncedCount > 0) {
          showToast(
            tr('Synchronisation Terrain Réussie', 'Field Sync Complete', 'نجحت المزامنة الميدانية'),
            tr(
              `${syncedCount} donnée(s) hors-ligne transmise(s) au cloud.`,
              `${syncedCount} offline item(s) synced to the cloud.`,
              `تم إرسال ${syncedCount} عناصر محفوظة دون اتصال إلى السحابة.`
            )
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isOnline, firebaseUser, authReady]);

  const handleChangeWorkspaceMode = (nextMode: AppWorkspaceMode) => {
    setWorkspaceMode(nextMode);
    try {
      localStorage.setItem('mangorema_workspace_mode_v1', nextMode);
    } catch {
      // Ignore storage quota errors
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const effectiveBookings = useMemo(() => {
    if (boardingCheckins.length === 0) return bookings;
    return bookings.map((bk) =>
      bk.status !== 'USED' && isRefCheckedIn(bk.refNumber, boardingCheckins)
        ? { ...bk, status: 'USED' as const }
        : bk
    );
  }, [bookings, boardingCheckins]);

  const effectiveMarketplaceOrders = useMemo(() => {
    if (boardingCheckins.length === 0) return marketplaceOrders;
    return marketplaceOrders.map((ord) =>
      ord.fulfillmentStatus !== 'COMPLETED' &&
      ord.paymentStatus !== 'REFUNDED' &&
      isRefCheckedIn(ord.refNumber, boardingCheckins)
        ? { ...ord, fulfillmentStatus: 'COMPLETED' as const }
        : ord
    );
  }, [marketplaceOrders, boardingCheckins]);

  const handleValidateBoardingQr = async (payload: {
    qrOrRef: string;
    shuttleId?: string;
    method?: BoardingCheckinMethod;
    eventTitle?: string;
    passengerLabel?: string;
  }): Promise<{ ok: boolean; offline?: boolean; refNumber?: string; message: string }> => {
    const cleanRef = extractRefFromQrInput(payload.qrOrRef);
    if (!cleanRef || cleanRef.length < 3) {
      return {
        ok: false,
        message: tr(
          'Référence QR Pass invalide ou trop courte.',
          'Invalid or too-short QR Pass reference.',
          'مرجع بطاقة QR غير صالح أو قصير جداً.'
        ),
      };
    }

    const matchedBooking = bookings.find(
      (b) => normalizeCheckinDocId(b.refNumber) === normalizeCheckinDocId(cleanRef)
    );
    const matchedVendorOrder = vendorOrders.find(
      (vo) => normalizeCheckinDocId(vo.refNumber) === normalizeCheckinDocId(cleanRef)
    );
    const matchedOrder = marketplaceOrders.find(
      (o) => normalizeCheckinDocId(o.refNumber) === normalizeCheckinDocId(cleanRef)
    );

    const eventTitle =
      payload.eventTitle ||
      matchedBooking?.eventTitle ||
      matchedVendorOrder?.items.map((it) => `${it.quantity}x ${it.title}`).join(' · ') ||
      matchedOrder?.items.map((it) => `${it.quantity}x ${it.title}`).join(' · ') ||
      `Pass ${cleanRef}`;
    const passengerLabel =
      payload.passengerLabel ||
      matchedVendorOrder?.buyerDisplayLabel ||
      matchedOrder?.payerLabel ||
      matchedBooking?.payerPhone ||
      'Voyageur MANGOREMA';
    const validatedAtLabel = new Date().toLocaleTimeString(locale, {
      hour: '2-digit',
      minute: '2-digit',
    });
    const resolvedShuttleId =
      payload.shuttleId ||
      matchedVendorOrder?.items.find((it) => it.kind === 'shuttle')?.refId ||
      matchedBooking?.eventId;

    if (!isOnline || !firebaseUser || !firebaseUser.emailVerified || !authReady) {
      enqueueOfflineAction({
        kind: 'QR_BOARDING_CHECKIN',
        payload: {
          refNumber: cleanRef,
          shuttleId: resolvedShuttleId,
          eventTitle,
          passengerLabel,
          validatedAtLabel,
        },
      });
      setOfflineQueueCount(getOfflineQueue().length);
      const localRecord: BoardingCheckinRecord = {
        id: normalizeCheckinDocId(cleanRef),
        refNumber: cleanRef,
        shuttleId: resolvedShuttleId,
        eventTitle,
        passengerLabel,
        validatedByUid: firebaseUser?.uid || 'offline-pro',
        validatedByName: user.name || 'Guide / Transporteur',
        method: 'OFFLINE_SYNC',
        validatedAtLabel,
        createdAtMs: Date.now(),
      };
      setBoardingCheckins((prev) => [
        localRecord,
        ...prev.filter((c) => c.id !== localRecord.id),
      ]);
      const msg = tr(
        `Embarquement enregistré hors-ligne (${cleanRef}) — billet passé à « Utilisé », sync auto au retour réseau.`,
        `Offline boarding saved (${cleanRef}) — ticket marked "Used", auto-sync when online.`,
        `تم تسجيل الصعود دون اتصال (${cleanRef}) — ستتم المزامنة تلقائياً عند توفر الشبكة.`
      );
      showToast(tr('QR Pass Validé (Hors-ligne)', 'QR Pass Checked (Offline)', 'تم التحقق (دون اتصال)'), msg);
      return { ok: true, offline: true, refNumber: cleanRef, message: msg };
    }

    const saved = await saveBoardingCheckinToFirestore(firebaseUser.uid, {
      refNumber: cleanRef,
      targetOwnerId: matchedOrder?.userId,
      shuttleId: resolvedShuttleId,
      eventTitle,
      passengerLabel,
      validatedByName: user.name || firebaseUser.displayName || 'Guide / Transporteur',
      method: payload.method || 'MANUAL_REF',
      validatedAtLabel,
    });

    if (matchedBooking && matchedBooking.status !== 'USED') {
      void markBookingUsedInFirestore(firebaseUser.uid, matchedBooking.id).catch(() => undefined);
      setBookings((prev) =>
        prev.map((b) => (b.id === matchedBooking.id ? { ...b, status: 'USED' } : b))
      );
    }

    if (matchedVendorOrder && matchedVendorOrder.fulfillmentStatus !== 'COMPLETED') {
      void handleUpdateVendorOrderStatus(matchedVendorOrder.orderId, 'COMPLETED').catch(() => undefined);
    }

    setBoardingCheckins((prev) => [saved, ...prev.filter((c) => c.id !== saved.id)]);
    const msg = tr(
      `Présence validée pour ${passengerLabel} (${cleanRef}) — billet marqué « Utilisé ».`,
      `Boarding confirmed for ${passengerLabel} (${cleanRef}) — ticket marked "Used".`,
      `تم تأكيد حضور ${passengerLabel} (${cleanRef}) — التذكرة أصبحت «مستخدمة».`
    );
    showToast(tr('QR Pass Validé', 'QR Pass Verified', 'تم التحقق من QR Pass'), msg);
    return { ok: true, offline: false, refNumber: cleanRef, message: msg };
  };

  const applyIdentificationDraft = async (
    draft: IdentificationStarterDraft,
    signedInUser: User | null,
    loadedBaseProfile?: UserProfile
  ) => {
    const meta = getAccountTypeMeta(draft.accountType);
    const defaultRoleSet = new Set([
      'Explorateur Rang 3 · Gabon',
      'Explorateur Particulier',
      'Commerce & Équipementier Outdoor',
      'Guide & Professionnel Certifié',
      'Écotouriste Gabon',
    ]);

    selectedAccountTypeRef.current = draft.accountType;
    try {
      localStorage.setItem('mangorema_account_type_v1', draft.accountType);
      sessionStorage.removeItem('mangorema_pending_id_draft_v1');
    } catch {
      // Ignore storage errors
    }

    const base = loadedBaseProfile || user;
    const nextRole =
      base.role && !defaultRoleSet.has(base.role) && draft.accountType === base.accountType
        ? base.role
        : meta.defaultRoleFr;

    const updatedProfile: UserProfile = {
      ...base,
      accountType: draft.accountType,
      name: draft.displayName || base.name,
      role: nextRole,
      homeCity: draft.homeCity || base.homeCity || 'Libreville, Gabon',
      favoritePark: draft.favoritePark || base.favoritePark,
    };

    setUser(updatedProfile);

    if (signedInUser && signedInUser.emailVerified) {
      try {
        await updateUserProfileFields(signedInUser.uid, updatedProfile);
      } catch {
        await updateUserAccountType(signedInUser.uid, draft.accountType, nextRole).catch(
          () => undefined
        );
      }

      const existingStore = storeProfiles.find((s) => s.ownerUserId === signedInUser.uid);
      const existingPro = proProfiles.find((p) => p.ownerUserId === signedInUser.uid);

      const createdAtLabel = new Date().toLocaleDateString(locale, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });

      if (draft.accountType === 'COMMERCE' && !existingStore && draft.storeType) {
        await saveStoreProfileToFirestore(signedInUser.uid, {
          id: `store-${signedInUser.uid}`,
          storeName: draft.displayName || updatedProfile.name,
          storeType: draft.storeType,
          cityZone: draft.homeCity || 'Libreville, Gabon',
          pickupAddress: draft.homeCity || 'Libreville, Gabon',
          openingHours: 'Lun - Sam · 08h00 - 18h30',
          deliveryAvailable: true,
          deliveryFee: 3500,
          description: 'Boutique et équipementier outdoor partenaire sur MANGOREMA.',
          status: 'ACTIVE',
          createdAtLabel,
        }).catch(() => undefined);
      }

      if (draft.accountType === 'PROFESSION_GUIDE' && !existingPro && draft.proSpecialty) {
        const spMeta =
          PRO_SPECIALTIES.find((sp) => sp.id === draft.proSpecialty) || PRO_SPECIALTIES[0];
        await saveProProfileToFirestore(signedInUser.uid, {
          id: `pro-${signedInUser.uid}`,
          displayName: draft.displayName || updatedProfile.name,
          specialty: draft.proSpecialty,
          title: spMeta.defaultTitle,
          anpnLicense: draft.anpnLicense,
          certifications: draft.anpnLicense ? [`Agrément ${draft.anpnLicense}`] : ['Écotourisme Gabon'],
          parks: updatedProfile.favoritePark
            ? [updatedProfile.favoritePark]
            : ['Parc National de la Mondah'],
          languages: ['Français'],
          expertiseTags: spMeta.defaultTags,
          dayRate: 35000,
          availability: 'DISPONIBLE',
          bio: 'Guide et professionnel certifié de l’écotourisme au Gabon.',
          status: 'ACTIVE',
          createdAtLabel,
        }).catch(() => undefined);
      }
    } else {
      const createdAtLabel = new Date().toLocaleDateString(locale, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      if (draft.accountType === 'COMMERCE' && draft.storeType && !myStoreProfile) {
        await handleSaveStoreProfile({
          id: 'store-local-preview',
          storeName: draft.displayName || updatedProfile.name,
          storeType: draft.storeType,
          cityZone: draft.homeCity || 'Libreville, Gabon',
          pickupAddress: draft.homeCity || 'Libreville, Gabon',
          openingHours: 'Lun - Sam · 08h00 - 18h30',
          deliveryAvailable: true,
          deliveryFee: 3500,
          description: 'Boutique outdoor partenaire (mode aperçu).',
          status: 'ACTIVE',
          createdAtLabel,
        });
      }
      if (draft.accountType === 'PROFESSION_GUIDE' && draft.proSpecialty && !myProProfile) {
        const spMeta =
          PRO_SPECIALTIES.find((sp) => sp.id === draft.proSpecialty) || PRO_SPECIALTIES[0];
        await handleSaveProProfile({
          id: 'pro-local-preview',
          displayName: draft.displayName || updatedProfile.name,
          specialty: draft.proSpecialty,
          title: spMeta.defaultTitle,
          anpnLicense: draft.anpnLicense,
          certifications: draft.anpnLicense ? [`Agrément ${draft.anpnLicense}`] : ['Écotourisme Gabon'],
          parks: ['Parc National de la Mondah'],
          languages: ['Français'],
          expertiseTags: spMeta.defaultTags,
          dayRate: 35000,
          availability: 'DISPONIBLE',
          bio: 'Professionnel & guide certifié (mode aperçu).',
          status: 'ACTIVE',
          createdAtLabel,
        });
      }
    }

    const targetMode = accountTypeToWorkspaceMode(draft.accountType);
    handleChangeWorkspaceMode(targetMode);
    if (targetMode === 'explorer') {
      setActiveTab('accueil');
    }
    setShowIdentificationGate(false);
    const shortTypeLabel = getAccountTypeShortLabel(draft.accountType, lang);
    const fullTypeLabel = getAccountTypeLabel(draft.accountType, lang);
    showToast(
      tr(`Espace ${shortTypeLabel}`, `${shortTypeLabel} Space`, `مساحة ${shortTypeLabel}`),
      tr(
        `Bienvenue dans votre espace ${fullTypeLabel}.`,
        `Welcome to your ${fullTypeLabel} workspace.`,
        `مرحبًا بك في مساحة ${fullTypeLabel}.`
      )
    );
  };

  const handleEnterIdentificationGoogle = async (draft: IdentificationStarterDraft) => {
    if (firebaseUser && firebaseUser.emailVerified && authReady) {
      await applyIdentificationDraft(draft, firebaseUser, user);
      return;
    }

    pendingIdentificationDraftRef.current = draft;
    selectedAccountTypeRef.current = draft.accountType;
    try {
      localStorage.setItem('mangorema_account_type_v1', draft.accountType);
      sessionStorage.setItem('mangorema_pending_id_draft_v1', JSON.stringify(draft));
    } catch {
      // Ignore storage errors
    }

    await handleSignInGoogle();
  };

  const handleEnterIdentificationPreview = (draft: IdentificationStarterDraft) => {
    void applyIdentificationDraft(draft, null, user);
  };

  const handleSwitchAccountType = async (nextType: AccountType) => {
    const meta = getAccountTypeMeta(nextType);
    selectedAccountTypeRef.current = nextType;
    try {
      localStorage.setItem('mangorema_account_type_v1', nextType);
    } catch {
      // Ignore storage errors
    }
    const nextRole = meta.defaultRoleFr;
    setUser((prev) => ({
      ...prev,
      accountType: nextType,
      role: nextRole,
    }));
    if (firebaseUser && firebaseUser.emailVerified && authReady) {
      await updateUserAccountType(firebaseUser.uid, nextType, nextRole).catch((err) =>
        console.error('Erreur mise à jour type de profil:', err)
      );
    }
    handleChangeWorkspaceMode(accountTypeToWorkspaceMode(nextType));
    const shortTypeLabel = getAccountTypeShortLabel(nextType, lang);
    const fullTypeLabel = getAccountTypeLabel(nextType, lang);
    showToast(
      tr(`Profil ${shortTypeLabel}`, `${shortTypeLabel} Profile`, `ملف ${shortTypeLabel}`),
      tr(
        `Espace ${fullTypeLabel} activé.`,
        `${fullTypeLabel} workspace activated.`,
        `تم تفعيل مساحة ${fullTypeLabel}.`
      )
    );
  };

  const handleSaveProProfile = async (
    profile: Omit<ProfessionalProfile, 'ownerUserId' | 'createdAtMs'>
  ) => {
    if (firebaseUser && firebaseUser.emailVerified && authReady) {
      await saveProProfileToFirestore(firebaseUser.uid, profile);
      showToast(
        tr('Profil Pro Publié', 'Pro Profile Published', 'تم نشر الملف المهني'),
        tr(
          `"${profile.displayName}" est visible dans Explorer.`,
          `"${profile.displayName}" is now visible in Explore.`,
          `أصبح "${profile.displayName}" مرئيًا في الاستكشاف.`
        )
      );
      return;
    }
    const localProfile: ProfessionalProfile = {
      ...profile,
      ownerUserId: 'local_preview',
      createdAtMs: Date.now(),
    };
    setProProfiles([localProfile]);
    try {
      localStorage.setItem('mangorema_preview_pro_profile_v1', JSON.stringify(localProfile));
    } catch {
      // Ignore storage errors
    }
    showToast(
      tr('Brouillon Pro Sauvegardé', 'Pro Draft Saved', 'تم حفظ المسودة المهنية'),
      tr(
        'Connectez Google pour synchroniser sur Firestore.',
        'Sign in with Google to sync with Firestore.',
        'سجّل الدخول عبر Google للمزامنة مع Firestore.'
      )
    );
  };

  const handleSaveStoreProfile = async (
    store: Omit<StoreProfile, 'ownerUserId' | 'createdAtMs'>
  ) => {
    if (firebaseUser && firebaseUser.emailVerified && authReady) {
      await saveStoreProfileToFirestore(firebaseUser.uid, store);
      showToast(
        tr('Vitrine Magasin Publiée', 'Storefront Published', 'تم نشر واجهة المتجر'),
        tr(
          `"${store.storeName}" est visible dans Équipement.`,
          `"${store.storeName}" is now visible in Gear.`,
          `أصبح "${store.storeName}" مرئيًا في المعدات.`
        )
      );
      return;
    }
    const localStore: StoreProfile = {
      ...store,
      ownerUserId: 'local_preview',
      createdAtMs: Date.now(),
    };
    setStoreProfiles([localStore]);
    try {
      localStorage.setItem('mangorema_preview_store_profile_v1', JSON.stringify(localStore));
    } catch {
      // Ignore storage errors
    }
    showToast(
      tr('Brouillon Magasin Sauvegardé', 'Store Draft Saved', 'تم حفظ مسودة المتجر'),
      tr(
        'Connectez Google pour synchroniser sur Firestore.',
        'Sign in with Google to sync with Firestore.',
        'سجّل الدخول عبر Google للمزامنة مع Firestore.'
      )
    );
  };

  const handleSaveBusinessSettings = async (
    settings: Omit<BusinessSettlementSettings, 'userId'>
  ) => {
    const key = settings.id;
    const updated: BusinessSettlementSettings = {
      ...settings,
      userId: firebaseUser?.uid || 'local_preview',
    };
    setBusinessSettings((prev) => ({ ...prev, [key]: updated }));
    if (firebaseUser && firebaseUser.emailVerified && authReady) {
      await saveBusinessSettingsToFirestore(firebaseUser.uid, settings);
    }
  };

  const handleCreateVendorListing = async (payload: {
    listingKind: VendorListingKind;
    ownerRole?: 'pro' | 'store';
    productCategory?: StoreProductCategory;
    rentalCategory?: RentalItem['category'];
    storeId?: string;
    storeName?: string;
    specialtyTag?: string;
    deliveryAvailable?: boolean;
    title: string;
    category: string;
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
    photoBlob?: Blob | null;
    onPhotoProgress?: (pct: number) => void;
  }) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr(
          'Veuillez vous connecter avec Google pour publier une offre.',
          'Please sign in with Google to publish a listing.',
          'يرجى تسجيل الدخول عبر Google لنشر عرض.'
        )
      );
    }
    const id = `vnd-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const createdAtLabel = new Date().toLocaleDateString(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    let uploadedImageUrl = payload.imageUrl;
    let uploadedStoragePath: string | undefined;
    if (payload.photoBlob) {
      const uploaded = await uploadVendorListingPhoto(
        firebaseUser.uid,
        id,
        payload.photoBlob,
        payload.onPhotoProgress
      );
      uploadedImageUrl = uploaded.downloadUrl;
      uploadedStoragePath = uploaded.storagePath;
    }

    const requiresModeration =
      payload.ownerRole === 'store' ||
      payload.listingKind === 'product' ||
      payload.listingKind === 'rental';

    const [fallbackLat, fallbackLng] = resolveParkCoords(payload.location);
    const newListing: VendorListing = {
      id,
      ownerUserId: firebaseUser.uid,
      ownerName: payload.storeName || firebaseUser.displayName || user.name,
      ownerRole: payload.ownerRole,
      listingKind: payload.listingKind,
      title: payload.title,
      category: payload.category,
      productCategory: payload.productCategory,
      rentalCategory: payload.rentalCategory,
      storeId: payload.storeId,
      storeName: payload.storeName,
      specialtyTag: payload.specialtyTag,
      deliveryAvailable: payload.deliveryAvailable,
      location: payload.location,
      locationEnabled:
        payload.listingKind === 'activity' ? payload.locationEnabled ?? true : payload.locationEnabled,
      lat:
        payload.listingKind === 'activity'
          ? typeof payload.lat === 'number'
            ? payload.lat
            : fallbackLat
          : payload.lat,
      lng:
        payload.listingKind === 'activity'
          ? typeof payload.lng === 'number'
            ? payload.lng
            : fallbackLng
          : payload.lng,
      price: payload.price,
      depositAmount: payload.depositAmount,
      stockOrCapacity: payload.stockOrCapacity,
      description: payload.description,
      specs: payload.specs,
      imageUrl: uploadedImageUrl,
      imageStoragePath: uploadedStoragePath,
      moderationStatus: requiresModeration ? 'PENDING_REVIEW' : undefined,
      status: requiresModeration ? 'PAUSED' : 'ACTIVE',
      createdAtLabel,
    };

    await saveVendorListingToFirestore(firebaseUser.uid, newListing);

    if (!requiresModeration) {
      const idToken = await getCurrentIdToken();
      const matchedStore = storeProfiles.find(
        (s) => s.id === newListing.storeId || s.ownerUserId === firebaseUser.uid
      );
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (idToken) headers.Authorization = `Bearer ${idToken}`;
      await fetch('/api/payments/register-listing', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ...newListing,
          storeDeliveryFee: matchedStore?.deliveryFee,
        }),
      }).catch(() => {});
    }
    void refreshLiveStock();
    showToast(
      requiresModeration
        ? tr('Soumis pour modération !', 'Submitted for review!', 'تم الإرسال للمراجعة!')
        : tr('Offre Publiée !', 'Listing Published!', 'تم نشر العرض!'),
      requiresModeration
        ? tr(
            `"${payload.title}" sera visible dans la boutique après validation par un modérateur.`,
            `"${payload.title}" will appear in the store once approved by a moderator.`,
            `سيظهر "${payload.title}" في المتجر بعد موافقة المشرف.`
          )
        : tr(
            `"${payload.title}" est maintenant disponible dans MANGOREMA.`,
            `"${payload.title}" is now available on MANGOREMA.`,
            `أصبح "${payload.title}" متاحًا الآن على MANGOREMA.`
          )
    );
  };

  const handleUpdateVendorListing = async (
    listing: VendorListing,
    options?: {
      photoBlob?: Blob | null;
      onPhotoProgress?: (pct: number) => void;
      stockOrStatusOnly?: boolean;
    }
  ) => {
    const isCommerce =
      listing.ownerRole === 'store' ||
      listing.listingKind === 'product' ||
      listing.listingKind === 'rental';

    if (options?.stockOrStatusOnly) {
      await updateVendorListingStockOrStatusInFirestore(listing.id, {
        stockOrCapacity: listing.stockOrCapacity,
        status: listing.status,
      });
      const canSyncCatalog =
        listing.status === 'ACTIVE' && (!isCommerce || listing.moderationStatus === 'APPROVED');
      if (canSyncCatalog) {
        const idToken = await getCurrentIdToken();
        const matchedStore = storeProfiles.find(
          (s) => s.id === listing.storeId || s.ownerUserId === listing.ownerUserId
        );
        if (idToken) {
          await fetch('/api/payments/register-listing', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({
              ...listing,
              storeDeliveryFee: matchedStore?.deliveryFee,
            }),
          }).catch(() => {});
        }
      }
      void refreshLiveStock();
      showToast(
        tr('Stock / Statut Mis à Jour', 'Stock / Status Updated', 'تم تحديث المخزون / الحالة'),
        tr(
          `"${listing.title}" actualisé.`,
          `"${listing.title}" updated.`,
          `تم تحديث "${listing.title}".`
        )
      );
      return;
    }

    let nextListing: VendorListing = { ...listing };
    if (options?.photoBlob && firebaseUser) {
      const uploaded = await uploadVendorListingPhoto(
        firebaseUser.uid,
        listing.id,
        options.photoBlob,
        options.onPhotoProgress
      );
      nextListing = {
        ...nextListing,
        imageUrl: uploaded.downloadUrl,
        imageStoragePath: uploaded.storagePath,
      };
    }

    await updateVendorListingInFirestore(nextListing, { resubmitForModeration: isCommerce });

    if (!isCommerce && nextListing.status === 'ACTIVE') {
      const idToken = await getCurrentIdToken();
      const matchedStore = storeProfiles.find(
        (s) => s.id === nextListing.storeId || s.ownerUserId === nextListing.ownerUserId
      );
      if (idToken) {
        await fetch('/api/payments/register-listing', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            ...nextListing,
            storeDeliveryFee: matchedStore?.deliveryFee,
          }),
        }).catch(() => {});
      }
    }
    void refreshLiveStock();
    showToast(
      isCommerce
        ? tr('Modifié · En attente de validation', 'Updated · Pending review', 'تم التعديل · بانتظار المراجعة')
        : tr('Offre Mise à Jour', 'Listing Updated', 'تم تحديث العرض'),
      isCommerce
        ? tr(
            `Les modifications de "${listing.title}" ont été soumises aux modérateurs.`,
            `Updates to "${listing.title}" have been submitted to moderators.`,
            `تم إرسال تعديلات "${listing.title}" إلى المشرفين.`
          )
        : tr(
            `"${listing.title}" actualisée.`,
            `"${listing.title}" updated.`,
            `تم تحديث "${listing.title}".`
          )
    );
  };

  const handleModerateVendorListing = async (
    listingId: string,
    decision: 'APPROVED' | 'REJECTED',
    reason?: string
  ) => {
    if (!firebaseUser || firebaseUser.email !== 'stephaneakagah@gmail.com') {
      throw new Error(
        tr(
          'Action réservée aux modérateurs MANGOREMA.',
          'Action restricted to MANGOREMA moderators.',
          'إجراء مخصص لمشرفي MANGOREMA فقط.'
        )
      );
    }
    await moderateVendorListingInFirestore({
      listingId,
      decision,
      moderatorEmail: firebaseUser.email,
      reason,
    });
    const target = vendorListings.find((l) => l.id === listingId);
    if (decision === 'APPROVED' && target) {
      const idToken = await getCurrentIdToken();
      const matchedStore = storeProfiles.find(
        (s) => s.id === target.storeId || s.ownerUserId === target.ownerUserId
      );
      if (idToken) {
        await fetch('/api/payments/register-listing', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            ...target,
            status: 'ACTIVE',
            moderationStatus: 'APPROVED',
            storeDeliveryFee: matchedStore?.deliveryFee,
          }),
        }).catch(() => {});
      }
      void refreshLiveStock();
    }
    showToast(
      decision === 'APPROVED'
        ? tr('Article validé & publié', 'Item Approved & Live', 'تمت الموافقة ونشر المنتج')
        : tr('Article refusé', 'Item Rejected', 'تم رفض المنتج'),
      decision === 'APPROVED'
        ? tr(
            `"${target?.title || 'L’article'}" est maintenant visible en boutique.`,
            `"${target?.title || 'The item'}" is now live in the store.`,
            `أصبح "${target?.title || 'المنتج'}" مرئيًا الآن في المتجر.`
          )
        : tr(
            `Le commerce pourra corriger et resoumettre "${target?.title || 'l’article'}".`,
            `The store can edit and resubmit "${target?.title || 'the item'}".`,
            `يمكن للمتجر تعديل وإعادة إرسال "${target?.title || 'المنتج'}".`
          )
    );
  };

  const handleDeleteVendorListing = async (listingId: string, imageStoragePath?: string) => {
    await deleteVendorListingFromFirestore(listingId, imageStoragePath);
    showToast(
      tr('Offre Supprimée', 'Listing Deleted', 'تم حذف العرض'),
      tr(
        'L’annonce a été retirée du catalogue.',
        'The listing has been removed from the catalog.',
        'تمت إزالة الإعلان من الكتالوج.'
      )
    );
  };

  const myProProfile = useMemo(() => {
    const uid = firebaseUser?.uid;
    return (
      proProfiles.find((p) => (uid ? p.ownerUserId === uid : p.ownerUserId === 'local_preview')) ||
      null
    );
  }, [proProfiles, firebaseUser]);

  const myStoreProfile = useMemo(() => {
    const uid = firebaseUser?.uid;
    return (
      storeProfiles.find((s) => (uid ? s.ownerUserId === uid : s.ownerUserId === 'local_preview')) ||
      null
    );
  }, [storeProfiles, firebaseUser]);

  const myListings = useMemo(() => {
    const uid = firebaseUser?.uid;
    if (!uid) return [];
    const isAdminAccount = firebaseUser?.email === 'stephaneakagah@gmail.com';
    return vendorListings.filter((l) => isAdminAccount || l.ownerUserId === uid);
  }, [vendorListings, firebaseUser]);

  const pendingStoreModerationCount = useMemo(
    () =>
      vendorListings.filter(
        (l) =>
          (l.ownerRole === 'store' || l.listingKind === 'product' || l.listingKind === 'rental') &&
          (!l.moderationStatus || l.moderationStatus === 'PENDING_REVIEW')
      ).length,
    [vendorListings]
  );

  const dynamicExperts: ExpertGuide[] = useMemo(() => {
    const published = proProfiles
      .filter((p) => p.status === 'ACTIVE')
      .map(proProfileToExpertGuide);
    return [...published, ...experts].map((exp) => {
      const summary = computeProRatingSummary(exp, proReviews);
      return {
        ...exp,
        rating: summary.reviewsCount > 0 ? summary.averageRating : exp.rating,
        reviewsCount: summary.reviewsCount,
      };
    });
  }, [proProfiles, experts, proReviews]);

  const activePartnerStores: StoreProfile[] = useMemo(() => {
    const activeDynamic = storeProfiles.filter((s) => s.status === 'ACTIVE');
    const seenIds = new Set(activeDynamic.map((s) => s.id));
    const seenNames = new Set(activeDynamic.map((s) => s.storeName.trim().toLowerCase()));
    const mergedSeeded = SEEDED_PARTNER_STORES.filter(
      (seed) => !seenIds.has(seed.id) && !seenNames.has(seed.storeName.trim().toLowerCase())
    );
    return [...activeDynamic, ...mergedSeeded];
  }, [storeProfiles]);

  const handleToggleActivityLocations = () => {
    const next = !showActivityLocations;
    setShowActivityLocations(next);
    saveStoredActivityLocationsEnabled(next);
    showToast(
      next
        ? tr('Localisations activées', 'Locations Enabled', 'تم تفعيل المواقع')
        : tr('Localisations masquées', 'Locations Hidden', 'تم إخفاء المواقع'),
      next
        ? tr(
            'Les repères GPS et distances des activités sont désormais affichés.',
            'Activity GPS pins and distances are now displayed.',
            'يتم الآن عرض نقاط GPS والمسافات للأنشطة.'
          )
        : tr(
            'Les repères GPS des activités sont temporairement masqués.',
            'Activity GPS pins are temporarily hidden.',
            'تم إخفاء نقاط GPS للأنشطة مؤقتًا.'
          )
    );
  };

  const handleActivateUserLocation = () => {
    if (!navigator.geolocation) {
      showToast(
        tr('GPS Indisponible', 'GPS Unavailable', 'نظام GPS غير متاح'),
        tr(
          'La géolocalisation n’est pas supportée sur cet appareil.',
          'Geolocation is not supported on this device.',
          'تحديد الموقع غير مدعوم على هذا الجهاز.'
        )
      );
      return;
    }
    setIsLocatingUser(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocatingUser(false);
        const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setUserGpsCoords(coords);
        saveStoredUserGpsCoords(coords);
        if (!showActivityLocations) {
          setShowActivityLocations(true);
          saveStoredActivityLocationsEnabled(true);
        }
        showToast(
          tr('Position GPS Activée', 'GPS Location Active', 'تم تفعيل موقع GPS'),
          tr(
            `Distances calculées en direct (${coords[0].toFixed(3)}, ${coords[1].toFixed(3)}).`,
            `Live distances computed (${coords[0].toFixed(3)}, ${coords[1].toFixed(3)}).`,
            `يتم حساب المسافات مباشرة (${coords[0].toFixed(3)}, ${coords[1].toFixed(3)}).`
          )
        );
      },
      () => {
        setIsLocatingUser(false);
        showToast(
          tr('Accès GPS refusé', 'GPS Access Denied', 'تم رفض الوصول إلى GPS'),
          tr(
            'Autorisez la géolocalisation dans votre navigateur pour calculer les distances.',
            'Allow location access in your browser to compute distances.',
            'اسمح بالوصول إلى الموقع في متصفحك لحساب المسافات.'
          )
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const friendDirectoryOptions = useMemo(() => {
    const selfUid = firebaseUser?.uid;
    const map = new Map<
      string,
      { uid: string; displayName: string; avatarUrl?: string; roleLabel?: string; isFriend: boolean }
    >();
    const followedSet = new Set(followedFriendUids);

    for (const p of publicProfiles) {
      if (!p.uid || p.uid === selfUid) continue;
      map.set(p.uid, {
        uid: p.uid,
        displayName: p.displayName || 'Explorateur MANGOREMA',
        avatarUrl: p.avatarUrl,
        roleLabel: p.role || p.homeCity,
        isFriend: followedSet.has(p.uid),
      });
    }

    for (const chat of directChats) {
      const otherUid =
        chat.participantAId === selfUid ? chat.participantBId : chat.participantAId;
      const otherName =
        chat.participantAId === selfUid ? chat.participantBName : chat.participantAName;
      const otherAvatar =
        chat.participantAId === selfUid ? chat.participantBAvatar : chat.participantAAvatar;
      if (otherUid && otherUid !== selfUid && !map.has(otherUid)) {
        map.set(otherUid, {
          uid: otherUid,
          displayName: otherName || 'Ami MANGOREMA',
          avatarUrl: otherAvatar,
          roleLabel: tr('Discussion privée', 'Direct chat', 'محادثة خاصة'),
          isFriend: followedSet.has(otherUid),
        });
      }
    }

    for (const fUid of followedFriendUids) {
      if (fUid && fUid !== selfUid && !map.has(fUid)) {
        map.set(fUid, {
          uid: fUid,
          displayName: `Ami ${fUid.slice(0, 6)}`,
          isFriend: true,
        });
      }
    }

    return Array.from(map.values());
  }, [publicProfiles, directChats, followedFriendUids, firebaseUser?.uid, tr]);

  const refreshFriendLocationForContext = (
    contextType: LocationRefreshContextType,
    contextTitle?: string,
    options?: { force?: boolean; showToastOnSuccess?: boolean }
  ) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) return;
    if (!navigator.geolocation) return;

    const effective = resolveEffectiveGhostSettings(locationPrivacyRef.current);
    if (effective.ghostMode !== locationPrivacyRef.current.ghostMode) {
      setLocationPrivacy(effective);
      saveStoredLocationPrivacy(firebaseUser.uid, effective);
    }

    if (effective.visibilityMode === 'NONE' || isGhostModeCurrentlyActive(effective)) {
      if (options?.showToastOnSuccess) {
        showToast(
          tr('Partage en pause', 'Sharing Paused', 'المشاركة متوقفة'),
          isGhostModeCurrentlyActive(effective)
            ? tr(
                'Désactivez le Mode Fantôme pour actualiser votre position auprès de vos amis.',
                'Turn off Ghost Mode to share your refreshed location with friends.',
                'أوقف وضع الشبح لمشاركة موقعك المحدّث مع أصدقائك.'
              )
            : tr(
                'Votre visibilité est réglée sur « Personne ».',
                'Your visibility is set to "Nobody".',
                'تم ضبط ظهورك على «لا أحد».'
              )
        );
      }
      return;
    }

    const dedupKey = `${contextType}:${contextTitle || ''}`;
    const nowMs = Date.now();
    if (
      !options?.force &&
      lastFriendGpsRefreshRef.current &&
      lastFriendGpsRefreshRef.current.key === dedupKey &&
      nowMs - lastFriendGpsRefreshRef.current.at < 8_000
    ) {
      return;
    }
    lastFriendGpsRefreshRef.current = { key: dedupKey, at: nowMs };

    if (options?.showToastOnSuccess) setIsRefreshingFriendPosition(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setUserGpsCoords(coords);
        saveStoredUserGpsCoords(coords);
        const nowLabel = new Date().toLocaleTimeString(locale, {
          hour: '2-digit',
          minute: '2-digit',
        });
        setLastOwnFriendLocation({
          lat: coords[0],
          lng: coords[1],
          lastContextType: contextType,
          lastContextTitle: contextTitle,
          updatedAtLabel: nowLabel,
        });
        void upsertFriendLocationShare(firebaseUser.uid, {
          userName: user.name || firebaseUser.displayName || 'Explorateur MANGOREMA',
          userAvatar: user.avatar || firebaseUser.photoURL || undefined,
          lat: coords[0],
          lng: coords[1],
          accuracyM: pos.coords.accuracy,
          settings: effective,
          allFriendUids: followedFriendUidsRef.current,
          lastContextType: contextType,
          lastContextTitle: contextTitle,
        })
          .then(() => {
            if (options?.showToastOnSuccess) {
              showToast(
                tr('Position actualisée', 'Position Refreshed', 'تم تحديث الموقع'),
                tr(
                  'Vos amis autorisés voient votre dernière position sur la carte.',
                  'Your allowed friends can now see your updated location on the map.',
                  'يمكن لأصدقائك المصرح لهم الآن رؤية موقعك المحدّث.'
                )
              );
            }
          })
          .catch((err) => console.error('Friend location update error:', err))
          .finally(() => {
            if (options?.showToastOnSuccess) setIsRefreshingFriendPosition(false);
          });
      },
      () => {
        if (options?.showToastOnSuccess) {
          setIsRefreshingFriendPosition(false);
          showToast(
            tr('Accès GPS refusé', 'GPS Access Denied', 'تم رفض الوصول إلى GPS'),
            tr(
              'Autorisez la géolocalisation dans votre navigateur pour actualiser votre position.',
              'Allow geolocation in your browser to refresh your position.',
              'اسمح بالوصول إلى الموقع في المتصفح لتحديث موقعك.'
            )
          );
        }
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSaveLocationPrivacy = async (nextSettings: UserLocationPrivacySettings) => {
    const clean = resolveEffectiveGhostSettings(nextSettings);
    setLocationPrivacy(clean);
    saveStoredLocationPrivacy(firebaseUser?.uid || null, clean);

    if (firebaseUser && firebaseUser.emailVerified && authReady) {
      try {
        const saved = await saveUserLocationPrivacyToFirestore(firebaseUser.uid, clean);
        setLocationPrivacy(saved);
        saveStoredLocationPrivacy(firebaseUser.uid, saved);

        await syncFriendLocationVisibilityOnly(firebaseUser.uid, {
          settings: saved,
          allFriendUids: followedFriendUidsRef.current,
          userName: user.name || firebaseUser.displayName || 'Explorateur MANGOREMA',
          userAvatar: user.avatar || firebaseUser.photoURL || undefined,
        });

        const canShareNow =
          saved.visibilityMode !== 'NONE' && !isGhostModeCurrentlyActive(saved);
        if (canShareNow) {
          refreshFriendLocationForContext('MANUAL', 'Carte Explorer', { force: true });
        }
      } catch (err) {
        console.error('Failed saving location privacy settings:', err);
      }
    }

    const activeGhost = isGhostModeCurrentlyActive(clean);
    showToast(
      activeGhost
        ? tr('Mode Fantôme activé', 'Ghost Mode Active', 'تم تفعيل وضع الشبح')
        : clean.visibilityMode === 'NONE'
        ? tr('Position masquée', 'Location Hidden', 'تم إخفاء الموقع')
        : tr('Confidentialité mise à jour', 'Privacy Updated', 'تم تحديث الخصوصية'),
      activeGhost
        ? tr(
            'Votre position est masquée pour tous vos amis pendant la durée choisie.',
            'Your position is hidden from all friends for the selected duration.',
            'تم إخفاء موقعك عن جميع الأصدقاء طوال المدة المختارة.'
          )
        : clean.visibilityMode === 'NONE'
        ? tr(
            'Personne ne peut voir votre position sur la carte.',
            'Nobody can see your location on the map.',
            'لا يمكن لأحد رؤية موقعك على الخريطة.'
          )
        : clean.visibilityMode === 'SELECTED_FRIENDS'
        ? tr(
            `Visible uniquement par ${clean.selectedFriendUids.length} ami(s) sélectionné(s).`,
            `Visible only to ${clean.selectedFriendUids.length} selected friend(s).`,
            `مرئي فقط لـ ${clean.selectedFriendUids.length} صديق محدد.`
          )
        : tr(
            'Visible par tous vos amis lors de vos parcours, activités et challenges.',
            'Visible to all your friends across trails, activities, and challenges.',
            'مرئي لجميع أصدقائك أثناء المسارات والأنشطة والتحديات.'
          )
    );
  };

  const handleToggleFriendFollow = (targetUid: string) => {
    const exists = followedFriendUids.includes(targetUid);
    const next = exists
      ? followedFriendUids.filter((id) => id !== targetUid)
      : [...followedFriendUids, targetUid];
    setFollowedFriendUids(next);
    saveFollowedFriendUids(firebaseUser?.uid || null, next);
    setUser((prev) => ({
      ...prev,
      followedFriendUids: next,
    }));

    if (firebaseUser && firebaseUser.emailVerified && authReady) {
      void updateFollowedFriendUidsInFirestore(firebaseUser.uid, next).catch(() => undefined);
    }

    if (
      firebaseUser &&
      firebaseUser.emailVerified &&
      authReady &&
      locationPrivacyRef.current.visibilityMode === 'ALL_FRIENDS' &&
      !isGhostModeCurrentlyActive(locationPrivacyRef.current)
    ) {
      void syncFriendLocationVisibilityOnly(firebaseUser.uid, {
        settings: locationPrivacyRef.current,
        allFriendUids: next,
        userName: user.name || firebaseUser.displayName || 'Explorateur MANGOREMA',
        userAvatar: user.avatar || firebaseUser.photoURL || undefined,
      }).catch(() => undefined);
    }
  };

  const openGPSTrackerWithLocationRefresh = (label?: string) => {
    setIsGPSTrackerOpen(true);
    refreshFriendLocationForContext('PARCOURS', label || 'Suivi GPS Sentier');
  };

  const openActivityDetailWithRefresh = (evt: ExpeditionEvent) => {
    setSelectedEventForDetail(evt);
    refreshFriendLocationForContext('ACTIVITE', evt.title);
  };

  const openActivityBookingWithRefresh = (evt: ExpeditionEvent) => {
    setSelectedEventForCart(evt);
    refreshFriendLocationForContext('ACTIVITE', evt.title);
  };

  const openEcoChallengeWithRefresh = (challenge: EcoChallengeDefinition) => {
    setSelectedEcoChallengeForModal(challenge);
    refreshFriendLocationForContext('CHALLENGE', challenge.challengeTitle || challenge.eventTitle);
  };

  const handleFocusActivityOnMap = (evt: ExpeditionEvent) => {
    if (evt.locationEnabled === false) {
      showToast(
        tr('Localisation restreinte', 'Location Restricted', 'الموقع مقيد'),
        tr(
          'L’organisateur communique le point GPS exact après confirmation.',
          'The organizer shares the exact GPS pin after booking confirmation.',
          'يشارك المنظم نقطة GPS الدقيقة بعد تأكيد الحجز.'
        )
      );
      return;
    }
    if (!showActivityLocations) {
      setShowActivityLocations(true);
      saveStoredActivityLocationsEnabled(true);
    }
    setFocusedMapEventId(evt.id);
    if (workspaceMode !== 'explorer') {
      handleChangeWorkspaceMode('explorer');
    }
    setActiveTab('explorer');
    refreshFriendLocationForContext('PARCOURS', evt.parkName || evt.title);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Dynamic Vendor Catalog Projections
  const dynamicEvents: ExpeditionEvent[] = [
    ...vendorListings
      .filter((l) => l.status === 'ACTIVE' && l.listingKind === 'activity')
      .map((l) => {
        const hasCustomCoords =
          typeof l.lat === 'number' &&
          typeof l.lng === 'number' &&
          isValidCoords([l.lat, l.lng]);
        const resolvedCoords: [number, number] = hasCustomCoords
          ? [l.lat as number, l.lng as number]
          : resolveParkCoords(l.location);

        return {
          id: l.id,
          title: l.title,
          category: 'PRIVATE' as const,
          discipline: 'AVENTURE' as const,
          date: tr('Dates flexibles · Gabon', 'Flexible dates · Gabon', 'تواريخ مرنة · الغابون'),
          location: l.location,
          parkName: l.location,
          coords: resolvedCoords,
          locationEnabled: l.locationEnabled ?? true,
          organizer: l.ownerName,
          basePrice: l.price,
          description: l.description,
          duration: tr('1 Jour', '1 Day', 'يوم واحد'),
          difficulty: 'Modéré' as const,
          image: '/assets/aistudio/Gemini_Generated_Image_vn51dfvn51dfvn51__1__8a19ee16.jpeg',
          elevation: '+210m',
          distance: '8 km',
          maxParticipants: l.stockOrCapacity,
          spotsLeft: l.stockOrCapacity,
          providerVerified: true,
          featuredCollection: l.specialtyTag || l.category,
        };
      }),
    ...events,
  ];

  const handleVisitStore = (
    store: StoreProfile,
    source: StoreVisitSource = 'STOREFRONT',
    itemTitle?: string
  ) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) return;
    if (
      !store.id ||
      !store.ownerUserId ||
      store.ownerUserId === firebaseUser.uid ||
      store.id.startsWith('seed-store-') ||
      store.ownerUserId.startsWith('seed_store_')
    ) {
      return;
    }

    const throttleKey = `${store.id}:${source}:${itemTitle || ''}`;
    const lastTs = storeVisitThrottleRef.current.get(throttleKey) || 0;
    if (Date.now() - lastTs < 8000) return;
    storeVisitThrottleRef.current.set(throttleKey, Date.now());

    void recordStoreVisitToFirestore({
      storeId: store.id,
      storeName: store.storeName,
      storeOwnerId: store.ownerUserId,
      visitorUid: firebaseUser.uid,
      visitorName: firebaseUser.displayName || user.name,
      visitorAvatar: firebaseUser.photoURL || user.avatar,
      source,
      itemTitle,
    }).catch((err) => console.error('Erreur enregistrement visite magasin:', err));
  };

  const handleToggleProductLike = async (item: {
    id: string;
    title: string;
    kind: 'product' | 'rental';
    price: number;
    image?: string;
    storeId?: string;
    storeName?: string;
    storeOwnerId?: string;
  }) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      showToast(
        tr('Connexion requise', 'Sign-In Required', 'تسجيل الدخول مطلوب'),
        tr(
          'Connectez votre compte Google pour enregistrer vos favoris.',
          'Sign in with Google to save your favorites.',
          'سجّل الدخول بحساب Google لحفظ المفضلة.'
        )
      );
      return;
    }
    if (!item.storeOwnerId) return;

    try {
      const liked = await toggleListingLikeInFirestore({
        listingId: item.id,
        listingTitle: item.title,
        listingKind: item.kind,
        listingPrice: item.price,
        listingImageUrl: item.image,
        storeId: item.storeId,
        storeName: item.storeName,
        storeOwnerId: item.storeOwnerId,
        userId: firebaseUser.uid,
        userName: firebaseUser.displayName || user.name,
        userAvatar: firebaseUser.photoURL || user.avatar,
      });
      showToast(
        liked
          ? tr('Produit aimé !', 'Product Liked!', 'تم الإعجاب بالمنتج!')
          : tr('Like retiré', 'Like Removed', 'تمت إزالة الإعجاب'),
        liked
          ? tr(
              `"${item.title}" ajouté à vos coups de cœur.`,
              `"${item.title}" added to your favorites.`,
              `تمت إضافة "${item.title}" إلى مفضلتك.`
            )
          : tr(
              `"${item.title}" retiré de vos likes.`,
              `"${item.title}" removed from your likes.`,
              `تمت إزالة "${item.title}" من إعجاباتك.`
            )
      );
    } catch (err) {
      showToast(
        tr('Action impossible', 'Action Failed', 'تعذر تنفيذ الإجراء'),
        err instanceof Error
          ? err.message
          : tr('Erreur lors de la mise à jour du like.', 'Failed to update like.', 'حدث خطأ أثناء تحديث الإعجاب.')
      );
    }
  };

  const handleCreateStoreOffer = async (payload: {
    recipientUserId: string;
    recipientName: string;
    recipientAvatar?: string;
    listing: VendorListing;
    discountPercent: number;
    offerPrice: number;
    validDays: number;
    message: string;
    storeProfile?: StoreProfile | null;
  }) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) {
      throw new Error(
        tr(
          'Connexion Google requise pour envoyer une offre personnalisée.',
          'Google sign-in required to send a personalized offer.',
          'تسجيل الدخول عبر Google مطلوب لإرسال عرض مخصص.'
        )
      );
    }

    const offerId = `off-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const expiresAtMs = Date.now() + payload.validDays * 24 * 60 * 60 * 1000;
    const expiresAtLabel = new Date(expiresAtMs).toLocaleDateString(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const createdAtLabel = new Date().toLocaleDateString(locale, {
      day: '2-digit',
      month: 'short',
    });

    const newOffer: Omit<StoreOffer, 'createdAtMs' | 'updatedAtMs'> = {
      id: offerId,
      storeId: payload.storeProfile?.id || payload.listing.storeId,
      storeName:
        payload.storeProfile?.storeName || payload.listing.storeName || payload.listing.ownerName,
      storeOwnerId: firebaseUser.uid,
      recipientUserId: payload.recipientUserId,
      recipientName: payload.recipientName,
      recipientAvatar: payload.recipientAvatar,
      listingId: payload.listing.id,
      listingTitle: payload.listing.title,
      listingKind: payload.listing.listingKind === 'rental' ? 'rental' : 'product',
      listingImageUrl: payload.listing.imageUrl,
      originalPrice: payload.listing.price,
      offerPrice: payload.offerPrice,
      discountPercent: payload.discountPercent,
      message: payload.message,
      status: 'ACTIVE',
      validDays: payload.validDays,
      expiresAtMs,
      expiresAtLabel,
      createdAtLabel,
    };

    // Ensure server catalog & offer registry have the item + offer before recipient checks out
    const idToken = await getCurrentIdToken();
    if (idToken) {
      await fetch('/api/payments/register-listing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          id: payload.listing.id,
          listingKind: payload.listing.listingKind,
          title: payload.listing.title,
          price: payload.listing.price,
          depositAmount: payload.listing.depositAmount,
          stockOrCapacity: payload.listing.stockOrCapacity,
          ownerName: payload.listing.ownerName,
          storeId: payload.listing.storeId,
          storeName: payload.listing.storeName,
          deliveryAvailable: payload.listing.deliveryAvailable,
          moderationStatus: payload.listing.moderationStatus || 'APPROVED',
        }),
      }).catch(() => {});

      await fetch('/api/payments/register-offer', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          id: offerId,
          listingId: payload.listing.id,
          recipientUserId: payload.recipientUserId,
          offerPrice: payload.offerPrice,
          discountPercent: payload.discountPercent,
          status: 'ACTIVE',
          expiresAtMs,
        }),
      });
    }

    await createStoreOfferInFirestore(newOffer);
    showToast(
      tr('Offre personnalisée envoyée !', 'Personalized Offer Sent!', 'تم إرسال العرض المخصص!'),
      tr(
        `${payload.recipientName} bénéficie de -${payload.discountPercent}% sur "${payload.listing.title}".`,
        `${payload.recipientName} now gets -${payload.discountPercent}% off "${payload.listing.title}".`,
        `يحصل ${payload.recipientName} على خصم -${payload.discountPercent}% على "${payload.listing.title}".`
      )
    );
  };

  const handleCancelStoreOffer = async (offerId: string) => {
    await updateStoreOfferStatusInFirestore(offerId, 'CANCELLED');
    const idToken = await getCurrentIdToken();
    if (idToken) {
      await fetch('/api/payments/update-offer-status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ id: offerId, status: 'CANCELLED' }),
      }).catch(() => {});
    }
    showToast(
      tr('Offre annulée', 'Offer Cancelled', 'تم إلغاء العرض'),
      tr(
        'L’offre personnalisée a été retirée.',
        'The personalized offer has been withdrawn.',
        'تم سحب العرض المخصص.'
      )
    );
  };

  const handleUseStoreOffer = (offer: StoreOffer) => {
    const matchedProd = dynamicExtraProducts.find((p) => p.id === offer.listingId);
    const matchedRent = dynamicExtraRentals.find((r) => r.id === offer.listingId);
    const override = {
      offerId: offer.id,
      offerPrice: offer.offerPrice,
      originalPrice: offer.originalPrice,
      discountPercent: offer.discountPercent,
    };

    if (offer.listingKind === 'rental') {
      const targetRental: RentalItem = matchedRent || {
        id: offer.listingId,
        category: 'bivouac',
        name: offer.listingTitle,
        model: offer.storeName,
        partnerName: offer.storeName,
        pickupLocation: 'Libreville',
        pricePerDay: offer.originalPrice,
        depositAmount: 15000,
        depositMethod: 'MOBILE_MONEY',
        availableQuantity: 5,
        totalQuantity: 5,
        image: offer.listingImageUrl || '',
        specs: [offer.message],
        conditionChecklist: [tr('État vérifié au retrait', 'Condition checked at pickup', 'تم فحص الحالة عند الاستلام')],
        storeId: offer.storeId,
        storeOwnerId: offer.storeOwnerId,
      };
      addRentalToCart(targetRental, {
        days: 2,
        quantity: 1,
        startDate: '2026-11-22',
        fulfillmentMode: 'PICKUP',
        offerOverride: override,
      });
    } else {
      const targetProduct: StoreProduct = matchedProd || {
        id: offer.listingId,
        name: offer.listingTitle,
        brand: offer.storeName,
        category: 'randonnee',
        price: offer.originalPrice,
        stock: 5,
        soldCount: 0,
        description: offer.message,
        specs: [tr('Offre personnalisée magasin', 'Personalized store offer', 'عرض متجر مخصص')],
        deliveryOptions: ['RETRAIT', 'LIVRAISON'],
        pickupLocation: 'Libreville',
        weightOrSize: 'Standard',
        image: offer.listingImageUrl || '',
        gradientTheme: 'from-amber-600/30 via-slate-900 to-emerald-950',
        iconName: 'package',
        rating: 4.9,
        storeId: offer.storeId,
        storeOwnerId: offer.storeOwnerId,
      };
      addProductToCart(targetProduct, 1, 'PICKUP', override);
    }

    setIsCartOpen(true);
    showToast(
      tr(
        `Offre -${offer.discountPercent}% appliquée`,
        `-${offer.discountPercent}% Offer Applied`,
        `تم تطبيق خصم -${offer.discountPercent}%`
      ),
      tr(
        `"${offer.listingTitle}" ajouté au panier à ${offer.offerPrice.toLocaleString(locale)} F.`,
        `"${offer.listingTitle}" added to cart for ${offer.offerPrice.toLocaleString(locale)} F.`,
        `أُضيف "${offer.listingTitle}" إلى السلة بسعر ${offer.offerPrice.toLocaleString(locale)} F.`
      )
    );
  };

  const handleDeclineStoreOffer = async (offer: StoreOffer) => {
    await updateStoreOfferStatusInFirestore(offer.id, 'DECLINED');
    const idToken = await getCurrentIdToken();
    if (idToken) {
      await fetch('/api/payments/update-offer-status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ id: offer.id, status: 'DECLINED' }),
      }).catch(() => {});
    }
    showToast(
      tr('Offre déclinée', 'Offer Declined', 'تم رفض العرض'),
      tr(
        `"${offer.listingTitle}" a été retirée de vos offres.`,
        `"${offer.listingTitle}" has been removed from your offers.`,
        `تمت إزالة "${offer.listingTitle}" من عروضك.`
      )
    );
  };

  const dynamicExtraProducts: StoreProduct[] = vendorListings
    .filter(
      (l) =>
        l.status === 'ACTIVE' &&
        l.listingKind === 'product' &&
        l.moderationStatus === 'APPROVED'
    )
    .map((l) => ({
      id: l.id,
      name: l.title,
      brand: l.storeName || l.ownerName,
      category: l.productCategory || 'randonnee',
      price: l.price,
      stock: l.stockOrCapacity,
      soldCount: 0,
      image: l.imageUrl || '',
      description: l.description,
      specs: [
        ...(l.specs || []),
        `${tr('Retrait :', 'Pickup:', 'الاستلام:')} ${l.location}`,
        l.deliveryAvailable === false
          ? tr('Retrait magasin uniquement', 'Store pickup only', 'الاستلام من المتجر فقط')
          : tr('Retrait ou livraison locale', 'Pickup or local delivery', 'استلام أو توصيل محلي'),
      ],
      deliveryOptions: l.deliveryAvailable === false ? ['RETRAIT'] : ['RETRAIT', 'LIVRAISON'],
      pickupLocation: l.location,
      weightOrSize: l.category,
      gradientTheme: 'from-amber-600/30 via-slate-900 to-emerald-950',
      iconName: 'package',
      rating: 4.9,
      storeId: l.storeId,
      storeOwnerId: l.ownerUserId,
      likesCount: l.likesCount || 0,
    }));

  const dynamicExtraRentals: RentalItem[] = vendorListings
    .filter(
      (l) =>
        l.status === 'ACTIVE' &&
        l.listingKind === 'rental' &&
        l.moderationStatus === 'APPROVED'
    )
    .map((l) => ({
      id: l.id,
      category: l.rentalCategory || 'bivouac',
      name: l.title,
      model: l.category,
      partnerName: l.storeName || l.ownerName,
      pickupLocation: l.location,
      pricePerDay: l.price,
      depositAmount: l.depositAmount || 15000,
      depositMethod: 'MOBILE_MONEY',
      availableQuantity: l.stockOrCapacity,
      totalQuantity: l.stockOrCapacity,
      image: l.imageUrl || '',
      specs: [l.description, ...(l.specs || []), `${tr('Retrait :', 'Pickup:', 'الاستلام:')} ${l.location}`],
      conditionChecklist: [
        tr('État général vérifié au retrait', 'General condition checked at pickup', 'تم فحص الحالة العامة عند الاستلام'),
        tr('Complet avec accessoires', 'Complete with accessories', 'كامل مع الملحقات'),
      ],
      storeId: l.storeId,
      storeOwnerId: l.ownerUserId,
      likesCount: l.likesCount || 0,
    }));

  return (
    <div className="relative w-full max-w-full min-h-[100dvh] overflow-x-clip text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-200">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      {/* Fixed Full-Bleed Gabonese Landscape Backdrop */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none bg-[#e8ebe6] dark:bg-[#070b09]"
      >
        {GABON_LANDSCAPES.map((landscape) => {
          const isCurrent = landscape.id === resolvedLandscape.id;
          return (
            <img
              key={landscape.id}
              src={landscape.image}
              alt=""
              loading={isCurrent ? 'eager' : 'lazy'}
              className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700 ease-out transform-gpu scale-[1.03] ${
                isCurrent ? 'opacity-100' : 'opacity-0'
              }`}
            />
          );
        })}
        {/* Calibrated atmospheric daylight / nocturnal veil preserving clarity & AA contrast */}
        <div className="absolute inset-0 glass-scrim transition-colors duration-300" />
      </div>

      {/* Animated Onboarding Splash (when user requests it) */}
      {showSplash && <SplashScreen onComplete={() => setShowSplash(false)} />}

      {/* Access Identification Gate: Particulier / Commerce / Profession (Guide) */}
      {showIdentificationGate && !showSplash && (
        <AccessIdentificationScreen
          initialAccountType={user.accountType || selectedAccountTypeRef.current}
          user={user}
          authUser={
            firebaseUser
              ? {
                  uid: firebaseUser.uid,
                  email: firebaseUser.email,
                  displayName: firebaseUser.displayName,
                  photoURL: firebaseUser.photoURL,
                }
              : null
          }
          isAuthLoading={isAuthLoading}
          myProProfile={myProProfile}
          myStoreProfile={myStoreProfile}
          isDarkMode={isDarkMode}
          onToggleDarkMode={handleToggleDarkMode}
          onOpenPresentation={() => setShowSplash(true)}
          onSignOut={handleSignOut}
          onEnterWithGoogle={handleEnterIdentificationGoogle}
          onEnterPreview={handleEnterIdentificationPreview}
        />
      )}

      {/* Global Toast Notification */}
      {toastMsg && (
        <div className="fixed top-safe-toast left-1/2 -translate-x-1/2 z-[120] w-11/12 max-w-sm glass-modal border border-amber-500/65 rounded-2xl p-3 flex items-center gap-3 animate-in fade-in slide-in-from-top-3">
          <CheckCircle2 className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
          <div className="text-xs">
            <strong className="text-slate-900 dark:text-white block font-bold">{toastMsg.title}</strong>
            <span className="text-slate-700 dark:text-slate-300 text-[11px]">{toastMsg.desc}</span>
          </div>
        </div>
      )}

      {/* Offline Banner */}
      {!isOnline && (
        <div className="relative z-40 bg-amber-500/85 backdrop-blur-md text-slate-950 font-bold text-xs px-4 py-1.5 text-center flex items-center justify-center gap-1.5">
          <WifiOff className="w-3.5 h-3.5" />
          <span>{t.common.offlineBanner}</span>
        </div>
      )}

      {/* Top Header */}
      <Header
        user={user}
        workspaceMode={workspaceMode}
        activeTab={activeTab}
        onChangeTab={(tab) => setActiveTab(tab)}
        activeProTab={activeProTab}
        onChangeProTab={(tab) => setActiveProTab(tab)}
        activeStoreTab={activeStoreTab}
        onChangeStoreTab={(tab) => setActiveStoreTab(tab)}
        onOpenSOS={() => setIsSOSModalOpen(true)}
        onOpenCapacitorGuide={() => setIsCapacitorGuideOpen(true)}
        onOpenProfile={() => {
          handleChangeWorkspaceMode('explorer');
          setActiveTab('profil');
        }}
        onOpenNotifications={() => setIsNotificationCenterOpen(true)}
        onOpenGallery={() => {
          handleChangeWorkspaceMode('explorer');
          setActiveTab('galerie');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenCommunity={() => handleOpenCommunity('activities')}
        onOpenPrivateChat={() => handleOpenPrivateChat()}
        onOpenGlobalSearch={() => setIsGlobalSearchOpen(true)}
        onLanguageChanged={(nextLang: AppLanguage) => {
          const nextT = TRANSLATIONS[nextLang];
          showToast(nextT.language.toastTitle, nextT.language.toastDesc);
        }}
        communityCount={communityActivities.length}
        directChatsCount={directChats.length}
        activeAlertsCount={activeAlertsCount}
        isAuthenticated={Boolean(firebaseUser)}
        isAdmin={isSuperadmin}
        liveTrackingCount={activeLiveTrackingCount}
        liveSosCount={sosLiveTrackingCount}
        onOpenSuperadminLiveTracking={() => setIsSuperadminLiveModalOpen(true)}
      />

      {/* Workspace Version Switcher + Gabonese Scenery Switcher */}
      <WorkspaceModeBar
        mode={workspaceMode}
        onChangeMode={handleChangeWorkspaceMode}
        hasProProfile={Boolean(myProProfile)}
        hasStoreProfile={Boolean(myStoreProfile)}
        landscapePref={landscapePref}
        activeLandscape={resolvedLandscape}
        onChangeLandscape={handleChangeLandscape}
        onOpenIdentificationGate={() => setShowIdentificationGate(true)}
        onOpenAdSimulator={() => setIsAdSimulatorOpen(true)}
      />

      <div className="relative z-10 w-full max-w-6xl min-w-0 mx-auto bg-transparent flex-1 flex flex-col lg:border-x border-white/45 dark:border-white/10 transition-colors duration-200">

        {/* Urgent H-1 Departure Notification Banner (Local Web Notification Fallback & Visual Alert) */}
        {activeAlertBanner && (
          <div className="mx-4 mt-2 p-3.5 rounded-2xl glass-modal border-2 border-amber-500/75 animate-in slide-in-from-top-3 flex items-start justify-between gap-3 z-40">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-bold shrink-0 mt-0.5 shadow-md">
                <BellRing className="w-4 h-4 fill-current animate-bounce" />
              </div>
              <div className="min-w-0">
                <span className="text-[9px] bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30 px-1.5 py-0.2 rounded font-bold uppercase tracking-wider inline-block">
                  {tr('Alerte H-1 Départ Imminent', 'H-1 Imminent Departure Alert', 'تنبيه قبل ساعة من الانطلاق')}
                </span>
                <h4 className="font-bold text-xs text-slate-900 dark:text-white truncate mt-0.5">{activeAlertBanner.title}</h4>
                <p className="text-[11px] text-slate-700 dark:text-slate-200 mt-0.5 leading-snug line-clamp-2">{activeAlertBanner.body}</p>
                <button
                  onClick={() => {
                    setActiveAlertBanner(null);
                    setActiveTab('profil');
                  }}
                  className="mt-1.5 text-[10px] text-amber-700 dark:text-amber-400 font-bold hover:underline flex items-center gap-1"
                >
                  <span>{tr('Consulter mon Pass & billet', 'View my Pass & ticket', 'عرض تذكرتي وبطاقتي')}</span>
                  <ArrowRight className="w-3 h-3 rtl:rotate-180" />
                </button>
              </div>
            </div>
            <button
              onClick={() => setActiveAlertBanner(null)}
              className="w-7 h-7 rounded-lg glass-surface hover:bg-white/75 dark:hover:bg-white/20 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white flex items-center justify-center transition shrink-0"
              title={tr("Fermer l'alerte", 'Dismiss alert', 'إغلاق التنبيه')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Superadmin Real-Time SOS Participant Banner */}
        {isSuperadmin && sosLiveTrackingCount > 0 && (
          <div className="mx-4 mt-2 p-3 rounded-2xl bg-rose-950/85 border-2 border-rose-500 text-white shadow-xl flex flex-wrap items-center justify-between gap-2 z-40 animate-in slide-in-from-top-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <AlertTriangle className="w-5 h-5 text-rose-300 animate-pulse shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-extrabold truncate">
                  {tr(
                    `ALERTE SOS PARTICIPANT (${sosLiveTrackingCount})`,
                    `PARTICIPANT SOS ALERT (${sosLiveTrackingCount})`,
                    `تنبيه طوارئ مشارك (${sosLiveTrackingCount})`
                  )}
                </p>
                <p className="text-[11px] text-rose-100/90 truncate">
                  {mergedSuperadminLiveLocations
                    .filter((l) => l.status === 'SOS')
                    .map((l) => `${l.userName} · ${l.activityTitle}`)
                    .join(' | ')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsSuperadminLiveModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-white text-rose-950 font-black text-xs flex items-center gap-1.5 hover:bg-rose-100 transition shrink-0"
            >
              <Radio className="w-3.5 h-3.5" />
              <span>{tr('Localiser maintenant', 'Locate now', 'تحديد الموقع الآن')}</span>
            </button>
          </div>
        )}

        {/* Main View Area */}
        <main className="flex-1 w-full max-w-full min-w-0 overflow-y-auto overflow-x-clip no-scrollbar pb-nav-safe lg:pb-0 px-safe">
          <Suspense
            fallback={
              <div className="m-6 p-8 rounded-3xl glass-card border border-white/60 dark:border-white/15 text-center text-xs font-medium text-slate-700 dark:text-slate-300">
                {tr("Chargement de l'espace MANGOREMA...", 'Loading MANGOREMA workspace...', 'جارٍ تحميل مساحة MANGOREMA...')}
              </div>
            }
          >
          {workspaceMode === 'professional' ? (
            <ProfessionalWorkspace
              activeTab={activeProTab}
              onChangeTab={setActiveProTab}
              onSwitchToExplorer={() => {
                handleChangeWorkspaceMode('explorer');
                setActiveTab('explorer');
              }}
              authUser={
                firebaseUser
                  ? {
                      uid: firebaseUser.uid,
                      email: firebaseUser.email,
                      displayName: firebaseUser.displayName,
                      photoURL: firebaseUser.photoURL,
                    }
                  : null
              }
              onSignInGoogle={handleSignInGoogle}
              proProfile={myProProfile}
              settlementSettings={businessSettings.professional || null}
              myListings={myListings}
              orders={effectiveMarketplaceOrders}
              bookings={effectiveBookings}
              vendorOrders={vendorOrders}
              onUpdateVendorOrderStatus={handleUpdateVendorOrderStatus}
              onSaveProProfile={handleSaveProProfile}
              onSaveSettlementSettings={handleSaveBusinessSettings}
              onCreateListing={handleCreateVendorListing}
              onUpdateListing={handleUpdateVendorListing}
              onDeleteListing={handleDeleteVendorListing}
              shuttles={shuttles}
              shuttleLiveLocations={shuttleLiveLocations}
              onUpsertShuttleSchedule={handleUpsertShuttleSchedule}
              onDeleteShuttleSchedule={handleDeleteShuttleSchedule}
              onToggleShuttleGpsTracking={handleToggleShuttleGpsTracking}
              activeTrackingShuttleId={activeDriverTrackingShuttleId}
              boardingCheckins={boardingCheckins}
              onValidateBoardingQr={handleValidateBoardingQr}
              isOnline={isOnline}
            />
          ) : workspaceMode === 'store' ? (
            <StoreWorkspace
              activeTab={activeStoreTab}
              onChangeTab={setActiveStoreTab}
              onSwitchToEquipement={() => {
                handleChangeWorkspaceMode('explorer');
                setActiveTab('equipement');
              }}
              authUser={
                firebaseUser
                  ? {
                      uid: firebaseUser.uid,
                      email: firebaseUser.email,
                      displayName: firebaseUser.displayName,
                    }
                  : null
              }
              onSignInGoogle={handleSignInGoogle}
              storeProfile={myStoreProfile}
              settlementSettings={businessSettings.store || null}
              myListings={myListings}
              orders={marketplaceOrders}
              vendorOrders={vendorOrders}
              onUpdateVendorOrderStatus={handleUpdateVendorOrderStatus}
              onSaveStoreProfile={handleSaveStoreProfile}
              onSaveSettlementSettings={handleSaveBusinessSettings}
              onCreateListing={handleCreateVendorListing}
              onUpdateListing={handleUpdateVendorListing}
              onDeleteListing={handleDeleteVendorListing}
              onUpdateOrderFulfillment={handleUpdateOrderFulfillment}
              onRefundOrder={handleRefundOrder}
              pendingModerationCount={pendingStoreModerationCount}
              onOpenModerationModal={() => setIsStoreModerationModalOpen(true)}
              storeVisits={storeVisits}
              listingLikes={storeListingLikes}
              storeOffers={storeOffers}
              publicProfiles={publicProfiles}
              onCreateStoreOffer={handleCreateStoreOffer}
              onCancelStoreOffer={handleCancelStoreOffer}
              rentalInspections={rentalInspections}
              onSaveRentalInspectionPhoto={handleSaveRentalInspectionPhoto}
              onResolveRentalDeposit={handleResolveRentalDeposit}
            />
          ) : (
            <>
              {activeTab === 'accueil' && (
                <HomeView
                  events={events}
                  shuttles={shuttles}
                  photos={photos}
                  ecoChallenges={ecoChallenges}
                  ecoPoints={user.ecoPoints ?? 0}
                  communityActivitiesCount={communityActivities.length}
                  onSelectEvent={(evt) => openActivityBookingWithRefresh(evt)}
                  onOpenShuttles={() => setIsShuttleModalOpen(true)}
                  onOpenGPSTracker={() => openGPSTrackerWithLocationRefresh()}
                  onOpenChecklist={() => setIsChecklistOpen(true)}
                  onOpenSOS={() => setIsSOSModalOpen(true)}
                  onNavigateTab={(tab) => setActiveTab(tab)}
                  onOpenRental={() => setIsRentalModalOpen(true)}
                  onOpenNextEcoChallenge={() => {
                    const completedEventIds = new Set(ecoChallenges.map((c) => c.eventId));
                    const next =
                      ECO_CHALLENGES_CATALOG.find((c) => !completedEventIds.has(c.eventId)) ||
                      ECO_CHALLENGES_CATALOG[0];
                    openEcoChallengeWithRefresh(next);
                  }}
                  onOpenChallengeModal={(challenge) => openEcoChallengeWithRefresh(challenge)}
                  onOpenCommunity={(tab) => handleOpenCommunity(tab)}
                  onNotifyBanner={(title, body) => setActiveAlertBanner({ title, body })}
                  onSyncNotificationsCount={() => {
                    const notifs = getStoredNotifications();
                    setActiveAlertsCount(notifs.filter((n) => n.enabled).length);
                  }}
                  isFreeTier={isFreeTier}
                  dismissedAdIds={dismissedAdIds}
                  onDismissAd={handleDismissAd}
                  onUpgradeAdFree={handleUpgradeAdFree}
                  userEcoPoints={user.ecoPoints ?? 0}
                  onRedeemAdFreePass={handleRedeemAdFreePass}
                  onOpenPresentation={() => setShowSplash(true)}
                  user={user}
                  bookingsCount={bookings.length}
                  ecoLogsCount={ecoLogs.length}
                  contributionsCount={
                    firebaseUser
                      ? siteContributions.filter((c) => c.userId === firebaseUser.uid).length
                      : 0
                  }
                  onOpenTotem={() => {
                    setProfileSubTab('parametres');
                    setActiveTab('profil');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  ecoOrganizations={mergedEcoOrganizations}
                  ecoOrgParticipations={ecoOrgParticipations}
                  authUser={
                    firebaseUser
                      ? {
                          uid: firebaseUser.uid,
                          displayName: firebaseUser.displayName,
                          photoURL: firebaseUser.photoURL,
                        }
                      : null
                  }
                  isAdmin={isSuperadmin}
                  onSignInGoogle={handleSignInGoogle}
                  onJoinEcoOrgActivity={handleJoinEcoOrgActivity}
                  onLeaveEcoOrgActivity={handleLeaveEcoOrgActivity}
                  onSubmitEcoOrganization={handleSubmitEcoOrganization}
                  onDeleteEcoOrganization={handleDeleteEcoOrganization}
                />
              )}

              {activeTab === 'explorer' && (
                <ExplorerView
                  events={dynamicEvents}
                  experts={dynamicExperts}
                  photos={photos}
                  reviews={reviews}
                  proReviews={proReviews}
                  showActivityLocations={showActivityLocations}
                  onToggleActivityLocations={handleToggleActivityLocations}
                  userGpsCoords={userGpsCoords}
                  isLocatingUser={isLocatingUser}
                  onActivateUserLocation={handleActivateUserLocation}
                  focusedEventId={focusedMapEventId}
                  onClearFocusedEvent={() => setFocusedMapEventId(null)}
                  authUser={
                    firebaseUser
                      ? {
                          uid: firebaseUser.uid,
                          email: firebaseUser.email,
                          displayName: firebaseUser.displayName,
                          photoURL: firebaseUser.photoURL,
                        }
                      : null
                  }
                  onSelectEvent={(evt) => openActivityBookingWithRefresh(evt)}
                  onOpenGPSTracker={() => openGPSTrackerWithLocationRefresh()}
                  onBookExpert={(exp, preDate) => {
                    setSelectedExpertForBooking(exp);
                    setSelectedExpertBookingDate(preDate || null);
                  }}
                  onAddProReview={handleAddProReview}
                  onDeleteProReview={handleDeleteProReview}
                  onSignInGoogle={handleSignInGoogle}
                  onAddReview={handleAddExpeditionReview}
                  onDeleteReview={handleDeleteExpeditionReview}
                  userProfile={user}
                  publicProfiles={publicProfiles}
                  siteContributions={siteContributions}
                  onPublishSiteContribution={handlePublishSiteContribution}
                  onDeleteSiteContribution={handleDeleteSiteContribution}
                  onStartPrivateChat={(target) => handleOpenPrivateChat(target)}
                  onOpenGallery={() => {
                    setActiveTab('galerie');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  isFreeTier={isFreeTier}
                  isAdmin={isSuperadmin}
                  dismissedAdIds={dismissedAdIds}
                  onDismissAd={handleDismissAd}
                  onUpgradeAdFree={handleUpgradeAdFree}
                  userEcoPoints={user.ecoPoints ?? 0}
                  onRedeemAdFreePass={handleRedeemAdFreePass}
                  onNavigateTab={(tab) => setActiveTab(tab)}
                  friendLocations={visibleFriendLocations}
                  locationPrivacy={locationPrivacy}
                  onOpenPrivacySettings={() => setIsMapPrivacyModalOpen(true)}
                  onRefreshTrailContext={(parkId) =>
                    refreshFriendLocationForContext(
                      'PARCOURS',
                      parkId === 'all' ? 'Carte Gabon' : parkId
                    )
                  }
                  communityTrails={communityTrails}
                  mapFieldMarkers={mapFieldMarkers}
                  shuttles={shuttles}
                  shuttleLiveLocations={shuttleLiveLocations}
                  onSaveCommunityTrail={handleSaveCommunityTrail}
                  onDeleteCommunityTrail={handleDeleteCommunityTrail}
                  onSaveMapFieldMarker={handleSaveMapFieldMarker}
                  onDeleteMapFieldMarker={handleDeleteMapFieldMarker}
                  onOpenCart={() => setIsCartOpen(true)}
                  ecoOrganizations={mergedEcoOrganizations}
                  ecoOrgParticipations={ecoOrgParticipations}
                  onJoinEcoOrgActivity={handleJoinEcoOrgActivity}
                  onLeaveEcoOrgActivity={handleLeaveEcoOrgActivity}
                  onSubmitEcoOrganization={handleSubmitEcoOrganization}
                  onDeleteEcoOrganization={handleDeleteEcoOrganization}
                />
              )}

              {activeTab === 'sorties' && (
                <SortiesView
                  events={dynamicEvents}
                  liveStockMap={liveStockMap}
                  ecoChallenges={ecoChallenges}
                  favoriteEventIds={favoriteEventIds}
                  showActivityLocations={showActivityLocations}
                  onToggleActivityLocations={handleToggleActivityLocations}
                  userGpsCoords={userGpsCoords}
                  isLocatingUser={isLocatingUser}
                  onActivateUserLocation={handleActivateUserLocation}
                  onLocateOnMap={handleFocusActivityOnMap}
                  onToggleFavorite={handleToggleFavoriteEvent}
                  onOpenDetail={(evt) => openActivityDetailWithRefresh(evt)}
                  onSelectEvent={(evt) => openActivityBookingWithRefresh(evt)}
                  onQuickAddToCart={(evt) => {
                    addEventToCart(evt, { participants: 1, guideIncluded: true });
                    const locEvt = localizeEvent(evt, lang);
                    showToast(
                      tr('Ajouté au Panier Unifié', 'Added to Unified Cart', 'تمت الإضافة إلى السلة الموحدة'),
                      tr(
                        `"${locEvt.title}" ajouté (1 place + écoguide).`,
                        `"${locEvt.title}" added (1 spot + eco-guide).`,
                        `تمت إضافة "${locEvt.title}" (مقعد واحد + مرشد بيئي).`
                      )
                    );
                  }}
                  onOpenEcoChallenge={(evt) => {
                    const challenge = getEcoChallengeByEventId(evt.id);
                    if (challenge) openEcoChallengeWithRefresh(challenge);
                  }}
                  onOpenCommunity={(tab) => handleOpenCommunity(tab)}
                  onNavigateShuttles={() => setActiveTab('transports')}
                  isFreeTier={isFreeTier}
                  dismissedAdIds={dismissedAdIds}
                  onDismissAd={handleDismissAd}
                  onUpgradeAdFree={handleUpgradeAdFree}
                  userEcoPoints={user.ecoPoints ?? 0}
                  onRedeemAdFreePass={handleRedeemAdFreePass}
                  onNavigateTab={(tab) => setActiveTab(tab)}
                  isAdmin={isSuperadmin}
                  liveTrackingCount={activeLiveTrackingCount}
                  liveSosCount={sosLiveTrackingCount}
                  onOpenSuperadminLiveTracking={() => setIsSuperadminLiveModalOpen(true)}
                  activeLiveActivityId={liveTracking.activeTarget?.activityId || null}
                  onStartLiveShare={handleStartLiveShareForEvent}
                  onStopLiveShare={() => void handleStopLiveShare()}
                />
              )}

              {activeTab === 'equipement' && (
                <EquipementView
                  rentals={rentals}
                  extraProducts={dynamicExtraProducts}
                  extraRentals={dynamicExtraRentals}
                  partnerStores={activePartnerStores}
                  liveStockMap={liveStockMap}
                  myLikedListingIds={myListingLikes.map((l) => l.listingId)}
                  myReceivedOffers={myReceivedStoreOffers}
                  onToggleProductLike={handleToggleProductLike}
                  onVisitStore={handleVisitStore}
                  onUseStoreOffer={handleUseStoreOffer}
                  onDeclineStoreOffer={handleDeclineStoreOffer}
                  onOpenRentalChecklistModal={() => setIsRentalModalOpen(true)}
                  isFreeTier={isFreeTier}
                  dismissedAdIds={dismissedAdIds}
                  onDismissAd={handleDismissAd}
                  onUpgradeAdFree={handleUpgradeAdFree}
                  userEcoPoints={user.ecoPoints ?? 0}
                  onRedeemAdFreePass={handleRedeemAdFreePass}
                  onNavigateTab={(tab) => setActiveTab(tab)}
                  storeReviews={storeReviews}
                  authUser={
                    firebaseUser
                      ? {
                          uid: firebaseUser.uid,
                          email: firebaseUser.email,
                          displayName: firebaseUser.displayName,
                          photoURL: firebaseUser.photoURL,
                        }
                      : null
                  }
                  onSignInGoogle={handleSignInGoogle}
                  onAddStoreReview={handleAddStoreReview}
                  onDeleteStoreReview={handleDeleteStoreReview}
                />
              )}

              {activeTab === 'transports' && (
                <TransportsView
                  shuttles={shuttles}
                  shuttleLiveLocations={shuttleLiveLocations}
                  onOpenBookingModal={(shuttle) => {
                    setFocusedShuttleId(shuttle?.id || null);
                    setIsShuttleModalOpen(true);
                  }}
                  onOpenRental={() => setIsRentalModalOpen(true)}
                  onAlertScheduled={(msg) =>
                    showToast(
                      tr('Alerte H-1 Programmée', 'H-1 Alert Scheduled', 'تمت جدولة تنبيه قبل ساعة'),
                      msg
                    )
                  }
                  onShuttleAddedToCart={(shuttle, selectedStop) => {
                    const locShuttle = localizeShuttle(shuttle, lang);
                    const stopSuffix = selectedStop
                      ? ` · ${selectedStop.name} (${selectedStop.pickupTime})`
                      : ` (${shuttle.departureTime})`;
                    showToast(
                      tr('Navette ajoutée au Panier', 'Shuttle Added to Cart', 'تمت إضافة الحافلة إلى السلة'),
                      tr(
                        `${locShuttle.type}${stopSuffix} ajoutée au Panier Unifié.`,
                        `${locShuttle.type}${stopSuffix} added to Unified Cart.`,
                        `تمت إضافة ${locShuttle.type}${stopSuffix} إلى السلة الموحدة.`
                      )
                    );
                  }}
                  isFreeTier={isFreeTier}
                  dismissedAdIds={dismissedAdIds}
                  onDismissAd={handleDismissAd}
                  onUpgradeAdFree={handleUpgradeAdFree}
                  userEcoPoints={user.ecoPoints ?? 0}
                  onRedeemAdFreePass={handleRedeemAdFreePass}
                  onNavigateTab={(tab) => setActiveTab(tab)}
                />
              )}

              {activeTab === 'safety' && (
                <SafetyView
                  incidents={incidents}
                  authUser={
                    firebaseUser && firebaseUser.emailVerified
                      ? {
                          uid: firebaseUser.uid,
                          email: firebaseUser.email,
                          displayName: firebaseUser.displayName,
                          photoURL: firebaseUser.photoURL,
                        }
                      : null
                  }
                  userProfile={user}
                  communityTrails={communityTrails}
                  mapFieldMarkers={mapFieldMarkers}
                  onSignInGoogle={handleSignInGoogle}
                  onNotifyToast={showToast}
                  onOpenSOS={() => setIsSOSModalOpen(true)}
                  onAddIncident={handleAddIncident}
                  onNotifyBanner={(title, body) => setActiveAlertBanner({ title, body })}
                  onSyncNotificationsCount={() => {
                    const notifs = getStoredNotifications();
                    setActiveAlertsCount(notifs.filter((n) => n.enabled).length);
                  }}
                  isFreeTier={isFreeTier}
                  dismissedAdIds={dismissedAdIds}
                  onDismissAd={handleDismissAd}
                  onUpgradeAdFree={handleUpgradeAdFree}
                  userEcoPoints={user.ecoPoints ?? 0}
                  onRedeemAdFreePass={handleRedeemAdFreePass}
                  onNavigateTab={(tab) => setActiveTab(tab)}
                  activeSafetyCheckin={activeSafetyCheckin}
                  recentSafetyCheckins={safetyCheckins}
                  trustedContacts={trustedContacts}
                  userLastCoords={
                    userGpsCoords && isValidCoords(userGpsCoords) ? userGpsCoords : [0.4162, 9.4673]
                  }
                  onStartSafetyCheckin={handleStartSafetyCheckin}
                  onConfirmSafeReturn={handleConfirmSafeReturn}
                  onCancelSafetyCheckin={handleCancelSafetyCheckin}
                />
              )}

              {activeTab === 'galerie' && (
                <PhotoGalleryView
                  photos={photos}
                  favoritePhotoIds={user.favoritePhotoIds}
                  siteContributions={siteContributions}
                  reviews={reviews}
                  authUser={
                    firebaseUser
                      ? {
                          uid: firebaseUser.uid,
                          email: firebaseUser.email,
                          displayName: firebaseUser.displayName,
                          photoURL: firebaseUser.photoURL,
                        }
                      : null
                  }
                  userProfile={user}
                  landscapePref={landscapePref}
                  onChangeLandscape={handleChangeLandscape}
                  onToggleFavoritePhoto={handleToggleFavoriteSinglePhoto}
                  onAddPersonalPhoto={handleAddPersonalPhoto}
                  onPublishSiteContribution={handlePublishSiteContribution}
                  onStartPrivateChat={(target) => handleOpenPrivateChat(target)}
                  onSignInGoogle={handleSignInGoogle}
                  onNotifyToast={showToast}
                  isFreeTier={isFreeTier}
                  dismissedAdIds={dismissedAdIds}
                  onDismissAd={handleDismissAd}
                  onUpgradeAdFree={handleUpgradeAdFree}
                  userEcoPoints={user.ecoPoints ?? 0}
                  onRedeemAdFreePass={handleRedeemAdFreePass}
                  onNavigateTab={(tab) => setActiveTab(tab)}
                />
              )}

              {activeTab === 'social' && (
                <SocialView
                  authUser={
                    firebaseUser
                      ? {
                          uid: firebaseUser.uid,
                          email: firebaseUser.email,
                          displayName: firebaseUser.displayName,
                          photoURL: firebaseUser.photoURL,
                        }
                      : null
                  }
                  userProfile={user}
                  initialSubTab={socialSubTab}
                  onClearInitialSubTab={() => setSocialSubTab(undefined)}
                  activities={communityActivities}
                  chatMessages={communityChatMessages}
                  siteContributions={siteContributions}
                  publicProfiles={publicProfiles}
                  proProfiles={proProfiles}
                  storeProfiles={storeProfiles}
                  directChats={directChats}
                  initialChatRecipient={initialChatRecipient}
                  onClearInitialChatRecipient={() => setInitialChatRecipient(null)}
                  onSignInGoogle={handleSignInGoogle}
                  onPublishActivity={handlePublishCommunityActivity}
                  onDeleteActivity={handleDeleteCommunityActivity}
                  onSendChatMessage={handleSendCommunityChatMessage}
                  onDeleteChatMessage={handleDeleteCommunityChatMessage}
                  onPublishSiteContribution={handlePublishSiteContribution}
                  onDeleteSiteContribution={handleDeleteSiteContribution}
                  onSendDirectChatMessage={handleSendDirectChatMessage}
                  onDeleteDirectChatMessage={handleDeleteDirectChatMessage}
                  totemProgression={currentTotemProgression}
                  followedFriendUids={followedFriendUids}
                  onToggleFollowFriend={handleToggleFriendFollow}
                  onUploadProfileAvatar={handleUploadProfileAvatarDirect}
                  onOpenProfile={() => {
                    setProfileSubTab('apercu');
                    setActiveTab('profil');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onOpenTotemSettings={() => {
                    setProfileSubTab('parametres');
                    setActiveTab('profil');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onOpenLevelUpCelebration={() =>
                    setTotemLevelUpModalState({
                      isOpen: true,
                      previousStage: currentTotemProgression.stageInfo.stage,
                    })
                  }
                  isFreeTier={isFreeTier}
                  dismissedAdIds={dismissedAdIds}
                  onDismissAd={handleDismissAd}
                  onUpgradeAdFree={handleUpgradeAdFree}
                  userEcoPoints={user.ecoPoints ?? 0}
                  onRedeemAdFreePass={handleRedeemAdFreePass}
                  onOpenReferral={() => {
                    setProfileSubTab('parametres');
                    setActiveTab('profil');
                    window.setTimeout(() => {
                      document
                        .getElementById('profile-referral-program')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }, 120);
                  }}
                  onNavigateTab={(tab) => setActiveTab(tab)}
                />
              )}

              {activeTab === 'profil' && (
                <ProfileView
                  user={user}
                  bookings={effectiveBookings}
                  photos={photos}
                  events={dynamicEvents}
                  ecoChallenges={ecoChallenges}
                  ecoLogs={ecoLogs}
                  onAddEcoLog={handleAddEcoLog}
                  onUpdateEcoLog={handleUpdateEcoLog}
                  onDeleteEcoLog={handleDeleteEcoLog}
                  trustedContacts={trustedContacts}
                  onSaveTrustedContact={handleSaveTrustedContact}
                  onUpdateTrustedContact={handleUpdateTrustedContact}
                  onDeleteTrustedContact={handleDeleteTrustedContact}
                  marketplaceOrders={effectiveMarketplaceOrders}
                  onOpenVendorPortal={() => setIsVendorPortalOpen(true)}
                  onSwitchWorkspaceMode={(mode) => handleChangeWorkspaceMode(mode)}
                  onConfirmPendingOrder={handleConfirmPendingOrder}
                  onRefundOrder={handleRefundOrder}
                  onOpenEcoChallengeModal={(challenge) => openEcoChallengeWithRefresh(challenge)}
                  onOpenChecklist={() => setIsChecklistOpen(true)}
                  onOpenCapacitorGuide={() => setIsCapacitorGuideOpen(true)}
                  onReplayOnboarding={() => setShowSplash(true)}
                  onOpenFavoritePhotos={() => setIsFavoritePhotosModalOpen(true)}
                  onOpenTopThreeModal={() => setIsTopThreeModalOpen(true)}
                  onUpdateTopThree={handleSaveTopThreePhotos}
                  onOpenOfflineMaps={() => setIsOfflineMapsModalOpen(true)}
                  onOpenNotifications={() => setIsNotificationCenterOpen(true)}
                  onTriggerTestNotification={(title, body) => setActiveAlertBanner({ title, body })}
                  onLanguageChanged={(nextLang: AppLanguage) => {
                    const nextT = TRANSLATIONS[nextLang];
                    showToast(nextT.language.toastTitle, nextT.language.toastDesc);
                  }}
                  onRefreshNotificationCount={() => {
                    const notifs = getStoredNotifications();
                    setActiveAlertsCount(notifs.filter((n) => n.enabled).length);
                  }}
                  authUser={
                    firebaseUser
                      ? {
                          uid: firebaseUser.uid,
                          email: firebaseUser.email,
                          displayName: firebaseUser.displayName,
                          photoURL: firebaseUser.photoURL,
                        }
                      : null
                  }
                  isAuthLoading={isAuthLoading}
                  onSignInGoogle={handleSignInGoogle}
                  onSignOut={handleSignOut}
                  themeMode={themeMode}
                  isDarkMode={isDarkMode}
                  themeSchedule={themeSchedule}
                  onToggleDarkMode={handleToggleDarkMode}
                  onSetThemeMode={handleSetThemeMode}
                  onUpdateThemeSchedule={handleUpdateThemeSchedule}
                  offlineQueueCount={offlineQueueCount}
                  activeSubTab={profileSubTab}
                  onSubTabChange={setProfileSubTab}
                  onUpdateProfileDetails={handleUpdateProfileDetails}
                  siteContributions={siteContributions}
                  onPublishSiteContribution={handlePublishSiteContribution}
                  onDeleteSiteContribution={handleDeleteSiteContribution}
                  submittedSites={submittedSites}
                  onSubmitSite={handleSubmitNewSite}
                  onDeleteSubmittedSite={handleDeleteSubmittedSite}
                  publicProfiles={publicProfiles}
                  proProfiles={proProfiles}
                  storeProfiles={storeProfiles}
                  directChats={directChats}
                  initialChatRecipient={initialChatRecipient}
                  onClearInitialChatRecipient={() => setInitialChatRecipient(null)}
                  onSendDirectChatMessage={handleSendDirectChatMessage}
                  onDeleteDirectChatMessage={handleDeleteDirectChatMessage}
                  onChangeSubscription={handleChangeSubscription}
                  identityVerification={myIdentityVerification}
                  pendingKycCount={allIdentityVerifications.filter((d) => d.status === 'PENDING_REVIEW').length}
                  onOpenVerificationModal={() => setIsVerificationModalOpen(true)}
                  pendingStoreModerationCount={pendingStoreModerationCount}
                  onOpenStoreModerationModal={() => setIsStoreModerationModalOpen(true)}
                  onSwitchAccountType={(nextType) => void handleSwitchAccountType(nextType)}
                  onOpenIdentificationGate={() => setShowIdentificationGate(true)}
                  myReceivedStoreOffers={myReceivedStoreOffers}
                  onUseStoreOffer={handleUseStoreOffer}
                  onDeclineStoreOffer={handleDeclineStoreOffer}
                  liveTrackingCount={activeLiveTrackingCount}
                  liveSosCount={sosLiveTrackingCount}
                  onOpenSuperadminLiveTracking={() => setIsSuperadminLiveModalOpen(true)}
                  onUpdateAccountEnhancements={handleUpdateAccountEnhancements}
                  onRedeemAdFreePass={handleRedeemAdFreePass}
                  rentalInspections={rentalInspections}
                  onSaveRentalInspectionPhoto={handleSaveRentalInspectionPhoto}
                  myReferralClaim={myReferralClaim}
                  sponsorReferralClaims={sponsorReferralClaims}
                  onClaimReferralCode={handleClaimReferralCode}
                  onNavigateTab={(tab) => {
                    setActiveTab(tab);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              )}
            </>
          )}
          </Suspense>
        </main>

        {/* Bottom Tab Bar */}
        <Navigation
          workspaceMode={workspaceMode}
          activeTab={activeTab}
          onChangeTab={(tab) => {
            setActiveTab(tab);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          activeProTab={activeProTab}
          onChangeProTab={(tab) => {
            setActiveProTab(tab);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          activeStoreTab={activeStoreTab}
          onChangeStoreTab={(tab) => {
            setActiveStoreTab(tab);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          incidentCount={incidents.filter((i) => i.severity === 'high').length}
          proBookingsCount={
            bookings.filter((b) => b.guideIncluded).length +
            vendorOrders.filter(
              (vo) =>
                vo.paymentStatus !== 'REFUNDED' &&
                vo.items.some((it) => it.kind === 'activity') &&
                ['PENDING_VENDOR', 'CONFIRMED'].includes(vo.fulfillmentStatus)
            ).length
          }
          storeOrdersCount={
            marketplaceOrders.filter(
              (o) =>
                o.paymentStatus !== 'REFUNDED' &&
                ['PENDING_VENDOR', 'CONFIRMED', 'PREPARING'].includes(o.fulfillmentStatus)
            ).length +
            vendorOrders.filter(
              (vo) =>
                vo.paymentStatus !== 'REFUNDED' &&
                vo.items.some((it) => it.kind === 'product' || it.kind === 'rental') &&
                ['PENDING_VENDOR', 'CONFIRMED', 'PREPARING'].includes(vo.fulfillmentStatus)
            ).length
          }
        />

        {/* Modals & Bottom Sheets */}
        <MultiServiceCartModal
          event={selectedEventForCart}
          onClose={() => setSelectedEventForCart(null)}
          onBookingConfirmed={handleBookingConfirmed}
          onShareExpedition={(booked) => {
            setSelectedEventForCart(null);
            setBookingToShareFromCheckout(booked);
          }}
        />

        <ShuttleBookingModal
          shuttles={shuttles}
          shuttleLiveLocations={shuttleLiveLocations}
          isOpen={isShuttleModalOpen}
          focusedShuttleId={focusedShuttleId}
          onClose={() => {
            setIsShuttleModalOpen(false);
            setFocusedShuttleId(null);
          }}
          onBookShuttle={handleBookShuttle}
        />

        <SOSModal
          isOpen={isSOSModalOpen}
          onClose={() => setIsSOSModalOpen(false)}
          trustedContacts={trustedContacts}
        />

        <GPSTrackerModal
          isOpen={isGPSTrackerOpen}
          onClose={() => setIsGPSTrackerOpen(false)}
          onFinishActivity={handleFinishGPSActivity}
          referenceTrails={communityTrails}
          onTriggerOffTrailAlert={({ deviationMeters, coords, trailName }) => {
            const coordLabel = coords
              ? `${coords[0].toFixed(4)}, ${coords[1].toFixed(4)}`
              : tr('Position GPS enregistrée', 'Recorded GPS fix', 'تم تسجيل موقع GPS');
            const title = tr(
              `⚠️ Alerte hors-sentier (+${deviationMeters} m)`,
              `⚠️ Off-trail alert (+${deviationMeters} m)`,
              `⚠️ تنبيه خروج عن المسار (+${deviationMeters} م)`
            );
            const body = tr(
              `Écart détecté sur ${trailName || 'le tracé prévu'} (${coordLabel}). Alerte transmise à ${trustedContacts.length} proche(s) & Écogardes 1404.`,
              `Deviation detected on ${trailName || 'planned route'} (${coordLabel}). Alert queued for ${trustedContacts.length} trusted contact(s) & Rangers 1404.`,
              `تم رصد انحراف عن ${trailName || 'المسار المخطط'} (${coordLabel}). تم تنبيه ${trustedContacts.length} جهات والإنقاذ 1404.`
            );
            setActiveAlertBanner({ title, body });
            showToast(title, body);
          }}
        />

        <CapacitorGuideModal
          isOpen={isCapacitorGuideOpen}
          onClose={() => setIsCapacitorGuideOpen(false)}
        />

        <ChecklistModal
          isOpen={isChecklistOpen}
          onClose={() => setIsChecklistOpen(false)}
        />

        <FavoritePhotosModal
          photos={photos}
          favoriteIds={user.favoritePhotoIds || []}
          isOpen={isFavoritePhotosModalOpen}
          onClose={() => setIsFavoritePhotosModalOpen(false)}
          onSaveFavorites={handleSaveFavoritePhotos}
        />

        <TopThreePhotosModal
          photos={photos}
          topThreeIds={user.topThreePhotoIds || []}
          isOpen={isTopThreeModalOpen}
          onClose={() => setIsTopThreeModalOpen(false)}
          onSaveTopThree={handleSaveTopThreePhotos}
        />

        <ExpertBookingModal
          expert={selectedExpertForBooking}
          isOpen={Boolean(selectedExpertForBooking)}
          initialDate={selectedExpertBookingDate}
          onClose={() => {
            setSelectedExpertForBooking(null);
            setSelectedExpertBookingDate(null);
          }}
          onBookingConfirmed={handleBookingConfirmed}
          onAddedToCart={() => {
            setIsCartOpen(true);
            showToast(
              tr('Guide ajouté au Panier', 'Guide Added to Cart', 'تمت إضافة المرشد إلى السلة'),
              tr(
                'Votre créneau d’accompagnement est synchronisé dans le Panier Unifié.',
                'Your guiding slot is synced in the Unified Cart.',
                'تمت مزامنة موعد الإرشاد في السلة الموحدة.'
              )
            );
          }}
        />

        <RentalModal
          rentals={rentals}
          isOpen={isRentalModalOpen}
          onClose={() => setIsRentalModalOpen(false)}
          onRentalConfirmed={handleBookingConfirmed}
          storeReviews={storeReviews}
          authUser={
            firebaseUser
              ? {
                  uid: firebaseUser.uid,
                  email: firebaseUser.email,
                  displayName: firebaseUser.displayName,
                  photoURL: firebaseUser.photoURL,
                }
              : null
          }
          onSignInGoogle={handleSignInGoogle}
          onAddStoreReview={handleAddStoreReview}
          onDeleteStoreReview={handleDeleteStoreReview}
        />

        <Suspense fallback={null}>
          {isOfflineMapsModalOpen && (
            <OfflineMapsModal
              isOpen={isOfflineMapsModalOpen}
              onClose={() => setIsOfflineMapsModalOpen(false)}
              onMapsUpdated={() =>
                showToast(
                  tr('Stockage Mis à Jour', 'Storage Updated', 'تم تحديث التخزين'),
                  tr(
                    'Cartes hors-ligne actualisées en mémoire locale.',
                    'Offline maps updated in local storage.',
                    'تم تحديث الخرائط دون اتصال في الذاكرة المحلية.'
                  )
                )
              }
              onViewOfflineMap={() => {
                setExplorerOfflineMode(true);
                setActiveTab('explorer');
              }}
            />
          )}
        </Suspense>

        <NotificationCenterModal
          isOpen={isNotificationCenterOpen}
          onClose={() => {
            setIsNotificationCenterOpen(false);
            const notifs = getStoredNotifications();
            setActiveAlertsCount(notifs.filter((n) => n.enabled).length);
          }}
          bookings={effectiveBookings}
          onTriggerTestBanner={(title, body) => {
            setActiveAlertBanner({ title, body });
          }}
          unreadChatsCount={
            directChats.filter(
              (c) =>
                Boolean(c.lastMessageText?.trim()) &&
                c.lastMessageSenderId !== firebaseUser?.uid
            ).length
          }
          latestChatSender={(() => {
            const incoming = directChats.find(
              (c) =>
                Boolean(c.lastMessageText?.trim()) &&
                c.lastMessageSenderId !== firebaseUser?.uid
            );
            if (!incoming) return null;
            return incoming.participantAId === firebaseUser?.uid
              ? incoming.participantBName
              : incoming.participantAName;
          })()}
          activeSafetyCheckin={
            activeSafetyCheckin
              ? {
                  title: `${activeSafetyCheckin.trailName} (${activeSafetyCheckin.parkName})`,
                  status: activeSafetyCheckin.status,
                  expectedReturnAtMs: activeSafetyCheckin.deadlineAtMs,
                }
              : null
          }
          upcomingShuttleReminder={(() => {
            const shuttleBooking = effectiveBookings.find((b) => Boolean(b.shuttleDetail));
            const matchingShuttle = shuttles[0];
            if (!shuttleBooking && !matchingShuttle) return null;
            return {
              route: matchingShuttle
                ? `${matchingShuttle.departurePoint} → ${matchingShuttle.destination}`
                : shuttleBooking?.eventTitle || 'Navette Gabon',
              departureTime: matchingShuttle?.departureTime || '06h30',
              station:
                matchingShuttle?.departurePoint ||
                shuttleBooking?.shuttleDetail ||
                'Point de rassemblement Libreville',
            };
          })()}
          latestVolunteerAction={(() => {
            const mine = ecoOrgParticipations.find((p) =>
              firebaseUser?.uid ? p.userId === firebaseUser.uid : true
            );
            if (!mine) return null;
            return {
              orgName: mine.orgAcronym,
              activityTitle: mine.activityTitle,
              pointsAwarded: mine.ecoPointsAwarded ?? 75,
            };
          })()}
          onQuickAction={(action: NotificationQuickAction) => {
            if (action === 'OPEN_CHAT') {
              handleOpenPrivateChat();
            } else if (action === 'OPEN_SAFETY') {
              setActiveTab('safety');
            } else if (action === 'OPEN_SHUTTLES') {
              setIsShuttleModalOpen(true);
            } else if (action === 'OPEN_ECO_ORGS') {
              setActiveTab('explorer');
            }
          }}
        />

        <EcoChallengeValidationModal
          challenge={selectedEcoChallengeForModal}
          existingCompletion={
            selectedEcoChallengeForModal
              ? ecoChallenges.find((c) => c.id === selectedEcoChallengeForModal.challengeId)
              : undefined
          }
          isOpen={Boolean(selectedEcoChallengeForModal)}
          onClose={() => setSelectedEcoChallengeForModal(null)}
          authUser={
            firebaseUser
              ? {
                  uid: firebaseUser.uid,
                  email: firebaseUser.email,
                  displayName: firebaseUser.displayName,
                  photoURL: firebaseUser.photoURL,
                }
              : null
          }
          isAuthLoading={isAuthLoading}
          onSignInGoogle={handleSignInGoogle}
          onConfirmCompletion={handleCompleteEcoChallenge}
          onRemoveCompletion={handleRemoveEcoChallenge}
        />

        <ExpeditionShareModal
          booking={bookingToShareFromCheckout}
          user={user}
          ecoChallenges={ecoChallenges}
          events={events}
          isOpen={Boolean(bookingToShareFromCheckout)}
          onClose={() => setBookingToShareFromCheckout(null)}
        />

        <Suspense fallback={null}>
          {isCommunityModalOpen && (
            <CommunityHubModal
              isOpen={isCommunityModalOpen}
              initialTab={communityModalTab}
              onClose={() => setIsCommunityModalOpen(false)}
              authUser={
                firebaseUser
                  ? {
                      uid: firebaseUser.uid,
                      email: firebaseUser.email,
                      displayName: firebaseUser.displayName,
                      photoURL: firebaseUser.photoURL,
                    }
                  : null
              }
              onSignInGoogle={handleSignInGoogle}
              activities={communityActivities}
              chatMessages={communityChatMessages}
              onPublishActivity={handlePublishCommunityActivity}
              onDeleteActivity={handleDeleteCommunityActivity}
              onSendChatMessage={handleSendCommunityChatMessage}
              onDeleteChatMessage={handleDeleteCommunityChatMessage}
            />
          )}
        </Suspense>

        <SimulatedAdStrip
          visible={
            workspaceMode === 'explorer' &&
            !isStickyStripHidden &&
            adSimSettings.showStickyStrip &&
            (isFreeTier || adSimSettings.forcePreview)
          }
          autoRotate={adSimSettings.autoRotate}
          dismissedAdIds={dismissedAdIds}
          onNavigateTab={(tab) => {
            setActiveTab(tab);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenInterstitial={(ad, mode) => setActiveInterstitialAd({ ad, mode })}
          onOpenSimulator={() => setIsAdSimulatorOpen(true)}
          onDismissStrip={() => setIsStickyStripHidden(true)}
        />

        <AdInterstitialModal
          ad={activeInterstitialAd?.ad || null}
          mode={activeInterstitialAd?.mode || 'interstitial'}
          onClose={() => setActiveInterstitialAd(null)}
          onNavigateTab={(tab) => {
            setActiveTab(tab);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onClaimReward={async (ad) => {
            const nextPoints = computeUpdatedEcoPoints(
              userRef.current.ecoPoints ?? 0,
              AD_SIM_REWARDED_POINTS
            );
            const updatedProfile: UserProfile = {
              ...userRef.current,
              ecoPoints: nextPoints,
            };
            userRef.current = updatedProfile;
            setUser(updatedProfile);
            if (firebaseUser && firebaseUser.emailVerified && authReady) {
              await updateUserProfileFields(firebaseUser.uid, updatedProfile).catch((err) =>
                console.error('Erreur crédit points pub récompensée:', err)
              );
            }
            const partner = ad.copy[lang]?.partnerName || ad.copy.fr.partnerName;
            showToast(
              tr(
                `+${AD_SIM_REWARDED_POINTS} pts éco crédités !`,
                `+${AD_SIM_REWARDED_POINTS} eco-points credited!`,
                `تمت إضافة +${AD_SIM_REWARDED_POINTS} نقطة بيئية!`
              ),
              tr(
                `Merci d’avoir visionné la pub simulée de ${partner}.`,
                `Thanks for watching the simulated ad from ${partner}.`,
                `شكراً لمشاهدة الإعلان التجريبي من ${partner}.`
              )
            );
          }}
        />

        <AdSimulatorModal
          isOpen={isAdSimulatorOpen}
          onClose={() => setIsAdSimulatorOpen(false)}
          settings={adSimSettings}
          onUpdateSettings={(next) => {
            setAdSimSettings(next);
            if (next.showStickyStrip) {
              setIsStickyStripHidden(false);
            }
            saveAdSimSettings(next);
          }}
          metrics={adSimMetrics}
          onMetricsChanged={setAdSimMetrics}
          dismissedCount={dismissedAdIds.length}
          onRestoreDismissed={() => {
            setDismissedAdIds([]);
            setIsStickyStripHidden(false);
            showToast(
              tr('Publicités restaurées', 'Ads restored', 'تمت استعادة الإعلانات'),
              tr(
                'Toutes les campagnes simulées sont à nouveau visibles.',
                'All simulated campaigns are visible again.',
                'أصبحت جميع الحملات التجريبية مرئية مجدداً.'
              )
            );
          }}
          isFreeTier={isFreeTier}
          onLaunchInterstitial={(ad, mode) => setActiveInterstitialAd({ ad, mode })}
        />

        <ActivityDetailModal
          event={selectedEventForDetail}
          reviews={reviews}
          isFavorite={selectedEventForDetail ? favoriteEventIds.includes(selectedEventForDetail.id) : false}
          userGpsCoords={userGpsCoords}
          isLocatingUser={isLocatingUser}
          onActivateUserLocation={handleActivateUserLocation}
          onLocateOnMap={(evt) => {
            setSelectedEventForDetail(null);
            handleFocusActivityOnMap(evt);
          }}
          onToggleFavorite={handleToggleFavoriteEvent}
          onClose={() => setSelectedEventForDetail(null)}
          onAddToUnifiedCart={(evt, opts) => {
            addEventToCart(evt, opts);
            setSelectedEventForDetail(null);
            setIsCartOpen(true);
            const locEvt = localizeEvent(evt, lang);
            showToast(
              tr('Ajouté au Panier Unifié', 'Added to Unified Cart', 'تمت الإضافة إلى السلة الموحدة'),
              tr(
                `"${locEvt.title}" (${opts.participants} pers.) ajouté.`,
                `"${locEvt.title}" (${opts.participants} guest(s)) added.`,
                `تمت إضافة "${locEvt.title}" (${opts.participants} أفراد).`
              )
            );
          }}
          onQuickCheckout={(evt) => {
            setSelectedEventForDetail(null);
            setSelectedEventForCart(evt);
          }}
          isLiveSharingThisActivity={
            Boolean(selectedEventForDetail && liveTracking.activeTarget?.activityId === selectedEventForDetail.id)
          }
          onStartLiveShare={handleStartLiveShareForEvent}
          onStopLiveShare={() => void handleStopLiveShare()}
        />

        <UnifiedCartModal
          userId={firebaseUser?.uid || null}
          userPhone={user.phone}
          userEcoPoints={user.ecoPoints ?? 0}
          onOrderCompleted={(order) => {
            void handleMarketplaceOrderCompleted(order);
            void refreshVendorOrders();
          }}
          onStockUpdated={(nextStock) => setLiveStockMap(nextStock)}
          onOrderStatusUpdated={(updated) => {
            setMarketplaceOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
            void refreshLiveStock();
            void refreshVendorOrders();
            if (firebaseUser && firebaseUser.emailVerified && authReady) {
              return updateMarketplaceOrderStatusInFirestore(firebaseUser.uid, updated.id, {
                paymentStatus: updated.paymentStatus,
                fulfillmentStatus: updated.fulfillmentStatus,
              });
            }
          }}
          onExploreCatalog={() => setActiveTab('equipement')}
        />

        <Suspense fallback={null}>
          {isVendorPortalOpen && (
            <VendorPortalModal
              isOpen={isVendorPortalOpen}
              onClose={() => setIsVendorPortalOpen(false)}
              authUser={
                firebaseUser
                  ? {
                      uid: firebaseUser.uid,
                      email: firebaseUser.email,
                      displayName: firebaseUser.displayName,
                    }
                  : null
              }
              onSignInGoogle={handleSignInGoogle}
              vendorListings={vendorListings}
              orders={marketplaceOrders}
              onCreateListing={handleCreateVendorListing}
              onUpdateListing={handleUpdateVendorListing}
              onDeleteListing={handleDeleteVendorListing}
              onUpdateOrderFulfillment={handleUpdateOrderFulfillment}
              onRefundOrder={handleRefundOrder}
            />
          )}
        </Suspense>

        <GoogleAuthHelpModal
          issue={googleAuthIssue}
          isLoading={isAuthLoading}
          onClose={() => setGoogleAuthIssue(null)}
          onRetryPopup={() => void handleSignInGoogle()}
          onRetryRedirect={() => void handleRetryGoogleRedirect()}
        />

        <Suspense fallback={null}>
          {isVerificationModalOpen && (
            <ProfileVerificationModal
              isOpen={isVerificationModalOpen}
              onClose={() => setIsVerificationModalOpen(false)}
              user={user}
              authUser={
                firebaseUser
                  ? {
                      uid: firebaseUser.uid,
                      email: firebaseUser.email,
                      displayName: firebaseUser.displayName,
                      photoURL: firebaseUser.photoURL,
                    }
                  : null
              }
              myDossier={myIdentityVerification}
              allDossiers={allIdentityVerifications}
              onSignInGoogle={handleSignInGoogle}
              onRequestPhoneOtp={handleRequestPhoneOtp}
              onConfirmPhoneOtp={handleConfirmPhoneOtp}
              onSubmitIdentityDossier={handleSubmitIdentityDossier}
              onAdminReviewDossier={handleAdminReviewDossier}
            />
          )}
        </Suspense>

        <Suspense fallback={null}>
          {isStoreModerationModalOpen && (
            <StoreModerationModal
              isOpen={isStoreModerationModalOpen}
              onClose={() => setIsStoreModerationModalOpen(false)}
              listings={vendorListings}
              onModerateListing={handleModerateVendorListing}
            />
          )}
        </Suspense>

        <Suspense fallback={null}>
          {isGlobalSearchOpen && (
            <GlobalSearchModal
              isOpen={isGlobalSearchOpen}
              onClose={() => setIsGlobalSearchOpen(false)}
              events={dynamicEvents}
              experts={dynamicExperts}
              rentals={rentals}
              vendorListings={vendorListings}
              proProfiles={proProfiles}
              storeProfiles={storeProfiles}
              communityActivities={communityActivities}
              publicProfiles={publicProfiles}
              ecoOrganizations={mergedEcoOrganizations}
              onNavigateTab={(tab) => {
                handleChangeWorkspaceMode('explorer');
                setActiveTab(tab);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onSelectEvent={(evt) => setSelectedEventForCart(evt)}
              onFocusEventOnMap={(eventId) => {
                const found = dynamicEvents.find((e) => e.id === eventId);
                if (found) handleFocusActivityOnMap(found);
              }}
              onBookExpert={(exp) => setSelectedExpertForBooking(exp)}
              onOpenRentalModal={() => setIsRentalModalOpen(true)}
              onOpenSocialSubTab={(sub) => {
                setSocialSubTab(sub);
                handleChangeWorkspaceMode('explorer');
                setActiveTab('social');
              }}
            />
          )}
        </Suspense>

        <Suspense fallback={null}>
          {isSuperadmin && isSuperadminLiveModalOpen && (
            <SuperadminLiveTrackingModal
              isOpen={isSuperadminLiveModalOpen}
              onClose={() => setIsSuperadminLiveModalOpen(false)}
              locations={mergedSuperadminLiveLocations}
              wsConnected={liveWsConnected}
              onUpdateStatus={adminUpdateActivityLiveLocationStatus}
              onDeleteLocation={deleteActivityLiveLocation}
            />
          )}
        </Suspense>

        <Suspense fallback={null}>
          {isMapPrivacyModalOpen && (
            <MapPrivacySettingsModal
              isOpen={isMapPrivacyModalOpen}
              onClose={() => setIsMapPrivacyModalOpen(false)}
              isSignedIn={Boolean(firebaseUser && firebaseUser.emailVerified)}
              onSignInGoogle={() => void handleSignInGoogle()}
              settings={locationPrivacy}
              friends={friendDirectoryOptions}
              onSaveSettings={handleSaveLocationPrivacy}
              onToggleFriendFollow={handleToggleFriendFollow}
              onManualRefreshPosition={() =>
                refreshFriendLocationForContext('MANUAL', 'Carte Explorer', {
                  force: true,
                  showToastOnSuccess: true,
                })
              }
              isRefreshingPosition={isRefreshingFriendPosition}
              lastSharedLocation={lastOwnFriendLocation}
            />
          )}
        </Suspense>

        <Suspense fallback={null}>
          {totemLevelUpModalState.isOpen && (
            <TotemLevelUpModal
              isOpen={totemLevelUpModalState.isOpen}
              previousStage={totemLevelUpModalState.previousStage}
              progression={currentTotemProgression}
              user={user}
              onClose={() =>
                setTotemLevelUpModalState((prev) => ({ ...prev, isOpen: false }))
              }
              onShareToSocialFeed={
                firebaseUser && firebaseUser.emailVerified && authReady
                  ? (payload) => handlePublishCommunityActivity(payload)
                  : undefined
              }
            />
          )}
        </Suspense>

        {/* Participant Floating Live GPS Broadcast Bar */}
        {liveTracking.isSharing && liveTracking.activeTarget && (
          <div className="fixed bottom-20 lg:bottom-4 right-3 left-3 sm:left-auto sm:w-[400px] z-[1100] rounded-2xl glass-modal border border-emerald-500/45 shadow-2xl p-3 animate-in slide-in-from-bottom-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                    liveTracking.status === 'SOS'
                      ? 'bg-rose-500 animate-ping'
                      : liveTracking.status === 'PAUSED'
                      ? 'bg-amber-400'
                      : 'bg-emerald-400 animate-pulse'
                  }`}
                />
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                    {liveTracking.status === 'SOS'
                      ? tr('SOS DIFFUSÉ · Supervision alertée', 'SOS BROADCASTING · Supervision alerted', 'بث الطوارئ · تم تنبيه الإشراف')
                      : liveTracking.status === 'PAUSED'
                      ? tr('GPS Live en pause', 'Live GPS Paused', 'GPS المباشر متوقف مؤقتًا')
                      : tr('GPS Live actif (Superadmin)', 'Live GPS Active (Superadmin)', 'GPS المباشر نشط')}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                    {liveTracking.activeTarget.activityTitle}
                    {liveTracking.lastFix?.accuracyM
                      ? ` · ±${Math.round(liveTracking.lastFix.accuracyM)}m`
                      : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleStopLiveShare()}
                aria-label={tr('Arrêter GPS Live', 'Stop Live GPS', 'إيقاف GPS المباشر')}
                className="p-1.5 rounded-lg bg-black/10 dark:bg-white/10 hover:bg-black/20 dark:hover:bg-white/20 text-slate-700 dark:text-white transition shrink-0"
              >
                <Square className="w-3.5 h-3.5" />
              </button>
            </div>

            {liveTracking.gpsError && (
              <p className="mt-1.5 text-[11px] text-amber-700 dark:text-amber-300 bg-amber-500/15 border border-amber-500/30 rounded-lg px-2 py-1">
                {liveTracking.gpsError}
              </p>
            )}

            <div className="mt-2 flex items-center gap-1.5">
              <button
                type="button"
                onClick={liveTracking.togglePause}
                className="flex-1 py-1.5 px-2.5 rounded-xl text-[11px] font-bold bg-stone-100 dark:bg-white/10 hover:bg-stone-200 dark:hover:bg-white/15 text-slate-800 dark:text-white flex items-center justify-center gap-1 transition"
              >
                {liveTracking.status === 'PAUSED' ? (
                  <>
                    <Play className="w-3 h-3" />
                    <span>{tr('Reprendre', 'Resume', 'استئناف')}</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3 h-3" />
                    <span>{tr('Pause', 'Pause', 'إيقاف مؤقت')}</span>
                  </>
                )}
              </button>

              {liveTracking.status === 'SOS' ? (
                <button
                  type="button"
                  onClick={liveTracking.clearSos}
                  className="flex-1 py-1.5 px-2.5 rounded-xl text-[11px] font-bold bg-amber-500 text-slate-950 flex items-center justify-center gap-1 transition"
                >
                  <CheckCircle2 className="w-3 h-3" />
                  <span>{tr('Annuler SOS', 'Clear SOS', 'إلغاء الطوارئ')}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    liveTracking.triggerSos(
                      tr(
                        'Demande d’assistance urgente sur le parcours',
                        'Urgent assistance requested on trail',
                        'طلب مساعدة عاجلة على المسار'
                      )
                    )
                  }
                  className="flex-1 py-1.5 px-2.5 rounded-xl text-[11px] font-black bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center gap-1 transition"
                >
                  <AlertTriangle className="w-3 h-3" />
                  <span>{tr('Alerte SOS', 'SOS Alert', 'تنبيه طوارئ')}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => void handleStopLiveShare()}
                className="py-1.5 px-2.5 rounded-xl text-[11px] font-bold bg-slate-800 hover:bg-slate-700 text-white transition"
              >
                {tr('Arrêter', 'Stop', 'إيقاف')}
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
