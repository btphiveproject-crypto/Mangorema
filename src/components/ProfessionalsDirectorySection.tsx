/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  Award,
  Binoculars,
  Calendar,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Cloud,
  Compass,
  Footprints,
  Leaf,
  Loader2,
  LogIn,
  MapPin,
  MessageSquare,
  PawPrint,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sprout,
  Star,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import type { AppLanguage, ExpertGuide, ProReview } from '../types';
import { CategoryIcon } from './CategoryIcon';
import { sanitizeImageUrl } from '../utils/urlSecurity';
import { localizeGuide } from '../i18n/catalogTranslations';
import {
  computeProRatingSummary,
  filterProfessionals,
  ProDirectoryAnpnFilter,
  ProDirectoryAvailabilityFilter,
  ProDirectorySpecialtyFilter,
} from '../utils/proDirectory';

interface ProfessionalsDirectorySectionProps {
  experts: ExpertGuide[];
  proReviews: ProReview[];
  lang: AppLanguage;
  locale: string;
  tr: <T>(fr: T, en: T, ar: T) => T;
  authUser?: { uid: string; email: string | null; displayName: string | null; photoURL: string | null } | null;
  onSignInGoogle?: () => void;
  onBookExpert?: (expert: ExpertGuide, preselectedDate?: string) => void;
  onAddProReview?: (payload: {
    expertId: string;
    rating: number;
    comment: string;
    outingDate?: string;
  }) => Promise<void>;
  onDeleteProReview?: (reviewId: string) => Promise<void>;
}

