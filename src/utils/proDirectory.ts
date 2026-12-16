/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ExpertGuide, ProReview } from '../types';

export type ProDirectorySpecialtyFilter =
  | 'all'
  | 'guide'
  | 'ornithologue'
  | 'botaniste'
  | 'faune'
  | 'flore'
  | 'photographe';

export type ProDirectoryAvailabilityFilter =
  | 'all'
  | 'DISPONIBLE'
  | 'SUR_DEMANDE_24H'
  | 'COMPLET';

export type ProDirectoryAnpnFilter = 'all' | 'certified' | 'uncertified';

export interface ProDirectoryFilterState {
  searchQuery: string;
  specialty: ProDirectorySpecialtyFilter;
  availability: ProDirectoryAvailabilityFilter;
  anpn: ProDirectoryAnpnFilter;
}

export interface ProRatingSummary {
  averageRating: number;
  reviewsCount: number;
  reviews: ProReview[];
}

export function computeProRatingSummary(
  expert: Pick<ExpertGuide, 'id' | 'rating' | 'reviewsCount'>,
  allReviews: ProReview[]
): ProRatingSummary {
  const expertReviews = allReviews.filter((r) => r.expertId === expert.id);
  if (expertReviews.length === 0) {
    return {
      averageRating: expert.reviewsCount > 0 ? Number(expert.rating.toFixed(1)) : 0,
      reviewsCount: expert.reviewsCount || 0,
      reviews: [],
    };
  }
  const total = expertReviews.reduce(
    (sum, item) => sum + Math.min(5, Math.max(1, Number(item.rating) || 5)),
    0
  );
  return {
    averageRating: Number((total / expertReviews.length).toFixed(1)),
    reviewsCount: expertReviews.length,
    reviews: expertReviews,
  };
}

export function matchesProSpecialty(
  expert: ExpertGuide,
  filter: ProDirectorySpecialtyFilter
): boolean {
  if (filter === 'all') return true;
  const spec = expert.specialty;
  const corpus = [
    expert.title,
    expert.bio,
    ...expert.expertiseTags,
  ]
    .join(' ')
    .toLowerCase();

  switch (filter) {
    case 'guide':
      return (
        spec === 'guide_anpn' ||
        spec === 'ecoguide' ||
        corpus.includes('guide') ||
        corpus.includes('écoguide') ||
        corpus.includes('randonn')
      );
    case 'ornithologue':
      return (
        spec === 'ornithologue' ||
        corpus.includes('ornitho') ||
        corpus.includes('oiseau') ||
        corpus.includes('bird')
      );
    case 'botaniste':
      return (
        spec === 'botaniste' ||
        corpus.includes('botan')
      );
    case 'faune':
      return (
        spec === 'pisteur' ||
        spec === 'ornithologue' ||
        spec === 'photographe' ||
        corpus.includes('faune') ||
        corpus.includes('pistage') ||
        corpus.includes('éléphant') ||
        corpus.includes('gorille') ||
        corpus.includes('tortue') ||
        corpus.includes('wildlife')
      );
    case 'flore':
      return (
        spec === 'botaniste' ||
        corpus.includes('flore') ||
        corpus.includes('botani') ||
        corpus.includes('orchid') ||
        corpus.includes('plante') ||
        corpus.includes('pharmacop') ||
        corpus.includes('okoumé') ||
        corpus.includes('flora')
      );
    case 'photographe':
      return (
        spec === 'photographe' ||
        corpus.includes('photo') ||
        corpus.includes('affût')
      );
    default:
      return true;
  }
}

export function filterProfessionals(
  experts: ExpertGuide[],
  filters: ProDirectoryFilterState
): ExpertGuide[] {
  const q = filters.searchQuery.trim().toLowerCase();

  return experts.filter((exp) => {
    if (!matchesProSpecialty(exp, filters.specialty)) return false;

    if (filters.availability !== 'all' && exp.availability !== filters.availability) {
      return false;
    }

    if (filters.anpn === 'certified' && !exp.anpnCertified) return false;
    if (filters.anpn === 'uncertified' && exp.anpnCertified) return false;

    if (q) {
      const searchable = [
        exp.name,
        exp.title,
        exp.anpnLicense,
        exp.bio,
        ...exp.expertiseTags,
        ...exp.parks,
        ...exp.languages,
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(q)) return false;
    }

    return true;
  });
}
