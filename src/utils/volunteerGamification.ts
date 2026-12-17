/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  EcoOrgParticipation,
  EcoOrgPillar,
  EcoOrganization,
  EcoOrganizationActivity,
} from '../types.ts';

export const VOLUNTEER_BASE_POINTS = 75;
export const VOLUNTEER_PROOF_BONUS = 35;

export interface VolunteerBadgeResolution {
  badgeId: string;
  badgeName: string;
  badgeIcon: string;
}

export function resolveVolunteerBadgeForPillar(
  pillar?: EcoOrgPillar,
  locationLabel?: string
): VolunteerBadgeResolution {
  const loc = (locationLabel || '').toLowerCase();
  if (
    pillar === 'ECOLOGY' ||
    loc.includes('mangrove') ||
    loc.includes('akanda') ||
    loc.includes('palétuvier')
  ) {
    return {
      badgeId: 'badge-vol-mangrove',
      badgeName: 'Gardien Mangrove',
      badgeIcon: '🌱',
    };
  }
  if (pillar === 'CLEANUP' || loc.includes('plage') || loc.includes('sabli') || loc.includes('littoral')) {
    return {
      badgeId: 'badge-vol-littoral',
      badgeName: 'Bénévole Littoral',
      badgeIcon: '🏖️',
    };
  }
  if (pillar === 'WILDLIFE_PROTECTION') {
    return {
      badgeId: 'badge-vol-faune',
      badgeName: 'Sentinelle Faune Gabon',
      badgeIcon: '🦍',
    };
  }
  return {
    badgeId: 'badge-vol-ecotour',
    badgeName: 'Ambassadeur Écotourisme',
    badgeIcon: '🌍',
  };
}

export function computeVolunteerPoints(hasPhotoProof: boolean): number {
  return VOLUNTEER_BASE_POINTS + (hasPhotoProof ? VOLUNTEER_PROOF_BONUS : 0);
}

export function getMonthKeyFromMs(tsMs: number = Date.now()): string {
  const d = new Date(tsMs);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export interface MonthlyVolunteerLeaderboardRow {
  userId: string;
  participantName: string;
  participantAvatar?: string;
  totalPoints: number;
  actionsCount: number;
  proofsCount: number;
  badgeNames: string[];
}

export function computeMonthlyVolunteerLeaderboard(
  participations: EcoOrgParticipation[],
  monthKey: string = getMonthKeyFromMs()
): MonthlyVolunteerLeaderboardRow[] {
  const byUser = new Map<
    string,
    {
      userId: string;
      participantName: string;
      participantAvatar?: string;
      totalPoints: number;
      actionsCount: number;
      proofsCount: number;
      badgeSet: Set<string>;
    }
  >();

  for (const p of participations) {
    const itemMonth =
      p.monthKey ||
      (typeof p.createdAtMs === 'number' && p.createdAtMs > 0
        ? getMonthKeyFromMs(p.createdAtMs)
        : monthKey);
    if (itemMonth !== monthKey) continue;

    const existing = byUser.get(p.userId);
    const pts =
      typeof p.ecoPointsAwarded === 'number' && p.ecoPointsAwarded > 0
        ? Math.round(p.ecoPointsAwarded)
        : computeVolunteerPoints(Boolean(p.proofPhotoUrl));
    const hasProof = Boolean(p.proofPhotoUrl);

    if (existing) {
      existing.totalPoints += pts;
      existing.actionsCount += 1;
      if (hasProof) existing.proofsCount += 1;
      if (p.badgeName) existing.badgeSet.add(p.badgeName);
      if (!existing.participantAvatar && p.participantAvatar) {
        existing.participantAvatar = p.participantAvatar;
      }
    } else {
      const badgeSet = new Set<string>();
      if (p.badgeName) badgeSet.add(p.badgeName);
      byUser.set(p.userId, {
        userId: p.userId,
        participantName: p.participantName,
        participantAvatar: p.participantAvatar,
        totalPoints: pts,
        actionsCount: 1,
        proofsCount: hasProof ? 1 : 0,
        badgeSet,
      });
    }
  }

  return Array.from(byUser.values())
    .map((row) => ({
      userId: row.userId,
      participantName: row.participantName,
      participantAvatar: row.participantAvatar,
      totalPoints: row.totalPoints,
      actionsCount: row.actionsCount,
      proofsCount: row.proofsCount,
      badgeNames: Array.from(row.badgeSet),
    }))
    .sort((a, b) => {
      if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
      if (b.proofsCount !== a.proofsCount) return b.proofsCount - a.proofsCount;
      return b.actionsCount - a.actionsCount;
    });
}

const PARK_DEFAULT_COORDS: Record<string, [number, number]> = {
  mondah: [0.5833, 9.35],
  ivindo: [0.5167, 12.7833],
  denis: [0.304, 9.375],
  cristal: [0.451, 10.283],
  loango: [-2.1667, 9.5667],
  lope: [-0.2, 11.6],
  akanda: [0.625, 9.42],
  wonga: [-0.52, 9.42],
  mayumba: [-3.42, 10.65],
};

export interface NgoMapCampaignPin {
  id: string;
  orgId: string;
  orgAcronym: string;
  orgName: string;
  activityId: string;
  title: string;
  titleEn: string;
  titleAr: string;
  pillar: EcoOrgPillar;
  schedule: string;
  scheduleEn: string;
  locationLabel: string;
  parkId: string;
  coords: [number, number];
  activityRef: EcoOrganizationActivity;
  orgRef: EcoOrganization;
}

export function buildNgoMapCampaignPins(
  orgs: EcoOrganization[],
  parkFilter = 'all'
): NgoMapCampaignPin[] {
  const pins: NgoMapCampaignPin[] = [];
  for (const org of orgs) {
    for (const act of org.activities || []) {
      const coords = act.coords || PARK_DEFAULT_COORDS[act.parkId] || PARK_DEFAULT_COORDS.mondah;
      if (!coords || coords.length !== 2) continue;
      if (parkFilter !== 'all' && act.parkId !== parkFilter) continue;
      pins.push({
        id: `${org.id}-${act.id}`,
        orgId: org.id,
        orgAcronym: org.acronym,
        orgName: org.name,
        activityId: act.id,
        title: act.title,
        titleEn: act.titleEn,
        titleAr: act.titleAr,
        pillar: act.pillar,
        schedule: act.schedule,
        scheduleEn: act.scheduleEn,
        locationLabel: act.locationLabel,
        parkId: act.parkId,
        coords,
        activityRef: act,
        orgRef: org,
      });
    }
  }
  return pins;
}
