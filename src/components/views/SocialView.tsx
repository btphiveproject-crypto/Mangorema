/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Users,
  MessageCircle,
  MessageSquare,
  Camera,
  Heart,
  Send,
  Plus,
  Trash2,
  MapPin,
  Footprints,
  Trees,
  Tent,
  Leaf,
  Loader2,
  LogIn,
  Radio,
  ChevronDown,
  ChevronUp,
  Mountain,
  Route,
  Search,
  ShieldCheck,
  UserPlus,
  UserCheck,
  Compass,
  Store,
  Award,
  Sparkles,
  Image as ImageIcon,
  X,
} from 'lucide-react';
import {
  AccountType,
  ChatRoomId,
  CommunityActivity,
  CommunityActivityComment,
  CommunityActivityType,
  CommunityChatMessage,
  DirectChat,
  DirectChatMessage,
  ProfessionalProfile,
  PublicExplorerProfile,
  SiteContribution,
  StoreProfile,
  TabType,
  TotemAnimalId,
  UserProfile,
} from '../../types';
import { SponsoredAdCard } from '../SponsoredAdCard';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import {
  auth,
  addActivityComment,
  deleteActivityComment,
  subscribeActivityComments,
  subscribeActivityLikes,
  toggleActivityLike,
} from '../../firebase';
import { formatActivityPointsLabel, getCommunityPostPoints } from '../../data/activityPoints';
import { fetchCommunityActivitiesPage } from '../../services/firestorePagination';
import { useLanguage } from '../../contexts/LanguageContext';
import { sanitizeImageUrl, sanitizeStoredMediaUrl } from '../../utils/urlSecurity';
import { compressImageBlobToJpeg } from '../../utils/imageCompression';
import { getAccountTypeShortLabel } from '../../data/accountTypes';
import {
  TOTEM_ANIMALS_CATALOG,
  computeTotemProgression,
  localizeTotemAnimal,
  localizeTotemStage,
  resolveTotemAnimal,
  type TotemProgressionResult,
} from '../../data/totemAnimals';
import { TotemMedallion3D } from '../TotemMedallion3D';
import {
  ExplorerProfileModal,
  type ExplorerDetailTarget,
} from '../ExplorerProfileModal';
import { MediaCaptureBox } from '../MediaCaptureBox';
import {
  FOLLOWED_FRIENDS_UPDATED_EVENT,
  loadFollowedFriendUids,
  saveFollowedFriendUids,
} from '../../utils/locationPrivacy';
import {
  SiteContributionsSection,
  type SiteContributionDraftInput,
} from '../SiteContributionsSection';
import {
  PrivateChatSection,
  type ChatRecipientTarget,
} from '../PrivateChatSection';
import { MonthlyEcoLeaderboardCard } from '../MonthlyEcoLeaderboardCard';

export type SocialSubTab = 'feed' | 'rooms' | 'network' | 'field' | 'messages';

interface AuthUserSummary {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

interface SocialViewProps {
  authUser: AuthUserSummary | null;
  userProfile: UserProfile;
  initialSubTab?: SocialSubTab;
  onClearInitialSubTab?: () => void;
  activities: CommunityActivity[];
  chatMessages: CommunityChatMessage[];
  siteContributions: SiteContribution[];
  publicProfiles: PublicExplorerProfile[];
  proProfiles: ProfessionalProfile[];
  storeProfiles: StoreProfile[];
  directChats: DirectChat[];
  initialChatRecipient?: ChatRecipientTarget | null;
  onClearInitialChatRecipient?: () => void;
  onSignInGoogle: () => Promise<void>;
  onPublishActivity: (payload: {
    parkName: string;
    activityType: CommunityActivityType;
    title: string;
    description: string;
    photoUrl?: string;
    photoBlob?: Blob | null;
    onUploadProgress?: (pct: number) => void;
    distanceKm?: number;
    elevationM?: number;
  }) => Promise<void>;
  onDeleteActivity: (activityId: string, storagePath?: string) => Promise<void>;
  onSendChatMessage: (payload: { roomId: ChatRoomId; text: string }) => Promise<CommunityChatMessage>;
  onDeleteChatMessage: (messageId: string) => Promise<void>;
  onPublishSiteContribution: (input: SiteContributionDraftInput) => Promise<void>;
  onDeleteSiteContribution: (item: SiteContribution) => Promise<void>;
  onSendDirectChatMessage: (params: {
    recipientUid: string;
    recipientName: string;
    recipientAvatar?: string;
    text: string;
    photoBlob?: Blob | null;
    onUploadProgress?: (pct: number) => void;
  }) => Promise<string>;
  onDeleteDirectChatMessage: (chatId: string, msg: DirectChatMessage) => Promise<void>;
  totemProgression?: TotemProgressionResult;
  followedFriendUids?: string[];
  onToggleFollowFriend?: (targetUid: string) => void;
  onUploadProfileAvatar?: (blob: Blob, onProgress?: (pct: number) => void) => Promise<void>;
  onOpenProfile?: () => void;
  onOpenTotemSettings?: () => void;
  onOpenLevelUpCelebration?: () => void;
  isFreeTier?: boolean;
  dismissedAdIds?: string[];
  onDismissAd?: (adId: string) => void;
  onUpgradeAdFree?: () => void;
  onNavigateTab?: (tab: TabType) => void;
  userEcoPoints?: number;
  onRedeemAdFreePass?: () => Promise<void> | void;
  onOpenReferral?: () => void;
}

const CHAT_ROOM_LOCALES: Record<
  ChatRoomId,
  { label: { fr: string; en: string; ar: string }; subtitle: { fr: string; en: string; ar: string } }
> = {
  general: {
    label: { fr: 'Général Gabon', en: 'Gabon General', ar: 'عام الغابون' },
    subtitle: { fr: 'Tous les explorateurs et clubs', en: 'All explorers and clubs', ar: 'جميع المستكشفين والأندية' },
  },
  mondah: {
    label: { fr: 'Mondah', en: 'Mondah', ar: 'موندا' },
    subtitle: { fr: 'Cap Estérias & Raponda Walker', en: 'Cap Estérias & Raponda Walker', ar: 'كاب إستيرياس ورابوندا ووكر' },
  },
  ivindo: {
    label: { fr: 'Ivindo', en: 'Ivindo', ar: 'إيفيندو' },
    subtitle: { fr: 'Makokou & Chutes de Kongou', en: 'Makokou & Kongou Falls', ar: 'ماكوكو وشلالات كونغو' },
  },
  pongara: {
    label: { fr: 'Pongara', en: 'Pongara', ar: 'بونغارا' },
    subtitle: { fr: 'Nyonié, Pointe-Denis & Tortues', en: 'Nyonié, Pointe-Denis & Turtles', ar: 'نيونييه وبوانت دوني والسلاحف' },
  },
  cristal: {
    label: { fr: 'Monts de Cristal', en: 'Crystal Mountains', ar: 'جبال الكريستال' },
    subtitle: { fr: 'Kinguélé & Tchimbélé', en: 'Kinguélé & Tchimbélé', ar: 'كينغيلي وتشيمبيلي' },
  },
};

const CHAT_ROOMS: ChatRoomId[] = ['general', 'mondah', 'ivindo', 'pongara', 'cristal'];

const GABON_PARKS = [
  'Parc National de la Mondah',
  "Parc National de l'Ivindo",
  'Parc National de Pongara',
  'Parc National des Monts de Cristal',
  'Réserve de Wonga-Wongué',
  'Parc National de Loango',
  'Cap Estérias & Raponda Walker',
];

const PARK_TRANSLATIONS: Record<string, { en: string; ar: string }> = {
  'Parc National de la Mondah': { en: 'Mondah National Park', ar: 'منتزه موندا الوطني' },
  "Parc National de l'Ivindo": { en: 'Ivindo National Park', ar: 'منتزه إيفيندو الوطني' },
  'Parc National de Pongara': { en: 'Pongara National Park', ar: 'منتزه بونغارا الوطني' },
  'Parc National des Monts de Cristal': { en: 'Crystal Mountains National Park', ar: 'منتزه جبال الكريستال الوطني' },
  'Réserve de Wonga-Wongué': { en: 'Wonga-Wongué Reserve', ar: 'محمية وونغا وونغي' },
  'Parc National de Loango': { en: 'Loango National Park', ar: 'منتزه لوانغو الوطني' },
  'Cap Estérias & Raponda Walker': { en: 'Cap Estérias & Raponda Walker', ar: 'كاب إستيرياس ورابوندا ووكر' },
};

const ACTIVITY_TYPE_META: Record<
  CommunityActivityType,
  { icon: React.ComponentType<{ className?: string }>; accentText: string }
> = {
  RANDONNEE: { icon: Footprints, accentText: 'text-amber-700 dark:text-amber-400' },
  FAUNE: { icon: Trees, accentText: 'text-emerald-700 dark:text-emerald-400' },
  BIVOUAC: { icon: Tent, accentText: 'text-indigo-700 dark:text-indigo-400' },
  ECO_ACTION: { icon: Leaf, accentText: 'text-teal-700 dark:text-teal-400' },
};

interface ExplorerAvatarProps {
  src?: string;
  name: string;
  sizeClass?: string;
  borderClass?: string;
  textClass?: string;
}

const ExplorerAvatar: React.FC<ExplorerAvatarProps> = ({
  src,
  name,
  sizeClass = 'w-10 h-10',
  borderClass = 'border border-amber-500/40',
  textClass = 'text-xs',
}) => {
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    setBroken(false);
  }, [src]);

  const safeUrl = !broken ? sanitizeImageUrl(src) : '';
  const initials = (name || 'EX').trim().slice(0, 2).toUpperCase();

  if (safeUrl) {
    return (
      <img
        src={safeUrl}
        alt={name}
        referrerPolicy="no-referrer"
        decoding="async"
        onError={() => setBroken(true)}
        className={`${sizeClass} rounded-full object-cover ${borderClass} shrink-0`}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={`${sizeClass} rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 font-bold ${textClass} flex items-center justify-center ${borderClass} shrink-0`}
    >
      {initials}
    </div>
  );
};

interface DirectoryMember {
  uid: string;
  displayName: string;
  accountType: AccountType;
  roleLabel: string;
  city?: string;
  favoritePark?: string;
  bio?: string;
  avatarUrl?: string;
  totemAnimal?: TotemAnimalId;
  totemNickname?: string;
  totemStage?: 1 | 2 | 3 | 4 | 5;
  ecoPoints?: number;
  contributionsCount?: number;
  isVerified: boolean;
  rating?: number;
}

interface FeedPostCardProps {
  activity: CommunityActivity;
  authorPublicProfile?: PublicExplorerProfile;
  fallbackSelfAvatar?: string;
  fallbackSelfTotem?: {
    animalId: TotemAnimalId;
    nickname?: string;
    stage: 1 | 2 | 3 | 4 | 5;
  };
  authUser: AuthUserSummary | null;
  onDeleteActivity: (id: string, storagePath?: string) => Promise<void>;
  onSignInGoogle: () => Promise<void>;
  onMessageAuthor: (target: ChatRecipientTarget) => void;
  onInspectAuthor?: (member: ExplorerDetailTarget) => void;
  onOpenTotemSettings?: () => void;
}