export const ProfessionalsDirectorySection: React.FC<ProfessionalsDirectorySectionProps> = ({
  experts,
  proReviews,
  lang,
  locale,
  tr,
  authUser,
  onSignInGoogle,
  onBookExpert,
  onAddProReview,
  onDeleteProReview,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState<ProDirectorySpecialtyFilter>('all');
  const [availabilityFilter, setAvailabilityFilter] = useState<ProDirectoryAvailabilityFilter>('all');
  const [anpnFilter, setAnpnFilter] = useState<ProDirectoryAnpnFilter>('all');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [brokenPhotos, setBrokenPhotos] = useState<Record<string, boolean>>({});
  const [openReviewsExpertId, setOpenReviewsExpertId] = useState<string | null>(null);

  // Per-expert review composer state
  const [ratingByExpert, setRatingByExpert] = useState<Record<string, number>>({});
  const [commentByExpert, setCommentByExpert] = useState<Record<string, string>>({});
  const [outingDateByExpert, setOutingDateByExpert] = useState<Record<string, string>>({});
  const [submittingExpertId, setSubmittingExpertId] = useState<string | null>(null);
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);
  const [feedbackByExpert, setFeedbackByExpert] = useState<
    Record<string, { type: 'ok' | 'err'; text: string }>
  >({});

  const filteredExperts = useMemo(() => {
    const base = filterProfessionals(experts, {
      searchQuery,
      specialty: specialtyFilter,
      availability: availabilityFilter,
      anpn: anpnFilter,
    });
    if (!dateFilter) return base;
    return base.filter((exp) =>
      exp.availableDates && exp.availableDates.length > 0
        ? exp.availableDates.includes(dateFilter)
        : exp.availability !== 'COMPLET'
    );
  }, [experts, searchQuery, specialtyFilter, availabilityFilter, anpnFilter, dateFilter]);

  const summaryCounts = useMemo(() => {
    const certified = experts.filter((e) => e.anpnCertified).length;
    const available = experts.filter((e) => e.availability === 'DISPONIBLE').length;
    return { total: experts.length, certified, available };
  }, [experts]);

  const specialtyOptions: Array<{
    id: ProDirectorySpecialtyFilter;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'all',
      label: tr('Tous', 'All', 'الكل'),
      icon: <Users className="w-3.5 h-3.5" />,
    },
    {
      id: 'guide',
      label: tr('Guide', 'Guide', 'مرشد'),
      icon: <Compass className="w-3.5 h-3.5" />,
    },
    {
      id: 'ornithologue',
      label: tr('Ornithologue', 'Ornithologist', 'علم الطيور'),
      icon: <Binoculars className="w-3.5 h-3.5" />,
    },
    {
      id: 'botaniste',
      label: tr('Botaniste', 'Botanist', 'علم النبات'),
      icon: <Sprout className="w-3.5 h-3.5" />,
    },
    {
      id: 'faune',
      label: tr('Faune', 'Wildlife', 'الحياة البرية'),
      icon: <PawPrint className="w-3.5 h-3.5" />,
    },
    {
      id: 'flore',
      label: tr('Flore', 'Flora', 'النباتات'),
      icon: <Leaf className="w-3.5 h-3.5" />,
    },
    {
      id: 'photographe',
      label: tr('Photo', 'Photo', 'تصوير'),
      icon: <Camera className="w-3.5 h-3.5" />,
    },
  ];

  const getAvailabilityUi = (availability: ExpertGuide['availability']) => {
    if (availability === 'DISPONIBLE') {
      return {
        label: tr('Disponible', 'Available', 'متاح'),
        badgeClass:
          'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500/40 text-emerald-800 dark:text-emerald-300',
        noteClass: 'text-emerald-700 dark:text-emerald-400',
        icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
      };
    }
    if (availability === 'SUR_DEMANDE_24H') {
      return {
        label: tr('Sur demande 24h', 'On request 24h', 'عند الطلب 24س'),
        badgeClass:
          'bg-amber-50 dark:bg-amber-950/50 border-amber-500/40 text-amber-800 dark:text-amber-300',
        noteClass: 'text-amber-700 dark:text-amber-400',
        icon: <Clock className="w-3.5 h-3.5 shrink-0" />,
      };
    }
    return {
      label: tr('Complet', 'Unavailable', 'مكتمل'),
      badgeClass:
        'bg-rose-50 dark:bg-rose-950/50 border-rose-500/40 text-rose-800 dark:text-rose-300',
      noteClass: 'text-rose-700 dark:text-rose-400',
      icon: <XCircle className="w-3.5 h-3.5 shrink-0" />,
    };
  };

  const handleSubmitReview = async (e: React.FormEvent, expertId: string) => {
    e.preventDefault();
    if (!onAddProReview) return;
    const rating = ratingByExpert[expertId] || 5;
    const comment = (commentByExpert[expertId] || '').trim();
    const outingDate = (outingDateByExpert[expertId] || '').trim();

    if (comment.length < 3) {
      setFeedbackByExpert((prev) => ({
        ...prev,
        [expertId]: {
          type: 'err',
          text: tr(
            'Veuillez écrire au moins 3 caractères.',
            'Please write at least 3 characters.',
            'يرجى كتابة 3 أحرف على الأقل.'
          ),
        },
      }));
      return;
    }

    setSubmittingExpertId(expertId);
    setFeedbackByExpert((prev) => {
      const next = { ...prev };
      delete next[expertId];
      return next;
    });

    try {
      await onAddProReview({
        expertId,
        rating,
        comment,
        outingDate: outingDate || undefined,
      });
      setCommentByExpert((prev) => ({ ...prev, [expertId]: '' }));
      setOutingDateByExpert((prev) => ({ ...prev, [expertId]: '' }));
      setFeedbackByExpert((prev) => ({
        ...prev,
        [expertId]: {
          type: 'ok',
          text: tr(
            'Votre note et commentaire ont été enregistrés.',
            'Your rating and comment have been saved.',
            'تم حفظ تقييمك وتعليقك.'
          ),
        },
      }));
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : tr(
              'Impossible d’enregistrer votre commentaire.',
              'Unable to save your comment.',
              'تعذر حفظ تعليقك.'
            );
      setFeedbackByExpert((prev) => ({
        ...prev,
        [expertId]: { type: 'err', text: msg },
      }));
    } finally {
      setSubmittingExpertId(null);
    }
  };

  const handleDeleteReview = async (reviewId: string, expertId: string) => {
    if (!onDeleteProReview) return;
    setDeletingReviewId(reviewId);
    try {
      await onDeleteProReview(reviewId);
      setFeedbackByExpert((prev) => ({
        ...prev,
        [expertId]: {
          type: 'ok',
          text: tr('Commentaire supprimé.', 'Comment deleted.', 'تم حذف التعليق.'),
        },
      }));
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : tr('Erreur lors de la suppression.', 'Error while deleting.', 'خطأ أثناء الحذف.');
      setFeedbackByExpert((prev) => ({
        ...prev,
        [expertId]: { type: 'err', text: msg },
      }));
    } finally {
      setDeletingReviewId(null);
    }
  };

  return (
    <section
      aria-label={tr('Annuaire des Professionnels', 'Professionals Directory', 'دليل المحترفين')}
      className="space-y-4 pt-2 border-t border-stone-200 dark:border-white/10"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <CategoryIcon category="guides" size="md" />
          <div className="min-w-0">
            <h3 className="font-serif-display font-bold text-lg text-slate-900 dark:text-white">
              {tr('Annuaire des Professionnels', 'Professionals Directory', 'دليل المحترفين')} ({filteredExperts.length})
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {tr(
                'Guides, ornithologues, botanistes, spécialistes faune & flore · Certification ANPN, sorties et avis vérifiés',
                'Guides, ornithologists, botanists, wildlife & flora specialists · ANPN status, outings count & reviews',
                'مرشدون وعلماء طيور ونبات ومختصون في الحياة البرية · اعتماد ANPN وعدد الرحلات والتقييمات'
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] tabular-nums">
          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-500/35 text-emerald-800 dark:text-emerald-300 font-semibold flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            {summaryCounts.certified} {tr('Certifiés ANPN', 'ANPN Certified', 'معتمد ANPN')}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-stone-100 dark:bg-slate-900 border border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-300 font-semibold">
            {summaryCounts.available} {tr('Disponibles', 'Available', 'متاح')}
          </span>
        </div>
      </div>

      {/* Search & Filters Panel */}
      <div className="glass-card border border-white/60 dark:border-white/10 rounded-2xl p-3 space-y-2.5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          {/* Search Input */}
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tr(
                'Nom, botaniste, parc, ANPN...',
                'Name, botanist, park, ANPN...',
                'اسم، مختص، محمية، ANPN...'
              )}
              className="w-full min-h-[42px] ps-9 pe-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Specific Date Calendar Filter */}
          <div className="md:col-span-2">
            <label className="sr-only" htmlFor="pro-date-filter">
              {tr('Filtrer par date', 'Filter by date', 'التصفية حسب التاريخ')}
            </label>
            <input
              id="pro-date-filter"
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              title={tr('Filtrer par date disponible', 'Filter by available date', 'التصفية حسب التاريخ المتاح')}
              className="w-full min-h-[42px] px-2.5 py-2 rounded-xl bg-white dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs font-mono text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Availability Filter */}
          <div className="md:col-span-3">
            <label className="sr-only" htmlFor="pro-availability-filter">
              {tr('Disponibilité', 'Availability', 'التوفر')}
            </label>
            <select
              id="pro-availability-filter"
              value={availabilityFilter}
              onChange={(e) =>
                setAvailabilityFilter(e.target.value as ProDirectoryAvailabilityFilter)
              }
              className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-500"
            >
              <option value="all">{tr('Toutes disponibilités', 'All availability', 'كل حالات التوفر')}</option>
              <option value="DISPONIBLE">{tr('Disponible immédiatement', 'Available now', 'متاح الآن')}</option>
              <option value="SUR_DEMANDE_24H">{tr('Sur demande 24h', 'On request 24h', 'عند الطلب 24س')}</option>
              <option value="COMPLET">{tr('Complet', 'Unavailable', 'مكتمل')}</option>
            </select>
          </div>

          {/* ANPN Certification Filter */}
          <div className="md:col-span-3">
            <label className="sr-only" htmlFor="pro-anpn-filter">
              {tr('Certification ANPN', 'ANPN Certification', 'اعتماد ANPN')}
            </label>
            <select
              id="pro-anpn-filter"
              value={anpnFilter}
              onChange={(e) => setAnpnFilter(e.target.value as ProDirectoryAnpnFilter)}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-stone-200 dark:border-white/10 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-500"
            >
              <option value="all">{tr('ANPN : Tous statuts', 'ANPN: All statuses', 'ANPN: الكل')}</option>
              <option value="certified">{tr('Certifiés ANPN uniquement', 'ANPN Certified only', 'معتمد ANPN فقط')}</option>
              <option value="uncertified">{tr('Non certifiés ANPN / Indépendants', 'Non-ANPN / Independent', 'مستقل / غير معتمد ANPN')}</option>
            </select>
          </div>
        </div>

        {/* Specialty Tabs */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {specialtyOptions.map((opt) => {
            const active = specialtyFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSpecialtyFilter(opt.id)}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition ${
                  active
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                    : 'bg-white/80 dark:bg-slate-950/70 border border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {opt.icon}
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty State */}
      {filteredExperts.length === 0 ? (
        <div className="glass-card border border-stone-200 dark:border-white/10 rounded-2xl p-6 text-center space-y-2">
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            {tr(
              'Aucun professionnel ne correspond à ces critères.',
              'No professionals match these filters.',
              'لا يوجد محترفون يطابقون هذه المعايير.'
            )}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSpecialtyFilter('all');
              setAvailabilityFilter('all');
              setAnpnFilter('all');
              setDateFilter('');
            }}
            className="min-h-[40px] px-4 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold"
          >
            {tr('Réinitialiser les filtres', 'Reset filters', 'إعادة ضبط الفلاتر')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredExperts.map((rawExpert) => {
            const expert = localizeGuide(rawExpert, lang);
            const ratingSummary = computeProRatingSummary(expert, proReviews);
            const availUi = getAvailabilityUi(expert.availability);
            const safePhoto = expert.photo ? sanitizeImageUrl(expert.photo) : '';
            const isReviewsOpen = openReviewsExpertId === expert.id;
            const activeRating = ratingByExpert[expert.id] || 5;
            const activeComment = commentByExpert[expert.id] || '';
            const activeOutingDate = outingDateByExpert[expert.id] || '';
            const feedback = feedbackByExpert[expert.id];
            const isSubmitting = submittingExpertId === expert.id;

            return (
              <article
                key={expert.id}
                className="glass-card border border-white/60 dark:border-white/12 hover:border-amber-500/45 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3.5 transition"
              >
                <div className="space-y-3">
                  {/* Top Row: Portrait, Identity, Day Rate */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="relative shrink-0">
                        {safePhoto && !brokenPhotos[expert.id] ? (
                          <img
                            src={safePhoto}
                            alt={expert.name}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setBrokenPhotos((prev) => ({ ...prev, [expert.id]: true }))
                            }
                            className="w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-2xl object-cover border-2 border-amber-500/60 shadow-sm"
                          />
                        ) : (
                          <div className="w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-2xl copper-gradient text-slate-950 font-serif-display font-black text-lg flex items-center justify-center border-2 border-amber-500/60 shadow-sm">
                            {expert.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                            {expert.name}
                          </h4>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-bold ${availUi.badgeClass}`}
                          >
                            {availUi.icon}
                            <span>{availUi.label}</span>
                          </span>
                        </div>

                        <p className="text-xs text-amber-800 dark:text-amber-400 font-semibold">
                          {expert.title}
                        </p>

                        {/* ANPN Certification Status + Outings Count + Rating */}
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          {expert.anpnCertified ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-500/40 text-emerald-800 dark:text-emerald-300 font-bold">
                              <ShieldCheck className="w-3 h-3 shrink-0" />
                              <span>
                                {tr('Certifié ANPN', 'ANPN Certified', 'معتمد ANPN')}
                                {expert.anpnLicense ? ` · ${expert.anpnLicense}` : ''}
                              </span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-stone-100 dark:bg-slate-800/80 border border-stone-300 dark:border-white/15 text-slate-700 dark:text-slate-300 font-semibold">
                              <ShieldAlert className="w-3 h-3 shrink-0 text-slate-500 dark:text-slate-400" />
                              <span>
                                {tr('Non certifié ANPN · Indépendant', 'Not ANPN certified · Independent', 'مستقل · غير معتمد ANPN')}
                              </span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-end shrink-0">
                      <span className="text-base font-black text-amber-700 dark:text-amber-400 font-mono tabular-nums block">
                        {expert.dayRate.toLocaleString(locale)} F
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                        {tr('/ jour', '/ day', '/ يوم')}
                      </span>
                    </div>
                  </div>

                  {/* Key Metrics Strip: Outings Count, Rating, Languages */}
                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-stone-50 dark:bg-slate-950/75 border border-stone-200 dark:border-white/10 p-2.5 text-xs">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Footprints className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <div className="min-w-0">
                        <span className="font-black text-slate-900 dark:text-white tabular-nums block leading-tight">
                          {expert.outingsCount}
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">
                          {tr('sorties actives', 'outings', 'رحلات منجزة')}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 min-w-0">
                      <Star className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400 fill-current shrink-0" />
                      <div className="min-w-0">
                        <span className="font-black text-slate-900 dark:text-white tabular-nums block leading-tight">
                          {ratingSummary.reviewsCount > 0 ? ratingSummary.averageRating.toFixed(1) : '—'}
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate tabular-nums">
                          ({ratingSummary.reviewsCount} {tr('avis', 'reviews', 'تقييمات')})
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 min-w-0">
                      <Award className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900 dark:text-white block leading-tight truncate">
                          {expert.languages.slice(0, 2).join(', ')}
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">
                          {tr('langues', 'languages', 'لغات')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Bio */}
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {expert.bio}
                  </p>

                  {/* Parks & Expertise */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                      <MapPin className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span className="truncate">{expert.parks.join(' · ')}</span>
                    </div>
                    <p className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
                      {expert.expertiseTags.join(' · ')}
                    </p>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="pt-3 border-t border-stone-200 dark:border-white/10 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className={`flex items-center gap-1.5 text-[11px] font-semibold ${availUi.noteClass}`}>
                      {availUi.icon}
                      <span>{expert.availabilityNote}</span>
                    </div>
                  </div>

                  {expert.availableDates && expert.availableDates.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                        {tr('Créneaux :', 'Slots:', 'المواعيد:')}
                      </span>
                      {expert.availableDates.slice(0, 4).map((iso) => (
                        <button
                          key={iso}
                          type="button"
                          onClick={() => onBookExpert?.(expert, iso)}
                          className="px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-500/35 text-emerald-800 dark:text-emerald-300 font-mono text-[10px] font-bold tabular-nums hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition"
                        >
                          {iso.slice(5)}
                        </button>
                      ))}
                      {expert.availableDates.length > 4 && (
                        <span className="text-[10px] font-mono text-slate-500 tabular-nums">
                          +{expert.availableDates.length - 4}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenReviewsExpertId(isReviewsOpen ? null : expert.id)
                      }
                      className="min-h-[44px] px-3 py-2 rounded-xl bg-stone-100 dark:bg-slate-900 hover:bg-stone-200 dark:hover:bg-slate-800 border border-stone-200 dark:border-white/10 text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 transition"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      <span className="tabular-nums">
                        {tr(
                          `Notes & Commentaires (${ratingSummary.reviewsCount})`,
                          `Ratings & Comments (${ratingSummary.reviewsCount})`,
                          `التقييمات والتعليقات (${ratingSummary.reviewsCount})`
                        )}
                      </span>
                      {isReviewsOpen ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onBookExpert && onBookExpert(expert)}
                      className={`min-h-[44px] px-4 py-2 font-black rounded-xl text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-sm active:scale-95 transition shrink-0 ${
                        expert.availability === 'COMPLET'
                          ? 'bg-stone-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-stone-300 dark:border-white/15'
                          : 'copper-gradient text-slate-950'
                      }`}
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>
                        {expert.availability === 'COMPLET'
                          ? tr('Demander prochaine date', 'Request next slot', 'طلب موعد قادم')
                          : tr('Réserver ce Pro', 'Book this Pro', 'احجز الآن')}
                      </span>
                    </button>
                  </div>

                  {/* Expandable Reviews & Comments Panel */}
                  {isReviewsOpen && (
                    <div className="pt-2 space-y-3 border-t border-stone-200 dark:border-white/10">
                      {/* Existing Comments */}
                      {ratingSummary.reviews.length === 0 ? (
                        <div className="bg-stone-50 dark:bg-slate-950/70 border border-stone-200 dark:border-white/10 rounded-xl p-3 text-center text-xs text-slate-600 dark:text-slate-400">
                          {tr(
                            'Aucun commentaire pour le moment. Soyez le premier à noter ce professionnel.',
                            'No comments yet. Be the first to rate this professional.',
                            'لا توجد تعليقات حتى الآن. كن أول من يقيم هذا المحترف.'
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-56 overflow-y-auto no-scrollbar pe-0.5">
                          {ratingSummary.reviews.map((rev) => {
                            const isOwn = Boolean(authUser && authUser.uid === rev.userId);
                            const safeRevAvatar = sanitizeImageUrl(rev.authorAvatar);
                            return (
                              <div
                                key={rev.id}
                                className="bg-stone-50 dark:bg-slate-950/80 border border-stone-200 dark:border-white/10 rounded-xl p-2.5 space-y-1.5"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex items-center gap-2 min-w-0">
                                    {safeRevAvatar ? (
                                      <img
                                        src={safeRevAvatar}
                                        alt={rev.authorName}
                                        referrerPolicy="no-referrer"
                                        className="w-6 h-6 rounded-full object-cover border border-amber-500/40 shrink-0"
                                      />
                                    ) : (
                                      <div className="w-6 h-6 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-800 dark:text-amber-300 flex items-center justify-center text-[10px] font-bold shrink-0">
                                        {rev.authorName.charAt(0).toUpperCase()}
                                      </div>
                                    )}
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5">
                                        <strong className="text-xs text-slate-900 dark:text-white truncate">
                                          {rev.authorName}
                                        </strong>
                                        {rev.isSynced && (
                                          <span className="text-[9px] text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-0.5 shrink-0">
                                            <Cloud className="w-2.5 h-2.5" />
                                            {tr('Vérifié', 'Synced', 'موثق')}
                                          </span>
                                        )}
                                      </div>
                                      <span className="text-[10px] text-slate-500 block">
                                        {rev.outingDate ? `${rev.outingDate} · ` : ''}
                                        {rev.createdAtLabel}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <div className="flex items-center gap-0.5">
                                      {[1, 2, 3, 4, 5].map((starVal) => (
                                        <Star
                                          key={starVal}
                                          className={`w-3 h-3 ${
                                            starVal <= rev.rating
                                              ? 'text-amber-500 dark:text-amber-400 fill-current'
                                              : 'text-slate-300 dark:text-slate-700'
                                          }`}
                                        />
                                      ))}
                                    </div>
                                    {isOwn && onDeleteProReview && (
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteReview(rev.id, expert.id)}
                                        disabled={deletingReviewId === rev.id}
                                        className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition"
                                        title={tr('Supprimer mon avis', 'Delete my comment', 'حذف تعليقي')}
                                      >
                                        {deletingReviewId === rev.id ? (
                                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        ) : (
                                          <Trash2 className="w-3.5 h-3.5" />
                                        )}
                                      </button>
                                    )}
                                  </div>
                                </div>
                                <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                                  {rev.comment}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Add Rating & Comment Form */}
                      {onAddProReview && (
                        <form
                          onSubmit={(e) => handleSubmitReview(e, expert.id)}
                          className="bg-white dark:bg-slate-950 border border-amber-500/35 rounded-xl p-3 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-900 dark:text-white">
                              {tr('Noter & commenter', 'Rate & comment', 'تقييم وتعليق')}
                            </span>
                            <div className="flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map((starVal) => (
                                <button
                                  key={starVal}
                                  type="button"
                                  onClick={() =>
                                    setRatingByExpert((prev) => ({
                                      ...prev,
                                      [expert.id]: starVal,
                                    }))
                                  }
                                  className="p-0.5 transition active:scale-90"
                                  aria-label={`${starVal}/5`}
                                >
                                  <Star
                                    className={`w-4 h-4 ${
                                      starVal <= activeRating
                                        ? 'text-amber-500 dark:text-amber-400 fill-current'
                                        : 'text-slate-300 dark:text-slate-600'
                                    }`}
                                  />
                                </button>
                              ))}
                              <span className="text-[11px] font-mono font-bold text-amber-700 dark:text-amber-400 ms-1 tabular-nums">
                                {activeRating}/5
                              </span>
                            </div>
                          </div>

                          <textarea
                            rows={2}
                            maxLength={400}
                            value={activeComment}
                            onChange={(e) =>
                              setCommentByExpert((prev) => ({
                                ...prev,
                                [expert.id]: e.target.value,
                              }))
                            }
                            placeholder={tr(
                              'Votre avis sur la sortie, la pédagogie, la sécurité ou les connaissances faune/flore...',
                              'Share feedback on the outing, safety, or wildlife/flora knowledge...',
                              'شارك رأيك حول الرحلة والسلامة والمعرفة الميدانية...'
                            )}
                            className="w-full bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-white/10 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none resize-none"
                          />

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
                            <input
                              type="text"
                              maxLength={40}
                              value={activeOutingDate}
                              onChange={(e) =>
                                setOutingDateByExpert((prev) => ({
                                  ...prev,
                                  [expert.id]: e.target.value,
                                }))
                              }
                              placeholder={tr(
                                'Période sortie (optionnel, ex: Déc 2026)',
                                'Outing date (optional, e.g. Dec 2026)',
                                'تاريخ الرحلة (اختياري)'
                              )}
                              className="w-full bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-white/10 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500"
                            />

                            <div className="flex items-center justify-end gap-2">
                              <span className="text-[10px] text-slate-500 font-mono tabular-nums">
                                {activeComment.length}/400
                              </span>
                              {authUser ? (
                                <button
                                  type="submit"
                                  disabled={isSubmitting}
                                  className="min-h-[38px] px-3.5 py-1.5 copper-gradient text-slate-950 font-black rounded-xl text-xs flex items-center gap-1.5 shadow active:scale-95 transition disabled:opacity-60"
                                >
                                  {isSubmitting ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Send className="w-3.5 h-3.5" />
                                  )}
                                  <span>{tr('Publier', 'Post', 'نشر')}</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={onSignInGoogle}
                                  className="min-h-[38px] px-3 py-1.5 copper-gradient text-slate-950 font-black rounded-xl text-[11px] flex items-center gap-1.5 shadow active:scale-95 transition"
                                >
                                  <LogIn className="w-3.5 h-3.5" />
                                  <span>{tr('Connexion Google', 'Google Sign-in', 'دخول غوغل')}</span>
                                </button>
                              )}
                            </div>
                          </div>

                          {feedback && (
                            <div
                              className={`rounded-xl px-2.5 py-1.5 text-[11px] flex items-center gap-1.5 ${
                                feedback.type === 'ok'
                                  ? 'bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-500/40 text-emerald-800 dark:text-emerald-300'
                                  : 'bg-red-50 dark:bg-red-950/70 border border-red-500/40 text-red-800 dark:text-red-300'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span>{feedback.text}</span>
                            </div>
                          )}
                        </form>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
