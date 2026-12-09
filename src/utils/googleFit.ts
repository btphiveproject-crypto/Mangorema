/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  AppLanguage,
  GoogleFitSyncData,
  SocialShareLinks,
  TotemAnimalId,
  UserBiometrics,
  UserGender,
} from '../types';
import { getLocaleForLang, pickLang } from '../contexts/LanguageContext';
import { sanitizeSafeHttpUrl } from './urlSecurity';

function sanitizeHttpsUrl(raw: string): string {
  const safe = sanitizeSafeHttpUrl(raw);
  if (!safe || !safe.startsWith('https://')) return '';
  return safe;
}

const VALID_GENDERS: UserGender[] = ['FEMME', 'HOMME', 'AUTRE', 'NON_PRECISE'];
const VALID_TOTEMS: TotemAnimalId[] = [
  'panthere_gabon',
  'elephant_foret',
  'gorille_plaines',
  'tortue_luth',
  'calao_casque',
  'perroquet_gris',
];

export function normalizeTotemAnimalId(raw: unknown): TotemAnimalId | undefined {
  if (typeof raw === 'string' && VALID_TOTEMS.includes(raw as TotemAnimalId)) {
    return raw as TotemAnimalId;
  }
  return undefined;
}

export function sanitizeTotemNickname(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 32);
  return cleaned ? cleaned : undefined;
}

export function normalizeTotemStage(raw: unknown): 1 | 2 | 3 | 4 | 5 | undefined {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return undefined;
  const rounded = Math.round(raw);
  if (rounded >= 1 && rounded <= 5) {
    return rounded as 1 | 2 | 3 | 4 | 5;
  }
  return undefined;
}

export function sanitizeUserBiometrics(raw: unknown): UserBiometrics | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const out: UserBiometrics = {};

  if (typeof obj.heightCm === 'number' && Number.isFinite(obj.heightCm) && obj.heightCm >= 50 && obj.heightCm <= 260) {
    out.heightCm = Math.round(obj.heightCm);
  }
  if (typeof obj.weightKg === 'number' && Number.isFinite(obj.weightKg) && obj.weightKg >= 20 && obj.weightKg <= 350) {
    out.weightKg = Number(obj.weightKg.toFixed(1));
  }
  if (typeof obj.age === 'number' && Number.isFinite(obj.age) && obj.age >= 10 && obj.age <= 120) {
    out.age = Math.round(obj.age);
  }
  if (typeof obj.gender === 'string' && VALID_GENDERS.includes(obj.gender as UserGender)) {
    out.gender = obj.gender as UserGender;
  }
  if (typeof obj.updatedAtLabel === 'string' && obj.updatedAtLabel.trim()) {
    out.updatedAtLabel = obj.updatedAtLabel.trim().slice(0, 64);
  }

  return Object.keys(out).length > 0 ? out : undefined;
}

export function sanitizeGoogleFitSyncData(raw: unknown): GoogleFitSyncData | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const out: GoogleFitSyncData = {
    connected: Boolean(obj.connected),
  };

  if (typeof obj.lastSyncedLabel === 'string' && obj.lastSyncedLabel.trim()) {
    out.lastSyncedLabel = obj.lastSyncedLabel.trim().slice(0, 64);
  }
  if (typeof obj.stepsToday === 'number' && Number.isFinite(obj.stepsToday) && obj.stepsToday >= 0) {
    out.stepsToday = Math.min(500000, Math.round(obj.stepsToday));
  }
  if (typeof obj.stepsWeekly === 'number' && Number.isFinite(obj.stepsWeekly) && obj.stepsWeekly >= 0) {
    out.stepsWeekly = Math.min(3000000, Math.round(obj.stepsWeekly));
  }
  if (typeof obj.distanceKmWeekly === 'number' && Number.isFinite(obj.distanceKmWeekly) && obj.distanceKmWeekly >= 0) {
    out.distanceKmWeekly = Math.min(5000, Number(obj.distanceKmWeekly.toFixed(2)));
  }
  if (typeof obj.activeMinutesWeekly === 'number' && Number.isFinite(obj.activeMinutesWeekly) && obj.activeMinutesWeekly >= 0) {
    out.activeMinutesWeekly = Math.min(10080, Math.round(obj.activeMinutesWeekly));
  }
  if (typeof obj.caloriesToday === 'number' && Number.isFinite(obj.caloriesToday) && obj.caloriesToday >= 0) {
    out.caloriesToday = Math.min(50000, Math.round(obj.caloriesToday));
  }
  if (
    typeof obj.heightCmFromFit === 'number' &&
    Number.isFinite(obj.heightCmFromFit) &&
    obj.heightCmFromFit >= 50 &&
    obj.heightCmFromFit <= 260
  ) {
    out.heightCmFromFit = Math.round(obj.heightCmFromFit);
  }
  if (
    typeof obj.weightKgFromFit === 'number' &&
    Number.isFinite(obj.weightKgFromFit) &&
    obj.weightKgFromFit >= 20 &&
    obj.weightKgFromFit <= 350
  ) {
    out.weightKgFromFit = Number(obj.weightKgFromFit.toFixed(1));
  }

  return out;
}

