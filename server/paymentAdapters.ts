/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from 'crypto';
import type {
  FulfillmentStatus,
  MarketplaceVendorSplit,
} from '../src/types.ts';
import { isSafeExternalHttpsWebhook, sanitizePlainText, VALID_ID_RE } from './auth.ts';

export interface ServerCatalogEntry {
  id: string;
  kind: 'activity' | 'rental' | 'product' | 'shuttle';
  unitPrice: number;
  depositUnitAmount?: number;
  title: string;
  maxQty: number;
  ownerUserId?: string;
  ownerName?: string;
  storeId?: string;
  storeName?: string;
  deliveryAvailable?: boolean;
  storeDeliveryFee?: number;
}

export interface ServerPaymentRecord {
  orderId: string;
  refNumber: string;
  idempotencyKey: string;
  userId: string;
  itemsSubtotal: number;
  deliveryFee: number;
  depositTotal: number;
  platformCommission: number;
  vendorNetAmount: number;
  grandTotalCharged: number;
  paymentMethod: 'AIRTEL' | 'MOOV' | 'GHETTOPAY' | 'CARD';
  paymentStatus: 'CONFIRMED' | 'PENDING' | 'FAILED' | 'REFUNDED';
  fulfillmentStatus: FulfillmentStatus;
  payerLabel: string;
  deliveryZoneId?: string;
  deliveryZoneLabel?: string;
  deliveryAddress?: string;
  ussdPushRef?: string;
  ussdDialCode?: string;
  vendorSplits?: MarketplaceVendorSplit[];
  receiptHash: string;
  timestamp: string;
  refundReason?: string;
  refundedAtLabel?: string;
  gatewayMode?: 'LIVE_GATEWAY' | 'SANDBOX_ADAPTER';
  externalTransactionId?: string;
}

export interface ServerStoreOffer {
  id: string;
  storeOwnerId: string;
  recipientUserId: string;
  listingId: string;
  originalPrice: number;
  offerPrice: number;
  discountPercent: number;
  status: 'ACTIVE' | 'ACCEPTED' | 'DECLINED' | 'CANCELLED';
  expiresAtMs: number;
}

export interface CheckoutItemPayload {
  refId: string;
  kind: 'activity' | 'rental' | 'product' | 'shuttle';
  quantity: number;
  rentalDays?: number;
  fulfillmentMode?: 'IN_PERSON' | 'PICKUP' | 'DELIVERY';
  meta?: {
    shuttleIncluded?: boolean;
    tentIncluded?: boolean;
    guideIncluded?: boolean;
    mealPackIncluded?: boolean;
    offerId?: string;
  };
}

export interface ComputedLineSplit {
  entry: ServerCatalogEntry;
  item: CheckoutItemPayload;
  qty: number;
  lineSubtotal: number;
  lineDeposit: number;
}

