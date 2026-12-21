/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import type { VendorOrderFulfillment } from '../src/types.ts';
import {
  SEEDED_CATALOG_IDS,
  SEEDED_ENTRIES,
  type CheckoutItemPayload,
  type ServerCatalogEntry,
  type ServerPaymentRecord,
  type ServerStoreOffer,
} from './paymentAdapters.ts';

interface LegacyPersistedJson {
  vendorCatalog?: ServerCatalogEntry[];
  stockRemaining?: Record<string, number>;
  idempotency?: Array<[string, ServerPaymentRecord]>;
  ledger?: Array<[string, ServerPaymentRecord]>;
  vendorFulfillments?: VendorOrderFulfillment[];
  storeOffers?: ServerStoreOffer[];
}

export class MarketplaceSqliteStore {
  private readonly db: DatabaseSync;
  private readonly catalog = new Map<string, ServerCatalogEntry>(
    SEEDED_ENTRIES.map((e) => [e.id, e]),
  );

  constructor(options: { dbFilePath: string; legacyJsonPath?: string }) {
    this.db = MarketplaceSqliteStore.openResilientDatabase(options.dbFilePath);
    this.initSchema();
    this.migrateLegacyJsonIfNeeded(options.legacyJsonPath);
    this.loadVendorCatalogIntoMemory();
  }

