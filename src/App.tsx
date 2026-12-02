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
} from './types';
import type { ProfileSubTab } from './components/views/ProfileView';
import type { SocialSubTab } from './components/views/SocialView';
import type { SiteContributionDraftInput } from './components/SiteContributionsSection';
import type { SubmittedSiteDraftInput } from './components/SubmitSiteSection';
import type { ChatRecipientTarget } from './components/PrivateChatSection';
import type { SubmitIdentityDraftInput } from './components/ProfileVerificationModal';
import { useLanguage } from './contexts/LanguageContext';
import { useCart } from './contexts/CartContext';
import { TRANSLATIONS } from './i18n/translations';
import { INITIAL_EVENTS, INITIAL_SHUTTLES, INITIAL_INCIDENTS, INITIAL_USER, INITIAL_EXPEDITION_PHOTOS, INITIAL_EXPERTS, INITIAL_RENTALS, INITIAL_EXPEDITION_REVIEWS } from './data/mockData';
import { ECO_CHALLENGES_CATALOG, computeEcoProgress, getEcoChallengeByEventId } from './data/ecoChallenges';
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
import { NotificationCenterModal } from './components/NotificationCenterModal';
import { EcoChallengeValidationModal } from './components/EcoChallengesSection';
import { ExpeditionShareModal } from './components/ExpeditionShareModal';
import { GoogleAuthHelpModal } from './components/GoogleAuthHelpModal';
import { SplashScreen } from './components/SplashScreen';
import { WorkspaceModeBar } from './components/WorkspaceModeBar';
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
import { WifiOff, CheckCircle2, BellRing, X, ArrowRight } from 'lucide-react';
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
  deleteCommunityActivity,
  subscribeCommunityActivities,
  sendCommunityChatMessage,
  deleteCommunityChatMessage,
  subscribeCommunityChatMessages,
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
} from './firebase';
import { getGuestOrderControlToken } from './utils/guestOrderTokens';
import {
  getStoredActivityLocationsEnabled,
  saveStoredActivityLocationsEnabled,
  getStoredUserGpsCoords,
  saveStoredUserGpsCoords,
  resolveParkCoords,
  isValidCoords,
} from './utils/activityLocation';
import {
  enqueueOfflineAction,
  getOfflineQueue,
  removeOfflineQueueItem,
} from './utils/offlineSyncQueue';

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
  const [incidents, setIncidents] = useState<SafetyIncident[]>(INITIAL_INCIDENTS);
  const [user, setUser] = useState<UserProfile>(() => ({
    ...INITIAL_USER,
    accountType: selectedAccountTypeRef.current,
  }));
  const [bookings, setBookings] = useState<Booking[]>([
    {
      id: 'bk-default-1',
      refNumber: 'MANG-AIRTEL-782194',
      eventId: 'evt-1',
      eventTitle: 'Bivouac & Canopée Mondah',
      eventDate: 'Samedi 14 Nov 2026',
      location: 'Parc Nat. Mondah',
      shuttleIncluded: true,
      shuttleDetail: 'Navette Charbonnages 06h30',
      tentIncluded: true,
      guideIncluded: true,
      totalAmount: 22500,
      paymentMethod: 'AIRTEL',
      payerPhone: '+241 74 12 34 56',
      timestamp: '07 Nov 2026, 14:32',
      status: 'CONFIRMED',
      qrCodeSeed: 'MANGOREMA-PASS:MANG-AIRTEL-782194:22500:GABON',
    },
  ]);

  // Photos, Reviews & Ecological Zero-Waste Challenges State
  const [photos, setPhotos] = useState<ExpeditionPhoto[]>(INITIAL_EXPEDITION_PHOTOS);
  const [reviews, setReviews] = useState<ExpeditionReview[]>(INITIAL_EXPEDITION_REVIEWS);
  const [ecoChallenges, setEcoChallenges] = useState<EcoChallengeCompletion[]>([]);
  const [ecoLogs, setEcoLogs] = useState<EcoLogEntry[]>([]);
  const [trustedContacts, setTrustedContacts] = useState<TrustedContact[]>([]);
  const [communityActivities, setCommunityActivities] = useState<CommunityActivity[]>([]);
  const [communityChatMessages, setCommunityChatMessages] = useState<CommunityChatMessage[]>([]);
  const [siteContributions, setSiteContributions] = useState<SiteContribution[]>([]);
  const [submittedSites, setSubmittedSites] = useState<SubmittedSite[]>([]);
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

  // Experts, Rentals & Marketplace State
  const [experts] = useState<ExpertGuide[]>(INITIAL_EXPERTS);
  const [rentals] = useState<RentalItem[]>(INITIAL_RENTALS);
  const [selectedExpertForBooking, setSelectedExpertForBooking] = useState<ExpertGuide | null>(null);
  const [isRentalModalOpen, setIsRentalModalOpen] = useState(false);
  const [isOfflineMapsModalOpen, setIsOfflineMapsModalOpen] = useState(false);
  const [myIdentityVerification, setMyIdentityVerification] = useState<IdentityVerification | null>(null);
  const [allIdentityVerifications, setAllIdentityVerifications] = useState<IdentityVerification[]>([]);
  const [isVerificationModalOpen, setIsVerificationModalOpen] = useState(false);
  const [isStoreModerationModalOpen, setIsStoreModerationModalOpen] = useState(false);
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
  const [isNotificationCenterOpen, setIsNotificationCenterOpen] = useState(false);
  const [isGlobalSearchOpen, setIsGlobalSearchOpen] = useState(false);
  const [activeAlertBanner, setActiveAlertBanner] = useState<{ title: string; body: string } | null>(null);
  const [activeAlertsCount, setActiveAlertsCount] = useState<number>(1);
  const knownDirectChatTimestampsRef = React.useRef<Map<string, number> | null>(null);
  const knownOfferIdsRef = React.useRef<Set<string> | null>(null);

  // Hydrate offline park maps from IndexedDB & register Ctrl/Cmd + K global search shortcut
  useEffect(() => {
    void hydrateOfflineMapsFromIndexedDB();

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
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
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

          if (pendingDraft) {
            pendingIdentificationDraftRef.current = null;
            await applyIdentificationDraft(pendingDraft, fbUser, syncedProfile);
          } else {
            setUser(syncedProfile);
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
                ecoPoints: progress.ecoPoints,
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
      setVendorOrders([]);
      setPublicProfiles([]);
      setSiteContributions([]);
      setSubmittedSites([]);
      setDirectChats([]);
      setMyIdentityVerification(null);
      setAllIdentityVerifications([]);
      setInitialChatRecipient(null);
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

  const handlePublishCommunityActivity = async (payload: {
    parkName: string;
    activityType: CommunityActivityType;
    title: string;
    description: string;
    photoUrl?: string;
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

    await publishCommunityActivity(firebaseUser.uid, {
      id: activityId,
      authorName: firebaseUser.displayName || user.name,
      authorAvatar: firebaseUser.photoURL || user.avatar,
      parkName: payload.parkName,
      activityType: payload.activityType,
      title: payload.title,
      description: payload.description,
      photoUrl: payload.photoUrl,
      distanceKm: payload.distanceKm,
      elevationM: payload.elevationM,
      createdAtLabel,
    });
    showToast(
      tr('Activité Publiée !', 'Activity Published!', 'تم نشر النشاط!'),
      tr(
        'Votre sortie est désormais visible et ouverte aux commentaires.',
        'Your outing is now live and open for comments.',
        'أصبحت رحلتك مرئية الآن ومفتوحة للتعليقات.'
      )
    );
  };

  const handleDeleteCommunityActivity = async (activityId: string) => {
    await deleteCommunityActivity(activityId);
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
      authorName: firebaseUser.displayName || user.name,
      authorAvatar: firebaseUser.photoURL || user.avatar,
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
      authorName: firebaseUser.displayName || user.name,
      authorAvatar: firebaseUser.photoURL || user.avatar,
      rating: payload.rating,
      comment: payload.comment,
      photoUrl: payload.photoUrl,
      createdAtLabel,
    });

    showToast(
      tr('Avis Publié !', 'Review Published!', 'تم نشر التقييم!'),
      tr(
        'Votre note et votre commentaire ont été synchronisés avec Firestore.',
        'Your rating and review have been saved.',
        'تمت مزامنة تقييمك وتعليقك بنجاح.'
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

    const nextList = [
      newCompletion,
      ...ecoChallenges.filter((c) => c.id !== newCompletion.id),
    ];

    await saveEcoChallengeAndSyncProfile(firebaseUser.uid, newCompletion, nextList);
    const progress = computeEcoProgress(nextList);
    setEcoChallenges(nextList);
    setUser((prev) => ({
      ...prev,
      ecoPoints: progress.ecoPoints,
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
            `+${payload.challenge.ecoPoints} pts éco + preuve photo synchronisés sur Firebase.`,
            `+${payload.challenge.ecoPoints} eco pts + photo proof synced to Firebase.`,
            `+${payload.challenge.ecoPoints} نقطة بيئية + إثبات الصورة تمت مزامنتها.`
          )
        : tr(
            `+${payload.challenge.ecoPoints} pts éco synchronisés avec votre profil Firebase.`,
            `+${payload.challenge.ecoPoints} eco pts synced with your Firebase profile.`,
            `+${payload.challenge.ecoPoints} نقطة بيئية تمت مزامنتها مع ملفك.`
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
    await deleteEcoChallengeAndSyncProfile(
      firebaseUser.uid,
      challengeId,
      remaining,
      target?.proofStoragePath
    );
    const progress = computeEcoProgress(remaining);
    setEcoChallenges(remaining);
    setUser((prev) => ({
      ...prev,
      ecoPoints: progress.ecoPoints,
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
    showToast(
      tr('Observation Enregistrée', 'Observation Saved', 'تم حفظ الملاحظة'),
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
    if (activeTab !== 'social' && !isCommunityModalOpen) return;
    const unsub = subscribeCommunityChatMessages(
      (cloudMessages) => setCommunityChatMessages(cloudMessages),
      (err) => console.error('Firestore community chat sync error:', err)
    );
    return () => unsub();
  }, [firebaseUser, authReady, activeTab, isCommunityModalOpen]);

  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified || !authReady) return;
    const needsDirectory =
      activeTab === 'social' ||
      activeTab === 'profil' ||
      workspaceMode === 'store' ||
      workspaceMode === 'professional';
    if (!needsDirectory) return;
    const unsub = subscribePublicProfiles(
      (cloudProfiles) => setPublicProfiles(cloudProfiles),
      (err) => console.error('Firestore public profiles sync error:', err)
    );
    return () => unsub();
  }, [firebaseUser, authReady, activeTab, workspaceMode]);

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
    if (activeTab !== 'profil' && !isSOSModalOpen) return;
    const unsub = subscribeTrustedContacts(
      firebaseUser.uid,
      (cloudContacts) => setTrustedContacts(cloudContacts),
      (err) => console.error('Firestore trusted contacts sync error:', err)
    );
    return () => unsub();
  }, [firebaseUser, authReady, activeTab, isSOSModalOpen]);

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

  // Toast feedback
  const [toastMsg, setToastMsg] = useState<{ title: string; desc: string } | null>(null);

  const showToast = (title: string, desc: string) => {
    setToastMsg({ title, desc });
    setTimeout(() => setToastMsg(null), 3500);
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
    showToast(
      tr('Réservation Validée !', 'Booking Confirmed!', 'تم تأكيد الحجز!'),
      tr(
        `Pass ${stampedBooking.refNumber} généré.`,
        `Pass ${stampedBooking.refNumber} generated.`,
        `تم إنشاء البطاقة ${stampedBooking.refNumber}.`
      )
    );
  };

  const handleBookShuttle = (shuttle: ShuttleService) => {
    setShuttles((prev) =>
      prev.map((s) =>
        s.id === shuttle.id ? { ...s, bookedSeats: Math.min(s.totalSeats, s.bookedSeats + 1) } : s
      )
    );

    const locShuttle = localizeShuttle(shuttle, lang);
    const ref = `MANG-NAV-${Math.floor(100000 + Math.random() * 900000)}`;
    const shuttleBooking: Booking = {
      id: `bk-shut-${Date.now()}`,
      refNumber: ref,
      eventId: shuttle.id,
      eventTitle: `${tr('Navette', 'Shuttle', 'حافلة')} ${locShuttle.type} → ${locShuttle.destination}`,
      eventDate: `${tr('Départ', 'Departure', 'المغادرة')} ${shuttle.departureTime}`,
      location: locShuttle.departurePoint,
      shuttleIncluded: true,
      shuttleDetail: `${locShuttle.model} (${shuttle.departureTime})`,
      tentIncluded: false,
      guideIncluded: false,
      totalAmount: shuttle.price,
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
      qrCodeSeed: `MANGOREMA-SHUTTLE:${ref}:${shuttle.id}:${shuttle.price}`,
      createdAtMs: Date.now(),
    };

    setBookings((prev) => [shuttleBooking, ...prev]);
    if (firebaseUser && authReady) {
      saveBookingToFirestore(firebaseUser.uid, shuttleBooking).catch((err) =>
        console.error('Erreur sauvegarde billet navette Firestore:', err)
      );
    }

    showToast(
      tr('Navette Confirmée', 'Shuttle Confirmed', 'تم تأكيد الحافلة'),
      tr(
        `Place réservée (${locShuttle.departurePoint}) · Pass ${ref} ajouté.`,
        `Seat reserved (${locShuttle.departurePoint}) · Pass ${ref} added.`,
        `تم حجز المقعد (${locShuttle.departurePoint}) · أُضيفت التذكرة ${ref}.`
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
      await updateUserProfileFields(firebaseUser.uid, updatedProfile);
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

  const isFreeTier = user.subscription === 'Gratuit (0 F)';

  const handleDismissAd = (adId: string) => {
    setDismissedAdIds((prev) => (prev.includes(adId) ? prev : [...prev, adId]));
  };

  const handleUpgradeAdFree = () => {
    handleChangeWorkspaceMode('explorer');
    setProfileSubTab('parametres');
    setActiveTab('profil');
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

    const newOwnCount =
      siteContributions.filter((c) => c.userId === firebaseUser.uid).length + 1;
    void syncPublicExplorerProfile(firebaseUser.uid, user, newOwnCount).catch(() => undefined);

    showToast(
      tr('Contribution Publiée', 'Contribution Published', 'تم نشر المساهمة'),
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
      difficulty: input.difficulty,
      description: input.description,
      photoUrl,
      storagePath,
      status: 'PENDING_REVIEW',
      createdAtLabel,
    });

    showToast(
      tr('Site Soumis', 'Site Submitted', 'تم إرسال الموقع'),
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
    showToast(
      order.paymentStatus === 'PENDING'
        ? tr('Transaction en attente', 'Pending Transaction', 'معاملة قيد الانتظار')
        : tr('Paiement Vérifié !', 'Payment Verified!', 'تم التحقق من الدفع!'),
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
    showToast(
      tr('Paiement Confirmé', 'Payment Confirmed', 'تم تأكيد الدفع'),
      tr(
        `Commande ${order.refNumber} validée.`,
        `Order ${order.refNumber} confirmed.`,
        `تم اعتماد الطلب ${order.refNumber}.`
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
    return [...published, ...experts];
  }, [proProfiles, experts]);

  const activePartnerStores: StoreProfile[] = useMemo(
    () => storeProfiles.filter((s) => s.status === 'ACTIVE'),
    [storeProfiles]
  );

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
    if (!store.id || !store.ownerUserId || store.ownerUserId === firebaseUser.uid) return;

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
              orders={marketplaceOrders}
              bookings={bookings}
              vendorOrders={vendorOrders}
              onUpdateVendorOrderStatus={handleUpdateVendorOrderStatus}
              onSaveProProfile={handleSaveProProfile}
              onSaveSettlementSettings={handleSaveBusinessSettings}
              onCreateListing={handleCreateVendorListing}
              onUpdateListing={handleUpdateVendorListing}
              onDeleteListing={handleDeleteVendorListing}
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
                  onSelectEvent={(evt) => setSelectedEventForCart(evt)}
                  onOpenShuttles={() => setIsShuttleModalOpen(true)}
                  onOpenGPSTracker={() => setIsGPSTrackerOpen(true)}
                  onOpenChecklist={() => setIsChecklistOpen(true)}
                  onOpenSOS={() => setIsSOSModalOpen(true)}
                  onNavigateTab={(tab) => setActiveTab(tab)}
                  onOpenRental={() => setIsRentalModalOpen(true)}
                  onOpenNextEcoChallenge={() => {
                    const completedEventIds = new Set(ecoChallenges.map((c) => c.eventId));
                    const next =
                      ECO_CHALLENGES_CATALOG.find((c) => !completedEventIds.has(c.eventId)) ||
                      ECO_CHALLENGES_CATALOG[0];
                    setSelectedEcoChallengeForModal(next);
                  }}
                  onOpenChallengeModal={(challenge) => setSelectedEcoChallengeForModal(challenge)}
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
                  onOpenPresentation={() => setShowSplash(true)}
                />
              )}

              {activeTab === 'explorer' && (
                <ExplorerView
                  events={dynamicEvents}
                  experts={dynamicExperts}
                  photos={photos}
                  reviews={reviews}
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
                  onSelectEvent={(evt) => setSelectedEventForCart(evt)}
                  onOpenGPSTracker={() => setIsGPSTrackerOpen(true)}
                  onBookExpert={(exp) => setSelectedExpertForBooking(exp)}
                  onSignInGoogle={handleSignInGoogle}
                  onAddReview={handleAddExpeditionReview}
                  onDeleteReview={handleDeleteExpeditionReview}
                  userProfile={user}
                  siteContributions={siteContributions}
                  onPublishSiteContribution={handlePublishSiteContribution}
                  onDeleteSiteContribution={handleDeleteSiteContribution}
                  onStartPrivateChat={(target) => handleOpenPrivateChat(target)}
                  onOpenGallery={() => {
                    setActiveTab('galerie');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  isFreeTier={isFreeTier}
                  dismissedAdIds={dismissedAdIds}
                  onDismissAd={handleDismissAd}
                  onUpgradeAdFree={handleUpgradeAdFree}
                  onNavigateTab={(tab) => setActiveTab(tab)}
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
                  onOpenDetail={(evt) => setSelectedEventForDetail(evt)}
                  onSelectEvent={(evt) => setSelectedEventForCart(evt)}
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
                    if (challenge) setSelectedEcoChallengeForModal(challenge);
                  }}
                  onOpenCommunity={(tab) => handleOpenCommunity(tab)}
                  onNavigateShuttles={() => setActiveTab('transports')}
                  isFreeTier={isFreeTier}
                  dismissedAdIds={dismissedAdIds}
                  onDismissAd={handleDismissAd}
                  onUpgradeAdFree={handleUpgradeAdFree}
                  onNavigateTab={(tab) => setActiveTab(tab)}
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
                  onNavigateTab={(tab) => setActiveTab(tab)}
                />
              )}

              {activeTab === 'transports' && (
                <TransportsView
                  shuttles={shuttles}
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
                  onShuttleAddedToCart={(shuttle) => {
                    const locShuttle = localizeShuttle(shuttle, lang);
                    showToast(
                      tr('Navette ajoutée au Panier', 'Shuttle Added to Cart', 'تمت إضافة الحافلة إلى السلة'),
                      tr(
                        `${locShuttle.type} (${shuttle.departureTime}) ajoutée au Panier Unifié.`,
                        `${locShuttle.type} (${shuttle.departureTime}) added to Unified Cart.`,
                        `تمت إضافة ${locShuttle.type} (${shuttle.departureTime}) إلى السلة الموحدة.`
                      )
                    );
                  }}
                />
              )}

              {activeTab === 'safety' && (
                <SafetyView
                  incidents={incidents}
                  onOpenSOS={() => setIsSOSModalOpen(true)}
                  onAddIncident={handleAddIncident}
                  onNotifyBanner={(title, body) => setActiveAlertBanner({ title, body })}
                  onSyncNotificationsCount={() => {
                    const notifs = getStoredNotifications();
                    setActiveAlertsCount(notifs.filter((n) => n.enabled).length);
                  }}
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
                  onOpenProfile={() => {
                    setActiveTab('profil');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              )}

              {activeTab === 'profil' && (
                <ProfileView
                  user={user}
                  bookings={bookings}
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
                  marketplaceOrders={marketplaceOrders}
                  onOpenVendorPortal={() => setIsVendorPortalOpen(true)}
                  onSwitchWorkspaceMode={(mode) => handleChangeWorkspaceMode(mode)}
                  onConfirmPendingOrder={handleConfirmPendingOrder}
                  onRefundOrder={handleRefundOrder}
                  onOpenEcoChallengeModal={(challenge) => setSelectedEcoChallengeForModal(challenge)}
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
          onClose={() => setSelectedExpertForBooking(null)}
          onBookingConfirmed={handleBookingConfirmed}
        />

        <RentalModal
          rentals={rentals}
          isOpen={isRentalModalOpen}
          onClose={() => setIsRentalModalOpen(false)}
          onRentalConfirmed={handleBookingConfirmed}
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
          bookings={bookings}
          onTriggerTestBanner={(title, body) => {
            setActiveAlertBanner({ title, body });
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
        />

        <UnifiedCartModal
          userId={firebaseUser?.uid || null}
          userPhone={user.phone}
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

      </div>
    </div>
  );
}