export const SEEDED_ENTRIES: ServerCatalogEntry[] = [
  // Activities
  { id: 'evt-1', kind: 'activity', unitPrice: 12000, title: 'Bivouac & Canopée Mondah', maxQty: 20, ownerUserId: 'mangorema_official', ownerName: 'MANGOREMA Officiel' },
  { id: 'evt-2', kind: 'activity', unitPrice: 35000, title: 'Expédition Chutes de Djidji', maxQty: 20, ownerUserId: 'mangorema_official', ownerName: 'MANGOREMA Officiel' },
  { id: 'evt-3', kind: 'activity', unitPrice: 22000, title: 'Safari Côtier & Bivouac Nyonié', maxQty: 20, ownerUserId: 'mangorema_official', ownerName: 'MANGOREMA Officiel' },
  { id: 'evt-4', kind: 'activity', unitPrice: 0, title: 'Restauration Mangrove & Lagune Wonga', maxQty: 30, ownerUserId: 'mangorema_official', ownerName: 'MANGOREMA Officiel' },
  { id: 'evt-5', kind: 'activity', unitPrice: 18000, title: 'Trek des Crêtes & Kinguélé', maxQty: 20, ownerUserId: 'mangorema_official', ownerName: 'MANGOREMA Officiel' },
  // Shuttles
  { id: 'shut-1', kind: 'shuttle', unitPrice: 5000, title: 'Navette Minibus 15 Places Mondah', maxQty: 15, ownerUserId: 'mangorema_official', ownerName: 'MANGOREMA Transports' },
  { id: 'shut-2', kind: 'shuttle', unitPrice: 10000, title: '4x4 Tout-Terrain Cap Estérias', maxQty: 6, ownerUserId: 'mangorema_official', ownerName: 'MANGOREMA Transports' },
  { id: 'shut-3', kind: 'shuttle', unitPrice: 18000, title: 'Pirogue Rapide Pongara', maxQty: 14, ownerUserId: 'mangorema_official', ownerName: 'MANGOREMA Transports' },
  { id: 'shut-4', kind: 'shuttle', unitPrice: 7500, title: 'Navette Express Owendo', maxQty: 14, ownerUserId: 'mangorema_official', ownerName: 'MANGOREMA Transports' },
  // Rentals (per day + deposit)
  { id: 'rent-1', kind: 'rental', unitPrice: 6500, depositUnitAmount: 30000, title: 'Tente Dôme Bivouac Équatorial 3P', maxQty: 10, ownerUserId: 'mangorema_official', ownerName: 'MANGOREMA Location' },
  { id: 'rent-2', kind: 'rental', unitPrice: 4500, depositUnitAmount: 20000, title: 'Sac à Dos Trekking Forêt Profonde 65L+10L', maxQty: 10, ownerUserId: 'mangorema_official', ownerName: 'MANGOREMA Location' },
  { id: 'rent-3', kind: 'rental', unitPrice: 14000, depositUnitAmount: 75000, title: 'VTT Tout-Terrain Randonnée Forestière 29"', maxQty: 10, ownerUserId: 'mangorema_official', ownerName: 'MANGOREMA Location' },
  { id: 'rent-4', kind: 'rental', unitPrice: 10000, depositUnitAmount: 80000, title: 'Balise de Détresse Satellite SOS & GPS', maxQty: 10, ownerUserId: 'mangorema_official', ownerName: 'MANGOREMA Location' },
  { id: 'rent-5', kind: 'rental', unitPrice: 4000, depositUnitAmount: 18000, title: 'Kit Couchage Tropical (Sac + Matelas)', maxQty: 10, ownerUserId: 'mangorema_official', ownerName: 'EquipOutdoor Gabon' },
  { id: 'rent-6', kind: 'rental', unitPrice: 9500, depositUnitAmount: 60000, title: 'Kit Photo & Caméra Action 4K Étanche', maxQty: 10, ownerUserId: 'mangorema_official', ownerName: 'Gabon Lens Outdoor' },
  // Store Products
  { id: 'prod-1', kind: 'product', unitPrice: 58000, title: 'Chaussures Trekking Latérite & Forêt', maxQty: 20, ownerUserId: 'mangorema_official', ownerName: 'Boutique MANGOREMA' },
  { id: 'prod-2', kind: 'product', unitPrice: 29500, title: 'Lampe Frontale Étanche 800 Lumens', maxQty: 20, ownerUserId: 'mangorema_official', ownerName: 'Boutique MANGOREMA' },
  { id: 'prod-3', kind: 'product', unitPrice: 42000, title: 'Veste Imperméable Respirante 15 000mm', maxQty: 20, ownerUserId: 'mangorema_official', ownerName: 'Boutique MANGOREMA' },
  { id: 'prod-4', kind: 'product', unitPrice: 34000, title: 'Réchaud Bivouac Pliable + Popote Titane', maxQty: 20, ownerUserId: 'mangorema_official', ownerName: 'Boutique MANGOREMA' },
  { id: 'prod-5', kind: 'product', unitPrice: 89000, title: 'Jumelles Observation Faune 10x42 HD', maxQty: 20, ownerUserId: 'mangorema_official', ownerName: 'Boutique MANGOREMA' },
  { id: 'prod-6', kind: 'product', unitPrice: 26500, title: 'Powerbank Solaire 20 000 mAh IP67', maxQty: 20, ownerUserId: 'mangorema_official', ownerName: 'Boutique MANGOREMA' },
  { id: 'prod-7', kind: 'product', unitPrice: 12500, title: 'Gourde Isotherme Gravée MANGOREMA 1L', maxQty: 30, ownerUserId: 'mangorema_official', ownerName: 'MANGOREMA Officiel' },
  { id: 'prod-8', kind: 'product', unitPrice: 15000, title: 'T-Shirt Technique Éco-Fibre MANGOREMA', maxQty: 30, ownerUserId: 'mangorema_official', ownerName: 'MANGOREMA Officiel' },
  { id: 'prod-9', kind: 'product', unitPrice: 38500, title: 'Bâtons de Randonnée Carbone Télescopiques', maxQty: 20, ownerUserId: 'mangorema_official', ownerName: 'Boutique MANGOREMA' },
];

export const SEEDED_CATALOG_IDS = new Set(SEEDED_ENTRIES.map((e) => e.id));

