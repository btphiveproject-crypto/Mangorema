/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Building2,
  Calendar,
  Camera,
  CheckCircle2,
  Compass,
  ExternalLink,
  HandHeart,
  Leaf,
  MapPin,
  PhoneCall,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trees,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  ECO_PILLAR_FILTERS,
  GABON_ECO_ORGANIZATIONS,
  filterEcoOrganizations,
  formatEcoOrgKindLabel,
  formatEcoPillarLabel,
  localizeEcoOrganization,
  localizeEcoOrganizationActivity,
} from '../data/ecoOrganizations';
import type {
  EcoOrgKind,
  EcoOrgParticipation,
  EcoOrgPillar,
  EcoOrganization,
  EcoOrganizationActivity,
  SubmittedEcoOrgInput,
  TabType,
} from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { sanitizeImageUrl, sanitizeSafeHttpUrl } from '../utils/urlSecurity';
import { compressImageBlobToJpeg } from '../utils/imageCompression';
import { uploadEcoChallengeProofPhoto } from '../firebase';
import {
  VOLUNTEER_BASE_POINTS,
  VOLUNTEER_PROOF_BONUS,
  computeMonthlyVolunteerLeaderboard,
  computeVolunteerPoints,
  getMonthKeyFromMs,
  resolveVolunteerBadgeForPillar,
} from '../utils/volunteerGamification';

interface EcoOrganizationsSectionProps {
  parkFilter?: string;
  compact?: boolean;
  organizations?: EcoOrganization[];
  participations?: EcoOrgParticipation[];
  authUser?: {
    uid: string;
    displayName: string | null;
    photoURL: string | null;
  } | null;
  isAdmin?: boolean;
  onSignInGoogle?: () => void;
  onJoinActivity?: (payload: {
    org: EcoOrganization;
    activity: { id: string; title: string; pillar?: EcoOrgPillar; locationLabel?: string };
    proofPhotoUrl?: string;
    proofStoragePath?: string;
  }) => Promise<void>;
  onLeaveActivity?: (participationId: string) => Promise<void>;
  onSubmitOrganization?: (input: SubmittedEcoOrgInput) => Promise<void>;
  onDeleteOrganization?: (orgId: string) => Promise<void>;
  onNavigateTab?: (tab: TabType) => void;
  onFocusParkOnMap?: (parkId: string, coords?: [number, number]) => void;
  onOpenNextEcoChallenge?: () => void;
}

const ORG_KIND_FILTERS: Array<{ id: 'ALL' | EcoOrgKind; fr: string; en: string; ar: string }> = [
  { id: 'ALL', fr: 'Tous statuts', en: 'All types', ar: 'كل الفئات' },
  { id: 'ASSOCIATION', fr: 'Associations', en: 'Associations', ar: 'الجمعيات' },
  { id: 'LOCAL_NGO', fr: 'ONG gabonaises', en: 'Local NGOs', ar: 'منظمات محلية' },
  { id: 'INTERNATIONAL_NGO', fr: 'ONG internationales', en: 'Intl. NGOs', ar: 'منظمات دولية' },
  { id: 'PUBLIC_AGENCY', fr: 'Organismes publics', en: 'Public Agencies', ar: 'هيئات وطنية' },
  { id: 'COMMUNITY_PROGRAM', fr: 'Programmes', en: 'Community', ar: 'برامج مجتمعية' },
];

const PARK_OPTIONS: Array<{ id: string; label: string }> = [
  { id: 'mondah', label: 'Forêt de la Mondah & Cap Estérias' },
  { id: 'denis', label: 'Parc National de Pongara & Pointe-Denis' },
  { id: 'akanda', label: 'Parc National d’Akanda (Mangroves)' },
  { id: 'cristal', label: 'Monts de Cristal (Kinguélé & Tchimbélé)' },
  { id: 'ivindo', label: 'Parc National de l’Ivindo' },
  { id: 'loango', label: 'Parc National de Loango & Gamba' },
  { id: 'lope', label: 'Parc National de la Lopé' },
  { id: 'wonga', label: 'Réserve de Wonga-Wongué' },
  { id: 'mayumba', label: 'Parc National de Mayumba' },
];

