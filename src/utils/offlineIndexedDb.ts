/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { OfflineParkMapData } from '../types';

const DB_NAME = 'mangorema_offline_db';
const DB_VERSION = 1;
const STORE_PARK_MAPS = 'park_maps';

export interface OfflineIndexedDbStats {
  backend: 'IndexedDB' | 'Memory';
  packagesCount: number;
  serializedKB: number;
  estimatedUsageMB: number | null;
  quotaMB: number | null;
}

function isIndexedDbSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openOfflineDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbSupported()) {
      reject(new Error('INDEXEDDB_UNAVAILABLE'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_PARK_MAPS)) {
        db.createObjectStore(STORE_PARK_MAPS, { keyPath: 'packageId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error('INDEXEDDB_OPEN_FAILED'));
  });
}

export async function readAllParkMapsFromIndexedDB(): Promise<
  Record<string, OfflineParkMapData>
> {
  if (!isIndexedDbSupported()) return {};
  try {
    const db = await openOfflineDatabase();
    return await new Promise<Record<string, OfflineParkMapData>>((resolve) => {
      const tx = db.transaction(STORE_PARK_MAPS, 'readonly');
      const store = tx.objectStore(STORE_PARK_MAPS);
      const req = store.getAll();
      req.onsuccess = () => {
        const result: Record<string, OfflineParkMapData> = {};
        const rows = Array.isArray(req.result)
          ? (req.result as OfflineParkMapData[])
          : [];
        for (const item of rows) {
          if (item && typeof item.packageId === 'string') {
            result[item.packageId] = item;
          }
        }
        db.close();
        resolve(result);
      };
      req.onerror = () => {
        db.close();
        resolve({});
      };
    });
  } catch {
    return {};
  }
}

export async function saveParkMapsBatchToIndexedDB(
  maps: Record<string, OfflineParkMapData>,
): Promise<boolean> {
  if (!isIndexedDbSupported()) return false;
  try {
    const db = await openOfflineDatabase();
    return await new Promise<boolean>((resolve) => {
      const tx = db.transaction(STORE_PARK_MAPS, 'readwrite');
      const store = tx.objectStore(STORE_PARK_MAPS);
      for (const entry of Object.values(maps)) {
        if (entry && typeof entry.packageId === 'string') {
          store.put(entry);
        }
      }
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    });
  } catch {
    return false;
  }
}

export async function deleteParkMapFromIndexedDB(
  packageId: string,
): Promise<boolean> {
  if (!isIndexedDbSupported()) return false;
  try {
    const db = await openOfflineDatabase();
    return await new Promise<boolean>((resolve) => {
      const tx = db.transaction(STORE_PARK_MAPS, 'readwrite');
      tx.objectStore(STORE_PARK_MAPS).delete(packageId);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    });
  } catch {
    return false;
  }
}

export async function getOfflineIndexedDbStats(
  cachedMaps: Record<string, OfflineParkMapData>,
): Promise<OfflineIndexedDbStats> {
  const values = Object.values(cachedMaps);
  let serializedKB = 0;
  try {
    serializedKB = Number(
      (new Blob([JSON.stringify(cachedMaps)]).size / 1024).toFixed(1),
    );
  } catch {
    serializedKB = 0;
  }

  let estimatedUsageMB: number | null = null;
  let quotaMB: number | null = null;
  if (
    typeof navigator !== 'undefined' &&
    navigator.storage &&
    typeof navigator.storage.estimate === 'function'
  ) {
    try {
      const est = await navigator.storage.estimate();
      if (typeof est.usage === 'number') {
        estimatedUsageMB = Number((est.usage / (1024 * 1024)).toFixed(2));
      }
      if (typeof est.quota === 'number') {
        quotaMB = Math.round(est.quota / (1024 * 1024));
      }
    } catch {
      // Ignore quota estimation errors
    }
  }

  return {
    backend: isIndexedDbSupported() ? 'IndexedDB' : 'Memory',
    packagesCount: values.length,
    serializedKB,
    estimatedUsageMB,
    quotaMB,
  };
}
