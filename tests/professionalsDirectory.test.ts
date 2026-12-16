/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import { INITIAL_EXPERTS, INITIAL_PRO_REVIEWS } from '../src/data/mockData';
import { proProfileToExpertGuide } from '../src/data/partnerSpecialties';
import { localizeGuide } from '../src/i18n/catalogTranslations';
import {
  computeProRatingSummary,
  filterProfessionals,
} from '../src/utils/proDirectory';
import type { ProfessionalProfile, ProReview } from '../src/types';

describe('Professionals Directory (Guides, Ornithologues, Botanistes, Faune, Flore)', () => {
  it('provides unique non-Unsplash portraits, outings counts, availability, and both ANPN and independent pros', () => {
    expect(INITIAL_EXPERTS.length).toBeGreaterThanOrEqual(6);

    const photos = INITIAL_EXPERTS.map((e) => e.photo);
    expect(new Set(photos).size).toBe(INITIAL_EXPERTS.length);
    for (const exp of INITIAL_EXPERTS) {
      expect(exp.photo).not.toContain('unsplash.com');
      expect(exp.outingsCount).toBeGreaterThan(0);
      expect(['DISPONIBLE', 'SUR_DEMANDE_24H', 'COMPLET']).toContain(exp.availability);
    }

    expect(INITIAL_EXPERTS.some((e) => e.anpnCertified && e.anpnLicense.startsWith('ANPN-'))).toBe(true);
    expect(INITIAL_EXPERTS.some((e) => !e.anpnCertified && e.anpnLicense === '')).toBe(true);
  });

  it('filters professionals accurately by specialty, availability, ANPN certification, and query', () => {
    const ornithologists = filterProfessionals(INITIAL_EXPERTS, {
      searchQuery: '',
      specialty: 'ornithologue',
      availability: 'all',
      anpn: 'all',
    });
    expect(ornithologists.map((e) => e.id)).toContain('exp-3');

    const botanists = filterProfessionals(INITIAL_EXPERTS, {
      searchQuery: '',
      specialty: 'botaniste',
      availability: 'all',
      anpn: 'all',
    });
    expect(botanists.map((e) => e.id)).toEqual(expect.arrayContaining(['exp-1', 'exp-5']));

    const flora = filterProfessionals(INITIAL_EXPERTS, {
      searchQuery: '',
      specialty: 'flore',
      availability: 'all',
      anpn: 'all',
    });
    expect(flora.map((e) => e.id)).toEqual(expect.arrayContaining(['exp-1', 'exp-5']));

    const fauna = filterProfessionals(INITIAL_EXPERTS, {
      searchQuery: '',
      specialty: 'faune',
      availability: 'all',
      anpn: 'all',
    });
    expect(fauna.map((e) => e.id)).toEqual(expect.arrayContaining(['exp-2', 'exp-3', 'exp-4', 'exp-6']));

    const nonAnpnAvailable = filterProfessionals(INITIAL_EXPERTS, {
      searchQuery: '',
      specialty: 'all',
      availability: 'DISPONIBLE',
      anpn: 'uncertified',
    });
    expect(nonAnpnAvailable.map((e) => e.id)).toEqual(['exp-5']);

    const fullUnavailable = filterProfessionals(INITIAL_EXPERTS, {
      searchQuery: '',
      specialty: 'all',
      availability: 'COMPLET',
      anpn: 'all',
    });
    expect(fullUnavailable.map((e) => e.id)).toEqual(['exp-6']);
  });

  it('computes dynamic average rating and comment counts from reviews', () => {
    const exp5Summary = computeProRatingSummary(INITIAL_EXPERTS[4], INITIAL_PRO_REVIEWS);
    expect(exp5Summary.reviewsCount).toBe(2);
    expect(exp5Summary.averageRating).toBe(4.5);

    const addedReview: ProReview = {
      id: 'prorev-test-1',
      expertId: 'exp-5',
      userId: 'user-abc',
      authorName: 'Test Explorer',
      rating: 5,
      comment: 'Excellente sortie flore dans la forêt.',
      createdAtLabel: "Aujourd'hui",
    };
    const updatedSummary = computeProRatingSummary(INITIAL_EXPERTS[4], [
      addedReview,
      ...INITIAL_PRO_REVIEWS,
    ]);
    expect(updatedSummary.reviewsCount).toBe(3);
    expect(updatedSummary.averageRating).toBe(4.7);
  });

  it('maps ProfessionalProfile cleanly for both ANPN-certified and independent pros without Unsplash', () => {
    const independentProfile: ProfessionalProfile = {
      id: 'pro-indep-1',
      ownerUserId: 'uid-indep',
      displayName: 'Mireille Nzamba',
      specialty: 'botaniste',
      title: 'Botaniste · Flore littorale',
      anpnCertified: false,
      outingsCount: 24,
      certifications: ['Secourisme'],
      parks: ['Cap Estérias'],
      languages: ['Français'],
      expertiseTags: ['Flore', 'Orchidées'],
      dayRate: 25000,
      availability: 'DISPONIBLE',
      bio: 'Accompagnatrice botanique indépendante sur la côte de Libreville.',
      status: 'ACTIVE',
      createdAtLabel: "Aujourd'hui",
    };

    const mapped = proProfileToExpertGuide(independentProfile);
    expect(mapped.anpnCertified).toBe(false);
    expect(mapped.anpnLicense).toBe('');
    expect(mapped.outingsCount).toBe(24);
    expect(mapped.specialty).toBe('botaniste');
    expect(mapped.photo).not.toContain('unsplash.com');

    const localizedEn = localizeGuide(INITIAL_EXPERTS[4], 'en');
    expect(localizedEn.anpnCertified).toBe(false);
    expect(localizedEn.outingsCount).toBe(63);
    expect(localizedEn.photo).toBe(INITIAL_EXPERTS[4].photo);
  });
});
