/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ActivityLiveLocation, LiveLocationStatus } from '../types';

export const SUPERADMIN_EMAIL = 'stephaneakagah@gmail.com';

export function sanitizeLocationSegment(raw: string, maxLen: number): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, maxLen);
  return cleaned || 'unknown';
}

export function buildActivityLiveLocationId(uid: string, activityId: string): string {
  const safeUid = sanitizeLocationSegment(uid, 62);
  const safeActivityId = sanitizeLocationSegment(activityId, 64);
  return `${safeUid}__${safeActivityId}`;
}

export interface RawLiveCoords {
  lat: number;
  lng: number;
  accuracyM?: number | null;
  speedKmh?: number | null;
  headingDeg?: number | null;
}

export interface ClampedLiveCoords {
  lat: number;
  lng: number;
  accuracyM?: number;
  speedKmh?: number;
  headingDeg?: number;
}

export function clampLiveLocationTelemetry(raw: RawLiveCoords): ClampedLiveCoords | null {
  if (
    typeof raw.lat !== 'number' ||
    typeof raw.lng !== 'number' ||
    !Number.isFinite(raw.lat) ||
    !Number.isFinite(raw.lng)
  ) {
    return null;
  }

  const lat = Math.max(-90, Math.min(90, Number(raw.lat.toFixed(6))));
  const lng = Math.max(-180, Math.min(180, Number(raw.lng.toFixed(6))));

  const result: ClampedLiveCoords = { lat, lng };

  if (typeof raw.accuracyM === 'number' && Number.isFinite(raw.accuracyM) && raw.accuracyM >= 0) {
    result.accuracyM = Math.min(50000, Math.round(raw.accuracyM));
  }

  if (typeof raw.speedKmh === 'number' && Number.isFinite(raw.speedKmh) && raw.speedKmh >= 0) {
    result.speedKmh = Math.min(500, Math.round(raw.speedKmh * 10) / 10);
  }

  if (typeof raw.headingDeg === 'number' && Number.isFinite(raw.headingDeg) && raw.headingDeg >= 0) {
    result.headingDeg = Math.min(360, Math.round(raw.headingDeg));
  }

  return result;
}

export function normalizeLiveLocationStatus(raw: unknown): LiveLocationStatus {
  if (raw === 'PAUSED' || raw === 'SOS' || raw === 'ENDED') {
    return raw;
  }
  return 'ACTIVE';
}

export function sortActivityLiveLocations(list: ActivityLiveLocation[]): ActivityLiveLocation[] {
  const rank: Record<LiveLocationStatus, number> = {
    SOS: 0,
    ACTIVE: 1,
    PAUSED: 2,
    ENDED: 3,
  };
  return [...list].sort((a, b) => {
    const rankDiff = rank[a.status] - rank[b.status];
    if (rankDiff !== 0) return rankDiff;
    return (b.updatedAtMs || 0) - (a.updatedAtMs || 0);
  });
}

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function formatLivePingAge(
  updatedAtMs: number | undefined,
  nowMs: number,
  lang: 'fr' | 'en' | 'ar'
): string {
  if (!updatedAtMs || !Number.isFinite(updatedAtMs)) {
    return lang === 'en' ? 'Recent' : lang === 'ar' ? 'حديث' : 'Récent';
  }
  const diffSec = Math.max(0, Math.floor((nowMs - updatedAtMs) / 1000));
  if (diffSec < 10) {
    return lang === 'en' ? 'Just now' : lang === 'ar' ? 'الآن' : "À l'instant";
  }
  if (diffSec < 60) {
    return lang === 'en' ? `${diffSec}s ago` : lang === 'ar' ? `منذ ${diffSec} ث` : `il y a ${diffSec}s`;
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return lang === 'en' ? `${diffMin}m ago` : lang === 'ar' ? `منذ ${diffMin} د` : `il y a ${diffMin}m`;
  }
  const diffHrs = Math.floor(diffMin / 60);
  return lang === 'en' ? `${diffHrs}h ago` : lang === 'ar' ? `منذ ${diffHrs} س` : `il y a ${diffHrs}h`;
}
