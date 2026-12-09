/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import {
  TOTEM_ANIMALS_CATALOG,
  TOTEM_GROWTH_STAGES,
  computeBiometricInsights,
  computeGoogleFitXp,
  computeTotemAttributes,
  computeTotemMissions,
  computeTotemProgression,
  computeTotemVitality,
  localizeTotemAnimal,
  localizeTotemStage,
  shouldTriggerTotemLevelUp,
  buildTotemLevelUpShareText,
} from '../src/data/totemAnimals.ts';
import {
  ACTIVITY_SITE_CATEGORIES,
  GABON_ACTIVITY_SITES,
  canViewActivitySites,
} from '../src/data/activitySites.ts';
import {
  normalizeFacebookUrlOrHandle,
  normalizeTikTokUrlOrHandle,
  normalizeTotemAnimalId,
  normalizeTotemStage,
  sanitizeTotemNickname,
  sanitizeUserBiometrics,
} from '../src/utils/googleFit.ts';
import type { UserProfile } from '../src/types.ts';

function makeUser(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    name: 'Test Explorer',
    role: 'Explorateur',
    phone: '+241 00 00 00 00',
    avatar: '',
    subscription: 'Gratuit (0 F)',
    ecoPoints: 0,
    totalKm: 0,
    totalAscent: 0,
    stepsCount: 0,
    badges: [],
    favoritePhotoIds: [],
    topThreePhotoIds: [],
    ...overrides,
  };
}