export function calculateAuthoritativeTotals(params: {
  items: CheckoutItemPayload[];
  getCatalogEntry: (id: string) => ServerCatalogEntry | undefined;
  getAvailableStock: (entry: ServerCatalogEntry) => number;
  getOffer: (offerId: string) => ServerStoreOffer | undefined;
  enforceStock?: boolean;
  buyerUid?: string;
  nowMs?: number;
}):
  | {
      ok: true;
      itemsSubtotal: number;
      depositTotal: number;
      requiresDelivery: boolean;
      storeDeliveryFees: number[];
      lines: ComputedLineSplit[];
      vendorSplits: MarketplaceVendorSplit[];
      appliedOfferIds: string[];
    }
  | {
      ok: false;
      error: string;
    } {
  const {
    items,
    getCatalogEntry,
    getAvailableStock,
    getOffer,
    enforceStock = true,
    buyerUid,
    nowMs = Date.now(),
  } = params;

  let itemsSubtotal = 0;
  let depositTotal = 0;
  let requiresDelivery = false;
  const storeDeliveryFees: number[] = [];
  const lines: ComputedLineSplit[] = [];
  const appliedOfferIds: string[] = [];

  for (const item of items) {
    if (!item || typeof item.refId !== 'string') {
      return { ok: false, error: 'Article invalide dans le panier.' };
    }
    const catalogEntry = getCatalogEntry(item.refId);
    if (!catalogEntry) {
      return {
        ok: false,
        error: `Article introuvable dans le catalogue vérifié (${sanitizePlainText(item.refId, 64)}). Veuillez actualiser votre panier.`,
      };
    }

    const qty = Math.floor(Number(item.quantity));
    const remaining = getAvailableStock(catalogEntry);
    if (!Number.isFinite(qty) || qty < 1 || qty > catalogEntry.maxQty) {
      return {
        ok: false,
        error: `Quantité demandée invalide pour "${catalogEntry.title}".`,
      };
    }
    if (enforceStock && qty > remaining) {
      return {
        ok: false,
        error:
          remaining === 0
            ? `Stock épuisé pour "${catalogEntry.title}".`
            : `Plus que ${remaining} unité(s) disponible(s) pour "${catalogEntry.title}".`,
      };
    }

    if (item.fulfillmentMode === 'DELIVERY') {
      requiresDelivery = true;
      if (
        typeof catalogEntry.storeDeliveryFee === 'number' &&
        Number.isFinite(catalogEntry.storeDeliveryFee)
      ) {
        storeDeliveryFees.push(catalogEntry.storeDeliveryFee);
      }
    }

    let effectiveUnitPrice = catalogEntry.unitPrice;
    const requestedOfferId =
      typeof item.meta?.offerId === 'string' && VALID_ID_RE.test(item.meta.offerId.trim())
        ? item.meta.offerId.trim()
        : '';
    if (requestedOfferId) {
      const offer = getOffer(requestedOfferId);
      if (
        !offer ||
        !buyerUid ||
        buyerUid === 'guest' ||
        offer.recipientUserId !== buyerUid ||
        offer.listingId !== catalogEntry.id ||
        offer.status !== 'ACTIVE' ||
        offer.expiresAtMs <= nowMs
      ) {
        return {
          ok: false,
          error: `L’offre personnalisée sur "${catalogEntry.title}" n’est plus active ou ne vous est pas attribuée.`,
        };
      }
      effectiveUnitPrice = offer.offerPrice;
      appliedOfferIds.push(offer.id);
    }

    let lineSubtotal = 0;
    let lineDeposit = 0;

    if (catalogEntry.kind === 'rental') {
      const days = Math.min(30, Math.max(1, Math.floor(Number(item.rentalDays || 1))));
      lineSubtotal = effectiveUnitPrice * days * qty;
      lineDeposit = (catalogEntry.depositUnitAmount || 0) * qty;
    } else if (catalogEntry.kind === 'activity') {
      let addons = 0;
      if (item.meta?.shuttleIncluded) addons += 5000;
      if (item.meta?.tentIncluded) addons += 3000;
      if (item.meta?.guideIncluded) addons += 2500;
      if (item.meta?.mealPackIncluded) addons += 4000;
      lineSubtotal = (effectiveUnitPrice + addons) * qty;
    } else {
      lineSubtotal = effectiveUnitPrice * qty;
    }

    itemsSubtotal += lineSubtotal;
    depositTotal += lineDeposit;
    lines.push({ entry: catalogEntry, item, qty, lineSubtotal, lineDeposit });
  }

  // Group revenue splits cleanly per vendor/owner
  const splitMap = new Map<string, MarketplaceVendorSplit>();
  for (const line of lines) {
    const vId = line.entry.ownerUserId || 'mangorema_official';
    const vName = line.entry.storeName || line.entry.ownerName || 'MANGOREMA Partenaire';
    const existing = splitMap.get(vId);
    const commission = Math.round(line.lineSubtotal * 0.1);
    const net = Math.max(0, line.lineSubtotal - commission);
    if (existing) {
      existing.grossSubtotal += line.lineSubtotal;
      existing.commissionAmount += commission;
      existing.netAmount += net;
      existing.depositHeld += line.lineDeposit;
      if (!existing.itemTitles.includes(line.entry.title)) {
        existing.itemTitles.push(line.entry.title);
      }
    } else {
      splitMap.set(vId, {
        vendorUserId: vId,
        vendorName: vName,
        grossSubtotal: line.lineSubtotal,
        commissionAmount: commission,
        netAmount: net,
        depositHeld: line.lineDeposit,
        itemTitles: [line.entry.title],
      });
    }
  }

  return {
    ok: true,
    itemsSubtotal,
    depositTotal,
    requiresDelivery,
    storeDeliveryFees,
    lines,
    vendorSplits: Array.from(splitMap.values()),
    appliedOfferIds,
  };
}

