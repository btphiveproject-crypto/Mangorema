/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import {
  calculateAuthoritativeTotals,
  initiatePaymentGatewayAdapter,
  SEEDED_ENTRIES,
  type ServerCatalogEntry,
  type ServerStoreOffer,
} from '../server/paymentAdapters.ts';
import { isSafeExternalHttpsWebhook, normalizePhoneNumber } from '../server/auth.ts';

describe('MANGOREMA Authoritative Payment Engine', () => {
  const catalog = new Map<string, ServerCatalogEntry>(
    SEEDED_ENTRIES.map((e) => [e.id, e]),
  );

  it('computes authoritative activity + addon totals and 10% platform commission', () => {
    const result = calculateAuthoritativeTotals({
      items: [
        {
          refId: 'evt-1',
          kind: 'activity',
          quantity: 2,
          meta: {
            shuttleIncluded: true, // +5000
            tentIncluded: true, // +3000
            guideIncluded: false,
            mealPackIncluded: true, // +4000
          },
        },
      ],
      getCatalogEntry: (id) => catalog.get(id),
      getAvailableStock: (entry) => entry.maxQty,
      getOffer: () => undefined,
      buyerUid: 'user-1',
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      // evt-1 basePrice = 12000; addons = 12000; unit = 24000; qty = 2 -> 48000
      expect(result.itemsSubtotal).toBe(48000);
      expect(result.depositTotal).toBe(0);
      expect(result.requiresDelivery).toBe(false);
      expect(result.vendorSplits).toHaveLength(1);
      expect(result.vendorSplits[0].commissionAmount).toBe(4800);
      expect(result.vendorSplits[0].netAmount).toBe(43200);
    }
  });

  it('computes multi-day rental pricing with security deposits and delivery detection', () => {
    const result = calculateAuthoritativeTotals({
      items: [
        {
          refId: 'rent-1', // 6500/day, deposit 30000
          kind: 'rental',
          quantity: 2,
          rentalDays: 3,
          fulfillmentMode: 'DELIVERY',
        },
      ],
      getCatalogEntry: (id) => catalog.get(id),
      getAvailableStock: (entry) => entry.maxQty,
      getOffer: () => undefined,
      buyerUid: 'user-1',
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.itemsSubtotal).toBe(6500 * 3 * 2);
      expect(result.depositTotal).toBe(30000 * 2);
      expect(result.requiresDelivery).toBe(true);
    }
  });

  it('applies valid personalized offer for the intended recipient only', () => {
    const offers = new Map<string, ServerStoreOffer>([
      [
        'offer-123',
        {
          id: 'offer-123',
          storeOwnerId: 'vendor-9',
          recipientUserId: 'buyer-42',
          listingId: 'prod-1', // normal unitPrice 58000
          originalPrice: 58000,
          offerPrice: 45000,
          discountPercent: 22,
          status: 'ACTIVE',
          expiresAtMs: Date.now() + 60_000,
        },
      ],
    ]);

    const okResult = calculateAuthoritativeTotals({
      items: [
        {
          refId: 'prod-1',
          kind: 'product',
          quantity: 1,
          meta: { offerId: 'offer-123' },
        },
      ],
      getCatalogEntry: (id) => catalog.get(id),
      getAvailableStock: (entry) => entry.maxQty,
      getOffer: (id) => offers.get(id),
      buyerUid: 'buyer-42',
    });
    expect(okResult.ok).toBe(true);
    if (okResult.ok) {
      expect(okResult.itemsSubtotal).toBe(45000);
      expect(okResult.appliedOfferIds).toEqual(['offer-123']);
    }

    const wrongBuyerResult = calculateAuthoritativeTotals({
      items: [
        {
          refId: 'prod-1',
          kind: 'product',
          quantity: 1,
          meta: { offerId: 'offer-123' },
        },
      ],
      getCatalogEntry: (id) => catalog.get(id),
      getAvailableStock: (entry) => entry.maxQty,
      getOffer: (id) => offers.get(id),
      buyerUid: 'attacker-99',
    });
    expect(wrongBuyerResult.ok).toBe(false);
  });

  it('rejects checkout when requested quantity exceeds available stock', () => {
    const outOfStock = calculateAuthoritativeTotals({
      items: [{ refId: 'prod-1', kind: 'product', quantity: 5 }],
      getCatalogEntry: (id) => catalog.get(id),
      getAvailableStock: () => 2,
      getOffer: () => undefined,
      enforceStock: true,
    });
    expect(outOfStock.ok).toBe(false);
  });

  it('validates & masks Airtel/Moov/GhettoPay and Card gateway responses', () => {
    const confirmed = initiatePaymentGatewayAdapter({
      method: 'AIRTEL',
      payerPhone: '074 12 34 56',
      paymentFlow: 'USSD_PUSH',
    });
    expect(confirmed.ok).toBe(true);
    if (confirmed.ok) {
      expect(confirmed.outcome).toBe('CONFIRMED');
      expect(confirmed.payerLabel).toBe('AIRTEL 074•••56');
      expect(confirmed.ussdDialCode).toBe('*150#');
    }

    const pending = initiatePaymentGatewayAdapter({
      method: 'MOOV',
      payerPhone: '062112233',
      ussdPin: '1111',
    });
    expect(pending.ok).toBe(true);
    if (pending.ok) {
      expect(pending.outcome).toBe('PENDING');
    }

    const declined = initiatePaymentGatewayAdapter({
      method: 'AIRTEL',
      payerPhone: '074123456',
      ussdPin: '0000',
    });
    expect(declined.ok).toBe(false);
    if (!declined.ok) {
      expect(declined.statusCode).toBe(402);
    }

    const cardDeclined = initiatePaymentGatewayAdapter({
      method: 'CARD',
      cardNumber: '4242424242420002',
      cardExpiry: '12/28',
      cardCvv: '123',
    });
    expect(cardDeclined.ok).toBe(false);
  });

  it('blocks private/SSRF webhook targets and normalizes Gabonese E.164 phone numbers', () => {
    expect(isSafeExternalHttpsWebhook('https://api.airtel-aggregator.ga/pay')).toBe(true);
    expect(isSafeExternalHttpsWebhook('http://api.airtel-aggregator.ga/pay')).toBe(false);
    expect(isSafeExternalHttpsWebhook('https://localhost/hook')).toBe(false);
    expect(isSafeExternalHttpsWebhook('https://127.0.0.1/hook')).toBe(false);
    expect(isSafeExternalHttpsWebhook('https://192.168.1.25/hook')).toBe(false);
    expect(isSafeExternalHttpsWebhook('https://169.254.169.254/latest/meta-data')).toBe(false);

    expect(normalizePhoneNumber('074 12 34 56')).toEqual({
      e164: '+24174123456',
      display: '+241 74 12 34 56',
    });
    expect(normalizePhoneNumber('invalid-phone')).toBeNull();
  });
});