export function normalizeFacebookUrlOrHandle(input: string): { handle: string; profileUrl: string } {
  const trimmed = input.trim().slice(0, 200);
  if (!trimmed) return { handle: '', profileUrl: '' };
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    const safe = sanitizeHttpsUrl(trimmed);
    if (!safe) return { handle: '', profileUrl: '' };
    const cleanHandle = safe.replace(/^https?:\/\/(www\.|m\.)?facebook\.com\//i, '').replace(/\/+$/, '');
    return {
      handle: cleanHandle.slice(0, 80) || 'facebook',
      profileUrl: safe.slice(0, 300),
    };
  }
  const cleanHandle = trimmed.replace(/^@/, '').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 80);
  if (!cleanHandle) return { handle: '', profileUrl: '' };
  return {
    handle: cleanHandle,
    profileUrl: `https://www.facebook.com/${cleanHandle}`,
  };
}

export function normalizeTikTokUrlOrHandle(input: string): { handle: string; profileUrl: string } {
  const trimmed = input.trim().slice(0, 200);
  if (!trimmed) return { handle: '', profileUrl: '' };
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    const safe = sanitizeHttpsUrl(trimmed);
    if (!safe) return { handle: '', profileUrl: '' };
    const match = safe.match(/tiktok\.com\/(@?[a-zA-Z0-9._-]+)/i);
    const extracted = match ? match[1].replace(/^@/, '') : 'tiktok';
    return {
      handle: `@${extracted.slice(0, 78)}`,
      profileUrl: safe.slice(0, 300),
    };
  }
  const cleanHandle = trimmed.replace(/^@+/, '').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 78);
  if (!cleanHandle) return { handle: '', profileUrl: '' };
  return {
    handle: `@${cleanHandle}`,
    profileUrl: `https://www.tiktok.com/@${cleanHandle}`,
  };
}

export function sanitizeSocialShareLinks(raw: unknown): SocialShareLinks | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;

  const fbUrlRaw = typeof obj.facebookProfileUrl === 'string' ? obj.facebookProfileUrl.trim() : '';
  const fbUrl = fbUrlRaw ? sanitizeHttpsUrl(fbUrlRaw).slice(0, 300) : '';
  const ttUrlRaw = typeof obj.tiktokProfileUrl === 'string' ? obj.tiktokProfileUrl.trim() : '';
  const ttUrl = ttUrlRaw ? sanitizeHttpsUrl(ttUrlRaw).slice(0, 300) : '';

  const out: SocialShareLinks = {
    facebookConnected: Boolean(obj.facebookConnected),
    tiktokConnected: Boolean(obj.tiktokConnected),
  };

  if (typeof obj.facebookHandle === 'string' && obj.facebookHandle.trim()) {
    out.facebookHandle = obj.facebookHandle.trim().slice(0, 80);
  }
  if (fbUrl) {
    out.facebookProfileUrl = fbUrl;
  }
  if (typeof obj.tiktokHandle === 'string' && obj.tiktokHandle.trim()) {
    out.tiktokHandle = obj.tiktokHandle.trim().slice(0, 80);
  }
  if (ttUrl) {
    out.tiktokProfileUrl = ttUrl;
  }
  if (typeof obj.autoHashtags === 'string' && obj.autoHashtags.trim()) {
    out.autoHashtags = obj.autoHashtags.trim().slice(0, 160);
  }

  return out;
}

interface FitnessAggregateBucket {
  startTimeMillis?: string;
  endTimeMillis?: string;
  dataset?: Array<{
    dataSourceId?: string;
    point?: Array<{
      value?: Array<{
        intVal?: number;
        fpVal?: number;
      }>;
    }>;
  }>;
}

interface FitnessAggregateResponse {
  bucket?: FitnessAggregateBucket[];
}

function sumBucketValues(
  buckets: FitnessAggregateBucket[] | undefined,
  dataSourcePattern: string,
  valType: 'int' | 'fp'
): number {
  if (!Array.isArray(buckets)) return 0;
  let total = 0;
  for (const bucket of buckets) {
    for (const ds of bucket.dataset || []) {
      const dsId = ds.dataSourceId || '';
      if (!dsId.includes(dataSourcePattern)) continue;
      for (const pt of ds.point || []) {
        for (const v of pt.value || []) {
          if (valType === 'int' && typeof v.intVal === 'number') {
            total += v.intVal;
          } else if (valType === 'fp' && typeof v.fpVal === 'number') {
            total += v.fpVal;
          } else if (typeof v.fpVal === 'number') {
            total += v.fpVal;
          } else if (typeof v.intVal === 'number') {
            total += v.intVal;
          }
        }
      }
    }
  }
  return total;
}

