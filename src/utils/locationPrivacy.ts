import {
  AppLanguage,
  GhostModeDuration,
  LocationRefreshContextType,
  LocationVisibilityMode,
  UserLocationPrivacySettings,
} from '../types';

export const DEFAULT_LOCATION_PRIVACY: UserLocationPrivacySettings = {
  visibilityMode: 'ALL_FRIENDS',
  selectedFriendUids: [],
  ghostMode: false,
  ghostDuration: '2H',
  ghostUntilMs: 0,
};

export const GHOST_DURATION_MS: Record<GhostModeDuration, number> = {
  '2H': 2 * 60 * 60 * 1000,
  '4H': 4 * 60 * 60 * 1000,
  '24H': 24 * 60 * 60 * 1000,
  INDEFINITE: 0,
};

const LOCATION_PRIVACY_STORAGE_PREFIX = 'mangorema_location_privacy_v1_';
const FOLLOWED_UIDS_STORAGE_PREFIX = 'mangorema_social_following_';
export const FOLLOWED_FRIENDS_UPDATED_EVENT = 'mangorema:following-updated';

function isValidUid(uid: unknown): uid is string {
  return typeof uid === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(uid.trim());
}

export function normalizeFriendUidList(uids: unknown, selfUid?: string): string[] {
  if (!Array.isArray(uids)) return [];
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const raw of uids) {
    if (!isValidUid(raw)) continue;
    const trimmed = raw.trim();
    if (selfUid && trimmed === selfUid) continue;
    if (!seen.has(trimmed)) {
      seen.add(trimmed);
      clean.push(trimmed);
      if (clean.length >= 50) break;
    }
  }
  return clean;
}

export function mergeFollowedFriendUids(
  cloudUids: unknown,
  localUids: unknown,
  selfUid?: string
): string[] {
  const cloud = normalizeFriendUidList(cloudUids, selfUid);
  const local = normalizeFriendUidList(localUids, selfUid);
  return normalizeFriendUidList([...cloud, ...local], selfUid);
}

export function normalizeVisibilityMode(raw: unknown): LocationVisibilityMode {
  if (raw === 'ALL_FRIENDS' || raw === 'SELECTED_FRIENDS' || raw === 'NONE') {
    return raw;
  }
  return 'ALL_FRIENDS';
}

export function normalizeGhostDuration(raw: unknown): GhostModeDuration {
  if (raw === '2H' || raw === '4H' || raw === '24H' || raw === 'INDEFINITE') {
    return raw;
  }
  return '2H';
}

export function computeGhostUntilMs(duration: GhostModeDuration, nowMs: number = Date.now()): number {
  const delta = GHOST_DURATION_MS[duration] ?? 0;
  if (delta <= 0) return 0;
  return Math.round(nowMs + delta);
}

export function isGhostModeCurrentlyActive(
  settings: UserLocationPrivacySettings,
  nowMs: number = Date.now()
): boolean {
  if (!settings.ghostMode) return false;
  if (settings.ghostDuration === 'INDEFINITE' || !settings.ghostUntilMs || settings.ghostUntilMs <= 0) {
    return true;
  }
  return settings.ghostUntilMs > nowMs;
}

export function resolveEffectiveGhostSettings(
  settings: UserLocationPrivacySettings,
  nowMs: number = Date.now()
): UserLocationPrivacySettings {
  if (!settings.ghostMode) {
    return settings.ghostUntilMs === 0 ? settings : { ...settings, ghostUntilMs: 0 };
  }
  if (
    settings.ghostDuration !== 'INDEFINITE' &&
    settings.ghostUntilMs > 0 &&
    nowMs >= settings.ghostUntilMs
  ) {
    return {
      ...settings,
      ghostMode: false,
      ghostUntilMs: 0,
    };
  }
  return settings;
}

export function computeVisibleFriendUids(
  settings: UserLocationPrivacySettings,
  allFriendUids: string[],
  selfUid?: string,
  nowMs: number = Date.now()
): string[] {
  const effective = resolveEffectiveGhostSettings(settings, nowMs);
  if (effective.ghostMode || effective.visibilityMode === 'NONE') {
    return [];
  }
  if (effective.visibilityMode === 'SELECTED_FRIENDS') {
    return normalizeFriendUidList(effective.selectedFriendUids, selfUid);
  }
  return normalizeFriendUidList(allFriendUids, selfUid);
}

