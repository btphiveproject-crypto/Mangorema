/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import {
  buildBoardingManifest,
  extractRefFromQrInput,
  isRefCheckedIn,
  normalizeCheckinDocId,
} from '../src/utils/qrCheckin.ts';
import {
  buildRentalInspectionId,
  mergeRentalInspections,
  resolveRentalDepositSummary,
} from '../src/utils/rentalInspections.ts';
import {
  buildOverdueAlertPayload,
  buildTrustedContactDispatchLinks,
  computeDeadlineTimestamp,
  formatSafetyCountdown,
  isSafetySessionOverdue,
} from '../src/utils/safetyCheckin.ts';
import {
  computeAccommodationNights,
  computeAccommodationTotalXaf,
  computeDefaultStayDates,
  findMatchingShuttlesForSite,
} from '../src/utils/accommodationBooking.ts';
import {
  buildExplorerReferralCode,
  computeMonthlyEcoLeaderboard,
  getCurrentMonthKey,
  getMarketplaceOrderActivityPoints,
  normalizeReferralCodeInput,
  REFERRAL_INVITEE_BONUS,
  REFERRAL_SPONSOR_BONUS,
} from '../src/data/activityPoints.ts';
import {
  calculateAuthoritativeTotals,
  SEEDED_ENTRIES,
  type ServerCatalogEntry,
} from '../server/paymentAdapters.ts';
import { GABON_ACTIVITY_SITES } from '../src/data/activitySites.ts';
import { INITIAL_SHUTTLES } from '../src/data/mockData.ts';
import type {
  BoardingCheckinRecord,
  Booking,
  PublicExplorerProfile,
  RentalConditionInspection,
  SafetyCheckinSession,
  TrustedContact,
  VendorOrderFulfillment,
} from '../src/types.ts';

