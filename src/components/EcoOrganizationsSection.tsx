/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Compass,
  ExternalLink,
  Leaf,
  MapPin,
  PhoneCall,
  Search,
  ShieldCheck,
  Trees,
  X,
} from 'lucide-react';
import {
  ECO_PILLAR_FILTERS,
  GABON_ECO_ORGANIZATIONS,
  filterEcoOrganizations,
  localizeEcoOrganization,
  localizeEcoOrganizationActivity,
} from '../data/ecoOrganizations';
import type {
  EcoOrgPillar,
  EcoOrganization,
  EcoOrganizationActivity,
  TabType,
} from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { sanitizeSafeHttpUrl } from '../utils/urlSecurity';

interface EcoOrganizationsSectionProps {
  parkFilter?: string;
  compact?: boolean;
  onNavigateTab?: (tab: TabType) => void;
  onFocusParkOnMap?: (parkId: string) => void;
  onOpenNextEcoChallenge?: () => void;
}

export const EcoOrganizationsSection: React.FC<EcoOrganizationsSectionProps> = ({
  parkFilter = 'all',
  compact = false,
  onNavigateTab,
  onFocusParkOnMap,
  onOpenNextEcoChallenge,
}) => {
  const { lang, tr } = useLanguage();
  const [selectedPillar, setSelectedPillar] = useState<'ALL' | EcoOrgPillar>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [respectParkFilter, setRespectParkFilter] = useState<boolean>(parkFilter !== 'all');
  const [selectedOrg, setSelectedOrg] = useState<EcoOrganization | null>(null);

  const effectiveParkFilter = respectParkFilter && parkFilter !== 'all' ? parkFilter : 'all';

  const filteredOrgs = useMemo(() => {
    return filterEcoOrganizations(GABON_ECO_ORGANIZATIONS, {
      pillar: selectedPillar,
      parkId: effectiveParkFilter,
      searchQuery,
    });
  }, [selectedPillar, effectiveParkFilter, searchQuery]);

  const totalActivitiesCount = useMemo(
    () => filteredOrgs.reduce((sum, org) => sum + org.activities.length, 0),
    [filteredOrgs]
  );

  const handleActivityAction = (activity: EcoOrganizationActivity) => {
    setSelectedOrg(null);
    if (activity.actionType === 'MAP_PARK') {
      if (onFocusParkOnMap) {
        onFocusParkOnMap(activity.parkId);
        return;
      }
      onNavigateTab?.('explorer');
      return;
    }
    if (activity.actionType === 'EXPEDITIONS') {
      onNavigateTab?.('sorties');
      return;
    }
    if (activity.actionType === 'ECO_CHALLENGES') {
      if (onOpenNextEcoChallenge) {
        onOpenNextEcoChallenge();
        return;
      }
      onNavigateTab?.('profil');
      return;
    }
    onNavigateTab?.('safety');
  };

  const getActivityActionLabel = (actionType: EcoOrganizationActivity['actionType']): string => {
    if (actionType === 'MAP_PARK') {
      return tr('Voir la zone sur la carte', 'View zone on map', 'عرض المنطقة على الخريطة');
    }
    if (actionType === 'EXPEDITIONS') {
      return tr('Voir les sorties', 'Browse expeditions', 'تصفح الرحلات');
    }
    if (actionType === 'ECO_CHALLENGES') {
      return tr('Participer au défi éco', 'Join eco-challenge', 'المشاركة في التحدي البيئي');
    }
    return tr('Contacter Rangers & Alertes', 'Contact Rangers & Alerts', 'التواصل مع الحراس');
  };

  const getPillarAccentText = (pillar: EcoOrgPillar): string => {
    if (pillar === 'ECOLOGY') return 'text-emerald-700 dark:text-emerald-400';
    if (pillar === 'WILDLIFE_PROTECTION') return 'text-amber-700 dark:text-amber-400';
    return 'text-sky-700 dark:text-sky-400';
  };

  const displayedOrgs = compact ? filteredOrgs.slice(0, 4) : filteredOrgs;

  return (
    <section
      aria-label={tr(
        'Organismes : Écologie, Protection des animaux et Tourisme durable',
        'Organizations: Ecology, Wildlife Protection & Sustainable Tourism',
        'الهيئات: البيئة وحماية الحيوانات والسياحة المستدامة'
      )}
      className="glass-card border border-white/60 dark:border-white/12 rounded-3xl p-4 sm:p-6 space-y-4"
    >
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Trees className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-serif-display text-base sm:text-xl font-bold text-slate-900 dark:text-white">
                {tr(
                  'Organismes : Écologie, Protection Animale & Tourisme',
                  'Organizations: Ecology, Wildlife Protection & Tourism',
                  'هيئات البيئة وحماية الحيوانات والسياحة المستدامة'
                )}
              </h3>
              <span className="font-mono tabular-nums text-xs font-bold text-emerald-700 dark:text-emerald-400">
                ({filteredOrgs.length} · {totalActivitiesCount}{' '}
                {tr('activités', 'activities', 'أنشطة')})
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
              {tr(
                'Informations officielles, programmes terrain et actions participatives des acteurs publics et ONG engagés pour la nature au Gabon.',
                'Verified profiles, conservation initiatives, and field activities led by public agencies and NGOs protecting Gabon’s nature.',
                'معلومات وأنشطة ميدانية للهيئات والمنظمات العاملة في البيئة وحماية الحياة البرية والسياحة المستدامة في الغابون.'
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {parkFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setRespectParkFilter((prev) => !prev)}
              className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap transition ${
                respectParkFilter
                  ? 'bg-emerald-600 text-white border-emerald-500'
                  : 'glass-surface border-white/55 dark:border-white/12 text-slate-700 dark:text-slate-200'
              }`}
            >
              {respectParkFilter
                ? tr('Filtré sur ce parc', 'Filtered to selected park', 'مفلتر حسب المنتزه')
                : tr('Tout le Gabon', 'All of Gabon', 'كل الغابون')}
            </button>
          )}
          {onNavigateTab && compact && (
            <button
              type="button"
              onClick={() => onNavigateTab('explorer')}
              className="min-h-[40px] px-3.5 py-1.5 glass-surface border border-white/60 dark:border-white/12 hover:border-emerald-500/50 text-xs font-bold text-emerald-800 dark:text-emerald-300 rounded-xl flex items-center gap-1.5 whitespace-nowrap transition"
            >
              <span>{tr('Voir l’annuaire complet', 'View full directory', 'عرض الدليل الكامل')}</span>
              <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {ECO_PILLAR_FILTERS.map((f) => {
            const active = selectedPillar === f.id;
            const label =
              lang === 'en' ? f.labelEn : lang === 'ar' ? f.labelAr : f.labelFr;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setSelectedPillar(f.id)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border transition ${
                  active
                    ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                    : 'glass-surface border-white/55 dark:border-white/12 text-slate-700 dark:text-slate-200 hover:border-emerald-500/40'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64 shrink-0">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr(
              'Rechercher ONG, espèce, parc...',
              'Search NGO, species, park...',
              'ابحث عن منظمة أو نوع أو منتزه...'
            )}
            className="w-full min-h-[40px] ps-8 pe-3 py-1.5 rounded-xl glass-surface border border-white/55 dark:border-white/12 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
          />
        </div>
      </div>

      {/* Organizations Grid */}
      {displayedOrgs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 dark:border-white/15 p-6 text-center space-y-1.5">
          <Leaf className="w-6 h-6 text-emerald-600 dark:text-emerald-400 mx-auto" />
          <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
            {tr(
              'Aucun organisme ne correspond à ces filtres.',
              'No organization matches these filters.',
              'لا توجد هيئة تطابق هذه الفلاتر.'
            )}
          </p>
        </div>
      ) : (
        <div
          className={
            compact
              ? 'grid grid-cols-1 md:grid-cols-2 gap-3.5'
              : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5'
          }
        >
          {displayedOrgs.map((rawOrg) => {
            const org = localizeEcoOrganization(rawOrg, lang);
            const firstActivity = rawOrg.activities[0]
              ? localizeEcoOrganizationActivity(rawOrg.activities[0], lang)
              : null;

            return (
              <article
                key={org.id}
                className="glass-surface border border-white/60 dark:border-white/12 hover:border-emerald-500/50 rounded-2xl p-4 flex flex-col justify-between gap-3 transition"
              >
                <div className="space-y-2">
                  {/* Quiet Unboxed Kicker */}
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-emerald-700 dark:text-emerald-400 truncate">
                      {org.acronym} · {org.kindLabel}
                    </span>
                    <span className="font-mono tabular-nums text-[10px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                      {rawOrg.activities.length} {tr('act.', 'act.', 'أنشطة')}
                    </span>
                  </div>

                  {/* Organization Name */}
                  <h4 className="font-serif-display font-bold text-sm sm:text-base text-slate-900 dark:text-white leading-snug">
                    {org.localizedName}
                  </h4>

                  {/* Pillars + Zones Metadata (unboxed with · separator) */}
                  <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 leading-snug">
                    {org.pillarLabels.join(' · ')}
                  </p>

                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed line-clamp-3">
                    {org.localizedMission}
                  </p>

                  <p className="text-[11px] text-slate-600 dark:text-slate-400 font-medium">
                    <span className="font-mono tabular-nums text-slate-900 dark:text-slate-200 font-semibold">
                      {org.localizedImpact}
                    </span>{' '}
                    · {org.headquarters}
                  </p>
                </div>

                {/* Primary Activity Highlight + Actions */}
                <div className="pt-3 border-t border-stone-200/80 dark:border-white/10 space-y-2.5">
                  {firstActivity && (
                    <div className="space-y-0.5">
                      <p className={`text-[10px] font-bold ${getPillarAccentText(firstActivity.pillar)}`}>
                        {firstActivity.pillarLabel} · {firstActivity.localizedSchedule}
                      </p>
                      <p className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
                        {firstActivity.localizedTitle}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                        {firstActivity.locationLabel}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setSelectedOrg(rawOrg)}
                      className="min-h-[40px] flex-1 px-3 py-2 rounded-xl copper-gradient text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition whitespace-nowrap"
                    >
                      <Compass className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {tr('Informations & activités', 'Info & activities', 'المعلومات والأنشطة')}
                      </span>
                    </button>

                    {firstActivity && (
                      <button
                        type="button"
                        onClick={() => handleActivityAction(firstActivity)}
                        aria-label={getActivityActionLabel(firstActivity.actionType)}
                        title={getActivityActionLabel(firstActivity.actionType)}
                        className="min-h-[40px] min-w-[40px] px-2.5 py-2 rounded-xl glass-card border border-white/60 dark:border-white/12 hover:border-emerald-500/50 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0 transition"
                      >
                        <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Full Organization Information & Activities Modal */}
      {selectedOrg && (() => {
        const locOrg = localizeEcoOrganization(selectedOrg, lang);
        const safeWebsite = sanitizeSafeHttpUrl(selectedOrg.websiteUrl);

        return (
          <div
            className="fixed inset-0 z-[125] bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setSelectedOrg(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="glass-modal border border-white/60 dark:border-white/15 w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 max-h-[92dvh] overflow-y-auto no-scrollbar space-y-5 shadow-2xl text-start"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-3 border-b border-slate-900/10 dark:border-white/10 pb-3.5">
                <div className="min-w-0 space-y-1">
                  <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                    {locOrg.acronym} · {locOrg.kindLabel} · {locOrg.pillarLabels.join(' · ')}
                  </p>
                  <h3 className="font-serif-display text-lg sm:text-2xl font-bold text-slate-900 dark:text-white leading-snug">
                    {locOrg.localizedName}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {locOrg.headquarters} ·{' '}
                    <span className="font-mono tabular-nums font-semibold text-amber-700 dark:text-amber-400">
                      {locOrg.localizedImpact}
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedOrg(null)}
                  aria-label={tr('Fermer', 'Close', 'إغلاق')}
                  className="min-w-[44px] min-h-[44px] rounded-xl glass-surface text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Mission & Active Zones */}
              <div className="space-y-2.5">
                <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                  {locOrg.localizedMission}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <strong className="text-slate-900 dark:text-slate-200">
                    {tr('Zones d’action :', 'Active zones:', 'مناطق العمل:')}
                  </strong>
                  <span>{selectedOrg.activeZoneLabels.join(' · ')}</span>
                </p>
              </div>

              {/* Visitor Charter & Guidelines */}
              <div className="space-y-2 pt-3 border-t border-slate-900/10 dark:border-white/10">
                <h4 className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>
                    {tr(
                      'Bonnes pratiques & charte visiteur',
                      'Visitor guidelines & conservation charter',
                      'إرشادات الزوار وميثاق الحفاظ على الطبيعة'
                    )}
                  </span>
                </h4>
                <ul className="space-y-1.5">
                  {locOrg.localizedGuidelines.map((guideLine, idx) => (
                    <li
                      key={idx}
                      className="text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2 leading-relaxed"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>{guideLine}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Field Activities List */}
              <div className="space-y-3 pt-3 border-t border-slate-900/10 dark:border-white/10">
                <h4 className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>
                    {tr('Activités & programmes terrain', 'Field activities & programs', 'الأنشطة والبرامج الميدانية')} (
                    <span className="font-mono tabular-nums">{selectedOrg.activities.length}</span>)
                  </span>
                </h4>

                <div className="divide-y divide-slate-900/10 dark:divide-white/10">
                  {selectedOrg.activities.map((rawAct) => {
                    const act = localizeEcoOrganizationActivity(rawAct, lang);
                    return (
                      <div key={act.id} className="py-3 first:pt-1 last:pb-1 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className={`font-bold ${getPillarAccentText(act.pillar)}`}>
                            {act.pillarLabel} · {act.localizedSchedule}
                          </span>
                          <span className="text-slate-600 dark:text-slate-400 font-medium">
                            {act.locationLabel}
                          </span>
                        </div>

                        <h5 className="text-sm font-bold text-slate-900 dark:text-white">
                          {act.localizedTitle}
                        </h5>

                        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                          {act.localizedDescription}
                        </p>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                          <span className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                            {act.localizedParticipation}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleActivityAction(rawAct)}
                            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shrink-0 transition whitespace-nowrap"
                          >
                            <span>{getActivityActionLabel(rawAct.actionType)}</span>
                            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Footer Contact & External Links */}
              <div className="pt-3 border-t border-slate-900/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  {safeWebsite && (
                    <a
                      href={safeWebsite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[42px] px-3.5 py-2 rounded-xl glass-surface border border-white/60 dark:border-white/15 hover:border-emerald-500/50 text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 transition whitespace-nowrap"
                    >
                      <Building2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>{tr('Site officiel', 'Official site', 'الموقع الرسمي')}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {selectedOrg.contactPhone && (
                    <a
                      href={`tel:${selectedOrg.contactPhone}`}
                      className="min-h-[42px] px-3.5 py-2 rounded-xl glass-surface border border-red-500/35 text-xs font-bold text-red-700 dark:text-red-300 inline-flex items-center gap-1.5 font-mono tabular-nums whitespace-nowrap"
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      <span>{selectedOrg.contactPhone}</span>
                    </a>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedOrg(null)}
                  className="min-h-[42px] px-4 py-2 rounded-xl glass-surface text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                  {tr('Fermer', 'Close', 'إغلاق')}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </section>
  );
};
