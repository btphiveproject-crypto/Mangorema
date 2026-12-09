/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { beforeEach, describe, expect, it } from 'vitest';
import {
  computeShuttleSegmentPrice,
  isDriverTrackingWindowOpen,
  PROVINCIAL_ROUTE_TEMPLATES,
  resolveShuttleStopOption,
} from '../src/utils/shuttleFilters.ts';
import {
  AD_FREE_PASS_DURATION_MS,
  AD_FREE_PASS_POINTS_COST,
  computeDiscountForPointsTier,
  computeUpdatedEcoPoints,
  isAdFreeUnlocked,
  POINTS_DISCOUNT_TIERS,
} from '../src/data/activityPoints.ts';
import {
  calculateAuthoritativeTotals,
  SEEDED_ENTRIES,
  type ServerCatalogEntry,
} from '../server/paymentAdapters.ts';
import {
  dataUrlToBlob,
  enqueueOfflineAction,
  getOfflineQueue,
  loadOfflinePassesCache,
  removeOfflineQueueItem,
  saveOfflinePassesCache,
} from '../src/utils/offlineSyncQueue.ts';
import { INITIAL_SHUTTLES } from '../src/data/mockData.ts';

function installMemoryLocalStorage() {
  const store = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: mockStorage,
    configurable: true,
    writable: true,
  });
}