describe('Feature 1: QR Pass Check-In & Boarding Manifest', () => {
  it('extracts ticket references from MANGOREMA QR seeds, JSON payloads, and manual inputs', () => {
    expect(extractRefFromQrInput('MANGOREMA-PASS:MANG-241-ABC:evt-1:1765000000')).toBe(
      'MANG-241-ABC'
    );
    expect(extractRefFromQrInput('MANGOREMA-UNIFIED:ORD-8821-XYZ:shut-5:99aa')).toBe(
      'ORD-8821-XYZ'
    );
    expect(extractRefFromQrInput(JSON.stringify({ refNumber: 'mang-900-ok' }))).toBe(
      'MANG-900-OK'
    );
    expect(extractRefFromQrInput('Pass voyageur ord_7712 validé')).toBe('ORD_7712');
    expect(normalizeCheckinDocId(' mang/241 abc ')).toBe('MANG-241-ABC');
  });

  it('builds unified boarding manifest with check-in status across bookings, routed orders, and offline check-ins', () => {
    const checkins: BoardingCheckinRecord[] = [
      {
        id: 'ORD-5001',
        refNumber: 'ORD-5001',
        shuttleId: 'shut-5',
        eventTitle: '1x Minibus Gare PK8 → Cocobeach',
        passengerLabel: 'Marc Obiang',
        validatedByUid: 'driver-1',
        validatedByName: 'Chauffeur Kévin',
        method: 'QR_CAMERA',
        validatedAtLabel: '07h10',
      },
      {
        id: 'MANG-OFF-99',
        refNumber: 'MANG-OFF-99',
        shuttleId: 'shut-5',
        eventTitle: 'Embarquement PK12 Hors-Ligne',
        passengerLabel: 'Claire Nzé',
        validatedByUid: 'driver-1',
        validatedByName: 'Chauffeur Kévin',
        method: 'OFFLINE_SYNC',
        validatedAtLabel: '07h22',
      },
    ];

    const routedOrders: VendorOrderFulfillment[] = [
      {
        orderId: 'order-5001',
        refNumber: 'ORD-5001',
        vendorUserId: 'driver-1',
        vendorName: 'Transports Cocobeach',
        buyerUserId: 'explorer-1',
        buyerDisplayLabel: 'Marc Obiang',
        items: [
          {
            refId: 'shut-5',
            kind: 'shuttle',
            title: 'Minibus Gare PK8 → Cocobeach',
            quantity: 1,
            fulfillmentMode: 'IN_PERSON',
            lineTotal: 8500,
            depositHeld: 0,
          },
        ],
        grossSubtotal: 8500,
        commissionAmount: 850,
        netAmount: 7650,
        depositHeld: 0,
        paymentMethod: 'AIRTEL',
        paymentStatus: 'CONFIRMED',
        fulfillmentStatus: 'CONFIRMED',
        timestamp: '10 Déc 07h00',
        receiptHash: 'hash-1',
      },
    ];

    const proBookings: Booking[] = [
      {
        id: 'bk-1',
        refNumber: 'MANG-777',
        eventId: 'shut-5',
        eventTitle: 'Minibus Gare PK8 → Cocobeach',
        eventDate: '10 Déc 07h00',
        location: 'Gare PK8',
        shuttleIncluded: true,
        tentIncluded: false,
        guideIncluded: false,
        totalAmount: 8500,
        paymentMethod: 'MOOV',
        payerPhone: '+24174000111',
        timestamp: '09 Déc',
        status: 'CONFIRMED',
        qrCodeSeed: 'MANGOREMA-SHUTTLE:MANG-777:shut-5',
      },
    ];

    expect(isRefCheckedIn('ORD-5001', checkins)?.validatedByName).toBe('Chauffeur Kévin');
    const manifest = buildBoardingManifest({
      proBookings,
      routedProOrders: routedOrders,
      shuttles: INITIAL_SHUTTLES,
      checkins,
      selectedShuttleId: 'shut-5',
    });

    expect(manifest).toHaveLength(3);
    expect(manifest.find((m) => m.refNumber === 'ORD-5001')?.isBoarded).toBe(true);
    expect(manifest.find((m) => m.refNumber === 'MANG-777')?.isBoarded).toBe(false);
    expect(manifest.find((m) => m.refNumber === 'MANG-OFF-99')?.source).toBe('checkin_only');
  });
});

describe('Feature 2: Rental Photo Inspections & Deposit Tracking', () => {
  it('generates deterministic inspection IDs and computes HELD / RELEASED / PARTIAL_RETAINED amounts', () => {
    expect(buildRentalInspectionId('ord-123_ab', 'rent-3')).toBe('ord-123_ab_rent-3');

    expect(
      resolveRentalDepositSummary({
        depositAmount: 75000,
        depositStatus: 'HELD',
      })
    ).toEqual({ refundedAmount: 0, retainedAmount: 0 });

    expect(
      resolveRentalDepositSummary({
        depositAmount: 75000,
        depositStatus: 'RELEASED',
      })
    ).toEqual({ refundedAmount: 75000, retainedAmount: 0 });

    expect(
      resolveRentalDepositSummary({
        depositAmount: 75000,
        depositStatus: 'PARTIAL_RETAINED',
        retainedAmount: 20000,
      })
    ).toEqual({ refundedAmount: 55000, retainedAmount: 20000 });

    // Clamps retained amount to deposit ceiling
    expect(
      resolveRentalDepositSummary({
        depositAmount: 30000,
        depositStatus: 'PARTIAL_RETAINED',
        retainedAmount: 99000,
      })
    ).toEqual({ refundedAmount: 0, retainedAmount: 30000 });
  });

  it('deduplicates and orders merged renter & owner inspections by latest timestamp', () => {
    const older: RentalConditionInspection = {
      id: 'ord1_rent1',
      orderId: 'ord1',
      refNumber: 'ORD-1',
      itemRefId: 'rent-1',
      itemTitle: 'Tente 3P',
      ownerUserId: 'store-1',
      renterUserId: 'user-1',
      depositAmount: 30000,
      depositStatus: 'HELD',
      updatedAtMs: 1000,
    };
    const newer: RentalConditionInspection = {
      ...older,
      depositStatus: 'RELEASED',
      updatedAtMs: 5000,
    };

    const merged = mergeRentalInspections([older], [newer]);
    expect(merged).toHaveLength(1);
    expect(merged[0].depositStatus).toBe('RELEASED');
  });
});