  private static openResilientDatabase(requestedPath: string): DatabaseSync {
    const candidates =
      requestedPath === ':memory:'
        ? [':memory:']
        : [
            requestedPath,
            path.join(os.tmpdir(), 'mangorema', path.basename(requestedPath) || 'mangorema.db'),
            ':memory:',
          ];

    let lastError: unknown;
    for (const candidate of candidates) {
      let db: DatabaseSync | null = null;
      try {
        const isMemory = candidate === ':memory:';
        if (!isMemory) {
          fs.mkdirSync(path.dirname(candidate), { recursive: true });
        }
        db = new DatabaseSync(candidate);
        if (!isMemory) {
          try {
            db.exec('PRAGMA journal_mode = WAL;');
            db.exec('PRAGMA synchronous = NORMAL;');
          } catch {
            db.exec('PRAGMA journal_mode = DELETE;');
          }
        }
        db.exec('PRAGMA busy_timeout = 5000;');
        db.exec('SELECT 1;');
        if (candidate !== requestedPath) {
          console.warn(
            `[MarketplaceSqliteStore] Fallback SQLite database active at: ${candidate}`,
          );
        }
        return db;
      } catch (err) {
        lastError = err;
        try {
          db?.close();
        } catch {
          // Ignore close error on failed candidate
        }
        console.warn(
          `[MarketplaceSqliteStore] Unable to open SQLite database at ${candidate}:`,
          err instanceof Error ? err.message : String(err),
        );
      }
    }
    throw lastError instanceof Error
      ? lastError
      : new Error('Unable to initialize SQLite database');
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS catalog_entries (
        id TEXT PRIMARY KEY,
        payload TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS stock_remaining (
        item_id TEXT PRIMARY KEY,
        remaining INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS payment_records (
        order_id TEXT PRIMARY KEY,
        scoped_idem_key TEXT UNIQUE NOT NULL,
        user_id TEXT NOT NULL,
        payment_status TEXT NOT NULL,
        fulfillment_status TEXT NOT NULL,
        payload TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_payment_records_user
        ON payment_records (user_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS vendor_fulfillments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id TEXT NOT NULL,
        vendor_user_id TEXT NOT NULL,
        payload TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_vendor_fulfillments_order
        ON vendor_fulfillments (order_id);

      CREATE INDEX IF NOT EXISTS idx_vendor_fulfillments_vendor
        ON vendor_fulfillments (vendor_user_id, id DESC);

      CREATE TABLE IF NOT EXISTS store_offers (
        id TEXT PRIMARY KEY,
        store_owner_id TEXT NOT NULL,
        recipient_user_id TEXT NOT NULL,
        listing_id TEXT NOT NULL,
        status TEXT NOT NULL,
        payload TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS meta_kv (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `);
  }

  private migrateLegacyJsonIfNeeded(legacyJsonPath?: string): void {
    if (!legacyJsonPath || !fs.existsSync(legacyJsonPath)) return;

    const alreadyMigrated = this.db
      .prepare('SELECT value FROM meta_kv WHERE key = ?')
      .get('migrated_from_json_v1') as { value?: string } | undefined;
    if (alreadyMigrated?.value === 'true') return;

    try {
      const raw = fs.readFileSync(legacyJsonPath, 'utf8');
      const parsed = JSON.parse(raw) as LegacyPersistedJson;
      const now = Date.now();

      this.db.exec('BEGIN IMMEDIATE;');
      try {
        if (Array.isArray(parsed.vendorCatalog)) {
          const stmt = this.db.prepare(
            'INSERT OR IGNORE INTO catalog_entries (id, payload, updated_at) VALUES (?, ?, ?)',
          );
          for (const entry of parsed.vendorCatalog) {
            if (entry && typeof entry.id === 'string' && !SEEDED_CATALOG_IDS.has(entry.id)) {
              stmt.run(entry.id, JSON.stringify(entry), now);
            }
          }
        }

        if (parsed.stockRemaining && typeof parsed.stockRemaining === 'object') {
          const stmt = this.db.prepare(
            'INSERT OR IGNORE INTO stock_remaining (item_id, remaining, updated_at) VALUES (?, ?, ?)',
          );
          for (const [itemId, qty] of Object.entries(parsed.stockRemaining)) {
            if (typeof qty === 'number' && Number.isFinite(qty) && qty >= 0) {
              stmt.run(itemId, Math.floor(qty), now);
            }
          }
        }

        const mergedRecords = new Map<string, { scopedKey: string; record: ServerPaymentRecord }>();
        if (Array.isArray(parsed.idempotency)) {
          for (const [scopedKey, rec] of parsed.idempotency) {
            if (typeof scopedKey === 'string' && rec && typeof rec.orderId === 'string') {
              mergedRecords.set(rec.orderId, { scopedKey, record: rec });
            }
          }
        }
        if (Array.isArray(parsed.ledger)) {
          for (const [orderId, rec] of parsed.ledger) {
            if (typeof orderId === 'string' && rec && typeof rec.orderId === 'string') {
              const existing = mergedRecords.get(orderId);
              mergedRecords.set(orderId, {
                scopedKey: existing?.scopedKey || `${rec.userId}:${rec.idempotencyKey || orderId}`,
                record: rec,
              });
            }
          }
        }

        if (mergedRecords.size > 0) {
          const stmt = this.db.prepare(`
            INSERT OR IGNORE INTO payment_records
              (order_id, scoped_idem_key, user_id, payment_status, fulfillment_status, payload, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
          `);
          for (const { scopedKey, record } of mergedRecords.values()) {
            stmt.run(
              record.orderId,
              scopedKey,
              record.userId || 'guest',
              record.paymentStatus,
              record.fulfillmentStatus,
              JSON.stringify(record),
              now,
            );
          }
        }

        if (Array.isArray(parsed.vendorFulfillments)) {
          const existingCountRow = this.db
            .prepare('SELECT COUNT(*) AS cnt FROM vendor_fulfillments')
            .get() as { cnt: number };
          if (existingCountRow.cnt === 0) {
            const stmt = this.db.prepare(
              'INSERT INTO vendor_fulfillments (order_id, vendor_user_id, payload, created_at) VALUES (?, ?, ?, ?)',
            );
            // Preserve reverse chronological order when inserted
            for (const vf of [...parsed.vendorFulfillments].reverse()) {
              if (vf && typeof vf.orderId === 'string' && typeof vf.vendorUserId === 'string') {
                stmt.run(vf.orderId, vf.vendorUserId, JSON.stringify(vf), now);
              }
            }
          }
        }

        if (Array.isArray(parsed.storeOffers)) {
          const stmt = this.db.prepare(`
            INSERT OR IGNORE INTO store_offers
              (id, store_owner_id, recipient_user_id, listing_id, status, payload, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
          `);
          for (const offer of parsed.storeOffers) {
            if (offer && typeof offer.id === 'string' && typeof offer.listingId === 'string') {
              stmt.run(
                offer.id,
                offer.storeOwnerId || '',
                offer.recipientUserId || '',
                offer.listingId,
                offer.status || 'ACTIVE',
                JSON.stringify(offer),
                now,
              );
            }
          }
        }

        this.db
          .prepare('INSERT OR REPLACE INTO meta_kv (key, value) VALUES (?, ?)')
          .run('migrated_from_json_v1', 'true');

        this.db.exec('COMMIT;');
      } catch (innerErr) {
        this.db.exec('ROLLBACK;');
        throw innerErr;
      }
    } catch (err) {
      console.warn('[sqlite-store] Migration depuis JSON ignorée:', err);
    }
  }

  private loadVendorCatalogIntoMemory(): void {
    const rows = this.db.prepare('SELECT id, payload FROM catalog_entries').all() as Array<{
      id: string;
      payload: string;
    }>;
    for (const row of rows) {
      if (SEEDED_CATALOG_IDS.has(row.id)) continue;
      try {
        const entry = JSON.parse(row.payload) as ServerCatalogEntry;
        if (entry && entry.id === row.id) {
          this.catalog.set(entry.id, entry);
        }
      } catch {
        // Ignore malformed legacy row
      }
    }
  }

  public getCatalogEntry = (id: string): ServerCatalogEntry | undefined => {
    return this.catalog.get(id);
  };

  public listCatalogEntries(): ServerCatalogEntry[] {
    return Array.from(this.catalog.values());
  }

  public upsertVendorCatalogEntry(entry: ServerCatalogEntry, initialStock: number): void {
    const now = Date.now();
    this.catalog.set(entry.id, entry);
    this.db.exec('BEGIN IMMEDIATE;');
    try {
      this.db
        .prepare(
          'INSERT OR REPLACE INTO catalog_entries (id, payload, updated_at) VALUES (?, ?, ?)',
        )
        .run(entry.id, JSON.stringify(entry), now);
      this.db
        .prepare(
          'INSERT OR REPLACE INTO stock_remaining (item_id, remaining, updated_at) VALUES (?, ?, ?)',
        )
        .run(entry.id, Math.max(0, Math.floor(initialStock)), now);
      this.db.exec('COMMIT;');
    } catch (err) {
      this.db.exec('ROLLBACK;');
      throw err;
    }
  }

  public getAvailableStock = (entry: ServerCatalogEntry): number => {
    const row = this.db
      .prepare('SELECT remaining FROM stock_remaining WHERE item_id = ?')
      .get(entry.id) as { remaining?: number } | undefined;
    if (row && typeof row.remaining === 'number' && Number.isFinite(row.remaining)) {
      return Math.max(0, Math.floor(row.remaining));
    }
    return entry.maxQty;
  };

  public getStockSnapshot(): Record<string, number> {
    const rows = this.db
      .prepare('SELECT item_id, remaining FROM stock_remaining')
      .all() as Array<{ item_id: string; remaining: number }>;
    const rowMap = new Map<string, number>(rows.map((r) => [r.item_id, r.remaining]));
    const stock: Record<string, number> = {};
    for (const entry of this.catalog.values()) {
      const override = rowMap.get(entry.id);
      stock[entry.id] =
        typeof override === 'number' && Number.isFinite(override)
          ? Math.max(0, Math.floor(override))
          : entry.maxQty;
    }
    return stock;
  }

  public decrementStockForItems(items: CheckoutItemPayload[]): void {
    const now = Date.now();
    const stmt = this.db.prepare(
      'INSERT OR REPLACE INTO stock_remaining (item_id, remaining, updated_at) VALUES (?, ?, ?)',
    );
    for (const item of items) {
      const entry = this.catalog.get(item.refId);
      if (!entry) continue;
      const cur = this.getAvailableStock(entry);
      const qty = Math.max(1, Math.floor(Number(item.quantity)));
      stmt.run(entry.id, Math.max(0, cur - qty), now);
    }
  }

  public restoreStockForItems(items: CheckoutItemPayload[]): void {
    const now = Date.now();
    const stmt = this.db.prepare(
      'INSERT OR REPLACE INTO stock_remaining (item_id, remaining, updated_at) VALUES (?, ?, ?)',
    );
    for (const item of items) {
      const entry = this.catalog.get(item.refId);
      if (!entry) continue;
      const cur = this.getAvailableStock(entry);
      const qty = Math.max(1, Math.floor(Number(item.quantity)));
      stmt.run(entry.id, Math.min(entry.maxQty, cur + qty), now);
    }
  }

  public getPaymentByIdempotencyKey(scopedIdemKey: string): ServerPaymentRecord | undefined {
    const row = this.db
      .prepare('SELECT payload FROM payment_records WHERE scoped_idem_key = ?')
      .get(scopedIdemKey) as { payload?: string } | undefined;
    if (!row?.payload) return undefined;
    return JSON.parse(row.payload) as ServerPaymentRecord;
  }

  public getPaymentByOrderId(orderId: string): ServerPaymentRecord | undefined {
    const row = this.db
      .prepare('SELECT payload FROM payment_records WHERE order_id = ?')
      .get(orderId) as { payload?: string } | undefined;
    if (!row?.payload) return undefined;
    return JSON.parse(row.payload) as ServerPaymentRecord;
  }

  public savePaymentRecord(scopedIdemKey: string, record: ServerPaymentRecord): void {
    this.db
      .prepare(
        `INSERT OR REPLACE INTO payment_records
          (order_id, scoped_idem_key, user_id, payment_status, fulfillment_status, payload, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        record.orderId,
        scopedIdemKey,
        record.userId,
        record.paymentStatus,
        record.fulfillmentStatus,
        JSON.stringify(record),
        Date.now(),
      );
  }

  public commitCheckoutTransaction(params: {
    scopedIdemKey: string;
    record: ServerPaymentRecord;
    items: CheckoutItemPayload[];
    appliedOfferIds: string[];
    fulfillments: VendorOrderFulfillment[];
  }): void {
    const now = Date.now();
    this.db.exec('BEGIN IMMEDIATE;');
    try {
      this.decrementStockForItems(params.items);

      for (const offerId of params.appliedOfferIds) {
        const offer = this.getOffer(offerId);
        if (offer) {
          offer.status = 'ACCEPTED';
          this.saveOffer(offer);
        }
      }

      this.savePaymentRecord(params.scopedIdemKey, params.record);

      const vfStmt = this.db.prepare(
        'INSERT INTO vendor_fulfillments (order_id, vendor_user_id, payload, created_at) VALUES (?, ?, ?, ?)',
      );
      for (const vf of params.fulfillments) {
        vfStmt.run(vf.orderId, vf.vendorUserId, JSON.stringify(vf), now);
      }

      this.db.exec('COMMIT;');
    } catch (err) {
      this.db.exec('ROLLBACK;');
      throw err;
    }
  }

  public updateOrderStatusAndFulfillments(record: ServerPaymentRecord): void {
    this.db.exec('BEGIN IMMEDIATE;');
    try {
      this.db
        .prepare(
          'UPDATE payment_records SET payment_status = ?, fulfillment_status = ?, payload = ? WHERE order_id = ?',
        )
        .run(
          record.paymentStatus,
          record.fulfillmentStatus,
          JSON.stringify(record),
          record.orderId,
        );

      const vfRows = this.db
        .prepare('SELECT id, payload FROM vendor_fulfillments WHERE order_id = ?')
        .all(record.orderId) as Array<{ id: number; payload: string }>;

      const updateVf = this.db.prepare(
        'UPDATE vendor_fulfillments SET payload = ? WHERE id = ?',
      );
      for (const row of vfRows) {
        const vf = JSON.parse(row.payload) as VendorOrderFulfillment;
        vf.paymentStatus = record.paymentStatus;
        vf.fulfillmentStatus = record.fulfillmentStatus;
        if (record.refundReason !== undefined) vf.refundReason = record.refundReason;
        if (record.refundedAtLabel !== undefined) vf.refundedAtLabel = record.refundedAtLabel;
        updateVf.run(JSON.stringify(vf), row.id);
      }
      this.db.exec('COMMIT;');
    } catch (err) {
      this.db.exec('ROLLBACK;');
      throw err;
    }
  }

  public getFulfillmentsForVendor(
    uid: string,
    includeOfficial: boolean,
  ): VendorOrderFulfillment[] {
    const rows = includeOfficial
      ? (this.db
          .prepare(
            "SELECT payload FROM vendor_fulfillments WHERE vendor_user_id = ? OR vendor_user_id = 'mangorema_official' ORDER BY id DESC LIMIT 2000",
          )
          .all(uid) as Array<{ payload: string }>)
      : (this.db
          .prepare(
            'SELECT payload FROM vendor_fulfillments WHERE vendor_user_id = ? ORDER BY id DESC LIMIT 2000',
          )
          .all(uid) as Array<{ payload: string }>);

    return rows.map((r) => JSON.parse(r.payload) as VendorOrderFulfillment);
  }

  public getFulfillmentsForOrder(orderId: string): VendorOrderFulfillment[] {
    const rows = this.db
      .prepare('SELECT payload FROM vendor_fulfillments WHERE order_id = ? ORDER BY id DESC')
      .all(orderId) as Array<{ payload: string }>;
    return rows.map((r) => JSON.parse(r.payload) as VendorOrderFulfillment);
  }

  public updateVendorFulfillmentsStatus(params: {
    orderId: string;
    uid: string;
    includeOfficial: boolean;
    nextStatus: VendorOrderFulfillment['fulfillmentStatus'];
  }): { conflictRefunded: boolean; updated: VendorOrderFulfillment[] } {
    const rows = params.includeOfficial
      ? (this.db
          .prepare(
            "SELECT id, payload FROM vendor_fulfillments WHERE order_id = ? AND (vendor_user_id = ? OR vendor_user_id = 'mangorema_official')",
          )
          .all(params.orderId, params.uid) as Array<{ id: number; payload: string }>)
      : (this.db
          .prepare(
            'SELECT id, payload FROM vendor_fulfillments WHERE order_id = ? AND vendor_user_id = ?',
          )
          .all(params.orderId, params.uid) as Array<{ id: number; payload: string }>);

    if (rows.length === 0) {
      return { conflictRefunded: false, updated: [] };
    }

    const parsed = rows.map((r) => ({
      rowId: r.id,
      vf: JSON.parse(r.payload) as VendorOrderFulfillment,
    }));

    if (parsed.some((p) => p.vf.paymentStatus === 'REFUNDED')) {
      return { conflictRefunded: true, updated: [] };
    }

    this.db.exec('BEGIN IMMEDIATE;');
    try {
      const updateStmt = this.db.prepare(
        'UPDATE vendor_fulfillments SET payload = ? WHERE id = ?',
      );
      const updated: VendorOrderFulfillment[] = [];
      for (const item of parsed) {
        item.vf.fulfillmentStatus = params.nextStatus;
        updateStmt.run(JSON.stringify(item.vf), item.rowId);
        updated.push(item.vf);
      }

      const parent = this.getPaymentByOrderId(params.orderId);
      if (parent && parent.paymentStatus !== 'REFUNDED') {
        parent.fulfillmentStatus = params.nextStatus;
        this.db
          .prepare('UPDATE payment_records SET fulfillment_status = ?, payload = ? WHERE order_id = ?')
          .run(params.nextStatus, JSON.stringify(parent), params.orderId);
      }
      this.db.exec('COMMIT;');
      return { conflictRefunded: false, updated };
    } catch (err) {
      this.db.exec('ROLLBACK;');
      throw err;
    }
  }

  public getOffer = (offerId: string): ServerStoreOffer | undefined => {
    const row = this.db
      .prepare('SELECT payload FROM store_offers WHERE id = ?')
      .get(offerId) as { payload?: string } | undefined;
    if (!row?.payload) return undefined;
    return JSON.parse(row.payload) as ServerStoreOffer;
  };

  public saveOffer(offer: ServerStoreOffer): void {
    this.db
      .prepare(
        `INSERT OR REPLACE INTO store_offers
          (id, store_owner_id, recipient_user_id, listing_id, status, payload, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        offer.id,
        offer.storeOwnerId,
        offer.recipientUserId,
        offer.listingId,
        offer.status,
        JSON.stringify(offer),
        Date.now(),
      );
  }

  public close(): void {
    this.db.close();
  }
}
