/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { MarketplaceSqliteStore } from '../server/persistence.ts';
import type { ServerPaymentRecord } from '../server/paymentAdapters.ts';

const tempDirs: string[] = [];

function createTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mangorema-test-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('MarketplaceSqliteStore (SQLite WAL Persistence)', () => {
  it('commits checkout atomically, tracks idempotency, decrements and restores stock', () => {
    const dir = createTempDir();
    const dbPath = path.join(dir, 'mangorema.db');
    const store = new MarketplaceSqliteStore({ dbFilePath: dbPath });

    const entry = store.getCatalogEntry('evt-1')!;
    expect(entry).toBeDefined();
    expect(store.getAvailableStock(entry)).toBe(20);

    const record: ServerPaymentRecord = {
      orderId: 'ord-1001',
      refNumber: 'MANG-AIRTEL-1001',
      idempotencyKey: 'idem-key-1234',
      userId: 'user-abc',
      itemsSubtotal: 36000,
      deliveryFee: 0,
      depositTotal: 0,
      platformCommission: 3600,
      vendorNetAmount: 32400,
      grandTotalCharged: 36000,
      paymentMethod: 'AIRTEL',
      paymentStatus: 'CONFIRMED',
      fulfillmentStatus: 'CONFIRMED',
      payerLabel: 'AIRTEL 074•••56',
      receiptHash: 'SHA256-TESTHASH',
      timestamp: '01 déc. 2026',
    };

    store.commitCheckoutTransaction({
      scopedIdemKey: 'user-abc:idem-key-1234',
      record,
      items: [{ refId: 'evt-1', kind: 'activity', quantity: 3 }],
      appliedOfferIds: [],
      fulfillments: [
        {
          orderId: 'ord-1001',
          refNumber: 'MANG-AIRTEL-1001',
          vendorUserId: 'mangorema_official',
          vendorName: 'MANGOREMA Officiel',
          buyerDisplayLabel: 'AIRTEL 074•••56',
          items: [
            {
              refId: 'evt-1',
              kind: 'activity',
              title: entry.title,
              quantity: 3,
              fulfillmentMode: 'IN_PERSON',
              lineTotal: 36000,
              depositHeld: 0,
            },
          ],
          grossSubtotal: 36000,
          commissionAmount: 3600,
          netAmount: 32400,
          depositHeld: 0,
          paymentMethod: 'AIRTEL',
          paymentStatus: 'CONFIRMED',
          fulfillmentStatus: 'CONFIRMED',
          timestamp: '01 déc. 2026',
          receiptHash: 'SHA256-TESTHASH',
        },
      ],
    });

    expect(store.getAvailableStock(entry)).toBe(17);
    expect(store.getPaymentByIdempotencyKey('user-abc:idem-key-1234')?.orderId).toBe('ord-1001');
    expect(store.getFulfillmentsForVendor('mangorema_official', true)).toHaveLength(1);

    const statusUpdate = store.updateVendorFulfillmentsStatus({
      orderId: 'ord-1001',
      uid: 'admin-uid',
      includeOfficial: true,
      nextStatus: 'COMPLETED',
    });
    expect(statusUpdate.conflictRefunded).toBe(false);
    expect(statusUpdate.updated[0].fulfillmentStatus).toBe('COMPLETED');
    expect(store.getPaymentByOrderId('ord-1001')?.fulfillmentStatus).toBe('COMPLETED');

    store.restoreStockForItems([{ refId: 'evt-1', kind: 'activity', quantity: 3 }]);
    expect(store.getAvailableStock(entry)).toBe(20);

    store.close();

    // Reopen SQLite file to verify persistence across restarts
    const reopened = new MarketplaceSqliteStore({ dbFilePath: dbPath });
    expect(reopened.getPaymentByOrderId('ord-1001')?.fulfillmentStatus).toBe('COMPLETED');
    reopened.close();
  });

  it('migrates legacy marketplace-store.json automatically into SQLite once', () => {
    const dir = createTempDir();
    const jsonPath = path.join(dir, 'marketplace-store.json');
    const dbPath = path.join(dir, 'mangorema.db');

    fs.writeFileSync(
      jsonPath,
      JSON.stringify({
        vendorCatalog: [
          {
            id: 'vendor-item-9',
            kind: 'product',
            unitPrice: 25000,
            title: 'Hamac Forêt Libreville',
            maxQty: 8,
            ownerUserId: 'vendor-9',
            ownerName: 'EcoBoutique LBV',
          },
        ],
        stockRemaining: { 'vendor-item-9': 5 },
        idempotency: [],
        ledger: [],
        vendorFulfillments: [],
        storeOffers: [
          {
            id: 'offer-migrated-1',
            storeOwnerId: 'vendor-9',
            recipientUserId: 'buyer-1',
            listingId: 'vendor-item-9',
            originalPrice: 25000,
            offerPrice: 20000,
            discountPercent: 20,
            status: 'ACTIVE',
            expiresAtMs: Date.now() + 86_400_000,
          },
        ],
      }),
      'utf8',
    );

    const store = new MarketplaceSqliteStore({
      dbFilePath: dbPath,
      legacyJsonPath: jsonPath,
    });

    const migratedEntry = store.getCatalogEntry('vendor-item-9');
    expect(migratedEntry).toBeDefined();
    expect(migratedEntry?.unitPrice).toBe(25000);
    expect(store.getAvailableStock(migratedEntry!)).toBe(5);
    expect(store.getOffer('offer-migrated-1')?.offerPrice).toBe(20000);

    store.close();
  });
});