describe('Feature 3: Automatic Trail Safety Check-In', () => {
  it('computes deadlines, live countdowns, overdue detection, and trusted contact dispatch links', () => {
    const now = 1_765_000_000_000;
    const deadline = computeDeadlineTimestamp(60, now);
    expect(deadline).toBe(now + 60 * 60 * 1000);

    const activeCountdown = formatSafetyCountdown(deadline, now + 15 * 60 * 1000);
    expect(activeCountdown.isOverdue).toBe(false);
    expect(activeCountdown.formatted).toBe('45:00');

    const session: SafetyCheckinSession = {
      id: 'chk-1',
      userId: 'exp-1',
      trailName: 'Boucle Mondah Nord',
      parkName: 'Parc National de la Mondah',
      deadlineAtMs: deadline,
      deadlineLabel: '16h30',
      status: 'ACTIVE',
      lastLat: 0.5782,
      lastLng: 9.3381,
    };

    expect(isSafetySessionOverdue(session, deadline - 1000)).toBe(false);
    expect(isSafetySessionOverdue(session, deadline + 1000)).toBe(true);
    expect(isSafetySessionOverdue({ ...session, status: 'CHECKED_IN' }, deadline + 1000)).toBe(
      false
    );

    const payload = buildOverdueAlertPayload({
      session,
      explorerName: 'Sylvie Koumba',
      lastCoords: [0.5782, 9.3381],
    });
    expect(payload.incidentTitle).toContain('Boucle Mondah Nord');
    expect(payload.mapsUrl).toBe('https://maps.google.com/?q=0.57820,9.33810');
    expect(payload.smsBody).toContain('1404');

    const contacts: TrustedContact[] = [
      {
        id: 'tc-1',
        userId: 'exp-1',
        resourceName: 'people/1',
        displayName: 'Jean-Paul Mba',
        phoneNumber: '+241 74 55 66 77',
        email: 'jp@example.ga',
        shareSafetyAlerts: true,
        shareExpeditionPlans: true,
      },
    ];
    const links = buildTrustedContactDispatchLinks({
      contacts,
      smsBody: payload.smsBody,
    });
    expect(links).toHaveLength(1);
    expect(links[0].name).toBe('Jean-Paul Mba');
    expect(links[0].whatsappHref).toContain('https://wa.me/24174556677');
    expect(links[0].smsHref).toContain('sms:+24174556677');
    expect(links[0].mailtoHref).toContain('mailto:jp%40example.ga');
  });
});

