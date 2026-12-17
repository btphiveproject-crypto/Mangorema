/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import {
  ACTIVITY_POINT_REWARDS,
  ACTIVITY_POINT_RULES,
  computeUpdatedEcoPoints,
  formatActivityPointsLabel,
  formatRulePointsRange,
  getCommunityPostPoints,
  getContributionPoints,
  getEventActivityPoints,
  getMapMarkerPoints,
  getMarketplaceOrderActivityPoints,
  getSiteSubmissionPoints,
  getTrailActivityPoints,
} from '../src/data/activityPoints';
import { INITIAL_EVENTS } from '../src/data/mockData';

describe('Unified Activity Points System', () => {
  it('defines localized FR/EN/AR rules for all 11 activity types', () => {
    expect(ACTIVITY_POINT_RULES).toHaveLength(11);
    for (const rule of ACTIVITY_POINT_RULES) {
      expect(rule.minPoints).toBeGreaterThan(0);
      expect(rule.maxPoints).toBeGreaterThanOrEqual(rule.minPoints);
      expect(rule.title.fr.length).toBeGreaterThan(5);
      expect(rule.title.en.length).toBeGreaterThan(5);
      expect(rule.title.ar.length).toBeGreaterThan(5);
      expect(rule.subtitle.fr.length).toBeGreaterThan(5);
      expect(rule.subtitle.en.length).toBeGreaterThan(5);
      expect(rule.subtitle.ar.length).toBeGreaterThan(5);
    }
  });

  it('computes expedition points by difficulty and eco/wildlife discipline bonus', () => {
    expect(getEventActivityPoints({ difficulty: 'Facile', discipline: 'RANDONNEE' })).toBe(100);
    expect(getEventActivityPoints({ difficulty: 'Modéré', discipline: 'ECOTOURISME' })).toBe(150);
    expect(getEventActivityPoints({ difficulty: 'Sportif', discipline: 'NAUTIQUE' })).toBe(160);
    expect(getEventActivityPoints({ difficulty: 'Expédition', discipline: 'FAUNE' })).toBe(220);
  });

  it('awards base points plus photo or distance bonuses across field & social activities', () => {
    expect(getCommunityPostPoints(false)).toBe(40);
    expect(getCommunityPostPoints(true)).toBe(55);

    expect(getContributionPoints(false)).toBe(60);
    expect(getContributionPoints(true)).toBe(75);

    expect(getMapMarkerPoints(false)).toBe(50);
    expect(getMapMarkerPoints(true)).toBe(65);

    expect(getSiteSubmissionPoints(false)).toBe(75);
    expect(getSiteSubmissionPoints(true)).toBe(90);

    expect(getTrailActivityPoints(0)).toBe(80);
    expect(getTrailActivityPoints(3.2)).toBe(112);
    expect(getTrailActivityPoints(25)).toBe(150);
  });

  it('sums confirmed marketplace order points across expedition, rental, shuttle, and gear items', () => {
    const sampleEvt = INITIAL_EVENTS[0];
    const expectedEvtPts = getEventActivityPoints(sampleEvt);

    const pts = getMarketplaceOrderActivityPoints(
      {
        items: [
          {
            cartItemId: 'item-1',
            kind: 'activity',
            refId: sampleEvt.id,
            title: sampleEvt.title,
            subtitle: sampleEvt.parkName,
            quantity: 2,
            unitPrice: 15000,
            depositUnitAmount: 0,
            fulfillmentMode: 'IN_PERSON',
          },
          {
            cartItemId: 'item-2',
            kind: 'rental',
            refId: 'rent-1',
            title: 'Tente 2 places',
            subtitle: 'Location 1 jour',
            quantity: 1,
            unitPrice: 5000,
            depositUnitAmount: 10000,
            fulfillmentMode: 'PICKUP',
          },
        ],
      },
      INITIAL_EVENTS
    );

    expect(pts).toBe(expectedEvtPts * 2 + ACTIVITY_POINT_REWARDS.SHUTTLE_RENTAL_BOOKING);
  });

  it('clamps point updates safely and formats localized labels', () => {
    expect(computeUpdatedEcoPoints(120, 45)).toBe(165);
    expect(computeUpdatedEcoPoints(50, -200)).toBe(0);
    expect(computeUpdatedEcoPoints(999_990, 500)).toBe(1_000_000);

    expect(formatActivityPointsLabel(130, 'fr')).toBe('+130 pts');
    expect(formatActivityPointsLabel(130, 'en')).toBe('+130 pts');
    expect(formatActivityPointsLabel(130, 'ar')).toBe('+130 نقطة');

    const fixedRule = ACTIVITY_POINT_RULES.find((r) => r.kind === 'ECO_LOG')!;
    const rangeRule = ACTIVITY_POINT_RULES.find((r) => r.kind === 'EXPEDITION_BOOKING')!;
    expect(formatRulePointsRange(fixedRule, 'fr')).toBe('+45 pts');
    expect(formatRulePointsRange(rangeRule, 'en')).toBe('+100–220 pts');
  });
});
