/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import {
  VOLUNTEER_BASE_POINTS,
  VOLUNTEER_PROOF_BONUS,
  buildNgoMapCampaignPins,
  computeMonthlyVolunteerLeaderboard,
  computeVolunteerPoints,
  resolveVolunteerBadgeForPillar,
} from '../src/utils/volunteerGamification';
import { GABON_ECO_ORGANIZATIONS } from '../src/data/ecoOrganizations';
import { resolveFulfillmentStageIndex } from '../src/components/OrderTrackingStepper';
import { buildEmergencyBriefForPark } from '../src/utils/offlineMapStorage';
import {
  OFF_TRAIL_THRESHOLD_METERS,
  computeMinDistanceToTrailMeters,
} from '../src/utils/activityLocation';
import type { EcoOrgParticipation } from '../src/types';

describe('NGO Volunteering Gamification & Explorer Map Pins', () => {
  it('awards 75 base eco-points and +35 bonus with proof photo', () => {
    expect(VOLUNTEER_BASE_POINTS).toBe(75);
    expect(VOLUNTEER_PROOF_BONUS).toBe(35);
    expect(computeVolunteerPoints(false)).toBe(75);
    expect(computeVolunteerPoints(true)).toBe(110);
  });

  it('assigns pillar-appropriate volunteer badges including Bénévole Littoral and Gardien Mangrove', () => {
    expect(resolveVolunteerBadgeForPillar('CLEANUP', 'Plage Pointe Denis').badgeName).toBe(
      'Bénévole Littoral'
    );
    expect(resolveVolunteerBadgeForPillar('ECOLOGY', 'Mangrove Akanda').badgeName).toBe(
      'Gardien Mangrove'
    );
    expect(resolveVolunteerBadgeForPillar('WILDLIFE_PROTECTION', 'Ivindo').badgeName).toBe(
      'Sentinelle Faune Gabon'
    );
  });

  it('ranks monthly NGO volunteers by eco-points and counts verified photo proofs', () => {
    const sample: EcoOrgParticipation[] = [
      {
        id: 'p1',
        orgId: 'org-1',
        orgAcronym: 'OKE',
        activityId: 'act-1',
        activityTitle: 'Nettoyage Plage Pongara',
        userId: 'u-amina',
        participantName: 'Amina Ndong',
        roleLabel: 'Bénévole',
        proofPhotoUrl: 'data:image/jpeg;base64,abc',
        ecoPointsAwarded: 110,
        badgeId: 'badge-vol-littoral',
        badgeName: 'Bénévole Littoral',
        monthKey: '2026-12',
        createdAtLabel: '16 Déc',
      },
      {
        id: 'p2',
        orgId: 'org-2',
        orgAcronym: 'MANG',
        activityId: 'act-2',
        activityTitle: 'Reboisement Mangrove',
        userId: 'u-amina',
        participantName: 'Amina Ndong',
        roleLabel: 'Bénévole',
        ecoPointsAwarded: 75,
        badgeId: 'badge-vol-mangrove',
        badgeName: 'Gardien Mangrove',
        monthKey: '2026-12',
        createdAtLabel: '16 Déc',
      },
      {
        id: 'p3',
        orgId: 'org-1',
        orgAcronym: 'OKE',
        activityId: 'act-1',
        activityTitle: 'Nettoyage Plage Pongara',
        userId: 'u-brice',
        participantName: 'Brice Mba',
        roleLabel: 'Bénévole',
        proofPhotoUrl: 'data:image/jpeg;base64,def',
        ecoPointsAwarded: 110,
        badgeId: 'badge-vol-littoral',
        badgeName: 'Bénévole Littoral',
        monthKey: '2026-12',
        createdAtLabel: '16 Déc',
      },
      {
        id: 'p4',
        orgId: 'org-1',
        orgAcronym: 'OKE',
        activityId: 'act-1',
        activityTitle: 'Archive Nov',
        userId: 'u-brice',
        participantName: 'Brice Mba',
        roleLabel: 'Bénévole',
        ecoPointsAwarded: 75,
        monthKey: '2026-11',
        createdAtLabel: '10 Nov',
      },
    ];

    const board = computeMonthlyVolunteerLeaderboard(sample, '2026-12');
    expect(board).toHaveLength(2);
    expect(board[0].userId).toBe('u-amina');
    expect(board[0].totalPoints).toBe(185);
    expect(board[0].actionsCount).toBe(2);
    expect(board[0].proofsCount).toBe(1);
    expect(board[0].badgeNames).toContain('Bénévole Littoral');
    expect(board[0].badgeNames).toContain('Gardien Mangrove');
    expect(board[1].userId).toBe('u-brice');
    expect(board[1].totalPoints).toBe(110);
  });

  it('builds geolocated NGO campaign meeting pins filtered by park', () => {
    const allPins = buildNgoMapCampaignPins(GABON_ECO_ORGANIZATIONS, 'all');
    expect(allPins.length).toBeGreaterThanOrEqual(8);
    for (const pin of allPins) {
      expect(pin.coords).toHaveLength(2);
      expect(Number.isFinite(pin.coords[0])).toBe(true);
      expect(Number.isFinite(pin.coords[1])).toBe(true);
    }

    const mondahPins = buildNgoMapCampaignPins(GABON_ECO_ORGANIZATIONS, 'mondah');
    expect(mondahPins.length).toBeGreaterThanOrEqual(1);
    expect(mondahPins.every((p) => p.parkId === 'mondah')).toBe(true);
  });
});