describe('Feature 4: Dated Hotel & Guest House Stays + Shuttle Pairing', () => {
  it('computes stay dates, nights, room totals, and matches park shuttles', () => {
    const defaults = computeDefaultStayDates(Date.UTC(2026, 11, 10, 10, 0, 0));
    expect(defaults).toEqual({
      checkInDate: '2026-12-11',
      checkOutDate: '2026-12-13',
    });
    expect(computeAccommodationNights('2026-12-11', '2026-12-14')).toBe(3);
    expect(computeAccommodationNights('2026-12-14', '2026-12-11')).toBe(1);
    expect(computeAccommodationTotalXaf(75000, 3, 2)).toBe(450000);

    const pongaraHotel = GABON_ACTIVITY_SITES.find(
      (s) => s.id === 'site-hotel-pongara-lodge'
    );
    expect(pongaraHotel).toBeDefined();
    if (pongaraHotel) {
      const shuttles = findMatchingShuttlesForSite(pongaraHotel, INITIAL_SHUTTLES);
      expect(shuttles.length).toBeGreaterThanOrEqual(1);
      expect(
        shuttles.some(
          (s) =>
            s.destination.toLowerCase().includes('pongara') ||
            s.destination.toLowerCase().includes('pointe-denis') ||
            (s.destinationHub || '').toLowerCase().includes('pongara')
        )
      ).toBe(true);
    }
  });

  it('prices dated accommodations server-side using unit night rate x nights x rooms', () => {
    const catalog = new Map<string, ServerCatalogEntry>(
      SEEDED_ENTRIES.map((e) => [e.id, e])
    );
    const result = calculateAuthoritativeTotals({
      items: [
        {
          refId: 'site-hotel-pongara-lodge',
          kind: 'accommodation',
          quantity: 2, // 2 rooms
          rentalDays: 3, // 3 nights
          meta: {
            checkInDate: '2026-12-15',
            checkOutDate: '2026-12-18',
            nights: 3,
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
      expect(result.itemsSubtotal).toBe(75000 * 3 * 2);
      expect(result.vendorSplits[0].commissionAmount).toBe(45000);
    }
  });
});

describe('Feature 5: Explorer Referrals & Monthly Inter-Park Leaderboard', () => {
  it('builds consistent personal referral codes and normalizes user input', () => {
    expect(REFERRAL_SPONSOR_BONUS).toBe(150);
    expect(REFERRAL_INVITEE_BONUS).toBe(150);
    expect(buildExplorerReferralCode('uid98ab76', 'Élodie Ndong')).toBe('MANG-ELOD-AB76');
    expect(normalizeReferralCodeInput('  mang - elod - ab76 ')).toBe('MANG-ELOD-AB76');
  });

  it('awards activity points for accommodation stays and ranks monthly eco-contributors accurately', () => {
    const monthKey = getCurrentMonthKey(Date.UTC(2026, 11, 9));
    expect(monthKey).toBe('2026-12');

    const accPoints = getMarketplaceOrderActivityPoints({
      items: [
        {
          cartItemId: 'item-1',
          kind: 'accommodation',
          refId: 'site-hotel-pongara-lodge',
          title: 'Pongara Oceanfront Eco-Hôtel',
          subtitle: '3 nuits · Pongara',
          unitPrice: 75000,
          quantity: 1,
          rentalDays: 3,
          fulfillmentMode: 'IN_PERSON',
        },
      ],
    });
    expect(accPoints).toBe(210);

    const profiles: PublicExplorerProfile[] = [
      {
        uid: 'u-1',
        displayName: 'Benoît',
        favoritePark: 'Parc National de Pongara',
        ecoPoints: 500,
        contributionsCount: 8,
        isDiscoverable: true,
        monthlyKey: monthKey,
        monthlyEcoPoints: 340,
        monthlyContributionsCount: 5,
      },
      {
        uid: 'u-2',
        displayName: 'Nadège',
        favoritePark: 'Parc National de la Lopé',
        ecoPoints: 800,
        contributionsCount: 14,
        isDiscoverable: true,
        monthlyKey: monthKey,
        monthlyEcoPoints: 620,
        monthlyContributionsCount: 9,
      },
      {
        uid: 'u-old',
        displayName: 'Ancien Mois',
        favoritePark: 'Parc National de la Mondah',
        ecoPoints: 900,
        contributionsCount: 20,
        isDiscoverable: true,
        monthlyKey: '2026-01', // Different month resets monthly ranking score to 0
        monthlyEcoPoints: 999,
        monthlyContributionsCount: 15,
      },
    ];

    const ranked = computeMonthlyEcoLeaderboard({
      publicProfiles: profiles,
      currentUid: 'u-1',
      monthKey,
    });

    expect(ranked.map((r) => [r.uid, r.rank, r.monthlyEcoPoints])).toEqual([
      ['u-2', 1, 620],
      ['u-1', 2, 340],
      ['u-old', 3, 0],
    ]);
    expect(ranked[1].isCurrentUser).toBe(true);
  });
});
