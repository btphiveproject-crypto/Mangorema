/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import {
  ECO_PILLAR_FILTERS,
  GABON_ECO_ORGANIZATIONS,
  filterEcoOrganizations,
  formatEcoOrgKindLabel,
  formatEcoPillarLabel,
  localizeEcoOrganization,
  localizeEcoOrganizationActivity,
} from '../src/data/ecoOrganizations';
import { sanitizeSafeHttpUrl } from '../src/utils/urlSecurity';

describe('NGOs & Associations: Species Protection, Preservation, Cleanup & Tourism', () => {
  it('includes organizations and activities covering all 4 domains and local associations in Gabon', () => {
    expect(GABON_ECO_ORGANIZATIONS.length).toBeGreaterThanOrEqual(11);
    expect(ECO_PILLAR_FILTERS.map((f) => f.id)).toEqual([
      'ALL',
      'WILDLIFE_PROTECTION',
      'ECOLOGY',
      'CLEANUP',
      'SUSTAINABLE_TOURISM',
    ]);

    const ecoOrgs = filterEcoOrganizations(GABON_ECO_ORGANIZATIONS, { pillar: 'ECOLOGY' });
    const wildlifeOrgs = filterEcoOrganizations(GABON_ECO_ORGANIZATIONS, {
      pillar: 'WILDLIFE_PROTECTION',
    });
    const cleanupOrgs = filterEcoOrganizations(GABON_ECO_ORGANIZATIONS, {
      pillar: 'CLEANUP',
    });
    const tourismOrgs = filterEcoOrganizations(GABON_ECO_ORGANIZATIONS, {
      pillar: 'SUSTAINABLE_TOURISM',
    });
    const associations = filterEcoOrganizations(GABON_ECO_ORGANIZATIONS, {
      orgKind: 'ASSOCIATION',
    });

    expect(ecoOrgs.length).toBeGreaterThanOrEqual(6);
    expect(wildlifeOrgs.length).toBeGreaterThanOrEqual(5);
    expect(cleanupOrgs.length).toBeGreaterThanOrEqual(4);
    expect(tourismOrgs.length).toBeGreaterThanOrEqual(4);
    expect(associations.length).toBeGreaterThanOrEqual(3);

    for (const org of GABON_ECO_ORGANIZATIONS) {
      expect(org.activities.length).toBeGreaterThanOrEqual(1);
      expect(org.activeParkIds.length).toBeGreaterThanOrEqual(1);
      expect(org.visitorGuidelines.length).toBeGreaterThanOrEqual(1);
      if (org.websiteUrl) {
        expect(sanitizeSafeHttpUrl(org.websiteUrl)).toBeDefined();
      }
    }
  });

  it('filters organizations accurately by pillar, orgKind, parkId, and searchQuery', () => {
    const pongaraWildlife = filterEcoOrganizations(GABON_ECO_ORGANIZATIONS, {
      pillar: 'WILDLIFE_PROTECTION',
      parkId: 'denis',
    });
    expect(pongaraWildlife.some((o) => o.id === 'org-anpn')).toBe(true);
    expect(pongaraWildlife.some((o) => o.id === 'org-asf')).toBe(true);

    const beachCleanups = filterEcoOrganizations(GABON_ECO_ORGANIZATIONS, {
      pillar: 'CLEANUP',
      orgKind: 'ASSOCIATION',
    });
    expect(beachCleanups.some((o) => o.id === 'org-gabon-propre')).toBe(true);
    expect(beachCleanups.some((o) => o.id === 'org-akanda-mangrove')).toBe(true);

    const turtleSearch = filterEcoOrganizations(GABON_ECO_ORGANIZATIONS, {
      searchQuery: 'tortues luth',
    });
    expect(turtleSearch.some((o) => o.id === 'org-asf')).toBe(true);
    expect(turtleSearch.some((o) => o.id === 'org-agatour')).toBe(false);

    const emptySearch = filterEcoOrganizations(GABON_ECO_ORGANIZATIONS, {
      searchQuery: 'nonexistent-keyword-xyz',
    });
    expect(emptySearch).toHaveLength(0);
  });

  it('localizes organizations, activities, and pillar/kind labels across FR, EN, and AR', () => {
    const anpn = GABON_ECO_ORGANIZATIONS.find((o) => o.id === 'org-anpn');
    expect(anpn).toBeDefined();
    if (!anpn) return;

    const fr = localizeEcoOrganization(anpn, 'fr');
    const en = localizeEcoOrganization(anpn, 'en');
    const ar = localizeEcoOrganization(anpn, 'ar');

    expect(fr.kindLabel).toBe('Organisme public');
    expect(en.kindLabel).toBe('Public Agency');
    expect(ar.kindLabel).toBe('هيئة وطنية');

    expect(fr.localizedMission.length).toBeGreaterThan(20);
    expect(en.localizedMission.length).toBeGreaterThan(20);
    expect(ar.localizedMission.length).toBeGreaterThan(10);

    const act = anpn.activities[0];
    const actEn = localizeEcoOrganizationActivity(act, 'en');
    expect(actEn.pillarLabel).toBe('Species Protection');
    expect(actEn.localizedTitle).toContain('Eco-ranger');

    expect(formatEcoPillarLabel('CLEANUP', 'fr')).toBe('Nettoyage');
    expect(formatEcoPillarLabel('ECOLOGY', 'fr')).toBe('Préservation');
    expect(formatEcoPillarLabel('SUSTAINABLE_TOURISM', 'fr')).toBe('Tourisme durable');
    expect(formatEcoOrgKindLabel('ASSOCIATION', 'fr')).toBe('Association locale');
    expect(formatEcoOrgKindLabel('LOCAL_NGO', 'en')).toBe('Gabonese NGO');
  });
});