describe('Order Delivery Stepper & Field Offline/GPS Safety', () => {
  it('maps fulfillment statuses to visual delivery stages and terminal states', () => {
    expect(resolveFulfillmentStageIndex('PENDING_VENDOR')).toEqual({ kind: 'ACTIVE', stepIndex: 0 });
    expect(resolveFulfillmentStageIndex('CONFIRMED')).toEqual({ kind: 'ACTIVE', stepIndex: 1 });
    expect(resolveFulfillmentStageIndex('PREPARING')).toEqual({ kind: 'ACTIVE', stepIndex: 2 });
    expect(resolveFulfillmentStageIndex('READY_PICKUP')).toEqual({ kind: 'ACTIVE', stepIndex: 3 });
    expect(resolveFulfillmentStageIndex('IN_DELIVERY')).toEqual({ kind: 'ACTIVE', stepIndex: 3 });
    expect(resolveFulfillmentStageIndex('COMPLETED')).toEqual({ kind: 'ACTIVE', stepIndex: 4 });
    expect(resolveFulfillmentStageIndex('REFUNDED')).toEqual({
      kind: 'TERMINAL',
      status: 'REFUNDED',
    });
    expect(resolveFulfillmentStageIndex('CANCELLED')).toEqual({
      kind: 'TERMINAL',
      status: 'CANCELLED',
    });
  });

  it('builds ANPN offline emergency briefs with 1404, safety rules & shuttle stops for Gabon parks', () => {
    for (const pkgId of ['pkg-mondah', 'pkg-ivindo', 'pkg-loango', 'pkg-lope']) {
      const brief = buildEmergencyBriefForPark(pkgId);
      expect(brief.emergencyPhone).toBe('1404');
      expect(brief.rangerPostName.length).toBeGreaterThan(4);
      expect(brief.safetyRules.length).toBeGreaterThanOrEqual(2);
      expect(brief.shuttleStopNames.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('computes distance to planned trail and detects deviations exceeding 250 m', () => {
    expect(OFF_TRAIL_THRESHOLD_METERS).toBe(250);
    const trail: Array<[number, number]> = [
      [0.5833, 9.35],
      [0.585, 9.352],
    ];
    expect(computeMinDistanceToTrailMeters([0.5833, 9.35], trail)).toBe(0);
    const offTrailMeters = computeMinDistanceToTrailMeters([0.59, 9.35], trail);
    expect(offTrailMeters).toBeGreaterThan(OFF_TRAIL_THRESHOLD_METERS);
  });
});