describe('Shuttle Boarding Stops, Provincial Routes & H-30 Window', () => {
  it('resolves exact boarding stops and adjusts segment fare on PK8 -> Cocobeach (shut-5)', () => {
    const cocobeachShuttle = INITIAL_SHUTTLES.find((s) => s.id === 'shut-5');
    expect(cocobeachShuttle).toBeDefined();
    if (!cocobeachShuttle) return;

    const pk8Stop = resolveShuttleStopOption(cocobeachShuttle, 'shut-5-stop-0', 'fr');
    const pk12Stop = resolveShuttleStopOption(cocobeachShuttle, 'shut-5-stop-1', 'fr');
    const ntoumStop = resolveShuttleStopOption(cocobeachShuttle, 'shut-5-stop-2', 'fr');

    expect(pk8Stop?.segmentPrice).toBe(8500);
    expect(pk12Stop?.name).toContain('PK12');
    expect(pk12Stop?.segmentPrice).toBe(7000);
    expect(ntoumStop?.name).toContain('Ntoum');
    expect(ntoumStop?.segmentPrice).toBe(5500);
    expect(computeShuttleSegmentPrice(cocobeachShuttle, 'shut-5-stop-2')).toBe(5500);
  });

  it('uses authoritative stop segment fare during server checkout computation', () => {
    const catalog = new Map<string, ServerCatalogEntry>(
      SEEDED_ENTRIES.map((e) => [e.id, e]),
    );
    const result = calculateAuthoritativeTotals({
      items: [
        {
          refId: 'shut-5',
          kind: 'shuttle',
          quantity: 2,
          meta: {
            boardingStopId: 'shut-5-stop-2', // Ntoum -> 5500 FCFA
            boardingStopName: 'Ntoum',
            boardingStopTime: '06h45',
          },
        },
      ],
      getCatalogEntry: (id) => catalog.get(id),
      getAvailableStock: (entry) => entry.maxQty,
      getOffer: () => undefined,
      buyerUid: 'explorer-1',
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.itemsSubtotal).toBe(5500 * 2);
      expect(result.vendorSplits[0].commissionAmount).toBe(1100);
    }
  });

  it('provides 4 complete provincial templates (Lambaréné, Mouila, Port-Gentil, Franceville)', () => {
    const hubs = PROVINCIAL_ROUTE_TEMPLATES.map((t) => t.destinationHub);
    expect(hubs).toEqual(['Lambaréné', 'Mouila', 'Port-Gentil', 'Franceville']);
    for (const tpl of PROVINCIAL_ROUTE_TEMPLATES) {
      expect(tpl.pickupStopsDetail.length).toBeGreaterThanOrEqual(2);
      expect(tpl.routeCoords.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('evaluates H-30 driver live GPS tracking readiness window accurately', () => {
    const baseShuttle = INITIAL_SHUTTLES[0];
    const now = new Date(2026, 11, 8, 9, 0, 0, 0).getTime();

    const ready = isDriverTrackingWindowOpen(
      { ...baseShuttle, departureDateIso: '2026-12-08', departureTime: '09h20' },
      now,
    );
    expect(ready.inH30Window).toBe(true);
    expect(ready.status).toBe('H30_READY');

    const tooEarly = isDriverTrackingWindowOpen(
      { ...baseShuttle, departureDateIso: '2026-12-08', departureTime: '14h00' },
      now,
    );
    expect(tooEarly.inH30Window).toBe(false);
    expect(tooEarly.status).toBe('TOO_EARLY');
  });
});

describe('Activity Points Rewards & 7-Day Ad-Free Pass', () => {
  it('calculates valid FCFA discount tiers capped at eligible subtotal', () => {
    expect(POINTS_DISCOUNT_TIERS.map((t) => t.pointsCost)).toEqual([100, 250, 500]);

    const ok = computeDiscountForPointsTier({
      tierId: 'tier-250',
      availablePoints: 320,
      eligibleSubtotalXaf: 12000,
    });
    expect(ok.pointsToSpend).toBe(250);
    expect(ok.discountXaf).toBe(3000);

    const capped = computeDiscountForPointsTier({
      tierId: 'tier-500',
      availablePoints: 600,
      eligibleSubtotalXaf: 4000,
    });
    expect(capped.discountXaf).toBe(4000);

    const insufficient = computeDiscountForPointsTier({
      tierId: 'tier-250',
      availablePoints: 180,
      eligibleSubtotalXaf: 12000,
    });
    expect(insufficient.tier).toBeNull();
    expect(insufficient.discountXaf).toBe(0);
  });

  it('unlocks 7-day ad-free pass on free tier via adFreeUntilMs and clamps point deltas', () => {
    const now = 1_765_000_000_000;
    expect(isAdFreeUnlocked({ subscription: 'Gratuit (0 F)' }, now)).toBe(false);
    expect(
      isAdFreeUnlocked(
        { subscription: 'Gratuit (0 F)', adFreeUntilMs: now + AD_FREE_PASS_DURATION_MS },
        now,
      ),
    ).toBe(true);
    expect(
      isAdFreeUnlocked({ subscription: 'Gratuit (0 F)', adFreeUntilMs: now - 1000 }, now),
    ).toBe(false);
    expect(isAdFreeUnlocked({ subscription: 'Starter (500 F)' }, now)).toBe(true);

    expect(AD_FREE_PASS_POINTS_COST).toBe(350);
    expect(computeUpdatedEcoPoints(400, -350)).toBe(50);
    expect(computeUpdatedEcoPoints(100, -350)).toBe(0);
  });
});

describe('Offline Field Queue & QR Pass / Itinerary Cache', () => {
  beforeEach(() => {
    installMemoryLocalStorage();
  });

  it('enqueues and removes offline field markers and trails cleanly', () => {
    const markerItem = enqueueOfflineAction({
      kind: 'MAP_FIELD_MARKER',
      payload: {
        markerKind: 'WILDLIFE',
        parkId: 'park-mondah',
        parkName: 'Parc National de la Mondah',
        title: 'Traces éléphants',
        description: 'Passage frais observé en lisière nord.',
        coords: [0.578, 9.338],
      },
    });

    const trailItem = enqueueOfflineAction({
      kind: 'COMMUNITY_TRAIL',
      payload: {
        parkId: 'park-mondah',
        parkName: 'Parc National de la Mondah',
        name: 'Sentier Mangrove Nord',
        difficulty: 'Modéré',
        description: 'Boucle ombragée',
        coords: [
          [0.57, 9.33],
          [0.58, 9.34],
        ],
        color: '#10b981',
      },
    });

    expect(getOfflineQueue()).toHaveLength(2);
    removeOfflineQueueItem(markerItem.id);
    const remaining = getOfflineQueue();
    expect(remaining).toHaveLength(1);
    expect(remaining[0].id).toBe(trailItem.id);
  });

  it('persists and restores offline QR passes, orders, shuttles, and trails snapshot', () => {
    saveOfflinePassesCache('uid-abc', {
      bookings: [
        {
          id: 'bk-1',
          refNumber: 'MANG-1234',
          eventTitle: 'Bivouac Mondah',
          eventDate: '12 Déc 2026',
          location: 'Mondah',
          shuttleIncluded: true,
          tentIncluded: false,
          guideIncluded: true,
          totalAmount: 17000,
          paymentMethod: 'AIRTEL',
          payerPhone: '+24174123456',
          timestamp: 'Aujourd’hui',
          status: 'CONFIRMED',
          qrCodeSeed: 'MANG-QR-1',
        },
      ],
      marketplaceOrders: [],
      shuttles: INITIAL_SHUTTLES.slice(0, 2),
      communityTrails: [],
    });

    const loaded = loadOfflinePassesCache('uid-abc');
    expect(loaded).not.toBeNull();
    expect(loaded?.bookings).toHaveLength(1);
    expect(loaded?.bookings[0].refNumber).toBe('MANG-1234');
    expect(loaded?.shuttles).toHaveLength(2);
  });

  it('decodes stored image data URLs back into Blobs for offline photo flush', () => {
    const sampleDataUrl = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/';
    const blob = dataUrlToBlob(sampleDataUrl);
    expect(blob).not.toBeNull();
    expect(blob?.type).toBe('image/jpeg');
    expect((blob?.size || 0) > 0).toBe(true);
    expect(dataUrlToBlob('not-a-data-url')).toBeNull();
  });
});