export type GatewayAdapterResult =
  | {
      ok: true;
      payerLabel: string;
      outcome: 'CONFIRMED' | 'PENDING';
      ussdPushRef?: string;
      ussdDialCode?: string;
      gatewayMode: 'LIVE_GATEWAY' | 'SANDBOX_ADAPTER';
      externalTransactionId?: string;
    }
  | { ok: false; statusCode: number; error: string };

export function initiatePaymentGatewayAdapter(params: {
  method: 'AIRTEL' | 'MOOV' | 'GHETTOPAY' | 'CARD';
  payerPhone?: string;
  ussdPin?: string;
  paymentFlow?: string;
  simulateMode?: string;
  cardNumber?: string;
  cardExpiry?: string;
  cardCvv?: string;
}): GatewayAdapterResult {
  const { method } = params;

  if (method === 'AIRTEL' || method === 'MOOV' || method === 'GHETTOPAY') {
    const cleanWalletId = (params.payerPhone || '').trim().replace(/\s+/g, '');
    const cleanPin = (params.ussdPin || '').trim();
    const isUssdPush = params.paymentFlow === 'USSD_PUSH' || cleanPin.length === 0;

    if (method === 'GHETTOPAY') {
      if (cleanWalletId.length < 4 || cleanWalletId.length > 32) {
        return {
          ok: false,
          statusCode: 400,
          error:
            'Numéro mobile ou identifiant GhettoPay invalide (ex: +241 74 12 34 56 ou @nom).',
        };
      }
    } else if (cleanWalletId.length < 8 || cleanWalletId.length > 16) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Numéro Mobile Money gabonais invalide (ex: 074 12 34 56).',
      };
    }

    if (!isUssdPush && !/^\d{4}$/.test(cleanPin)) {
      return {
        ok: false,
        statusCode: 400,
        error: `Code secret ${method} à 4 chiffres invalide.`,
      };
    }

    const masked =
      cleanWalletId.length > 5
        ? `${cleanWalletId.slice(0, 3)}•••${cleanWalletId.slice(-2)}`
        : cleanWalletId;
    const payerLabel = method === 'GHETTOPAY' ? `GhettoPay ${masked}` : `${method} ${masked}`;
    const ussdDialCode =
      method === 'AIRTEL' ? '*150#' : method === 'MOOV' ? '*555#' : 'ghettopay.com';
    const ussdPushRef = `PUSH-${method}-${crypto.randomInt(100000, 999999)}`;

    if (cleanPin === '0000' || params.simulateMode === 'FAILED') {
      return {
        ok: false,
        statusCode: 402,
        error: `Débit ${method} refusé par l’opérateur (solde insuffisant ou annulation push).`,
      };
    }

    if (cleanPin === '1111' || params.simulateMode === 'PENDING_USSD') {
      return {
        ok: true,
        payerLabel,
        outcome: 'PENDING',
        ussdPushRef,
        ussdDialCode,
        gatewayMode: 'SANDBOX_ADAPTER',
      };
    }

    return {
      ok: true,
      payerLabel,
      outcome: 'CONFIRMED',
      ussdPushRef,
      ussdDialCode,
      gatewayMode: 'SANDBOX_ADAPTER',
    };
  }

  // Card gateway branch
  const digits = (params.cardNumber || '').replace(/\D/g, '');
  const expiry = (params.cardExpiry || '').trim();
  const cvv = (params.cardCvv || '').trim();
  if (digits.length < 13 || digits.length > 19) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Numéro de carte bancaire invalide (13 à 19 chiffres requis).',
    };
  }
  if (!/^\d{2}\/\d{2}$/.test(expiry)) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Date d’expiration invalide (format MM/AA requis).',
    };
  }
  if (!/^\d{3,4}$/.test(cvv)) {
    return { ok: false, statusCode: 400, error: 'Code CVV de sécurité invalide.' };
  }
  const last4 = digits.slice(-4);
  if (last4 === '0002') {
    return {
      ok: false,
      statusCode: 402,
      error: 'Paiement par carte refusé par la banque émettrice (carte test 0002).',
    };
  }
  return {
    ok: true,
    payerLabel: `CB •••• ${last4}`,
    outcome: 'CONFIRMED',
    gatewayMode: 'SANDBOX_ADAPTER',
  };
}