describe('Totem Animals & Progression Engine', () => {
  it('offers 6 Gabon wildlife totems and 5 ascending growth stages', () => {
    expect(TOTEM_ANIMALS_CATALOG).toHaveLength(6);
    expect(TOTEM_GROWTH_STAGES.map((s) => s.stage)).toEqual([1, 2, 3, 4, 5]);
    expect(TOTEM_GROWTH_STAGES.map((s) => s.minXp)).toEqual([0, 250, 700, 1500, 3000]);
  });

  it('evolves across stages 1 to 5 based on real MANGOREMA activities and Google Fit', () => {
    const stage1 = computeTotemProgression({
      user: makeUser({ totemAnimal: 'panthere_gabon', ecoPoints: 20 }),
      bookingsCount: 0,
      ecoChallengesCount: 0,
      ecoLogsCount: 0,
      contributionsCount: 0,
    });
    expect(stage1.stageInfo.stage).toBe(1);
    expect(stage1.nextStageInfo?.stage).toBe(2);

    const stage2 = computeTotemProgression({
      user: makeUser({ totemAnimal: 'elephant_foret', ecoPoints: 100, totalKm: 10 }),
      bookingsCount: 1,
      ecoChallengesCount: 0,
      ecoLogsCount: 0,
      contributionsCount: 0,
    });
    expect(stage2.xp).toBe(150 + 120 + 120); // 390
    expect(stage2.stageInfo.stage).toBe(2);

    const stage5 = computeTotemProgression({
      user: makeUser({
        totemAnimal: 'gorille_plaines',
        ecoPoints: 1200,
        zeroWasteExpeditionsCount: 4,
        totalKm: 55,
        totalAscent: 1200,
        googleFit: {
          connected: true,
          stepsWeekly: 45000,
          distanceKmWeekly: 30,
        },
      }),
      bookingsCount: 4,
      ecoChallengesCount: 3,
      ecoLogsCount: 5,
      contributionsCount: 4,
    });
    expect(stage5.xp).toBeGreaterThanOrEqual(3000);
    expect(stage5.stageInfo.stage).toBe(5);
    expect(stage5.nextStageInfo).toBeNull();
    expect(stage5.progressPercent).toBe(100);
  });

  it('caps Google Fit XP at 800 and returns 0 when disconnected', () => {
    expect(computeGoogleFitXp({ connected: false, stepsWeekly: 50000, distanceKmWeekly: 40 })).toBe(0);
    expect(computeGoogleFitXp({ connected: true, stepsWeekly: 100000, distanceKmWeekly: 80 })).toBe(800);
  });

  it('calculates BMI and tropical hydration baseline safely', () => {
    expect(computeBiometricInsights(undefined)).toEqual({ bmi: null, dailyWaterLiters: null });
    const res = computeBiometricInsights({ heightCm: 180, weightKg: 75, age: 30, gender: 'HOMME' });
    expect(res.bmi).toBe(23.1);
    expect(res.dailyWaterLiters).toBe(3.1);
  });

  it('derives living Totem attributes (0..100) and actionable growth missions strictly from real stats', () => {
    const user = makeUser({
      totemAnimal: 'calao_casque',
      ecoPoints: 400,
      zeroWasteExpeditionsCount: 2,
      totalKm: 25,
      totalAscent: 600,
      googleFit: { connected: true, stepsWeekly: 18000, distanceKmWeekly: 12, activeMinutesWeekly: 120 },
    });
    const stats = {
      user,
      bookingsCount: 2,
      ecoChallengesCount: 2,
      ecoLogsCount: 3,
      contributionsCount: 2,
    };

    const attrs = computeTotemAttributes(stats);
    expect(attrs.endurance).toBeGreaterThan(0);
    expect(attrs.endurance).toBeLessThanOrEqual(100);
    expect(attrs.ecoSpirit).toBeGreaterThan(0);
    expect(attrs.fieldWisdom).toBe(64); // 3*12 + 2*14
    expect(attrs.elevation).toBe(54); // 600*0.04 + 2*15

    const missions = computeTotemMissions(stats);
    expect(missions).toHaveLength(5);
    expect(missions.find((m) => m.actionType === 'google_fit')?.completedCount).toBe(1);
    expect(missions.find((m) => m.actionType === 'eco_challenge')?.completedCount).toBe(2);
  });

  it('computes Totem Vitality (active, resting, and dormant after 7+ days) and 3D sculpture metadata', () => {
    const now = 1_750_000_000_000;
    const dayMs = 24 * 60 * 60 * 1000;
    const baseUser = makeUser({ totemAnimal: 'gorille_plaines', totalKm: 18, ecoPoints: 240 });

    const active = computeTotemVitality(
      {
        user: baseUser,
        bookingsCount: 2,
        ecoChallengesCount: 1,
        ecoLogsCount: 1,
        contributionsCount: 0,
        lastActivityAtMs: now - 1 * dayMs,
      },
      now
    );
    expect(active.state).toBe('active');
    expect(active.vitalityPercent).toBeGreaterThanOrEqual(88);

    const resting = computeTotemVitality(
      {
        user: baseUser,
        bookingsCount: 2,
        ecoChallengesCount: 1,
        ecoLogsCount: 1,
        contributionsCount: 0,
        lastActivityAtMs: now - 4 * dayMs,
      },
      now
    );
    expect(resting.state).toBe('resting');
    expect(resting.daysInactive).toBe(4);

    const dormant = computeTotemVitality(
      {
        user: baseUser,
        bookingsCount: 2,
        ecoChallengesCount: 1,
        ecoLogsCount: 1,
        contributionsCount: 0,
        lastActivityAtMs: now - 9 * dayMs,
      },
      now
    );
    expect(dormant.state).toBe('dormant');
    expect(dormant.daysInactive).toBe(9);
    expect(dormant.vitalityPercent).toBeLessThanOrEqual(40);

    const localizedGorilla = localizeTotemAnimal(TOTEM_ANIMALS_CATALOG[2], 'fr');
    expect(localizedGorilla.material).toContain('Bronze');
    expect(localizedGorilla.idleBehavior.length).toBeGreaterThan(10);

    const localizedStage = localizeTotemStage(TOTEM_GROWTH_STAGES[4], 'en');
    expect(localizedStage.shortTitle).toBe('Legend');
  });
});

describe('Biometrics & Social Link Sanitizers', () => {
  it('sanitizes body metrics within safe physiological bounds', () => {
    expect(
      sanitizeUserBiometrics({
        heightCm: 175.4,
        weightKg: 70.25,
        age: 29,
        gender: 'FEMME',
      })
    ).toEqual({
      heightCm: 175,
      weightKg: 70.3,
      age: 29,
      gender: 'FEMME',
    });

    expect(
      sanitizeUserBiometrics({
        heightCm: 20, // out of bounds
        weightKg: 900, // out of bounds
        age: 5, // out of bounds
        gender: 'INVALID',
      })
    ).toBeUndefined();
  });

  it('normalizes Facebook & TikTok handles and rejects unsafe schemes', () => {
    expect(normalizeFacebookUrlOrHandle('@mangorema.gabon')).toEqual({
      handle: 'mangorema.gabon',
      profileUrl: 'https://www.facebook.com/mangorema.gabon',
    });
    expect(normalizeTikTokUrlOrHandle('explorateur_ga')).toEqual({
      handle: '@explorateur_ga',
      profileUrl: 'https://www.tiktok.com/@explorateur_ga',
    });
    expect(normalizeFacebookUrlOrHandle('http://facebook.com/insecure')).toEqual({
      handle: '',
      profileUrl: '',
    });
    expect(normalizeTikTokUrlOrHandle('javascript:alert(1)')).toEqual({
      handle: '',
      profileUrl: '',
    });
  });

  it('sanitizes custom Totem nicknames safely to max 32 chars and clamps 1-5 stages', () => {
    expect(sanitizeTotemNickname('  Koumba \u0007 Ivindo  ')).toBe('Koumba  Ivindo');
    expect(sanitizeTotemNickname('   ')).toBeUndefined();
    expect(sanitizeTotemNickname('A'.repeat(50))).toHaveLength(32);

    expect(normalizeTotemAnimalId('gorille_plaines')).toBe('gorille_plaines');
    expect(normalizeTotemAnimalId('unknown_beast')).toBeUndefined();

    expect(normalizeTotemStage(1)).toBe(1);
    expect(normalizeTotemStage(3.4)).toBe(3);
    expect(normalizeTotemStage(5)).toBe(5);
    expect(normalizeTotemStage(0)).toBeUndefined();
    expect(normalizeTotemStage(6)).toBeUndefined();
    expect(normalizeTotemStage('3')).toBeUndefined();
  });
});