export const EcoOrganizationsSection: React.FC<EcoOrganizationsSectionProps> = ({
  parkFilter = 'all',
  compact = false,
  organizations = GABON_ECO_ORGANIZATIONS,
  participations = [],
  authUser = null,
  isAdmin = false,
  onSignInGoogle,
  onJoinActivity,
  onLeaveActivity,
  onSubmitOrganization,
  onDeleteOrganization,
  onNavigateTab,
  onFocusParkOnMap,
  onOpenNextEcoChallenge,
}) => {
  const { lang, tr } = useLanguage();
  const [selectedPillar, setSelectedPillar] = useState<'ALL' | EcoOrgPillar>('ALL');
  const [selectedKind, setSelectedKind] = useState<'ALL' | EcoOrgKind>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [respectParkFilter, setRespectParkFilter] = useState<boolean>(parkFilter !== 'all');
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Volunteer Photo Proof Sheet state
  const [volunteerModalTarget, setVolunteerModalTarget] = useState<{
    org: EcoOrganization;
    activity: { id: string; title: string; pillar?: EcoOrgPillar; locationLabel?: string };
  } | null>(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(null);
  const [proofBlob, setProofBlob] = useState<Blob | null>(null);
  const [proofUploadPct, setProofUploadPct] = useState<number>(0);
  const [proofSubmitting, setProofSubmitting] = useState(false);

  // Add NGO / Association modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [acronym, setAcronym] = useState('');
  const [orgName, setOrgName] = useState('');
  const [orgKind, setOrgKind] = useState<EcoOrgKind>('ASSOCIATION');
  const [orgPillars, setOrgPillars] = useState<EcoOrgPillar[]>(['CLEANUP', 'ECOLOGY']);
  const [headquarters, setHeadquarters] = useState('Libreville');
  const [parkId, setParkId] = useState('mondah');
  const [zoneLabel, setZoneLabel] = useState('Estuaire & Littoral');
  const [impactHeadline, setImpactHeadline] = useState('');
  const [missionSummary, setMissionSummary] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [activityTitle, setActivityTitle] = useState('');
  const [activitySchedule, setActivitySchedule] = useState('Samedis · 08h00');
  const [submittingOrg, setSubmittingOrg] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const effectiveParkFilter = respectParkFilter && parkFilter !== 'all' ? parkFilter : 'all';

  const filteredOrgs = useMemo(() => {
    return filterEcoOrganizations(organizations, {
      pillar: selectedPillar,
      orgKind: selectedKind,
      parkId: effectiveParkFilter,
      searchQuery,
    });
  }, [organizations, selectedPillar, selectedKind, effectiveParkFilter, searchQuery]);

  const selectedOrg = useMemo(
    () => (selectedOrgId ? organizations.find((o) => o.id === selectedOrgId) || null : null),
    [organizations, selectedOrgId]
  );

  const totalActivitiesCount = useMemo(
    () => filteredOrgs.reduce((sum, org) => sum + org.activities.length, 0),
    [filteredOrgs]
  );

  const totalVolunteersCount = useMemo(
    () => participations.length,
    [participations]
  );

  const monthlyVolunteerBoard = useMemo(
    () => computeMonthlyVolunteerLeaderboard(participations, getMonthKeyFromMs()),
    [participations]
  );

  const handleActivityAction = (activity: EcoOrganizationActivity) => {
    setSelectedOrgId(null);
    if (activity.actionType === 'MAP_PARK') {
      if (onFocusParkOnMap) {
        onFocusParkOnMap(activity.parkId, activity.coords);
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
    if (pillar === 'CLEANUP') return 'text-teal-700 dark:text-teal-400';
    return 'text-sky-700 dark:text-sky-400';
  };

  const handleToggleVolunteer = async (
    org: EcoOrganization,
    activity: { id: string; title: string; pillar?: EcoOrgPillar; locationLabel?: string }
  ) => {
    setActionError(null);
    if (!authUser) {
      onSignInGoogle?.();
      return;
    }
    const existing = participations.find(
      (p) => p.activityId === activity.id && p.userId === authUser.uid
    );
    if (existing) {
      setBusyActionId(activity.id);
      try {
        await onLeaveActivity?.(existing.id);
      } catch (err) {
        setActionError(
          err instanceof Error
            ? err.message
            : tr(
                'Impossible de mettre à jour votre engagement bénévole.',
                'Unable to update your volunteer status.',
                'تعذر تحديث مشاركتك التطوعية.'
              )
        );
      } finally {
        setBusyActionId(null);
      }
      return;
    }

    // Open proof & eco-points confirmation modal before committing join
    setProofBlob(null);
    setProofPreviewUrl(null);
    setProofUploadPct(0);
    setVolunteerModalTarget({ org, activity });
  };

  const handleSelectProofFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setActionError(null);
    try {
      const compressed = await compressImageBlobToJpeg(file, 1280, 0.82);
      setProofBlob(compressed);
      setProofPreviewUrl(URL.createObjectURL(compressed));
    } catch {
      setActionError(
        tr(
          'Impossible de lire cette photo.',
          'Unable to process this image.',
          'تعذر قراءة هذه الصورة.'
        )
      );
    }
  };

  const handleConfirmVolunteerJoin = async () => {
    if (!volunteerModalTarget || !authUser) return;
    setActionError(null);
    setProofSubmitting(true);
    setBusyActionId(volunteerModalTarget.activity.id);
    try {
      let proofPhotoUrl: string | undefined;
      let proofStoragePath: string | undefined;
      if (proofBlob) {
        const uploaded = await uploadEcoChallengeProofPhoto(
          authUser.uid,
          `ngo-${volunteerModalTarget.activity.id}`.slice(0, 48),
          proofBlob,
          (pct) => setProofUploadPct(pct)
        );
        proofPhotoUrl = uploaded.downloadUrl;
        proofStoragePath = uploaded.storagePath;
      }
      await onJoinActivity?.({
        org: volunteerModalTarget.org,
        activity: volunteerModalTarget.activity,
        proofPhotoUrl,
        proofStoragePath,
      });
      setVolunteerModalTarget(null);
      setProofBlob(null);
      setProofPreviewUrl(null);
      setProofUploadPct(0);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : tr(
              'Impossible d’enregistrer votre engagement bénévole.',
              'Unable to save your volunteer participation.',
              'تعذر حفظ مشاركتك التطوعية.'
            )
      );
    } finally {
      setProofSubmitting(false);
      setBusyActionId(null);
    }
  };

  const toggleFormPillar = (pillar: EcoOrgPillar) => {
    setOrgPillars((prev) => {
      if (prev.includes(pillar)) {
        return prev.length > 1 ? prev.filter((p) => p !== pillar) : prev;
      }
      return [...prev, pillar];
    });
  };

  const handleSubmitNewOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!authUser) {
      onSignInGoogle?.();
      return;
    }
    if (!acronym.trim() || acronym.trim().length < 2) {
      setFormError(tr('Indiquez un sigle ou nom court (min 2 car.).', 'Provide a short acronym (min 2 chars).', 'أدخل اختصارًا لا يقل عن حرفين.'));
      return;
    }
    if (!orgName.trim() || orgName.trim().length < 3) {
      setFormError(tr('Indiquez le nom complet de l’ONG ou association.', 'Provide the full organization name.', 'أدخل الاسم الكامل للمنظمة أو الجمعية.'));
      return;
    }
    if (!missionSummary.trim() || missionSummary.trim().length < 10) {
      setFormError(tr('Décrivez brièvement la mission (min 10 caractères).', 'Describe the mission briefly (min 10 chars).', 'صف المهمة باختصار (10 أحرف على الأقل).'));
      return;
    }
    if (!impactHeadline.trim() || impactHeadline.trim().length < 4) {
      setFormError(tr('Indiquez une action ou un impact clé.', 'Provide an impact headline.', 'أدخل إنجازًا أو أثرًا رئيسيًا.'));
      return;
    }
    if (websiteUrl.trim() && !sanitizeSafeHttpUrl(websiteUrl.trim())) {
      setFormError(tr('Le site web doit commencer par https:// ou http://.', 'Website must start with https:// or http://.', 'يجب أن يبدأ الموقع بـ https:// أو http://.'));
      return;
    }

    setSubmittingOrg(true);
    try {
      await onSubmitOrganization?.({
        acronym: acronym.trim(),
        name: orgName.trim(),
        orgKind,
        pillars: orgPillars,
        headquarters: headquarters.trim() || 'Libreville',
        parkId,
        zoneLabel: zoneLabel.trim() || 'Gabon',
        impactHeadline: impactHeadline.trim(),
        missionSummary: missionSummary.trim(),
        websiteUrl: websiteUrl.trim() || undefined,
        activityTitle: activityTitle.trim() || undefined,
        activitySchedule: activitySchedule.trim() || undefined,
        activityPillar: orgPillars[0],
      });
      setIsAddModalOpen(false);
      setAcronym('');
      setOrgName('');
      setImpactHeadline('');
      setMissionSummary('');
      setWebsiteUrl('');
      setActivityTitle('');
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : tr('Erreur lors de l’enregistrement.', 'Error saving organization.', 'حدث خطأ أثناء الحفظ.')
      );
    } finally {
      setSubmittingOrg(false);
    }
  };

  const displayedOrgs = compact ? filteredOrgs.slice(0, 4) : filteredOrgs;

  return (
    <section
      aria-label={tr(
        'ONG & Associations : Protection des espèces, Préservation, Nettoyage et Tourisme',
        'NGOs & Associations: Species Protection, Preservation, Cleanup & Tourism',
        'المنظمات والجمعيات: حماية الأنواع والحفاظ على البيئة والتنظيف والسياحة'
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
                  'ONG & Associations : Espèces, Préservation, Nettoyage & Tourisme',
                  'NGOs & Associations: Species, Preservation, Cleanup & Tourism',
                  'المنظمات والجمعيات: الأنواع، البيئة، التنظيف والسياحة'
                )}
              </h3>
              <span className="font-mono tabular-nums text-xs font-bold text-emerald-700 dark:text-emerald-400">
                ({filteredOrgs.length} · {totalActivitiesCount}{' '}
                {tr('actions', 'actions', 'أنشطة')}
                {totalVolunteersCount > 0 ? ` · ${totalVolunteersCount} ${tr('bénévoles', 'volunteers', 'متطوع')}` : ''})
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
              {tr(
                'Acteurs publics, ONG et associations locales engagés dans la protection des espèces, la préservation des forêts/mangroves, le nettoyage citoyen et le tourisme durable.',
                'Public agencies, NGOs, and local associations active in species protection, forest/mangrove preservation, cleanups, and sustainable tourism.',
                'هيئات ومنظمات وجمعيات محلية تنشط في حماية الأنواع والحفاظ على الغابات والتنظيف والسياحة المستدامة.'
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onSubmitOrganization && (
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                setIsAddModalOpen(true);
              }}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl copper-gradient text-slate-950 font-extrabold text-xs flex items-center gap-1.5 whitespace-nowrap active:scale-95 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{tr('Intégrer une ONG / Assoc.', 'Add NGO / Assoc.', 'إضافة منظمة أو جمعية')}</span>
            </button>
          )}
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

      {/* Domain Filter Bar + Search */}
      <div className="space-y-2">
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
                'Rechercher ONG, association, nettoyage...',
                'Search NGO, association, cleanup...',
                'ابحث عن منظمة أو جمعية أو تنظيف...'
              )}
              className="w-full min-h-[40px] ps-8 pe-3 py-1.5 rounded-xl glass-surface border border-white/55 dark:border-white/12 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            />
          </div>
        </div>

        {/* Organization Type Secondary Chips */}
        {!compact && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {ORG_KIND_FILTERS.map((k) => {
              const active = selectedKind === k.id;
              const label = lang === 'en' ? k.en : lang === 'ar' ? k.ar : k.fr;
              return (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setSelectedKind(k.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap border transition ${
                    active
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                      : 'glass-surface border-white/45 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-emerald-500/35'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Monthly NGO Volunteers Leaderboard */}
      {monthlyVolunteerBoard.length > 0 && (
        <div className="rounded-2xl glass-surface border border-emerald-500/25 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Trophy className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate">
                {tr(
                  'Classement Mensuel · Bénévoles ONG & Nettoyages',
                  'Monthly Leaderboard · NGO & Cleanup Volunteers',
                  'التصنيف الشهري لمتطوعي الجمعيات والتنظيف'
                )}
              </h4>
            </div>
            <span className="text-[11px] font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
              +{VOLUNTEER_BASE_POINTS} {tr('pts', 'pts', 'نقطة')} · +{VOLUNTEER_BASE_POINTS + VOLUNTEER_PROOF_BONUS} {tr('pts avec photo', 'pts w/ photo', 'مع صورة')}
            </span>
          </div>

          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {monthlyVolunteerBoard.slice(0, 5).map((row, idx) => {
              const av = sanitizeImageUrl(row.participantAvatar);
              return (
                <div
                  key={row.userId}
                  className="min-w-[185px] shrink-0 rounded-xl bg-white/80 dark:bg-slate-900/75 border border-stone-200/80 dark:border-white/10 px-3 py-2 flex items-center gap-2.5"
                >
                  <span className="font-mono tabular-nums text-xs font-black text-amber-600 dark:text-amber-400 w-5 text-center shrink-0">
                    #{idx + 1}
                  </span>
                  {av ? (
                    <img
                      src={av}
                      alt={row.participantName}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-emerald-600/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center text-xs font-black shrink-0">
                      {row.participantName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {row.participantName}
                    </p>
                    <p className="text-[10px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold truncate">
                      {row.totalPoints} pts · {row.actionsCount} {tr('act.', 'act.', 'أنشطة')}
                      {row.proofsCount > 0 ? ` · 📸 ${row.proofsCount}` : ''}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Organizations Grid */}
      {displayedOrgs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 dark:border-white/15 p-6 text-center space-y-1.5">
          <Leaf className="w-6 h-6 text-emerald-600 dark:text-emerald-400 mx-auto" />
          <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
            {tr(
              'Aucune ONG ou association ne correspond à ces filtres.',
              'No NGO or association matches these filters.',
              'لا توجد منظمة أو جمعية تطابق هذه الفلاتر.'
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
            const orgVolunteers = participations.filter((p) => p.orgId === rawOrg.id);
            const isUserJoinedOrg = Boolean(
              authUser && orgVolunteers.some((v) => v.userId === authUser.uid)
            );
            const fallbackVolunteerActivity = {
              id: firstActivity?.id || `act-org-${rawOrg.id}`.slice(0, 48),
              title: firstActivity?.localizedTitle || `${org.acronym} · ${tr('Engagement terrain', 'Field volunteering', 'تطوع ميداني')}`,
              pillar: firstActivity?.pillar || rawOrg.pillars[0],
              locationLabel: firstActivity?.locationLabel || rawOrg.activeZoneLabels[0],
            };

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
                      {orgVolunteers.length > 0 ? ` · ${orgVolunteers.length} ${tr('bén.', 'vol.', 'متطوع')}` : ''}
                    </span>
                  </div>

                  {/* Organization Name */}
                  <h4 className="font-serif-display font-bold text-sm sm:text-base text-slate-900 dark:text-white leading-snug">
                    {org.localizedName}
                  </h4>

                  {/* Pillars Metadata (unboxed with · separator) */}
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
                      onClick={() => {
                        setActionError(null);
                        setSelectedOrgId(rawOrg.id);
                      }}
                      className="min-h-[40px] flex-1 px-3 py-2 rounded-xl copper-gradient text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition whitespace-nowrap"
                    >
                      <Compass className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {tr('Détails & actions', 'Info & actions', 'التفاصيل والأنشطة')}
                      </span>
                    </button>

                    {onJoinActivity && (
                      <button
                        type="button"
                        onClick={() => handleToggleVolunteer(rawOrg, fallbackVolunteerActivity)}
                        disabled={busyActionId === fallbackVolunteerActivity.id}
                        aria-label={
                          isUserJoinedOrg
                            ? tr('Inscrit comme bénévole', 'Joined as volunteer', 'تم الانضمام كمتطوع')
                            : tr('Participer comme bénévole', 'Volunteer with this org', 'التطوع مع هذه الجمعية')
                        }
                        title={
                          isUserJoinedOrg
                            ? tr('Inscrit ✓', 'Joined ✓', 'مسجل ✓')
                            : tr('Devenir bénévole', 'Volunteer', 'تطوع')
                        }
                        className={`min-h-[40px] px-2.5 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 shrink-0 transition whitespace-nowrap ${
                          isUserJoinedOrg
                            ? 'bg-emerald-600 text-white border-emerald-500'
                            : 'glass-card border-white/60 dark:border-white/12 hover:border-emerald-500/50 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        <HandHeart className="w-3.5 h-3.5 shrink-0" />
                        <span>{isUserJoinedOrg ? tr('Inscrit ✓', 'Joined ✓', 'مسجل ✓') : tr('Agir', 'Join', 'شارك')}</span>
                      </button>
                    )}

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
        const orgVolunteers = participations.filter((p) => p.orgId === selectedOrg.id);
        const canDeleteOrg = Boolean(
          selectedOrg.isCommunitySubmitted &&
            onDeleteOrganization &&
            authUser &&
            (selectedOrg.createdByUid === authUser.uid || isAdmin)
        );

        return (
          <div
            className="fixed inset-0 z-[125] bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setSelectedOrgId(null)}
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

                <div className="flex items-center gap-2 shrink-0">
                  {canDeleteOrg && (
                    <button
                      type="button"
                      onClick={async () => {
                        await onDeleteOrganization?.(selectedOrg.id);
                        setSelectedOrgId(null);
                      }}
                      aria-label={tr('Supprimer cette ONG', 'Delete organization', 'حذف هذه الجمعية')}
                      className="min-w-[44px] min-h-[44px] rounded-xl glass-surface text-red-600 dark:text-red-400 flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedOrgId(null)}
                    aria-label={tr('Fermer', 'Close', 'إغلاق')}
                    className="min-w-[44px] min-h-[44px] rounded-xl glass-surface text-slate-700 dark:text-slate-200 flex items-center justify-center"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {actionError && (
                <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-3 py-2 text-xs text-red-700 dark:text-red-300 font-semibold">
                  {actionError}
                </div>
              )}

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

              {/* Volunteers Summary */}
              <div className="rounded-2xl glass-surface border border-white/55 dark:border-white/12 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    {tr('Bénévoles & explorateurs engagés', 'Active volunteers & explorers', 'المتطوعون والمشاركون')}
                  </span>
                  <span className="font-mono tabular-nums text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    {orgVolunteers.length}
                  </span>
                </div>
                {orgVolunteers.length === 0 ? (
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    {tr(
                      'Soyez le premier membre MANGOREMA à rejoindre une action de cette organisation.',
                      'Be the first MANGOREMA explorer to volunteer with this organization.',
                      'كن أول عضو ينضم إلى أنشطة هذه المنظمة.'
                    )}
                  </p>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    {orgVolunteers.slice(0, 8).map((vol) => {
                      const cleanAv = sanitizeImageUrl(vol.participantAvatar);
                      return (
                        <div
                          key={vol.id}
                          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-800 dark:text-slate-200"
                        >
                          {cleanAv ? (
                            <img
                              src={cleanAv}
                              alt={vol.participantName}
                              className="w-5 h-5 rounded-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <span className="w-5 h-5 rounded-full bg-emerald-600/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center text-[10px] font-bold">
                              {vol.participantName.charAt(0).toUpperCase()}
                            </span>
                          )}
                          <span>{vol.participantName}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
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
                    {tr('Actions terrain & campagnes', 'Field activities & campaigns', 'الأنشطة والحملات الميدانية')} (
                    <span className="font-mono tabular-nums">{selectedOrg.activities.length}</span>)
                  </span>
                </h4>

                {selectedOrg.activities.length === 0 ? (
                  <div className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {tr(
                        'Inscrivez-vous comme bénévole de contact pour les prochaines opérations.',
                        'Register as a volunteer for upcoming operations.',
                        'سجل كمتطوع للأنشطة القادمة.'
                      )}
                    </p>
                    {onJoinActivity && (() => {
                      const fallbackActId = `act-org-${selectedOrg.id}`.slice(0, 48);
                      const isJoined = Boolean(
                        authUser &&
                          participations.some(
                            (p) => p.activityId === fallbackActId && p.userId === authUser.uid
                          )
                      );
                      return (
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleVolunteer(selectedOrg, {
                              id: fallbackActId,
                              title: `${selectedOrg.acronym} · ${tr('Engagement bénévole', 'Volunteer support', 'تطوع ميداني')}`,
                            })
                          }
                          disabled={busyActionId === fallbackActId}
                          className={`min-h-[40px] px-3.5 py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
                            isJoined
                              ? 'bg-emerald-600 text-white'
                              : 'glass-surface border border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          <HandHeart className="w-3.5 h-3.5" />
                          <span>
                            {isJoined
                              ? tr('Inscrit ✓ (Retirer)', 'Joined ✓ (Leave)', 'مسجل ✓ (إلغاء)')
                              : tr('Participer comme bénévole', 'Join as volunteer', 'تطوع')}
                          </span>
                        </button>
                      );
                    })()}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-900/10 dark:divide-white/10">
                    {selectedOrg.activities.map((rawAct) => {
                      const act = localizeEcoOrganizationActivity(rawAct, lang);
                      const actVolunteers = participations.filter((p) => p.activityId === rawAct.id);
                      const isJoined = Boolean(
                        authUser && actVolunteers.some((p) => p.userId === authUser.uid)
                      );

                      return (
                        <div key={act.id} className="py-3 first:pt-1 last:pb-1 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <span className={`font-bold ${getPillarAccentText(act.pillar)}`}>
                              {act.pillarLabel} · {act.localizedSchedule}
                            </span>
                            <span className="text-slate-600 dark:text-slate-400 font-medium">
                              {act.locationLabel}
                              {actVolunteers.length > 0 && (
                                <span className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                                  {' '}· {actVolunteers.length} {tr('bénévoles', 'volunteers', 'متطوع')}
                                </span>
                              )}
                            </span>
                          </div>

                          <h5 className="text-sm font-bold text-slate-900 dark:text-white">
                            {act.localizedTitle}
                          </h5>

                          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                            {act.localizedDescription}
                          </p>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <span className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                              {act.localizedParticipation}
                            </span>
                            <div className="flex flex-wrap items-center gap-2">
                              {onJoinActivity && (
                                <button
                                  type="button"
                                  disabled={busyActionId === rawAct.id}
                                  onClick={() =>
                                    handleToggleVolunteer(selectedOrg, {
                                      id: rawAct.id,
                                      title: act.localizedTitle,
                                      pillar: rawAct.pillar,
                                      locationLabel: rawAct.locationLabel,
                                    })
                                  }
                                  className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
                                    isJoined
                                      ? 'bg-emerald-600 text-white border-emerald-500'
                                      : 'glass-surface border-emerald-500/45 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-600/10'
                                  }`}
                                >
                                  <HandHeart className="w-3.5 h-3.5" />
                                  <span>
                                    {isJoined
                                      ? tr('Inscrit ✓ (Retirer)', 'Joined ✓ (Leave)', 'مسجل ✓')
                                      : tr('Rejoindre l’action', 'Volunteer', 'انضم للنشاط')}
                                  </span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleActivityAction(rawAct)}
                                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shrink-0 transition whitespace-nowrap"
                              >
                                <span>{getActivityActionLabel(rawAct.actionType)}</span>
                                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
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
                  onClick={() => setSelectedOrgId(null)}
                  className="min-h-[42px] px-4 py-2 rounded-xl glass-surface text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                  {tr('Fermer', 'Close', 'إغلاق')}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Submit New NGO / Association Modal */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-[130] bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setIsAddModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-modal border border-white/60 dark:border-white/15 w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 max-h-[92dvh] overflow-y-auto no-scrollbar space-y-4 shadow-2xl text-start"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-900/10 dark:border-white/10 pb-3">
              <div>
                <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{tr('Réseau Conservation & Écotourisme', 'Conservation & Ecotourism Network', 'شبكة الحماية والسياحة البيئية')}</span>
                </p>
                <h3 className="font-serif-display text-lg font-bold text-slate-900 dark:text-white">
                  {tr('Intégrer une ONG ou Association', 'Register an NGO or Association', 'إدراج منظمة أو جمعية')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                aria-label={tr('Fermer', 'Close', 'إغلاق')}
                className="min-w-[44px] min-h-[44px] rounded-xl glass-surface text-slate-700 dark:text-slate-200 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!authUser ? (
              <div className="rounded-2xl glass-surface border border-white/55 dark:border-white/12 p-5 text-center space-y-3">
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {tr(
                    'Connectez-vous avec Google pour référencer votre ONG ou association environnementale dans l’annuaire MANGOREMA.',
                    'Sign in with Google to list your NGO or local association in the MANGOREMA directory.',
                    'سجل الدخول عبر Google لإضافة منظمتك أو جمعيتك في دليل MANGOREMA.'
                  )}
                </p>
                {onSignInGoogle && (
                  <button
                    type="button"
                    onClick={onSignInGoogle}
                    className="min-h-[44px] px-4 py-2 rounded-xl copper-gradient text-slate-950 font-extrabold text-xs"
                  >
                    {tr('Se connecter avec Google', 'Sign in with Google', 'تسجيل الدخول عبر Google')}
                  </button>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmitNewOrg} className="space-y-3.5">
                {formError && (
                  <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-3 py-2 text-xs text-red-700 dark:text-red-300 font-semibold">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1">
                      {tr('Sigle *', 'Acronym *', 'الاختصار *')}
                    </label>
                    <input
                      type="text"
                      maxLength={28}
                      required
                      value={acronym}
                      onChange={(e) => setAcronym(e.target.value)}
                      placeholder="Ex: Gabon Vert"
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl glass-surface border border-white/55 dark:border-white/15 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1">
                      {tr('Nom complet *', 'Full name *', 'الاسم الكامل *')}
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      required
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      placeholder="Ex: Association Plages Propres d’Owendo"
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl glass-surface border border-white/55 dark:border-white/15 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1">
                      {tr('Statut *', 'Organization Type *', 'الفئة *')}
                    </label>
                    <select
                      value={orgKind}
                      onChange={(e) => setOrgKind(e.target.value as EcoOrgKind)}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl glass-surface border border-white/55 dark:border-white/15 text-xs text-slate-900 dark:text-white"
                    >
                      {(['ASSOCIATION', 'LOCAL_NGO', 'INTERNATIONAL_NGO', 'COMMUNITY_PROGRAM', 'PUBLIC_AGENCY'] as EcoOrgKind[]).map((k) => (
                        <option key={k} value={k}>
                          {formatEcoOrgKindLabel(k, lang)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1">
                      {tr('Siège / Ville *', 'Headquarters / City *', 'المقر / المدينة *')}
                    </label>
                    <input
                      type="text"
                      maxLength={100}
                      required
                      value={headquarters}
                      onChange={(e) => setHeadquarters(e.target.value)}
                      placeholder="Libreville, Port-Gentil, Lambaréné..."
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl glass-surface border border-white/55 dark:border-white/15 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    {tr('Domaines d’intervention *', 'Focus domains *', 'مجالات العمل *')}
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {(['WILDLIFE_PROTECTION', 'ECOLOGY', 'CLEANUP', 'SUSTAINABLE_TOURISM'] as EcoOrgPillar[]).map((pillar) => {
                      const active = orgPillars.includes(pillar);
                      return (
                        <button
                          key={pillar}
                          type="button"
                          onClick={() => toggleFormPillar(pillar)}
                          className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                            active
                              ? 'bg-emerald-600 text-white border-emerald-500'
                              : 'glass-surface border-white/55 dark:border-white/15 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {formatEcoPillarLabel(pillar, lang)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1">
                      {tr('Parc / Zone principale', 'Main Park / Region', 'المنتزه الرئيسي')}
                    </label>
                    <select
                      value={parkId}
                      onChange={(e) => setParkId(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl glass-surface border border-white/55 dark:border-white/15 text-xs text-slate-900 dark:text-white"
                    >
                      {PARK_OPTIONS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1">
                      {tr('Secteur précis *', 'Area / Locality *', 'المنطقة المحددة *')}
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      required
                      value={zoneLabel}
                      onChange={(e) => setZoneLabel(e.target.value)}
                      placeholder="Cap Estérias, Sablière, Kinguélé..."
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl glass-surface border border-white/55 dark:border-white/15 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1">
                    {tr('Impact clé *', 'Key impact *', 'الأثر الرئيسي *')}
                  </label>
                  <input
                    type="text"
                    maxLength={200}
                    required
                    value={impactHeadline}
                    onChange={(e) => setImpactHeadline(e.target.value)}
                    placeholder="Ex: 2 tonnes de plastique collectées par trimestre sur le littoral."
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl glass-surface border border-white/55 dark:border-white/15 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1">
                    {tr('Mission & actions *', 'Mission & field actions *', 'المهمة والأنشطة *')}
                  </label>
                  <textarea
                    rows={3}
                    maxLength={600}
                    required
                    value={missionSummary}
                    onChange={(e) => setMissionSummary(e.target.value)}
                    placeholder="Décrivez vos actions en protection des espèces, préservation, nettoyage ou tourisme..."
                    className="w-full px-3 py-2 rounded-xl glass-surface border border-white/55 dark:border-white/15 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1">
                      {tr('Action bénévole proposée (optionnel)', 'Volunteer action title (optional)', 'نشاط تطوعي مقترح (اختياري)')}
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={activityTitle}
                      onChange={(e) => setActivityTitle(e.target.value)}
                      placeholder="Ex: Matinée nettoyage plage & tri"
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl glass-surface border border-white/55 dark:border-white/15 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1">
                      {tr('Horaire / Fréquence', 'Schedule', 'التوقيت')}
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={activitySchedule}
                      onChange={(e) => setActivitySchedule(e.target.value)}
                      placeholder="Samedis · 08h00 – 11h00"
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl glass-surface border border-white/55 dark:border-white/15 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1">
                    {tr('Site web officiel HTTPS (optionnel)', 'Official HTTPS website (optional)', 'الموقع الرسمي (اختياري)')}
                  </label>
                  <input
                    type="url"
                    maxLength={500}
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl glass-surface border border-white/55 dark:border-white/15 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-900/10 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    className="min-h-[42px] px-4 py-2 rounded-xl glass-surface text-xs font-bold text-slate-700 dark:text-slate-200"
                  >
                    {tr('Annuler', 'Cancel', 'إلغاء')}
                  </button>
                  <button
                    type="submit"
                    disabled={submittingOrg}
                    className="min-h-[42px] px-5 py-2 rounded-xl copper-gradient text-slate-950 font-extrabold text-xs disabled:opacity-60"
                  >
                    {submittingOrg
                      ? tr('Publication...', 'Publishing...', 'جاري النشر...')
                      : tr('Publier dans l’annuaire', 'Publish to directory', 'نشر في الدليل')}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Volunteer Photo Proof & Eco-Points Modal */}
      {volunteerModalTarget && (() => {
        const badgeInfo = resolveVolunteerBadgeForPillar(
          volunteerModalTarget.activity.pillar || volunteerModalTarget.org.pillars[0],
          volunteerModalTarget.activity.locationLabel
        );
        const predictedPoints = computeVolunteerPoints(Boolean(proofBlob));
        return (
          <div
            className="fixed inset-0 z-[135] bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => !proofSubmitting && setVolunteerModalTarget(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="glass-modal border border-white/60 dark:border-white/15 w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl text-start"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-900/10 dark:border-white/10 pb-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                    {volunteerModalTarget.org.acronym} · {tr('Action Bénévole & Points Éco', 'Volunteer Action & Eco-Points', 'عمل تطوعي ونقاط بيئية')}
                  </p>
                  <h4 className="font-serif-display text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
                    {volunteerModalTarget.activity.title}
                  </h4>
                </div>
                <button
                  type="button"
                  disabled={proofSubmitting}
                  onClick={() => setVolunteerModalTarget(null)}
                  className="min-w-[40px] min-h-[40px] rounded-xl glass-surface flex items-center justify-center text-slate-600 dark:text-slate-300"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {actionError && (
                <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-3 py-2 text-xs font-semibold text-red-700 dark:text-red-300">
                  {actionError}
                </div>
              )}

              <div className="rounded-2xl glass-surface border border-emerald-500/35 p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-2xl shrink-0">{badgeInfo.badgeIcon}</span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      {tr('Badge débloqué automatiquement', 'Badge unlocked automatically', 'شارة تُفتح تلقائياً')}
                    </p>
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1 truncate">
                      <Award className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span>{badgeInfo.badgeName}</span>
                    </p>
                  </div>
                </div>
                <div className="text-end shrink-0">
                  <span className="font-mono tabular-nums text-base font-black text-emerald-700 dark:text-emerald-400">
                    +{predictedPoints} pts
                  </span>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    {proofBlob
                      ? tr('Preuve incluse', 'Proof attached', 'مع إثبات')
                      : tr('Base (+35 avec photo)', 'Base (+35 w/ photo)', 'أساسي (+35 مع صورة)')}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                  {tr(
                    'Photo de preuve terrain (optionnelle · +35 pts bonus)',
                    'Field proof photo (optional · +35 bonus pts)',
                    'صورة إثبات ميداني (اختيارية · +35 نقطة إضافية)'
                  )}
                </label>
                <label className="min-h-[44px] px-4 py-2.5 rounded-xl glass-surface border border-dashed border-emerald-500/45 hover:border-emerald-500 flex items-center justify-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 cursor-pointer transition">
                  <Camera className="w-4 h-4" />
                  <span>
                    {proofBlob
                      ? tr('Changer la photo de preuve', 'Change proof photo', 'تغيير صورة الإثبات')
                      : tr('Ajouter une photo (nettoyage / plantation)', 'Attach cleanup / planting photo', 'إرفاق صورة التنظيف / الغرس')}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleSelectProofFile}
                    className="hidden"
                  />
                </label>

                {proofPreviewUrl && (
                  <div className="relative rounded-2xl overflow-hidden border border-white/40 dark:border-white/12">
                    <img
                      src={proofPreviewUrl}
                      alt={tr('Aperçu preuve bénévole', 'Volunteer proof preview', 'معاينة الصورة')}
                      className="w-full h-40 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setProofBlob(null);
                        setProofPreviewUrl(null);
                      }}
                      className="absolute top-2 end-2 w-8 h-8 rounded-full bg-black/70 text-white flex items-center justify-center"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {proofSubmitting && proofBlob && proofUploadPct > 0 && (
                  <div className="space-y-1">
                    <div className="h-1.5 rounded-full bg-stone-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 transition-all"
                        style={{ width: `${proofUploadPct}%` }}
                      />
                    </div>
                    <p className="text-[10px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                      {proofUploadPct}%
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-900/10 dark:border-white/10">
                <button
                  type="button"
                  disabled={proofSubmitting}
                  onClick={() => setVolunteerModalTarget(null)}
                  className="min-h-[42px] px-4 py-2 rounded-xl glass-surface text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                  {tr('Annuler', 'Cancel', 'إلغاء')}
                </button>
                <button
                  type="button"
                  disabled={proofSubmitting}
                  onClick={handleConfirmVolunteerJoin}
                  className="min-h-[42px] px-4 py-2 rounded-xl copper-gradient text-slate-950 font-black text-xs flex items-center gap-1.5 disabled:opacity-60"
                >
                  <HandHeart className="w-4 h-4" />
                  <span>
                    {proofSubmitting
                      ? tr('Validation...', 'Saving...', 'جاري التسجيل...')
                      : tr(
                          `Valider (+${predictedPoints} pts)`,
                          `Confirm (+${predictedPoints} pts)`,
                          `تأكيد (+${predictedPoints} نقطة)`
                        )}
                  </span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </section>
  );
};