const FeedPostCard: React.FC<FeedPostCardProps> = ({
  activity,
  authorPublicProfile,
  fallbackSelfAvatar,
  fallbackSelfTotem,
  authUser,
  onDeleteActivity,
  onSignInGoogle,
  onMessageAuthor,
  onInspectAuthor,
  onOpenTotemSettings,
}) => {
  const { lang, locale, t, tr } = useLanguage();
  const [comments, setComments] = useState<CommunityActivityComment[]>([]);
  const [likeUserIds, setLikeUserIds] = useState<string[]>([]);
  const [commentsExpanded, setCommentsExpanded] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [isSendingComment, setIsSendingComment] = useState(false);
  const [isTogglingLike, setIsTogglingLike] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [brokenPhoto, setBrokenPhoto] = useState(false);
  const [cardError, setCardError] = useState<string | null>(null);

  const isSignedIn = Boolean(authUser?.uid);
  const isAuthor = Boolean(authUser?.uid && authUser.uid === activity.userId);
  const hasLiked = Boolean(authUser?.uid && likeUserIds.includes(authUser.uid));

  useEffect(() => {
    if (!isSignedIn) {
      setComments([]);
      setLikeUserIds([]);
      return;
    }

    const unsubComments = subscribeActivityComments(
      activity.id,
      (list) => setComments(list),
      () => {}
    );
    const unsubLikes = subscribeActivityLikes(
      activity.id,
      (ids) => setLikeUserIds(ids),
      () => {}
    );

    return () => {
      unsubComments();
      unsubLikes();
    };
  }, [activity.id, isSignedIn]);

  const typeMeta = ACTIVITY_TYPE_META[activity.activityType] || ACTIVITY_TYPE_META.RANDONNEE;
  const TypeIcon = typeMeta.icon;
  const safeAuthorAvatar = sanitizeImageUrl(
    authorPublicProfile?.avatarUrl ||
      (isAuthor ? fallbackSelfAvatar : undefined) ||
      activity.authorAvatar
  );
  const resolvedTotemAnimal =
    authorPublicProfile?.totemAnimal || (isAuthor ? fallbackSelfTotem?.animalId : undefined);
  const resolvedTotemStage: 1 | 2 | 3 | 4 | 5 =
    authorPublicProfile?.totemStage || (isAuthor ? fallbackSelfTotem?.stage : undefined) || 1;
  const resolvedTotemNickname =
    authorPublicProfile?.totemNickname || (isAuthor ? fallbackSelfTotem?.nickname : undefined);
  const localizedAuthorTotem = resolvedTotemAnimal
    ? localizeTotemAnimal(resolveTotemAnimal(resolvedTotemAnimal), lang)
    : null;
  const safePhotoUrl = !brokenPhoto ? sanitizeImageUrl(activity.photoUrl) : '';

  const localizedPark = PARK_TRANSLATIONS[activity.parkName]
    ? tr(activity.parkName, PARK_TRANSLATIONS[activity.parkName].en, PARK_TRANSLATIONS[activity.parkName].ar)
    : activity.parkName;

  const handleToggleLike = async () => {
    if (!authUser?.uid) {
      await onSignInGoogle();
      return;
    }
    if (isTogglingLike) return;
    setCardError(null);
    setIsTogglingLike(true);
    try {
      await toggleActivityLike(authUser.uid, activity.id, hasLiked);
    } catch (err) {
      setCardError(
        err instanceof Error ? err.message : tr('Erreur lors du vote.', 'Error toggling like.', 'خطأ أثناء التصويت.')
      );
    } finally {
      setIsTogglingLike(false);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser?.uid) {
      await onSignInGoogle();
      return;
    }
    const clean = commentText.trim();
    if (clean.length < 2) {
      setCardError(
        tr(
          'Écrivez au moins 2 caractères pour commenter.',
          'Write at least 2 characters to comment.',
          'اكتب حرفين على الأقل للتعليق.'
        )
      );
      return;
    }

    setCardError(null);
    setIsSendingComment(true);
    try {
      const commentId = `com-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
      const createdAtLabel = new Date().toLocaleTimeString(locale, {
        hour: '2-digit',
        minute: '2-digit',
      });
      await addActivityComment(authUser.uid, {
        id: commentId,
        activityId: activity.id,
        authorName: authUser.displayName || tr('Explorateur MANGOREMA', 'MANGOREMA Explorer', 'مستكشف MANGOREMA'),
        authorAvatar: authUser.photoURL || undefined,
        text: clean,
        createdAtLabel,
      });
      setCommentText('');
      setCommentsExpanded(true);
    } catch (err) {
      setCardError(
        err instanceof Error
          ? err.message
          : tr('Impossible d’ajouter le commentaire.', 'Unable to add comment.', 'تعذر إضافة التعليق.')
      );
    } finally {
      setIsSendingComment(false);
    }
  };

  const handleDeleteOwnActivity = async () => {
    if (!isAuthor || isDeleting) return;
    setIsDeleting(true);
    try {
      await onDeleteActivity(activity.id, activity.storagePath);
    } catch (err) {
      setCardError(
        err instanceof Error ? err.message : tr('Suppression impossible.', 'Unable to delete.', 'تعذر الحذف.')
      );
      setIsDeleting(false);
    }
  };

  const handleOpenAuthorModal = () => {
    if (!onInspectAuthor || !activity.userId) return;
    onInspectAuthor({
      uid: activity.userId,
      displayName: authorPublicProfile?.displayName || activity.authorName,
      accountType: authorPublicProfile?.accountType,
      roleLabel: authorPublicProfile?.role,
      city: authorPublicProfile?.homeCity,
      favoritePark: authorPublicProfile?.favoritePark || localizedPark,
      bio: authorPublicProfile?.bio,
      avatarUrl: safeAuthorAvatar || undefined,
      totemAnimal: resolvedTotemAnimal,
      totemNickname: resolvedTotemNickname,
      totemStage: resolvedTotemStage,
      ecoPoints: authorPublicProfile?.ecoPoints,
      contributionsCount: authorPublicProfile?.contributionsCount,
      isVerified: Boolean(authorPublicProfile?.identityVerified),
    });
  };

  return (
    <article className="glass-card border border-white/60 dark:border-white/12 rounded-3xl p-4 sm:p-5 space-y-3 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            disabled={!onInspectAuthor || !activity.userId}
            onClick={handleOpenAuthorModal}
            className="relative shrink-0 flex items-center text-start hover:opacity-85 transition cursor-pointer disabled:cursor-default"
            aria-label={`${tr('Voir le profil de', 'View profile of', 'عرض ملف')} ${activity.authorName}`}
          >
            <ExplorerAvatar
              src={safeAuthorAvatar}
              name={activity.authorName}
              sizeClass="w-11 h-11"
              borderClass="border-2 border-amber-500/45"
            />
            {resolvedTotemAnimal && (
              <div
                title={
                  localizedAuthorTotem
                    ? `${resolvedTotemNickname ? `${resolvedTotemNickname} · ` : ''}${localizedAuthorTotem.name} · ${tr('Niv.', 'Lv.', 'مستوى')} ${resolvedTotemStage}/5`
                    : undefined
                }
                className="-ms-2.5 z-10 shrink-0"
              >
                <TotemMedallion3D
                  animalId={resolvedTotemAnimal}
                  stage={resolvedTotemStage}
                  size="xs"
                  className="!w-8 !h-8"
                />
              </div>
            )}
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                disabled={!onInspectAuthor || !activity.userId}
                onClick={handleOpenAuthorModal}
                className="text-sm font-bold text-slate-900 dark:text-white truncate hover:text-amber-700 dark:hover:text-amber-400 hover:underline transition text-start disabled:no-underline"
              >
                {authorPublicProfile?.displayName || activity.authorName}
              </button>
              {authorPublicProfile?.identityVerified && (
                <ShieldCheck
                  className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                  aria-label={tr('Vérifié', 'Verified', 'موثق')}
                />
              )}
              <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${typeMeta.accentText}`}>
                <TypeIcon className="w-3.5 h-3.5 shrink-0" />
                <span>{t.community.activityTypes[activity.activityType]}</span>
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5 flex-wrap mt-0.5">
              <span>{activity.createdAtLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium">
                <MapPin className="w-3 h-3 shrink-0" />
                {localizedPark}
              </span>
              {localizedAuthorTotem && (
                <>
                  <span aria-hidden="true">·</span>
                  {isAuthor && onOpenTotemSettings ? (
                    <button
                      type="button"
                      onClick={onOpenTotemSettings}
                      className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                    >
                      <span>{resolvedTotemNickname || localizedAuthorTotem.name}</span>
                      <span className="font-mono tabular-nums">
                        ({tr('Niv.', 'Lv.', 'م')} {resolvedTotemStage})
                      </span>
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                      <span>{resolvedTotemNickname || localizedAuthorTotem.name}</span>
                      <span className="font-mono tabular-nums">
                        ({tr('Niv.', 'Lv.', 'م')} {resolvedTotemStage})
                      </span>
                    </span>
                  )}
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isAuthor && activity.userId && (
            <button
              type="button"
              onClick={() =>
                onMessageAuthor({
                  uid: activity.userId,
                  displayName: activity.authorName,
                  avatarUrl: safeAuthorAvatar || undefined,
                  subtitle: localizedPark,
                })
              }
              title={tr('Envoyer un message privé', 'Send private message', 'إرسال رسالة خاصة')}
              className="min-h-[40px] px-2.5 rounded-xl glass-surface hover:bg-white/80 dark:hover:bg-white/10 border border-white/60 dark:border-white/12 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <MessageSquare className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span className="hidden sm:inline">{tr('Message', 'Message', 'رسالة')}</span>
            </button>
          )}
          {isAuthor && (
            <button
              type="button"
              onClick={handleDeleteOwnActivity}
              disabled={isDeleting}
              title={tr('Supprimer ma publication', 'Delete my post', 'حذف منشوري')}
              className="min-w-[40px] min-h-[40px] rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 flex items-center justify-center transition"
            >
              {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <h4 className="font-serif-display text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
          {activity.title}
        </h4>
        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
          {activity.description}
        </p>
      </div>

      {(activity.distanceKm !== undefined || activity.elevationM !== undefined) && (
        <div className="flex items-center gap-4 text-xs font-semibold text-slate-600 dark:text-slate-300 font-mono tabular-nums">
          {activity.distanceKm !== undefined && (
            <span className="inline-flex items-center gap-1.5">
              <Route className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              {activity.distanceKm} km
            </span>
          )}
          {activity.elevationM !== undefined && (
            <span className="inline-flex items-center gap-1.5">
              <Mountain className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              +{activity.elevationM} m D+
            </span>
          )}
        </div>
      )}

      {safePhotoUrl && (
        <div className="rounded-2xl overflow-hidden border border-stone-200 dark:border-white/10 bg-slate-900">
          <img
            src={safePhotoUrl}
            alt={activity.title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setBrokenPhoto(true)}
            className="w-full max-h-80 object-cover"
          />
        </div>
      )}

      {cardError && (
        <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 px-3 py-2 rounded-xl">
          {cardError}
        </p>
      )}

      <div className="flex items-center justify-between pt-3 border-t border-slate-900/10 dark:border-white/10">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleToggleLike}
            disabled={isTogglingLike}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition active:scale-95 ${
              hasLiked
                ? 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/35'
                : 'bg-stone-100 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-stone-200 dark:hover:bg-white/10'
            }`}
          >
            <Heart className={`w-4 h-4 ${hasLiked ? 'fill-current' : ''}`} />
            <span>{t.community.bravo}</span>
            <span className="tabular-nums font-mono">{likeUserIds.length}</span>
          </button>

          <button
            type="button"
            onClick={() => setCommentsExpanded((v) => !v)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-stone-100 dark:bg-white/5 hover:bg-stone-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 text-xs font-bold inline-flex items-center gap-2 transition"
          >
            <MessageCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>{t.community.comments}</span>
            <span className="tabular-nums font-mono">{comments.length}</span>
            {commentsExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {commentsExpanded && (
        <div className="space-y-3 pt-3 border-t border-slate-900/10 dark:border-white/10">
          {comments.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 italic">{t.community.noComments}</p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pe-1">
              {comments.map((c) => {
                const isCommentOwner = Boolean(authUser?.uid && authUser.uid === c.userId);
                return (
                  <div
                    key={c.id}
                    className="bg-stone-50 dark:bg-slate-950/75 border border-stone-200 dark:border-white/10 rounded-2xl px-3 py-2.5 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <strong className="text-slate-900 dark:text-white">{c.authorName}</strong>
                        <span className="text-slate-500 dark:text-slate-400">· {c.createdAtLabel}</span>
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5 break-words">{c.text}</p>
                    </div>
                    {isCommentOwner && (
                      <button
                        type="button"
                        onClick={() => deleteActivityComment(activity.id, c.id)}
                        title={tr('Supprimer ce commentaire', 'Delete this comment', 'حذف هذا التعليق')}
                        className="min-w-[32px] min-h-[32px] flex items-center justify-center text-slate-400 hover:text-red-500 shrink-0 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {isSignedIn ? (
            <form onSubmit={handleSubmitComment} className="flex items-center gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                maxLength={400}
                placeholder={`${t.community.commentPlaceholder} ${activity.authorName}...`}
                className="flex-1 min-w-0 min-h-[44px] bg-stone-50 dark:bg-slate-950 border border-stone-300 dark:border-white/15 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-500"
              />
              <button
                type="submit"
                disabled={isSendingComment}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 shrink-0 disabled:opacity-50 transition"
              >
                {isSendingComment ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={onSignInGoogle}
              className="w-full min-h-[44px] rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-800 dark:text-amber-300 text-xs font-bold flex items-center justify-center gap-2"
            >
              <LogIn className="w-4 h-4" />
              <span>{t.community.signInToComment}</span>
            </button>
          )}
        </div>
      )}
    </article>
  );
};

export const SocialView: React.FC<SocialViewProps> = ({
  authUser,
  userProfile,
  initialSubTab = 'feed',
  onClearInitialSubTab,
  activities,
  chatMessages,
  siteContributions,
  publicProfiles,
  proProfiles,
  storeProfiles,
  directChats,
  initialChatRecipient = null,
  onClearInitialChatRecipient,
  onSignInGoogle,
  onPublishActivity,
  onDeleteActivity,
  onSendChatMessage,
  onDeleteChatMessage,
  onPublishSiteContribution,
  onDeleteSiteContribution,
  onSendDirectChatMessage,
  onDeleteDirectChatMessage,
  totemProgression,
  followedFriendUids: externalFollowedUids,
  onToggleFollowFriend,
  onUploadProfileAvatar,
  onOpenProfile,
  onOpenTotemSettings,
  onOpenLevelUpCelebration,
  isFreeTier = false,
  dismissedAdIds = [],
  onDismissAd,
  onUpgradeAdFree,
  onNavigateTab,
  userEcoPoints,
  onRedeemAdFreePass,
  onOpenReferral,
}) => {
  const { lang, locale, t, tr } = useLanguage();

  const [subTab, setSubTab] = useState<SocialSubTab>(initialSubTab);
  const [selectedExplorerMember, setSelectedExplorerMember] =
    useState<ExplorerDetailTarget | null>(null);
  const avatarFileInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [avatarUploadProgress, setAvatarUploadProgress] = useState<number | null>(null);
  const [avatarUploadError, setAvatarUploadError] = useState<string | null>(null);

  const ownContributionsCount = useMemo(
    () =>
      authUser?.uid
        ? siteContributions.filter((c) => c.userId === authUser.uid).length
        : 0,
    [authUser?.uid, siteContributions]
  );

  const resolvedMyTotem = useMemo(
    () =>
      totemProgression ||
      computeTotemProgression({
        user: userProfile,
        bookingsCount: 0,
        ecoChallengesCount: 0,
        ecoLogsCount: 0,
        contributionsCount: ownContributionsCount,
      }),
    [totemProgression, userProfile, ownContributionsCount]
  );

  const myTotemAnimalLoc = useMemo(
    () => localizeTotemAnimal(resolvedMyTotem.animal, lang),
    [resolvedMyTotem.animal, lang]
  );
  const myTotemStageLoc = useMemo(
    () => localizeTotemStage(resolvedMyTotem.stageInfo, lang),
    [resolvedMyTotem.stageInfo, lang]
  );

  const publicProfilesByUid = useMemo(() => {
    const byUid = new Map<string, PublicExplorerProfile>();
    for (const p of publicProfiles) {
      if (p.uid) byUid.set(p.uid, p);
    }
    return byUid;
  }, [publicProfiles]);

  const effectiveSelfAvatar = useMemo(
    () => sanitizeImageUrl(userProfile.avatar || authUser?.photoURL),
    [userProfile.avatar, authUser?.photoURL]
  );

  const handleSocialAvatarFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!authUser) {
      await onSignInGoogle();
      return;
    }
    if (!onUploadProfileAvatar) {
      onOpenProfile?.();
      return;
    }
    if (!file.type.startsWith('image/')) {
      setAvatarUploadError(
        tr(
          'Sélectionnez une image valide (JPG, PNG, WebP).',
          'Select a valid image file (JPG, PNG, WebP).',
          'اختر صورة صالحة (JPG أو PNG أو WebP).'
        )
      );
      return;
    }
    setAvatarUploadError(null);
    setIsUploadingAvatar(true);
    setAvatarUploadProgress(5);
    try {
      const compressed = await compressImageBlobToJpeg(file);
      await onUploadProfileAvatar(compressed, (pct) => setAvatarUploadProgress(pct));
    } catch (err) {
      setAvatarUploadError(
        err instanceof Error
          ? err.message
          : tr(
              'Impossible de mettre à jour la photo de profil.',
              'Unable to update profile photo.',
              'تعذر تحديث صورة الملف الشخصي.'
            )
      );
    } finally {
      setIsUploadingAvatar(false);
      setAvatarUploadProgress(null);
    }
  };

  // Sync external navigation deep-links (e.g. from Header / HomeView / Explorer)
  useEffect(() => {
    if (initialSubTab) {
      setSubTab(initialSubTab);
      onClearInitialSubTab?.();
    }
  }, [initialSubTab, onClearInitialSubTab]);

  // If a recipient is passed directly, jump to messages tab automatically
  useEffect(() => {
    if (initialChatRecipient && initialChatRecipient.uid) {
      setSubTab('messages');
    }
  }, [initialChatRecipient]);

  // Following list synchronized with Firestore (when prop provided) & Map Privacy
  const currentUid = authUser?.uid || null;
  const [localFollowedUids, setLocalFollowedUids] = useState<string[]>(() =>
    loadFollowedFriendUids(currentUid)
  );
  const followedUids = externalFollowedUids ?? localFollowedUids;

  useEffect(() => {
    setLocalFollowedUids(loadFollowedFriendUids(currentUid));
    const handleSync = () => {
      setLocalFollowedUids(loadFollowedFriendUids(currentUid));
    };
    window.addEventListener(FOLLOWED_FRIENDS_UPDATED_EVENT, handleSync);
    return () => window.removeEventListener(FOLLOWED_FRIENDS_UPDATED_EVENT, handleSync);
  }, [currentUid]);

  const toggleFollowMember = (uid: string) => {
    if (onToggleFollowFriend) {
      onToggleFollowFriend(uid);
      return;
    }
    setLocalFollowedUids((prev) => {
      const next = prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid];
      saveFollowedFriendUids(currentUid, next);
      return next;
    });
  };

  // Feed filters, Firestore cursor pagination & composer state
  const [feedSearch, setFeedSearch] = useState('');
  const [feedParkFilter, setFeedParkFilter] = useState<string>('ALL');
  const [feedTypeFilter, setFeedTypeFilter] = useState<'ALL' | CommunityActivityType>('ALL');
  const [visibleFeedCount, setVisibleFeedCount] = useState(10);
  const [archivedActivities, setArchivedActivities] = useState<CommunityActivity[]>([]);
  const [feedCursor, setFeedCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMoreHistory, setHasMoreHistory] = useState(true);
  const [isLoadingMoreHistory, setIsLoadingMoreHistory] = useState(false);
  const [showComposer, setShowComposer] = useState(false);

  useEffect(() => {
    setVisibleFeedCount(10);
  }, [feedSearch, feedParkFilter, feedTypeFilter]);

  const handleLoadOlderHistory = async () => {
    if (isLoadingMoreHistory || !hasMoreHistory) return;
    setIsLoadingMoreHistory(true);
    try {
      const page = await fetchCommunityActivitiesPage(20, feedCursor);
      setFeedCursor(page.nextCursor);
      setHasMoreHistory(page.hasMore);
      if (page.items.length > 0) {
        setArchivedActivities((prev) => {
          const map = new Map<string, CommunityActivity>();
          for (const item of prev) map.set(item.id, item);
          for (const item of page.items) {
            if (!map.has(item.id)) map.set(item.id, item);
          }
          return Array.from(map.values());
        });
        setVisibleFeedCount((prev) => prev + page.items.length);
      }
    } catch {
      setHasMoreHistory(false);
    } finally {
      setIsLoadingMoreHistory(false);
    }
  };

  const [parkName, setParkName] = useState(GABON_PARKS[0]);
  const [activityType, setActivityType] = useState<CommunityActivityType>('RANDONNEE');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [distanceKm, setDistanceKm] = useState('');
  const [elevationM, setElevationM] = useState('');
  const [activityPhotoBlob, setActivityPhotoBlob] = useState<Blob | null>(null);
  const [activityUploadProgress, setActivityUploadProgress] = useState<number | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);

  // Room chat + optional WebSocket live presence layer
  const [selectedRoom, setSelectedRoom] = useState<ChatRoomId>('general');
  const [chatInput, setChatInput] = useState('');
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [wsMessages, setWsMessages] = useState<CommunityChatMessage[]>([]);
  const [roomOnlineCount, setRoomOnlineCount] = useState<number>(0);
  const [roomOnlineUsers, setRoomOnlineUsers] = useState<string[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Network directory filters
  const [networkSearch, setNetworkSearch] = useState('');
  const [networkRoleFilter, setNetworkRoleFilter] = useState<'ALL' | AccountType | 'FOLLOWING'>('ALL');
  const [networkTotemFilter, setNetworkTotemFilter] = useState<'ALL' | TotemAnimalId>('ALL');
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  // Selected recipient routed from Feed/Directory/Field to Messages sub-tab
  const [pendingChatTarget, setPendingChatTarget] = useState<ChatRecipientTarget | null>(
    initialChatRecipient
  );

  useEffect(() => {
    if (initialChatRecipient) {
      setPendingChatTarget(initialChatRecipient);
    }
  }, [initialChatRecipient]);

  const handleRouteToDirectMessage = (target: ChatRecipientTarget) => {
    setPendingChatTarget(target);
    setSubTab('messages');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Connect to /ws/community while viewing rooms when signed in
  useEffect(() => {
    if (subTab !== 'rooms' || !authUser?.uid) return;

    let closed = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      if (closed) return;
      try {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const ws = new WebSocket(`${protocol}//${window.location.host}/ws/community`);
        wsRef.current = ws;

        ws.onopen = async () => {
          try {
            const token = await auth.currentUser?.getIdToken();
            if (!token || ws.readyState !== WebSocket.OPEN) return;
            ws.send(
              JSON.stringify({
                type: 'JOIN_ROOM',
                token,
                roomId: selectedRoom,
                displayName: authUser.displayName || 'Explorateur',
              })
            );
          } catch {
            // Firestore remains primary transport
          }
        };

        ws.onmessage = (event) => {
          try {
            const payload = JSON.parse(event.data as string) as {
              type?: string;
              roomId?: string;
              onlineCount?: number;
              users?: string[];
              message?: CommunityChatMessage;
            };
            if (payload.type === 'PRESENCE' && payload.roomId === selectedRoom) {
              setRoomOnlineCount(Number(payload.onlineCount || 0));
              setRoomOnlineUsers(Array.isArray(payload.users) ? payload.users : []);
            }
            if (payload.type === 'CHAT_MESSAGE' && payload.message) {
              const incomingMsg = payload.message;
              const safeId =
                typeof incomingMsg.id === 'string' && /^[a-zA-Z0-9_-]{3,128}$/.test(incomingMsg.id)
                  ? incomingMsg.id
                  : '';
              const safeRoomId = incomingMsg.roomId;
              const safeText = typeof incomingMsg.text === 'string' ? incomingMsg.text.trim().slice(0, 500) : '';
              if (
                safeId &&
                ['general', 'mondah', 'ivindo', 'pongara', 'cristal'].includes(safeRoomId) &&
                safeText
              ) {
                const sanitizedMsg: CommunityChatMessage = {
                  id: safeId,
                  roomId: safeRoomId,
                  userId: typeof incomingMsg.userId === 'string' ? incomingMsg.userId.slice(0, 128) : 'guest',
                  authorName:
                    typeof incomingMsg.authorName === 'string' && incomingMsg.authorName.trim()
                      ? incomingMsg.authorName.trim().slice(0, 80)
                      : 'Explorateur',
                  authorAvatar: sanitizeStoredMediaUrl(incomingMsg.authorAvatar),
                  text: safeText,
                  createdAtLabel:
                    typeof incomingMsg.createdAtLabel === 'string'
                      ? incomingMsg.createdAtLabel.slice(0, 40)
                      : '',
                  createdAtMs: typeof incomingMsg.createdAtMs === 'number' ? incomingMsg.createdAtMs : Date.now(),
                };
                setWsMessages((prev) => {
                  if (prev.some((m) => m.id === sanitizedMsg.id)) return prev;
                  return [...prev, sanitizedMsg];
                });
              }
            }
          } catch {
            // Ignore malformed WS payloads
          }
        };

        ws.onclose = () => {
          wsRef.current = null;
          if (!closed) {
            reconnectTimer = setTimeout(connect, 4000);
          }
        };
      } catch {
        // Firestore remains primary persistent transport
      }
    };

    connect();

    return () => {
      closed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [subTab, authUser?.uid, authUser?.displayName, selectedRoom]);

  // Merged live + cursor-paginated feed activities (deduplicated)
  const mergedActivities = useMemo(() => {
    if (archivedActivities.length === 0) return activities;
    const byId = new Map<string, CommunityActivity>();
    for (const item of activities) byId.set(item.id, item);
    for (const item of archivedActivities) {
      if (!byId.has(item.id)) byId.set(item.id, item);
    }
    return Array.from(byId.values()).sort(
      (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0),
    );
  }, [activities, archivedActivities]);

  // Filtered feed activities
  const filteredActivities = useMemo(() => {
    const q = feedSearch.trim().toLowerCase();
    return mergedActivities.filter((act) => {
      if (feedParkFilter !== 'ALL' && act.parkName !== feedParkFilter) return false;
      if (feedTypeFilter !== 'ALL' && act.activityType !== feedTypeFilter) return false;
      if (q) {
        const hay = `${act.title} ${act.description} ${act.authorName} ${act.parkName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [mergedActivities, feedParkFilter, feedTypeFilter, feedSearch]);

  // Room messages deduplicated
  const roomMessages = useMemo(() => {
    const byId = new Map<string, CommunityChatMessage>();
    for (const m of chatMessages) {
      if (m.roomId === selectedRoom) byId.set(m.id, m);
    }
    for (const m of wsMessages) {
      if (m.roomId === selectedRoom && !byId.has(m.id)) {
        byId.set(m.id, m);
      }
    }
    return Array.from(byId.values()).sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
  }, [chatMessages, wsMessages, selectedRoom]);

  useEffect(() => {
    if (subTab === 'rooms') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [roomMessages.length, selectedRoom, subTab]);

  // Unified Member Directory (Explorers + ANPN Guides + Commerces)
  const directoryMembers = useMemo<DirectoryMember[]>(() => {
    const map = new Map<string, DirectoryMember>();

    for (const p of publicProfiles) {
      if (!p.uid || p.isDiscoverable === false) continue;
      const acctType: AccountType = p.accountType || 'PARTICULIER';
      map.set(p.uid, {
        uid: p.uid,
        displayName: p.displayName,
        accountType: acctType,
        roleLabel: p.role || getAccountTypeShortLabel(acctType, lang),
        city: p.homeCity,
        favoritePark: p.favoritePark,
        bio: p.bio,
        avatarUrl: sanitizeImageUrl(p.avatarUrl),
        totemAnimal: p.totemAnimal,
        totemNickname: p.totemNickname,
        totemStage: p.totemStage,
        ecoPoints: p.ecoPoints,
        contributionsCount: p.contributionsCount,
        isVerified: Boolean(p.identityVerified || p.verificationStatus === 'VERIFIED'),
      });
    }

    for (const pro of proProfiles) {
      if (!pro.ownerUserId || pro.status === 'PAUSED') continue;
      const existing = map.get(pro.ownerUserId);
      map.set(pro.ownerUserId, {
        uid: pro.ownerUserId,
        displayName: existing?.displayName || pro.displayName,
        accountType: 'PROFESSION_GUIDE',
        roleLabel: pro.title || getAccountTypeShortLabel('PROFESSION_GUIDE', lang),
        city: existing?.city,
        favoritePark: pro.parks?.[0] || existing?.favoritePark,
        bio: pro.bio || existing?.bio,
        avatarUrl: existing?.avatarUrl || sanitizeImageUrl(pro.photoUrl),
        totemAnimal: existing?.totemAnimal,
        totemNickname: existing?.totemNickname,
        totemStage: existing?.totemStage,
        ecoPoints: existing?.ecoPoints,
        contributionsCount: existing?.contributionsCount,
        isVerified: Boolean(pro.anpnLicense || existing?.isVerified),
      });
    }

    for (const st of storeProfiles) {
      if (!st.ownerUserId || st.status === 'PAUSED') continue;
      const existing = map.get(st.ownerUserId);
      map.set(st.ownerUserId, {
        uid: st.ownerUserId,
        displayName: st.storeName,
        accountType: 'COMMERCE',
        roleLabel: getAccountTypeShortLabel('COMMERCE', lang),
        city: st.cityZone || existing?.city,
        favoritePark: existing?.favoritePark,
        bio: st.description || existing?.bio,
        avatarUrl: sanitizeImageUrl(st.logoUrl) || existing?.avatarUrl,
        totemAnimal: existing?.totemAnimal,
        totemNickname: existing?.totemNickname,
        totemStage: existing?.totemStage,
        ecoPoints: existing?.ecoPoints,
        contributionsCount: existing?.contributionsCount,
        isVerified: Boolean(existing?.isVerified),
      });
    }

    return Array.from(map.values()).sort((a, b) => {
      if (a.isVerified !== b.isVerified) return a.isVerified ? -1 : 1;
      return (b.ecoPoints || 0) - (a.ecoPoints || 0);
    });
  }, [publicProfiles, proProfiles, storeProfiles, lang]);

  const filteredMembers = useMemo(() => {
    const q = networkSearch.trim().toLowerCase();
    return directoryMembers.filter((m) => {
      if (authUser?.uid && m.uid === authUser.uid) return false;
      if (verifiedOnly && !m.isVerified) return false;
      if (networkRoleFilter === 'FOLLOWING') {
        if (!followedUids.includes(m.uid)) return false;
      } else if (networkRoleFilter !== 'ALL' && m.accountType !== networkRoleFilter) {
        return false;
      }
      if (networkTotemFilter !== 'ALL' && m.totemAnimal !== networkTotemFilter) {
        return false;
      }
      if (q) {
        const totemName = m.totemAnimal
          ? localizeTotemAnimal(resolveTotemAnimal(m.totemAnimal), lang).name
          : '';
        const hay = `${m.displayName} ${m.roleLabel} ${m.city || ''} ${m.favoritePark || ''} ${m.bio || ''} ${m.totemNickname || ''} ${totemName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [directoryMembers, authUser?.uid, verifiedOnly, networkRoleFilter, networkTotemFilter, followedUids, networkSearch, lang]);

  const verifiedUserIds = useMemo(
    () => new Set(directoryMembers.filter((m) => m.isVerified).map((m) => m.uid)),
    [directoryMembers]
  );

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser) {
      await onSignInGoogle();
      return;
    }
    setPublishError(null);
    const cleanTitle = title.trim();
    const cleanDesc = description.trim();
    if (cleanTitle.length < 3 || cleanDesc.length < 3) {
      setPublishError(
        tr(
          'Titre et description requis (3 caractères minimum).',
          'Title and description required (3 characters minimum).',
          'العنوان والوصف مطلوبان (3 أحرف على الأقل).'
        )
      );
      return;
    }

    const parsedDistance = distanceKm ? Number(distanceKm) : undefined;
    const parsedElevation = elevationM ? Number(elevationM) : undefined;

    setIsPublishing(true);
    setActivityUploadProgress(activityPhotoBlob ? 5 : null);
    try {
      await onPublishActivity({
        parkName,
        activityType,
        title: cleanTitle,
        description: cleanDesc,
        photoBlob: activityPhotoBlob,
        onUploadProgress: (pct) => setActivityUploadProgress(pct),
        distanceKm: parsedDistance && !Number.isNaN(parsedDistance) ? parsedDistance : undefined,
        elevationM: parsedElevation && !Number.isNaN(parsedElevation) ? parsedElevation : undefined,
      });
      setTitle('');
      setDescription('');
      setDistanceKm('');
      setElevationM('');
      setActivityPhotoBlob(null);
      setShowComposer(false);
    } catch (err) {
      setPublishError(
        err instanceof Error
          ? err.message
          : tr('Impossible de publier pour le moment.', 'Unable to publish right now.', 'تعذر النشر الآن.')
      );
    } finally {
      setIsPublishing(false);
      setActivityUploadProgress(null);
    }
  };

  const handleSendRoomChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser) {
      await onSignInGoogle();
      return;
    }
    const clean = chatInput.trim();
    if (!clean || isSendingChat) return;
    setChatError(null);
    setIsSendingChat(true);
    try {
      const savedMsg = await onSendChatMessage({
        roomId: selectedRoom,
        text: clean,
      });
      setChatInput('');
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(
          JSON.stringify({
            type: 'CHAT_MESSAGE',
            roomId: selectedRoom,
            message: savedMsg,
          })
        );
      }
    } catch (err) {
      setChatError(
        err instanceof Error
          ? err.message
          : tr("Échec de l'envoi du message.", 'Failed to send message.', 'تعذر إرسال الرسالة.')
      );
    } finally {
      setIsSendingChat(false);
    }
  };

  const activeRoomLoc = CHAT_ROOM_LOCALES[selectedRoom];
  const activeRoomLabel = tr(activeRoomLoc.label.fr, activeRoomLoc.label.en, activeRoomLoc.label.ar);
  const activeRoomSubtitle = tr(
    activeRoomLoc.subtitle.fr,
    activeRoomLoc.subtitle.en,
    activeRoomLoc.subtitle.ar
  );

  const subTabs: Array<{
    id: SocialSubTab;
    label: string;
    count?: number;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'feed',
      label: tr("Fil d'actualité", 'Social Feed', 'آخر المنشورات'),
      count: activities.length,
      icon: Sparkles,
    },
    {
      id: 'rooms',
      label: tr('Salons Parcs', 'Park Rooms', 'غرف المنتزهات'),
      count: chatMessages.length,
      icon: MessageCircle,
    },
    {
      id: 'network',
      label: tr('Réseau', 'Network', 'الشبكة'),
      count: directoryMembers.length,
      icon: Users,
    },
    {
      id: 'field',
      label: tr('Photos Terrain', 'Field Photos', 'صور الميدان'),
      count: siteContributions.length,
      icon: Camera,
    },
    {
      id: 'messages',
      label: tr('Messages', 'Messages', 'الرسائل'),
      count: directChats.length,
      icon: MessageSquare,
    },
  ];

  return (
    <div className="space-y-5 pb-20 lg:pb-10">
      {/* Social Hero Banner */}
      <section className="glass-card border border-white/60 dark:border-white/12 rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
              {tr('Communauté MANGOREMA Gabon', 'MANGOREMA Gabon Community', 'مجتمع MANGOREMA الغابون')}
            </p>
            <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              {tr('Espace Social & Explorateurs', 'Social Hub & Explorers', 'الفضاء الاجتماعي والمستكشفون')}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              {tr(
                'Partagez vos sorties en forêt, échangez en direct par parc, connectez-vous avec les guides ANPN, commerces et randonneurs du Gabon.',
                'Share your forest outings, chat live by national park, and connect with ANPN guides, outdoor shops, and explorers across Gabon.',
                'شارك رحلاتك في الغابة، وتواصل مباشرة حسب المنتزه، وتعرّف على مرشدي ANPN والمتاجر والمستكشفين في الغابون.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="glass-surface border border-white/60 dark:border-white/10 rounded-2xl px-4 py-2.5 flex items-center gap-4 text-xs tabular-nums">
              <div>
                <span className="block text-slate-500 dark:text-slate-400 text-[11px]">
                  {tr('Publications', 'Posts', 'المنشورات')}
                </span>
                <strong className="font-mono text-sm font-extrabold text-slate-900 dark:text-white">
                  {activities.length}
                </strong>
              </div>
              <span className="w-px h-7 bg-slate-900/10 dark:bg-white/10" aria-hidden="true" />
              <div>
                <span className="block text-slate-500 dark:text-slate-400 text-[11px]">
                  {tr('Membres', 'Members', 'الأعضاء')}
                </span>
                <strong className="font-mono text-sm font-extrabold text-emerald-700 dark:text-emerald-400">
                  {directoryMembers.length}
                </strong>
              </div>
              <span className="w-px h-7 bg-slate-900/10 dark:bg-white/10" aria-hidden="true" />
              <div>
                <span className="block text-slate-500 dark:text-slate-400 text-[11px]">
                  {tr('Suivis', 'Following', 'المتابَعون')}
                </span>
                <strong className="font-mono text-sm font-extrabold text-amber-700 dark:text-amber-400">
                  {followedUids.length}
                </strong>
              </div>
            </div>

            {subTab === 'feed' && (
              <button
                type="button"
                onClick={() => {
                  if (!authUser) {
                    void onSignInGoogle();
                    return;
                  }
                  setShowComposer((v) => !v);
                }}
                className="min-h-[44px] px-4 py-2.5 rounded-2xl copper-gradient text-slate-950 font-black text-xs flex items-center gap-2 shadow-sm active:scale-95 transition whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>{t.community.publishToggle}</span>
              </button>
            )}
          </div>
        </div>

        {/* Segmented Social Navigation */}
        <div
          role="tablist"
          aria-label={tr('Sections sociales', 'Social sections', 'أقسام المجتمع')}
          className="mt-5 pt-4 border-t border-slate-900/10 dark:border-white/10 flex items-center gap-2 overflow-x-auto no-scrollbar"
        >
          {subTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSubTab(tab.id)}
                className={`min-h-[44px] px-4 py-2 rounded-2xl text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition ${
                  isActive
                    ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950 shadow-sm'
                    : 'glass-surface border border-white/60 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-white/10'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
                {tab.count !== undefined && tab.count > 0 && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      isActive ? 'opacity-85' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    ({tab.count})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* TAB 1: SOCIAL FEED */}
      {subTab === 'feed' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Main Feed Column */}
          <div className="lg:col-span-8 space-y-4">
            {/* Inline Quick Compose Bar / Expanded Composer */}
            <div className="glass-card border border-white/60 dark:border-white/12 rounded-3xl p-4 sm:p-5 space-y-3">
              {!showComposer ? (
                <div className="flex items-center gap-3">
                  <ExplorerAvatar
                    src={effectiveSelfAvatar}
                    name={userProfile.name || authUser?.displayName || 'Explorateur'}
                    sizeClass="w-10 h-10"
                    borderClass="border-2 border-amber-500/45"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!authUser) {
                        void onSignInGoogle();
                        return;
                      }
                      setShowComposer(true);
                    }}
                    className="flex-1 min-h-[44px] px-4 py-2.5 rounded-2xl bg-stone-100 dark:bg-slate-950/80 border border-stone-200 dark:border-white/10 text-start text-xs sm:text-sm text-slate-500 dark:text-slate-400 hover:border-amber-500/50 transition"
                  >
                    {authUser
                      ? tr(
                          `Partager une sortie, observation faune ou éco-action, ${authUser.displayName || userProfile.name}...`,
                          `Share a hike, wildlife sighting or eco-action, ${authUser.displayName || userProfile.name}...`,
                          `شارك رحلة أو مشاهدة برية أو مبادرة بيئية...`
                        )
                      : tr(
                          'Connectez-vous avec Google pour publier sur le fil social...',
                          'Sign in with Google to post on the social feed...',
                          'سجّل الدخول عبر Google للنشر في المجتمع...'
                        )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubTab('field')}
                    title={tr('Publier une photo terrain', 'Post a field photo', 'نشر صورة ميدانية')}
                    className="min-h-[44px] px-3 rounded-2xl glass-surface border border-white/60 dark:border-white/12 text-emerald-700 dark:text-emerald-400 font-bold text-xs flex items-center gap-1.5 shrink-0"
                  >
                    <ImageIcon className="w-4 h-4" />
                    <span className="hidden sm:inline">{tr('Photo', 'Photo', 'صورة')}</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={handleCreatePost} className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Footprints className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {tr('Partager une activité', 'Share an activity', 'مشاركة نشاط')}
                      </h2>
                      <span className="font-mono text-xs font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                        {formatActivityPointsLabel(getCommunityPostPoints(Boolean(activityPhotoBlob)), lang)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowComposer(false)}
                      className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                        {t.community.parkLabel}
                      </label>
                      <select
                        value={parkName}
                        onChange={(e) => setParkName(e.target.value)}
                        className="w-full min-h-[44px] bg-stone-50 dark:bg-slate-950 border border-stone-300 dark:border-white/15 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                      >
                        {GABON_PARKS.map((p) => (
                          <option key={p} value={p}>
                            {PARK_TRANSLATIONS[p]
                              ? tr(p, PARK_TRANSLATIONS[p].en, PARK_TRANSLATIONS[p].ar)
                              : p}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                        {t.community.typeLabel}
                      </label>
                      <select
                        value={activityType}
                        onChange={(e) => setActivityType(e.target.value as CommunityActivityType)}
                        className="w-full min-h-[44px] bg-stone-50 dark:bg-slate-950 border border-stone-300 dark:border-white/15 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                      >
                        <option value="RANDONNEE">{t.community.activityTypes.RANDONNEE}</option>
                        <option value="FAUNE">{t.community.activityTypes.FAUNE}</option>
                        <option value="BIVOUAC">{t.community.activityTypes.BIVOUAC}</option>
                        <option value="ECO_ACTION">{t.community.activityTypes.ECO_ACTION}</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                      {t.community.titleLabel}
                    </label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      maxLength={120}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder={t.community.titlePlaceholder}
                      className="w-full min-h-[44px] bg-stone-50 dark:bg-slate-950 border border-stone-300 dark:border-white/15 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                      {t.community.descLabel}
                    </label>
                    <textarea
                      required
                      minLength={3}
                      maxLength={600}
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder={t.community.descPlaceholder}
                      className="w-full bg-stone-50 dark:bg-slate-950 border border-stone-300 dark:border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="number"
                      min={0}
                      max={500}
                      step="0.1"
                      value={distanceKm}
                      onChange={(e) => setDistanceKm(e.target.value)}
                      placeholder={t.community.distancePlaceholder}
                      className="min-h-[44px] bg-stone-50 dark:bg-slate-950 border border-stone-300 dark:border-white/15 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                    />
                    <input
                      type="number"
                      min={0}
                      max={10000}
                      value={elevationM}
                      onChange={(e) => setElevationM(e.target.value)}
                      placeholder={t.community.elevationPlaceholder}
                      className="min-h-[44px] bg-stone-50 dark:bg-slate-950 border border-stone-300 dark:border-white/15 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                    />
                  </div>

                  <MediaCaptureBox
                    compact
                    label={tr(
                      'Photo de la sortie (caméra ou galerie · optionnel)',
                      'Activity photo (camera or gallery · optional)',
                      'صورة النشاط (الكاميرا أو المعرض · اختياري)'
                    )}
                    selectedBlob={activityPhotoBlob}
                    onBlobChange={setActivityPhotoBlob}
                    uploadProgress={activityUploadProgress}
                    disabled={isPublishing}
                  />

                  {publishError && (
                    <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 px-3 py-2 rounded-xl">
                      {publishError}
                    </p>
                  )}

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowComposer(false)}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-stone-100 dark:bg-white/5 text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      {t.common.cancel}
                    </button>
                    <button
                      type="submit"
                      disabled={isPublishing}
                      className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-2 disabled:opacity-50"
                    >
                      {isPublishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                      <span>{t.common.publish}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Feed Search & Filters */}
            <div className="glass-card border border-white/60 dark:border-white/12 rounded-3xl p-4 space-y-3">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={feedSearch}
                    onChange={(e) => setFeedSearch(e.target.value)}
                    placeholder={tr(
                      'Rechercher une sortie, un parc, un auteur...',
                      'Search a post, park, or author...',
                      'ابحث عن منشور أو منتزه أو كاتب...'
                    )}
                    className="w-full min-h-[44px] ps-10 pe-3.5 py-2 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <select
                  value={feedParkFilter}
                  onChange={(e) => setFeedParkFilter(e.target.value)}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs font-semibold text-slate-800 dark:text-slate-100"
                >
                  <option value="ALL">{tr('Tous les parcs du Gabon', 'All Gabon parks', 'جميع منتزهات الغابون')}</option>
                  {GABON_PARKS.map((p) => (
                    <option key={p} value={p}>
                      {PARK_TRANSLATIONS[p] ? tr(p, PARK_TRANSLATIONS[p].en, PARK_TRANSLATIONS[p].ar) : p}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: 'ALL', label: tr('Tout le fil', 'All posts', 'كل المنشورات') },
                    { id: 'RANDONNEE', label: t.community.activityTypes.RANDONNEE },
                    { id: 'FAUNE', label: t.community.activityTypes.FAUNE },
                    { id: 'BIVOUAC', label: t.community.activityTypes.BIVOUAC },
                    { id: 'ECO_ACTION', label: t.community.activityTypes.ECO_ACTION },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFeedTypeFilter(item.id)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                      feedTypeFilter === item.id
                        ? 'bg-amber-600 text-slate-950'
                        : 'bg-stone-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:bg-stone-200 dark:hover:bg-white/10'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Native Free-Tier Partner Ad */}
            <SponsoredAdCard
              placement="social"
              compact
              isFreeTier={isFreeTier}
              dismissedAdIds={dismissedAdIds}
              onDismiss={onDismissAd}
              onNavigateTab={onNavigateTab}
              onUpgradeAdFree={onUpgradeAdFree}
              userEcoPoints={userEcoPoints ?? userProfile?.ecoPoints ?? 0}
              onRedeemAdFreePass={onRedeemAdFreePass}
            />

            {/* Feed Posts */}
            {filteredActivities.length === 0 ? (
              <div className="glass-card border border-white/60 dark:border-white/12 rounded-3xl p-8 text-center space-y-2.5">
                <Footprints className="w-10 h-10 text-amber-600 dark:text-amber-400 mx-auto" />
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {authUser ? t.community.emptyTitleSignedIn : t.community.emptyTitleSignedOut}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                  {t.community.emptySubtitle}
                </p>
                {!authUser && (
                  <button
                    type="button"
                    onClick={() => void onSignInGoogle()}
                    className="mt-2 min-h-[44px] px-5 py-2.5 rounded-2xl copper-gradient text-slate-950 font-black text-xs inline-flex items-center gap-2"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{t.common.connectGoogle}</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {filteredActivities.slice(0, visibleFeedCount).map((act) => (
                  <FeedPostCard
                    key={act.id}
                    activity={act}
                    authorPublicProfile={publicProfilesByUid.get(act.userId)}
                    fallbackSelfAvatar={effectiveSelfAvatar}
                    fallbackSelfTotem={{
                      animalId: resolvedMyTotem.animal.id,
                      nickname: userProfile.totemNickname,
                      stage: resolvedMyTotem.stageInfo.stage,
                    }}
                    authUser={authUser}
                    onDeleteActivity={onDeleteActivity}
                    onSignInGoogle={onSignInGoogle}
                    onMessageAuthor={handleRouteToDirectMessage}
                    onInspectAuthor={setSelectedExplorerMember}
                    onOpenTotemSettings={onOpenTotemSettings}
                  />
                ))}
                {(filteredActivities.length > visibleFeedCount || (authUser && hasMoreHistory && activities.length >= 10)) && (
                  <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                    {filteredActivities.length > visibleFeedCount && (
                      <button
                        type="button"
                        onClick={() => setVisibleFeedCount((prev) => prev + 10)}
                        className="min-h-[44px] px-5 py-2.5 rounded-2xl glass-surface hover:bg-white/80 dark:hover:bg-white/10 border border-white/60 dark:border-white/12 text-xs font-bold text-slate-800 dark:text-slate-100 transition"
                      >
                        {tr(
                          `Afficher plus (${filteredActivities.length - visibleFeedCount} restantes)`,
                          `Show more (${filteredActivities.length - visibleFeedCount} remaining)`,
                          `عرض المزيد (${filteredActivities.length - visibleFeedCount} متبقية)`
                        )}
                      </button>
                    )}
                    {authUser && hasMoreHistory && filteredActivities.length <= visibleFeedCount && (
                      <button
                        type="button"
                        onClick={() => void handleLoadOlderHistory()}
                        disabled={isLoadingMoreHistory}
                        className="min-h-[44px] px-5 py-2.5 rounded-2xl glass-surface hover:bg-white/80 dark:hover:bg-white/10 border border-amber-500/35 text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-2 transition disabled:opacity-50"
                      >
                        {isLoadingMoreHistory && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <span>
                          {tr(
                            "Charger plus depuis l'historique",
                            'Load older posts from history',
                            'تحميل المزيد من السجل'
                          )}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Social Sidebar */}
          <aside className="lg:col-span-4 space-y-4">
            {/* My Social Identity & Totem Card */}
            <section className="glass-card border border-white/60 dark:border-white/12 rounded-3xl p-5 space-y-4">
              <div className="flex items-center gap-3.5">
                <div className="relative shrink-0">
                  <ExplorerAvatar
                    src={effectiveSelfAvatar}
                    name={userProfile.name || authUser?.displayName || 'Explorateur'}
                    sizeClass="w-16 h-16"
                    borderClass="border-2 border-amber-500/65 shadow-sm"
                    textClass="text-base"
                  />
                  {authUser && (
                    <>
                      <input
                        ref={avatarFileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={(e) => void handleSocialAvatarFileSelected(e)}
                        className="sr-only"
                        aria-label={tr(
                          'Changer ma photo de profil',
                          'Change my profile photo',
                          'تغيير صورة ملفي الشخصي'
                        )}
                      />
                      <button
                        type="button"
                        disabled={isUploadingAvatar}
                        onClick={() => avatarFileInputRef.current?.click()}
                        title={tr(
                          'Changer ma photo de profil',
                          'Change my profile photo',
                          'تغيير صورة ملفي الشخصي'
                        )}
                        className="absolute -bottom-1 -end-1 w-8 h-8 rounded-full bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-2 border-white dark:border-slate-900 flex items-center justify-center shadow-md hover:scale-105 transition disabled:opacity-60"
                      >
                        {isUploadingAvatar ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Camera className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {userProfile.name || authUser?.displayName}
                    </h2>
                    {userProfile.identityVerified && (
                      <ShieldCheck
                        className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"
                        aria-label={tr('Vérifié', 'Verified', 'موثق')}
                      />
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                    {userProfile.role}
                    {userProfile.homeCity ? ` · ${userProfile.homeCity}` : ''}
                  </p>
                  {userProfile.favoritePark && (
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1 truncate mt-0.5">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span className="truncate">{userProfile.favoritePark}</span>
                    </p>
                  )}
                </div>
              </div>

              {avatarUploadProgress !== null && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-mono text-amber-700 dark:text-amber-400 tabular-nums">
                    <span>{tr('Téléversement photo...', 'Uploading photo...', 'جارٍ رفع الصورة...')}</span>
                    <span>{avatarUploadProgress}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-stone-200 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-amber-500 transition-all duration-300"
                      style={{ width: `${avatarUploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {avatarUploadError && (
                <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 px-3 py-2 rounded-xl">
                  {avatarUploadError}
                </p>
              )}

              {/* Embedded Animal Totem Living Showcase */}
              <div
                className={`rounded-2xl bg-gradient-to-br ${resolvedMyTotem.animal.bgGradient} border border-amber-500/35 p-3.5 text-white space-y-2.5`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-amber-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>{tr('Mon Animal Totem', 'My Spirit Totem', 'حيوان الطوطم')}</span>
                  </span>
                  <span className="font-mono font-bold text-emerald-300 tabular-nums">
                    {tr('Niv.', 'Lv.', 'م')} {resolvedMyTotem.stageInfo.stage}/5 · {resolvedMyTotem.xp.toLocaleString(locale)} XP
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <TotemMedallion3D
                    animalId={resolvedMyTotem.animal.id}
                    stage={resolvedMyTotem.stageInfo.stage}
                    size="sm"
                    selected
                    dormant={resolvedMyTotem.vitality.state === 'dormant'}
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="font-serif-display font-bold text-sm text-white truncate">
                      {userProfile.totemNickname?.trim()
                        ? `${userProfile.totemNickname.trim()} · ${myTotemAnimalLoc.name}`
                        : myTotemAnimalLoc.name}
                    </p>
                    <p className="text-[11px] text-emerald-300 font-semibold truncate">
                      {myTotemStageLoc.label}
                    </p>
                    <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(8, resolvedMyTotem.progressPercent)}%`,
                          background: `linear-gradient(90deg, ${resolvedMyTotem.animal.primaryColor}, ${resolvedMyTotem.animal.accentColor})`,
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-300 font-mono tabular-nums">
                      <span>
                        {tr('Vitalité', 'Vitality', 'الحيوية')} {resolvedMyTotem.vitality.vitalityPercent}%
                      </span>
                      {resolvedMyTotem.nextStageInfo ? (
                        <span>
                          +{resolvedMyTotem.xpToNextStage.toLocaleString(locale)} XP → {tr('Niv.', 'Lv.', 'م')}{' '}
                          {resolvedMyTotem.nextStageInfo.stage}
                        </span>
                      ) : (
                        <span>{tr('Stade maximal', 'Max stage', 'أقصى مستوى')}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-900/10 dark:border-white/10 text-center tabular-nums">
                <div>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                    {tr('Éco-pts', 'Eco-pts', 'نقاط بيئية')}
                  </span>
                  <strong className="font-mono text-sm font-extrabold text-emerald-700 dark:text-emerald-400">
                    {userProfile.ecoPoints ?? 0}
                  </strong>
                </div>
                <div>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                    {tr('Sorties km', 'Distance', 'المسافة')}
                  </span>
                  <strong className="font-mono text-sm font-extrabold text-slate-900 dark:text-white">
                    {userProfile.totalKm}
                  </strong>
                </div>
                <div>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                    {tr('Suivis', 'Following', 'متابعون')}
                  </span>
                  <strong className="font-mono text-sm font-extrabold text-amber-700 dark:text-amber-400">
                    {followedUids.length}
                  </strong>
                </div>
              </div>

              {authUser ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    {onOpenProfile && (
                      <button
                        type="button"
                        onClick={onOpenProfile}
                        className="min-h-[44px] px-3 rounded-xl glass-surface hover:bg-white/80 dark:hover:bg-white/10 border border-white/60 dark:border-white/10 text-xs font-bold text-slate-800 dark:text-slate-100 transition"
                      >
                        {tr('Mon profil', 'My profile', 'ملفي')}
                      </button>
                    )}
                    {onOpenTotemSettings && (
                      <button
                        type="button"
                        onClick={onOpenTotemSettings}
                        className="min-h-[44px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{tr('Totem 3D', '3D Totem', 'الطوطم 3D')}</span>
                      </button>
                    )}
                  </div>
                  {onOpenLevelUpCelebration && (
                    <button
                      type="button"
                      onClick={onOpenLevelUpCelebration}
                      className="w-full min-h-[40px] px-3 rounded-xl copper-gradient text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-sm transition active:scale-[0.98]"
                    >
                      <Award className="w-3.5 h-3.5" />
                      <span>
                        {tr(
                          'Célébrer & partager mon Totem',
                          'Celebrate & share my Totem',
                          'الاحتفال ومشاركة الطوطم'
                        )}
                      </span>
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void onSignInGoogle()}
                  className="w-full min-h-[44px] rounded-xl copper-gradient text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-sm"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{t.common.connectGoogle}</span>
                </button>
              )}
            </section>

            {/* Monthly Inter-Park Eco Leaderboard */}
            <MonthlyEcoLeaderboardCard
              publicProfiles={publicProfiles}
              currentUid={authUser?.uid}
              currentUserProfile={userProfile}
              onOpenReferral={onOpenReferral || onOpenProfile}
              compact
            />

            {/* Quick Live Rooms Card */}
            <section className="glass-card border border-white/60 dark:border-white/12 rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>{tr('Salons par Parc', 'Park Chat Rooms', 'غرف المنتزهات')}</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setSubTab('rooms')}
                  className="text-xs font-bold text-amber-700 dark:text-amber-400 hover:underline"
                >
                  {t.common.seeAll}
                </button>
              </div>
              <div className="divide-y divide-slate-900/10 dark:divide-white/10">
                {CHAT_ROOMS.map((roomId) => {
                  const loc = CHAT_ROOM_LOCALES[roomId];
                  const count = chatMessages.filter((m) => m.roomId === roomId).length;
                  return (
                    <button
                      key={roomId}
                      type="button"
                      onClick={() => {
                        setSelectedRoom(roomId);
                        setSubTab('rooms');
                      }}
                      className="w-full py-2.5 flex items-center justify-between gap-2 text-start hover:opacity-85 transition"
                    >
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-slate-900 dark:text-white block truncate">
                          {tr(loc.label.fr, loc.label.en, loc.label.ar)}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                          {tr(loc.subtitle.fr, loc.subtitle.en, loc.subtitle.ar)}
                        </span>
                      </div>
                      <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Featured Members Preview */}
            <section className="glass-card border border-white/60 dark:border-white/12 rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>{tr('Guides & Membres actifs', 'Active Guides & Members', 'المرشدون والأعضاء النشطون')}</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setSubTab('network')}
                  className="text-xs font-bold text-amber-700 dark:text-amber-400 hover:underline"
                >
                  {t.common.seeAll}
                </button>
              </div>
              {directoryMembers.filter((m) => m.uid !== authUser?.uid).length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {tr(
                    'Connectez-vous pour découvrir les explorateurs, guides ANPN et boutiques partenaires.',
                    'Sign in to discover explorers, ANPN guides and partner shops.',
                    'سجّل الدخول لاكتشاف المستكشفين ومرشدي ANPN والمتاجر الشريكة.'
                  )}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {directoryMembers
                    .filter((m) => m.uid !== authUser?.uid)
                    .slice(0, 4)
                    .map((member) => {
                      const memberTotemLoc = member.totemAnimal
                        ? localizeTotemAnimal(resolveTotemAnimal(member.totemAnimal), lang)
                        : null;
                      return (
                        <div
                          key={member.uid}
                          className="flex items-center justify-between gap-2.5 py-1"
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedExplorerMember(member)}
                            className="flex items-center gap-2.5 min-w-0 flex-1 text-start hover:opacity-85 transition cursor-pointer"
                          >
                            <div className="flex items-center shrink-0">
                              <ExplorerAvatar
                                src={member.avatarUrl}
                                name={member.displayName}
                                sizeClass="w-10 h-10"
                                borderClass="border border-amber-500/45"
                              />
                              {member.totemAnimal && (
                                <div className="-ms-2.5 shrink-0">
                                  <TotemMedallion3D
                                    animalId={member.totemAnimal}
                                    stage={member.totemStage || 1}
                                    size="xs"
                                    className="!w-7 !h-7"
                                  />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1">
                                <span className="text-xs font-bold text-slate-900 dark:text-white truncate hover:underline">
                                  {member.displayName}
                                </span>
                                {member.isVerified && (
                                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                )}
                              </div>
                              <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                                {member.roleLabel}
                                {member.city ? ` · ${member.city}` : ''}
                              </span>
                              {memberTotemLoc && (
                                <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 block truncate">
                                  {member.totemNickname || memberTotemLoc.name} · {tr('Niv.', 'Lv.', 'م')}{' '}
                                  {member.totemStage || 1}/5
                                </span>
                              )}
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleRouteToDirectMessage({
                                uid: member.uid,
                                displayName: member.displayName,
                                avatarUrl: member.avatarUrl,
                                subtitle: member.roleLabel,
                                accountType: member.accountType,
                              })
                            }
                            title={tr('Message privé', 'Private message', 'رسالة خاصة')}
                            className="min-w-[40px] min-h-[40px] rounded-xl glass-surface border border-white/60 dark:border-white/10 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0"
                          >
                            <MessageSquare className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                </div>
              )}
            </section>
          </aside>
        </div>
      )}

      {/* TAB 2: LIVE PARK CHAT ROOMS */}
      {subTab === 'rooms' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Room Selector */}
          <aside className="lg:col-span-4 glass-card border border-white/60 dark:border-white/12 rounded-3xl p-4 space-y-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white px-1 pb-1">
              {tr('Choisir un salon Gabon', 'Choose a Gabon room', 'اختر غرفة في الغابون')}
            </h2>
            <div className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-x-visible no-scrollbar">
              {CHAT_ROOMS.map((roomId) => {
                const loc = CHAT_ROOM_LOCALES[roomId];
                const isSelected = selectedRoom === roomId;
                const count = chatMessages.filter((m) => m.roomId === roomId).length;
                return (
                  <button
                    key={roomId}
                    type="button"
                    onClick={() => setSelectedRoom(roomId)}
                    className={`min-h-[48px] px-3.5 py-2.5 rounded-2xl text-start flex items-center justify-between gap-2 whitespace-nowrap lg:whitespace-normal shrink-0 transition ${
                      isSelected
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-stone-100/80 dark:bg-white/5 text-slate-700 dark:text-slate-200 hover:bg-stone-200/80 dark:hover:bg-white/10'
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="text-xs font-bold block truncate">
                        {tr(loc.label.fr, loc.label.en, loc.label.ar)}
                      </span>
                      <span
                        className={`hidden lg:block text-[11px] truncate ${
                          isSelected ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {tr(loc.subtitle.fr, loc.subtitle.en, loc.subtitle.ar)}
                      </span>
                    </div>
                    <span
                      className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                        isSelected ? 'text-white' : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Active Room Stream */}
          <section className="lg:col-span-8 glass-card border border-white/60 dark:border-white/12 rounded-3xl overflow-hidden flex flex-col min-h-[480px] max-h-[680px]">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-900/10 dark:border-white/10 flex items-center justify-between gap-3 bg-white/60 dark:bg-slate-950/40">
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {activeRoomLabel}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{activeRoomSubtitle}</p>
              </div>
              <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 text-xs font-bold shrink-0">
                <Radio className="w-3.5 h-3.5" />
                <span className="tabular-nums">
                  {roomOnlineCount} {t.common.onlineLabel}
                  {roomOnlineUsers.length > 0 ? ` (${roomOnlineUsers.slice(0, 2).join(', ')})` : ''}
                </span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
              {roomMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-2">
                  <MessageCircle className="w-10 h-10 text-emerald-600 dark:text-emerald-400" />
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    « {activeRoomLabel} » · {t.community.roomReadySuffix}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
                    {t.community.roomReadyDesc}
                  </p>
                </div>
              ) : (
                roomMessages.map((msg) => {
                  const isMine = Boolean(authUser?.uid && authUser.uid === msg.userId);
                  const senderPub = publicProfilesByUid.get(msg.userId);
                  const liveAvatar = sanitizeImageUrl(
                    senderPub?.avatarUrl ||
                      (isMine ? effectiveSelfAvatar : undefined) ||
                      msg.authorAvatar
                  );
                  const senderTotemAnimal =
                    senderPub?.totemAnimal || (isMine ? resolvedMyTotem.animal.id : undefined);
                  const senderTotemStage: 1 | 2 | 3 | 4 | 5 =
                    senderPub?.totemStage || (isMine ? resolvedMyTotem.stageInfo.stage : undefined) || 1;
                  const senderDisplayName = senderPub?.displayName || msg.authorName;

                  const handleOpenRoomAuthor = () => {
                    if (isMine || !msg.userId || msg.userId === 'guest') return;
                    setSelectedExplorerMember({
                      uid: msg.userId,
                      displayName: senderDisplayName,
                      accountType: senderPub?.accountType,
                      roleLabel: senderPub?.role,
                      city: senderPub?.homeCity,
                      favoritePark: senderPub?.favoritePark || activeRoomLabel,
                      bio: senderPub?.bio,
                      avatarUrl: liveAvatar || undefined,
                      totemAnimal: senderTotemAnimal,
                      totemNickname: senderPub?.totemNickname,
                      totemStage: senderTotemStage,
                      ecoPoints: senderPub?.ecoPoints,
                      contributionsCount: senderPub?.contributionsCount,
                      isVerified: Boolean(senderPub?.identityVerified),
                    });
                  };

                  return (
                    <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs space-y-1.5 shadow-xs ${
                          isMine
                            ? 'bg-emerald-600 text-white rounded-be-sm'
                            : 'bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 text-slate-800 dark:text-slate-100 rounded-bs-sm'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3 text-[11px]">
                          <button
                            type="button"
                            disabled={isMine || !msg.userId || msg.userId === 'guest'}
                            onClick={handleOpenRoomAuthor}
                            className={`flex items-center gap-1.5 min-w-0 font-bold text-start ${
                              isMine
                                ? 'text-emerald-100 cursor-default'
                                : 'text-amber-700 dark:text-amber-400 hover:underline cursor-pointer'
                            }`}
                          >
                            <span className="flex items-center shrink-0">
                              <ExplorerAvatar
                                src={liveAvatar}
                                name={senderDisplayName}
                                sizeClass="w-6 h-6"
                                borderClass={isMine ? 'border border-white/60' : 'border border-amber-500/45'}
                                textClass="text-[9px]"
                              />
                              {senderTotemAnimal && (
                                <span className="-ms-1.5 shrink-0">
                                  <TotemMedallion3D
                                    animalId={senderTotemAnimal}
                                    stage={senderTotemStage}
                                    size="xs"
                                    className="!w-5 !h-5"
                                  />
                                </span>
                              )}
                            </span>
                            <span className="truncate">
                              {isMine ? t.community.you : senderDisplayName}
                            </span>
                            {senderPub?.identityVerified && !isMine && (
                              <ShieldCheck className="w-3 h-3 text-emerald-500 shrink-0" />
                            )}
                          </button>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className={isMine ? 'text-emerald-100/80' : 'text-slate-400'}>
                              {msg.createdAtLabel}
                            </span>
                            {isMine && (
                              <button
                                type="button"
                                onClick={() => onDeleteChatMessage(msg.id)}
                                title={tr('Supprimer ce message', 'Delete this message', 'حذف هذه الرسالة')}
                                className="text-emerald-100/80 hover:text-white transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-xs sm:text-sm leading-relaxed break-words whitespace-pre-line">
                          {msg.text}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>

            {chatError && (
              <div className="mx-4 mb-2 px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 text-xs">
                {chatError}
              </div>
            )}

            <form
              onSubmit={handleSendRoomChat}
              className="p-3 sm:p-4 bg-white/80 dark:bg-slate-950/60 border-t border-slate-900/10 dark:border-white/10 flex items-center gap-2"
            >
              {authUser ? (
                <>
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    maxLength={500}
                    placeholder={`${t.community.chatPlaceholderPrefix} ${activeRoomLabel}...`}
                    className="flex-1 min-w-0 min-h-[44px] bg-stone-100 dark:bg-slate-950 border border-stone-300 dark:border-white/15 rounded-xl px-4 py-2 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    disabled={isSendingChat || !chatInput.trim()}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-2 shrink-0 disabled:opacity-45 transition active:scale-95"
                  >
                    {isSendingChat ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    <span className="hidden sm:inline">{tr('Envoyer', 'Send', 'إرسال')}</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => void onSignInGoogle()}
                  className="w-full min-h-[44px] rounded-xl copper-gradient text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-sm"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{t.community.signInToChat}</span>
                </button>
              )}
            </form>
          </section>
        </div>
      )}

      {/* TAB 3: EXPLORERS, GUIDES & SHOPS NETWORK */}
      {subTab === 'network' && (
        <div className="space-y-4">
          <MonthlyEcoLeaderboardCard
            publicProfiles={publicProfiles}
            currentUid={authUser?.uid}
            currentUserProfile={userProfile}
            onOpenReferral={onOpenReferral || onOpenProfile}
          />
          <div className="glass-card border border-white/60 dark:border-white/12 rounded-3xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={networkSearch}
                  onChange={(e) => setNetworkSearch(e.target.value)}
                  placeholder={tr(
                    'Chercher un explorateur, un guide ANPN, un commerce ou une ville...',
                    'Search an explorer, ANPN guide, shop or city...',
                    'ابحث عن مستكشف أو مرشد أو متجر أو مدينة...'
                  )}
                  className="w-full min-h-[44px] ps-10 pe-3.5 py-2 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <button
                type="button"
                onClick={() => setVerifiedOnly((v) => !v)}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border transition whitespace-nowrap ${
                  verifiedOnly
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-stone-50 dark:bg-slate-950 border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-200'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{tr('Profils vérifiés uniquement', 'Verified profiles only', 'الملفات الموثقة فقط')}</span>
              </button>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {(
                [
                  { id: 'ALL', label: tr('Tous les profils', 'All profiles', 'جميع الملفات'), icon: Users },
                  { id: 'PARTICULIER', label: tr('Particuliers', 'Explorers', 'الأفراد'), icon: Compass },
                  { id: 'PROFESSION_GUIDE', label: tr('Guides & Pros', 'Guides & Pros', 'المرشدون'), icon: Award },
                  { id: 'COMMERCE', label: tr('Commerces', 'Outdoor Shops', 'المتاجر'), icon: Store },
                  { id: 'FOLLOWING', label: `${tr('Mes suivis', 'Following', 'المتابَعون')} (${followedUids.length})`, icon: UserCheck },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setNetworkRoleFilter(item.id)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition ${
                      networkRoleFilter === item.id
                        ? 'bg-amber-600 text-slate-950'
                        : 'bg-stone-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:bg-stone-200 dark:hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Totem Animal Filter Bar */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1 border-t border-stone-200/70 dark:border-white/10">
              <button
                type="button"
                onClick={() => setNetworkTotemFilter('ALL')}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition ${
                  networkTotemFilter === 'ALL'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-stone-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:bg-stone-200 dark:hover:bg-white/10'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{tr('Tous les Totems', 'All Totems', 'كل الطوطم')}</span>
              </button>
              {TOTEM_ANIMALS_CATALOG.map((animal) => {
                const locAnimal = localizeTotemAnimal(animal, lang);
                const isSelected = networkTotemFilter === animal.id;
                return (
                  <button
                    key={animal.id}
                    type="button"
                    onClick={() => setNetworkTotemFilter(animal.id)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition ${
                      isSelected
                        ? 'bg-emerald-600 text-white'
                        : 'bg-stone-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:bg-stone-200 dark:hover:bg-white/10'
                    }`}
                  >
                    <span aria-hidden="true">{animal.emoji}</span>
                    <span>{locAnimal.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {filteredMembers.length === 0 ? (
            <div className="glass-card border border-white/60 dark:border-white/12 rounded-3xl p-8 text-center space-y-2">
              <Users className="w-10 h-10 text-amber-600 dark:text-amber-400 mx-auto" />
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {authUser
                  ? tr('Aucun profil trouvé pour ces critères', 'No matching profiles found', 'لم يتم العثور على ملفات مطابقة')
                  : tr('Connectez-vous pour accéder à l’annuaire social', 'Sign in to access the social directory', 'سجّل الدخول للوصول إلى الدليل الاجتماعي')}
              </p>
              {!authUser && (
                <button
                  type="button"
                  onClick={() => void onSignInGoogle()}
                  className="mt-2 min-h-[44px] px-5 py-2.5 rounded-2xl copper-gradient text-slate-950 font-black text-xs inline-flex items-center gap-2"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{t.common.connectGoogle}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredMembers.map((member) => {
                const isFollowing = followedUids.includes(member.uid);
                const memberTotemLoc = member.totemAnimal
                  ? localizeTotemAnimal(resolveTotemAnimal(member.totemAnimal), lang)
                  : null;
                return (
                  <article
                    key={member.uid}
                    className="glass-card border border-white/60 dark:border-white/12 rounded-3xl p-4 sm:p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <button
                        type="button"
                        onClick={() => setSelectedExplorerMember(member)}
                        className="w-full flex items-start justify-between gap-3 text-start hover:opacity-85 transition cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <ExplorerAvatar
                            src={member.avatarUrl}
                            name={member.displayName}
                            sizeClass="w-14 h-14"
                            borderClass="border-2 border-amber-500/50"
                            textClass="text-sm"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate hover:underline">
                                {member.displayName}
                              </h3>
                              {member.isVerified && (
                                <ShieldCheck
                                  className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"
                                  aria-label={tr('Vérifié', 'Verified', 'موثق')}
                                />
                              )}
                            </div>
                            <p className="text-xs text-amber-700 dark:text-amber-400 font-semibold truncate">
                              {member.roleLabel}
                              {member.city ? ` · ${member.city}` : ''}
                            </p>
                          </div>
                        </div>
                        {member.totemAnimal && (
                          <div className="shrink-0">
                            <TotemMedallion3D
                              animalId={member.totemAnimal}
                              stage={member.totemStage || 1}
                              size="xs"
                              className="!w-11 !h-11"
                            />
                          </div>
                        )}
                      </button>

                      {memberTotemLoc && (
                        <div className="rounded-2xl bg-stone-100/85 dark:bg-white/[0.04] border border-stone-200/80 dark:border-white/10 px-3 py-2 flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                            <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                              {member.totemNickname
                                ? `${member.totemNickname} · ${memberTotemLoc.name}`
                                : memberTotemLoc.name}
                            </span>
                          </div>
                          <span className="font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                            {tr('Niv.', 'Lv.', 'م')} {member.totemStage || 1}/5
                          </span>
                        </div>
                      )}

                      {member.bio && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                          {member.bio}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {member.favoritePark && (
                          <span className="font-sans inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                            {member.favoritePark}
                          </span>
                        )}
                        {member.ecoPoints !== undefined && (
                          <span>{member.ecoPoints} eco-pts</span>
                        )}
                        {member.contributionsCount !== undefined && member.contributionsCount > 0 && (
                          <span>{member.contributionsCount} {tr('photos', 'photos', 'صور')}</span>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-900/10 dark:border-white/10 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleFollowMember(member.uid)}
                        className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition flex-1 ${
                          isFollowing
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/35'
                            : 'glass-surface border border-white/60 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-white/10'
                        }`}
                      >
                        {isFollowing ? <UserCheck className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                        <span>{isFollowing ? tr('Suivi', 'Following', 'متابَع') : tr('Suivre', 'Follow', 'متابعة')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleRouteToDirectMessage({
                            uid: member.uid,
                            displayName: member.displayName,
                            avatarUrl: member.avatarUrl,
                            subtitle: member.roleLabel,
                            accountType: member.accountType,
                          })
                        }
                        className="min-h-[44px] px-3.5 py-2 rounded-xl copper-gradient text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 flex-1 active:scale-95 transition"
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span>{tr('Message', 'Message', 'رسالة')}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: FIELD PHOTOS & SITE CONTRIBUTIONS */}
      {subTab === 'field' && (
        <div className="glass-card border border-white/60 dark:border-white/12 rounded-3xl p-4 sm:p-6">
          <SiteContributionsSection
            contributions={siteContributions}
            authUser={authUser}
            userProfile={userProfile}
            publicProfiles={publicProfiles}
            selfTotem={{
              animalId: resolvedMyTotem.animal.id,
              nickname: userProfile.totemNickname,
              stage: resolvedMyTotem.stageInfo.stage,
            }}
            onSignInGoogle={() => void onSignInGoogle()}
            onPublishContribution={onPublishSiteContribution}
            onDeleteContribution={onDeleteSiteContribution}
            onStartPrivateChat={(target) => handleRouteToDirectMessage(target)}
            onInspectMember={setSelectedExplorerMember}
            verifiedUserIds={verifiedUserIds}
          />
        </div>
      )}

      {/* TAB 5: 1-TO-1 PRIVATE MESSAGES */}
      {subTab === 'messages' && (
        <div className="glass-card border border-white/60 dark:border-white/12 rounded-3xl p-4 sm:p-6">
          <PrivateChatSection
            authUser={authUser}
            userProfile={userProfile}
            publicProfiles={publicProfiles}
            proProfiles={proProfiles}
            storeProfiles={storeProfiles}
            directChats={directChats}
            initialRecipient={pendingChatTarget}
            onClearInitialRecipient={() => {
              setPendingChatTarget(null);
              onClearInitialChatRecipient?.();
            }}
            onSignInGoogle={() => void onSignInGoogle()}
            onSendMessage={onSendDirectChatMessage}
            onDeleteMessage={onDeleteDirectChatMessage}
          />
        </div>
      )}

      {/* EXPLORER & TOTEM DETAIL MODAL */}
      <ExplorerProfileModal
        member={selectedExplorerMember}
        isSelf={Boolean(authUser?.uid && selectedExplorerMember?.uid === authUser.uid)}
        isFollowing={Boolean(
          selectedExplorerMember && followedUids.includes(selectedExplorerMember.uid)
        )}
        onClose={() => setSelectedExplorerMember(null)}
        onToggleFollow={toggleFollowMember}
        onSendMessage={handleRouteToDirectMessage}
        onOpenOwnTotemSettings={onOpenTotemSettings}
      />
    </div>
  );
};