describe('Paid Activity Sites Access & Catalog', () => {
  it('hides visual activity sites for free tier and unlocks them above Gratuit (0 F)', () => {
    expect(canViewActivitySites('Gratuit (0 F)', false)).toBe(false);
    expect(canViewActivitySites(undefined, false)).toBe(false);
    expect(canViewActivitySites('Starter (500 F)', false)).toBe(true);
    expect(canViewActivitySites('Club Medium (1 000 F)', false)).toBe(true);
    expect(canViewActivitySites('Pro Expé (2 000 F)', false)).toBe(true);
    expect(canViewActivitySites('Gratuit (0 F)', true)).toBe(true);
  });

  it('includes Camping, Bivouac, Randonnée, Pique-nique, Canoë, Escalade, Baignade, and Observation', () => {
    const presentCategories = new Set(GABON_ACTIVITY_SITES.map((s) => s.category));
    for (const cat of ACTIVITY_SITE_CATEGORIES) {
      expect(presentCategories.has(cat.id)).toBe(true);
    }
    expect(GABON_ACTIVITY_SITES.length).toBeGreaterThanOrEqual(19);
  });
});

describe('Totem Level-Up Detector & Quick Share Text', () => {
  it('triggers level-up only on valid ascending stage transitions (2..5)', () => {
    expect(shouldTriggerTotemLevelUp(null, 1)).toBe(false);
    expect(shouldTriggerTotemLevelUp(undefined, 2)).toBe(false);
    expect(shouldTriggerTotemLevelUp(2, 2)).toBe(false);
    expect(shouldTriggerTotemLevelUp(3, 2)).toBe(false);
    expect(shouldTriggerTotemLevelUp(0, 1)).toBe(false);
    expect(shouldTriggerTotemLevelUp(4, 6)).toBe(false);

    expect(shouldTriggerTotemLevelUp(1, 2)).toBe(true);
    expect(shouldTriggerTotemLevelUp(2, 4)).toBe(true);
    expect(shouldTriggerTotemLevelUp(4, 5)).toBe(true);
  });

  it('builds localized level-up share text with nickname, stats, and hashtags across fr/en/ar', () => {
    const animal = TOTEM_ANIMALS_CATALOG[0]; // panthere_gabon
    const stage3 = TOTEM_GROWTH_STAGES[2];

    const frText = buildTotemLevelUpShareText({
      animal,
      stageInfo: stage3,
      totemNickname: 'Nze-Ivindo',
      xp: 840,
      totalKm: 24,
      lang: 'fr',
    });
    expect(frText).toContain('Nze-Ivindo');
    expect(frText).toContain('Stade 3/5');
    expect(frText).toContain('840 XP');
    expect(frText).toContain('24 km');
    expect(frText).toContain('#MANGOREMA');

    const enText = buildTotemLevelUpShareText({
      animal,
      stageInfo: stage3,
      xp: 840,
      totalKm: 24,
      autoHashtags: '#GabonWild #Mangorema',
      lang: 'en',
    });
    expect(enText).toContain('Stage 3/5');
    expect(enText).toContain('#GabonWild #Mangorema');

    const arText = buildTotemLevelUpShareText({
      animal,
      stageInfo: stage3,
      xp: 840,
      totalKm: 24,
      lang: 'ar',
    });
    expect(arText).toContain('3/5');
    expect(arText).toContain('840 XP');
    expect(arText).toContain('#MANGOREMA');
  });
});

