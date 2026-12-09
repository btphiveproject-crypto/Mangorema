/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  Booking,
  CommunityTrail,
  EcoLogCategory,
  MapFieldMarkerKind,
  MarketplaceOrder,
  SafetyIncident,
  ShuttleService,
  TrailDifficultyLevel,
} from '../types';

const OFFLINE_QUEUE_KEY = 'mangorema_offline_queue_v1';
const OFFLINE_SNAPSHOT_KEY_PREFIX = 'mangorema_offline_snapshot_v1_';

export type OfflineQueuedAction =
  | {
      id: string;
      kind: 'INCIDENT';
      createdAtMs: number;
      payload: Omit<SafetyIncident, 'id' | 'reportedAt'>;
    }
  | {
      id: string;
      kind: 'ECOLOG';
      createdAtMs: number;
      payload: {
        speciesName: string;
        category: EcoLogCategory;
        parkName: string;
        observedAt: string;
        notes: string;
        weatherOrContext?: string;
      };
    }
  | {
      id: string;
      kind: 'MAP_FIELD_MARKER';
      createdAtMs: number;
      payload: {
        markerKind: MapFieldMarkerKind;
        parkId: string;
        parkName: string;
        title: string;
        subLabel?: string;
        description: string;
        coords: [number, number];
        photoDataUrl?: string;
      };
    }
  | {
      id: string;
      kind: 'COMMUNITY_TRAIL';
      createdAtMs: number;
      payload: {
        parkId: string;
        parkName: string;
        name: string;
        difficulty: TrailDifficultyLevel;
        description: string;
        coords: [number, number][];
        color: string;
      };
    }
  | {
      id: string;
      kind: 'QR_BOARDING_CHECKIN';
      createdAtMs: number;
      payload: {
        refNumber: string;
        shuttleId?: string;
        eventTitle: string;
        passengerLabel: string;
        validatedAtLabel: string;
      };
    };

export interface OfflineFieldSnapshot {
  updatedAtMs: number;
  bookings: Booking[];
  marketplaceOrders: MarketplaceOrder[];
  shuttles: ShuttleService[];
  communityTrails: CommunityTrail[];
}

export function getOfflineQueue(): OfflineQueuedAction[] {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OfflineQueuedAction[]) : [];
  } catch {
    return [];
  }
}

function saveOfflineQueue(items: OfflineQueuedAction[]): void {
  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(items.slice(0, 50)));
  } catch {
    // Ignore storage quota errors
  }
}

export function enqueueOfflineAction(action: Omit<OfflineQueuedAction, 'id' | 'createdAtMs'>): OfflineQueuedAction {
  const item = {
    ...action,
    id: `oq-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    createdAtMs: Date.now(),
  } as OfflineQueuedAction;
  const current = getOfflineQueue();
  saveOfflineQueue([item, ...current]);
  return item;
}

export function removeOfflineQueueItem(itemId: string): void {
  const current = getOfflineQueue();
  saveOfflineQueue(current.filter((it) => it.id !== itemId));
}

export async function blobToCompressedDataUrl(
  blob: Blob,
  maxWidth = 960,
  quality = 0.72
): Promise<string | undefined> {
  try {
    const rawDataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => reject(reader.error || new Error('FileReader error'));
      reader.readAsDataURL(blob);
    });
    if (!rawDataUrl) return undefined;
    if (typeof document === 'undefined' || typeof Image === 'undefined') {
      return rawDataUrl;
    }

    const compressed = await new Promise<string>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        try {
          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.onerror = () => resolve(rawDataUrl);
      img.src = rawDataUrl;
    });
    return compressed;
  } catch {
    return undefined;
  }
}

export function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const commaIdx = dataUrl.indexOf(',');
    if (!dataUrl.startsWith('data:') || commaIdx === -1) return null;
    const header = dataUrl.slice(5, commaIdx);
    const mimeMatch = header.match(/^([^;]+)/);
    const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const base64 = dataUrl.slice(commaIdx + 1);
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mimeType });
  } catch {
    return null;
  }
}

function getSnapshotStorageKey(uidKey: string): string {
  const safeKey = String(uidKey || 'guest').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${OFFLINE_SNAPSHOT_KEY_PREFIX}${safeKey}`;
}

export function saveOfflinePassesCache(
  uidKey: string,
  snapshot: Omit<OfflineFieldSnapshot, 'updatedAtMs'>
): void {
  try {
    const payload: OfflineFieldSnapshot = {
      updatedAtMs: Date.now(),
      bookings: Array.isArray(snapshot.bookings) ? snapshot.bookings.slice(0, 60) : [],
      marketplaceOrders: Array.isArray(snapshot.marketplaceOrders)
        ? snapshot.marketplaceOrders.slice(0, 40)
        : [],
      shuttles: Array.isArray(snapshot.shuttles) ? snapshot.shuttles.slice(0, 40) : [],
      communityTrails: Array.isArray(snapshot.communityTrails)
        ? snapshot.communityTrails.slice(0, 40)
        : [],
    };
    localStorage.setItem(getSnapshotStorageKey(uidKey), JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadOfflinePassesCache(uidKey: string): OfflineFieldSnapshot | null {
  try {
    const raw = localStorage.getItem(getSnapshotStorageKey(uidKey));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OfflineFieldSnapshot>;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      updatedAtMs: typeof parsed.updatedAtMs === 'number' ? parsed.updatedAtMs : Date.now(),
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      marketplaceOrders: Array.isArray(parsed.marketplaceOrders) ? parsed.marketplaceOrders : [],
      shuttles: Array.isArray(parsed.shuttles) ? parsed.shuttles : [],
      communityTrails: Array.isArray(parsed.communityTrails) ? parsed.communityTrails : [],
    };
  } catch {
    return null;
  }
}