/**
 * Bridges Mobile Money / GhettoPay initiation to a configured external HTTPS aggregator API
 * (AIRTEL_MONEY_GATEWAY_URL, MOOV_MONEY_GATEWAY_URL, GHETTOPAY_GATEWAY_URL) with SSRF guard.
 * Falls back transparently to the deterministic sandbox adapter when no gateway URL is configured.
 */
export async function executeExternalPaymentBridge(params: {
  method: 'AIRTEL' | 'MOOV' | 'GHETTOPAY' | 'CARD';
  amountXaf: number;
  currency?: string;
  idempotencyKey: string;
  payerPhone?: string;
  ussdPin?: string;
  paymentFlow?: string;
  simulateMode?: string;
  cardNumber?: string;
  cardExpiry?: string;
  cardCvv?: string;
}): Promise<GatewayAdapterResult> {
  const localValidation = initiatePaymentGatewayAdapter(params);
  if (localValidation.ok === false) {
    return localValidation;
  }

  let gatewayUrl = '';
  let apiKey = '';
  if (params.method === 'AIRTEL') {
    gatewayUrl = (process.env.AIRTEL_MONEY_GATEWAY_URL || '').trim();
    apiKey = (process.env.AIRTEL_MONEY_API_KEY || '').trim();
  } else if (params.method === 'MOOV') {
    gatewayUrl = (process.env.MOOV_MONEY_GATEWAY_URL || '').trim();
    apiKey = (process.env.MOOV_MONEY_API_KEY || '').trim();
  } else if (params.method === 'GHETTOPAY') {
    gatewayUrl = (process.env.GHETTOPAY_GATEWAY_URL || '').trim();
    apiKey = (process.env.GHETTOPAY_API_KEY || '').trim();
  }

  if (!gatewayUrl || !isSafeExternalHttpsWebhook(gatewayUrl)) {
    return localValidation;
  }

  try {
    const resp = await fetch(gatewayUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
        'X-Idempotency-Key': params.idempotencyKey,
      },
      body: JSON.stringify({
        provider: params.method,
        amount: params.amountXaf,
        currency: params.currency || 'XAF',
        payer: (params.payerPhone || '').trim(),
        flow: params.paymentFlow || 'USSD_PUSH',
        reference: localValidation.ussdPushRef,
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!resp.ok) {
      return {
        ok: false,
        statusCode: resp.status === 402 ? 402 : 502,
        error: `Passerelle ${params.method} indisponible ou débit refusé (HTTP ${resp.status}).`,
      };
    }

    const remoteData = (await resp.json().catch(() => ({}))) as {
      status?: unknown;
      transactionId?: unknown;
      pushRef?: unknown;
    };

    const remoteStatus =
      remoteData.status === 'CONFIRMED' || remoteData.status === 'PENDING'
        ? remoteData.status
        : 'PENDING';

    return {
      ok: true,
      payerLabel: localValidation.payerLabel,
      outcome: remoteStatus,
      ussdPushRef:
        typeof remoteData.pushRef === 'string' && remoteData.pushRef.trim()
          ? remoteData.pushRef.trim().slice(0, 64)
          : localValidation.ussdPushRef,
      ussdDialCode: localValidation.ussdDialCode,
      gatewayMode: 'LIVE_GATEWAY',
      externalTransactionId:
        typeof remoteData.transactionId === 'string'
          ? remoteData.transactionId.trim().slice(0, 128)
          : undefined,
    };
  } catch (err) {
    console.warn(`[payment-gateway] Live ${params.method} bridge error:`, err);
    if (process.env.NODE_ENV === 'production') {
      return {
        ok: false,
        statusCode: 504,
        error: `Délai d’attente dépassé avec l’opérateur ${params.method}.`,
      };
    }
    return localValidation;
  }
}