export function formatGhostRemainingLabel(
  settings: UserLocationPrivacySettings,
  lang: AppLanguage,
  nowMs: number = Date.now()
): string {
  const effective = resolveEffectiveGhostSettings(settings, nowMs);
  if (!effective.ghostMode) {
    return lang === 'en' ? 'Inactive' : lang === 'ar' ? 'غير مفعل' : 'Inactif';
  }
  if (effective.ghostDuration === 'INDEFINITE' || !effective.ghostUntilMs) {
    return lang === 'en'
      ? 'Indefinitely (until turned off)'
      : lang === 'ar'
      ? 'إلى أجل غير مسمى (حتى إيقافه)'
      : 'Indéfiniment (jusqu’à désactivation)';
  }
  const diffMs = Math.max(0, effective.ghostUntilMs - nowMs);
  const totalMinutes = Math.ceil(diffMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (lang === 'en') {
    return hours > 0 ? `${hours}h ${mins}m left` : `${mins}m left`;
  }
  if (lang === 'ar') {
    return hours > 0 ? `متبقي ${hours} س و ${mins} د` : `متبقي ${mins} د`;
  }
  return hours > 0 ? `${hours}h ${mins.toString().padStart(2, '0')}m restantes` : `${mins} min restantes`;
}

export function formatContextBadgeLabel(
  contextType: LocationRefreshContextType,
  lang: AppLanguage
): string {
  switch (contextType) {
    case 'PARCOURS':
      return lang === 'en' ? 'Trail' : lang === 'ar' ? 'مسار' : 'Parcours';
    case 'ACTIVITE':
      return lang === 'en' ? 'Activity' : lang === 'ar' ? 'نشاط' : 'Activité';
    case 'CHALLENGE':
      return lang === 'en' ? 'Challenge' : lang === 'ar' ? 'تحدي' : 'Challenge';
    default:
      return lang === 'en' ? 'Manual update' : lang === 'ar' ? 'تحديث يدوي' : 'Mise à jour';
  }
}

export function sanitizeLocationPrivacySettings(
  raw: unknown,
  selfUid?: string
): UserLocationPrivacySettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_LOCATION_PRIVACY };
  }
  const data = raw as Record<string, unknown>;
  const settings: UserLocationPrivacySettings = {
    visibilityMode: normalizeVisibilityMode(data.visibilityMode),
    selectedFriendUids: normalizeFriendUidList(data.selectedFriendUids, selfUid),
    ghostMode: Boolean(data.ghostMode),
    ghostDuration: normalizeGhostDuration(data.ghostDuration),
    ghostUntilMs:
      typeof data.ghostUntilMs === 'number' && Number.isFinite(data.ghostUntilMs) && data.ghostUntilMs > 0
        ? Math.round(data.ghostUntilMs)
        : 0,
    updatedAtLabel: typeof data.updatedAtLabel === 'string' ? data.updatedAtLabel.slice(0, 64) : undefined,
  };
  return resolveEffectiveGhostSettings(settings);
}

export function loadStoredLocationPrivacy(uid?: string | null): UserLocationPrivacySettings {
  try {
    const key = `${LOCATION_PRIVACY_STORAGE_PREFIX}${uid || 'guest'}`;
    const raw = localStorage.getItem(key);
    if (!raw) return { ...DEFAULT_LOCATION_PRIVACY };
    return sanitizeLocationPrivacySettings(JSON.parse(raw), uid || undefined);
  } catch {
    return { ...DEFAULT_LOCATION_PRIVACY };
  }
}

export function saveStoredLocationPrivacy(
  uid: string | null | undefined,
  settings: UserLocationPrivacySettings
): void {
  try {
    const key = `${LOCATION_PRIVACY_STORAGE_PREFIX}${uid || 'guest'}`;
    localStorage.setItem(key, JSON.stringify(sanitizeLocationPrivacySettings(settings, uid || undefined)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadFollowedFriendUids(uid?: string | null): string[] {
  try {
    const key = `${FOLLOWED_UIDS_STORAGE_PREFIX}${uid || 'guest'}`;
    const raw = localStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return normalizeFriendUidList(parsed, uid || undefined);
  } catch {
    return [];
  }
}

export function saveFollowedFriendUids(uid: string | null | undefined, uids: string[]): void {
  const clean = normalizeFriendUidList(uids, uid || undefined);
  try {
    const key = `${FOLLOWED_UIDS_STORAGE_PREFIX}${uid || 'guest'}`;
    localStorage.setItem(key, JSON.stringify(clean));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(FOLLOWED_FRIENDS_UPDATED_EVENT, { detail: clean }));
    }
  } catch {
    // Ignore storage errors
  }
}