function extractLatestFpValue(
  buckets: FitnessAggregateBucket[] | undefined,
  dataSourcePattern: string
): number | undefined {
  if (!Array.isArray(buckets)) return undefined;
  let latest: number | undefined;
  for (const bucket of buckets) {
    for (const ds of bucket.dataset || []) {
      if (!(ds.dataSourceId || '').includes(dataSourcePattern)) continue;
      for (const pt of ds.point || []) {
        for (const v of pt.value || []) {
          if (typeof v.fpVal === 'number' && Number.isFinite(v.fpVal) && v.fpVal > 0) {
            latest = v.fpVal;
          }
        }
      }
    }
  }
  return latest;
}

async function postFitAggregate(
  accessToken: string,
  startTimeMillis: number,
  endTimeMillis: number,
  aggregateBy: Array<{ dataTypeName: string }>,
  bucketDurationMillis: number
): Promise<FitnessAggregateResponse> {
  const res = await fetch('https://www.googleapis.com/fitness/v1/users/me/dataset:aggregate', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      aggregateBy,
      bucketByTime: { durationMillis: bucketDurationMillis },
      startTimeMillis,
      endTimeMillis,
    }),
  });

  if (res.status === 401 || res.status === 403) {
    throw new Error('TOKEN_EXPIRED_OR_DENIED');
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`FIT_API_ERROR:${res.status}:${errText.slice(0, 140)}`);
  }

  return (await res.json()) as FitnessAggregateResponse;
}

/**
 * Fetches real Google Fit activity & optional body measurements using a Google OAuth Bearer token.
 * Never returns simulated metrics when data is empty or unavailable.
 */
export async function fetchGoogleFitSummary(
  accessToken: string,
  lang: AppLanguage = 'fr'
): Promise<GoogleFitSyncData> {
  const now = Date.now();
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const startTodayMs = startOfToday.getTime();
  const sevenDaysAgoMs = now - 7 * 24 * 60 * 60 * 1000;
  const ninetyDaysAgoMs = now - 90 * 24 * 60 * 60 * 1000;

  const [todayAgg, weekAgg] = await Promise.all([
    postFitAggregate(
      accessToken,
      startTodayMs,
      now,
      [
        { dataTypeName: 'com.google.step_count.delta' },
        { dataTypeName: 'com.google.calories.expended' },
      ],
      Math.max(60_000, now - startTodayMs)
    ),
    postFitAggregate(
      accessToken,
      sevenDaysAgoMs,
      now,
      [
        { dataTypeName: 'com.google.step_count.delta' },
        { dataTypeName: 'com.google.distance.delta' },
        { dataTypeName: 'com.google.active_minutes' },
      ],
      24 * 60 * 60 * 1000
    ),
  ]);

  let heightCmFromFit: number | undefined;
  let weightKgFromFit: number | undefined;

  try {
    const bodyAgg = await postFitAggregate(
      accessToken,
      ninetyDaysAgoMs,
      now,
      [
        { dataTypeName: 'com.google.height' },
        { dataTypeName: 'com.google.weight' },
      ],
      30 * 24 * 60 * 60 * 1000
    );
    const heightM = extractLatestFpValue(bodyAgg.bucket, 'height');
    if (heightM && heightM >= 0.5 && heightM <= 2.6) {
      heightCmFromFit = Math.round(heightM * 100);
    }
    const weightKg = extractLatestFpValue(bodyAgg.bucket, 'weight');
    if (weightKg && weightKg >= 20 && weightKg <= 350) {
      weightKgFromFit = Number(weightKg.toFixed(1));
    }
  } catch {
    // Body measurements are optional if user did not record height/weight inside Google Fit
  }

  const stepsToday = Math.round(sumBucketValues(todayAgg.bucket, 'step_count', 'int'));
  const caloriesToday = Math.round(sumBucketValues(todayAgg.bucket, 'calories', 'fp'));
  const stepsWeekly = Math.round(sumBucketValues(weekAgg.bucket, 'step_count', 'int'));
  const distanceMetersWeekly = sumBucketValues(weekAgg.bucket, 'distance', 'fp');
  const activeMinutesWeekly = Math.round(sumBucketValues(weekAgg.bucket, 'active_minutes', 'int'));

  const lastSyncedLabel = new Date().toLocaleTimeString(getLocaleForLang(lang), {
    hour: '2-digit',
    minute: '2-digit',
  });

  return sanitizeGoogleFitSyncData({
    connected: true,
    lastSyncedLabel: pickLang(
      lang,
      `Synchro aujourd'hui à ${lastSyncedLabel}`,
      `Synced today at ${lastSyncedLabel}`,
      `تمت المزامنة اليوم الساعة ${lastSyncedLabel}`
    ),
    stepsToday,
    stepsWeekly,
    distanceKmWeekly: Number((distanceMetersWeekly / 1000).toFixed(2)),
    activeMinutesWeekly,
    caloriesToday,
    heightCmFromFit,
    weightKgFromFit,
  }) || { connected: true };
}
