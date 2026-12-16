/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  X,
  Compass,
  MapPin,
  Package,
  Users,
  Trees,
  Store,
  Award,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import type {
  CommunityActivity,
  EcoOrganization,
  ExpeditionEvent,
  ExpertGuide,
  ProfessionalProfile,
  PublicExplorerProfile,
  RentalItem,
  StoreProfile,
  TabType,
  VendorListing,
} from '../types';
import {
  GABON_ECO_ORGANIZATIONS,
  formatEcoOrgKindLabel,
  formatEcoPillarLabel,
} from '../data/ecoOrganizations';
import { OFFLINE_MAP_PACKAGES } from '../utils/offlineMapStorage';
import { sanitizeImageUrl } from '../utils/urlSecurity';
import { useLanguage } from '../contexts/LanguageContext';

export type SearchCategoryFilter =
  | 'ALL'
  | 'PARKS'
  | 'EVENTS'
  | 'GEAR'
  | 'GUIDES'
  | 'NGOS'
  | 'SOCIAL';

interface SearchResultItem {
  id: string;
  category: Exclude<SearchCategoryFilter, 'ALL'>;
  title: string;
  subtitle: string;
  badge?: string;
  imageUrl?: string;
  score: number;
  onSelect: () => void;
}

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  events: ExpeditionEvent[];
  experts: ExpertGuide[];
  rentals: RentalItem[];
  vendorListings: VendorListing[];
  proProfiles: ProfessionalProfile[];
  storeProfiles: StoreProfile[];
  communityActivities: CommunityActivity[];
  publicProfiles: PublicExplorerProfile[];
  ecoOrganizations?: EcoOrganization[];
  onNavigateTab: (tab: TabType) => void;
  onSelectEvent: (event: ExpeditionEvent) => void;
  onFocusEventOnMap: (eventId: string) => void;
  onBookExpert: (expert: ExpertGuide) => void;
  onOpenRentalModal: () => void;
  onOpenSocialSubTab: (sub: 'feed' | 'network') => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  events,
  experts,
  rentals,
  vendorListings,
  proProfiles,
  storeProfiles,
  communityActivities,
  publicProfiles,
  ecoOrganizations = GABON_ECO_ORGANIZATIONS,
  onNavigateTab,
  onSelectEvent,
  onFocusEventOnMap,
  onBookExpert,
  onOpenRentalModal,
  onOpenSocialSubTab,
}) => {
  const { lang, tr } = useLanguage();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<SearchCategoryFilter>('ALL');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveIndex(0);
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 40);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [isOpen]);

  const results = useMemo<SearchResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    const collected: SearchResultItem[] = [];

    const scoreMatch = (textFields: Array<string | undefined>): number => {
      if (!q) return 10;
      let best = 0;
      for (const raw of textFields) {
        if (!raw) continue;
        const lower = raw.toLowerCase();
        if (lower === q) best = Math.max(best, 100);
        else if (lower.startsWith(q)) best = Math.max(best, 80);
        else if (lower.includes(q)) best = Math.max(best, 50);
      }
      return best;
    };

    // 1. Gabon National Parks
    for (const park of OFFLINE_MAP_PACKAGES) {
      const score = scoreMatch([park.name, park.region, park.description]);
      if (score > 0) {
        collected.push({
          id: `park-${park.id}`,
          category: 'PARKS',
          title: park.name,
          subtitle: `${park.region} · ${park.zoomRange}`,
          badge: tr('Parc National', 'National Park', 'منتزه وطني'),
          score: score + 5,
          onSelect: () => {
            onNavigateTab('explorer');
            onClose();
          },
        });
      }
    }

    // 2. Expeditions & Sorties
    for (const evt of events) {
      const score = scoreMatch([
        evt.title,
        evt.parkName,
        evt.location,
        evt.organizer,
        evt.description,
      ]);
      if (score > 0) {
        collected.push({
          id: `evt-${evt.id}`,
          category: 'EVENTS',
          title: evt.title,
          subtitle: `${evt.parkName} · ${evt.duration} · ${
            evt.basePrice > 0
              ? `${evt.basePrice.toLocaleString('fr-FR')} F`
              : tr('Gratuit', 'Free', 'مجاني')
          }`,
          badge: evt.difficulty,
          imageUrl: evt.image,
          score: score + 4,
          onSelect: () => {
            onFocusEventOnMap(evt.id);
            onSelectEvent(evt);
            onClose();
          },
        });
      }
    }

    // 3. Rentals, Store Products & Partner Stores
    for (const rental of rentals) {
      const score = scoreMatch([
        rental.name,
        rental.model,
        rental.partnerName,
        rental.pickupLocation,
      ]);
      if (score > 0) {
        collected.push({
          id: `rent-${rental.id}`,
          category: 'GEAR',
          title: rental.name,
          subtitle: `${rental.partnerName} · ${rental.pricePerDay.toLocaleString('fr-FR')} F/${tr('jour', 'day', 'يوم')}`,
          badge: tr('Location', 'Rental', 'تأجير'),
          imageUrl: rental.image,
          score,
          onSelect: () => {
            onOpenRentalModal();
            onClose();
          },
        });
      }
    }

    for (const listing of vendorListings) {
      if (listing.status === 'PAUSED') continue;
      if (
        (listing.listingKind === 'product' || listing.listingKind === 'rental') &&
        listing.moderationStatus !== 'APPROVED'
      ) {
        continue;
      }
      const score = scoreMatch([
        listing.title,
        listing.storeName,
        listing.ownerName,
        listing.location,
        listing.category,
        listing.description,
      ]);
      if (score > 0) {
        collected.push({
          id: `lst-${listing.id}`,
          category: 'GEAR',
          title: listing.title,
          subtitle: `${listing.storeName || listing.ownerName} · ${listing.price.toLocaleString('fr-FR')} F`,
          badge:
            listing.listingKind === 'rental'
              ? tr('Location', 'Rental', 'تأجير')
              : listing.listingKind === 'activity'
              ? tr('Sortie Pro', 'Pro Outing', 'رحلة')
              : tr('Boutique', 'Shop', 'متجر'),
          imageUrl: listing.imageUrl,
          score,
          onSelect: () => {
            onNavigateTab(listing.listingKind === 'activity' ? 'sorties' : 'equipement');
            onClose();
          },
        });
      }
    }

    for (const st of storeProfiles) {
      if (st.status === 'PAUSED') continue;
      const score = scoreMatch([st.storeName, st.cityZone, st.description]);
      if (score > 0) {
        collected.push({
          id: `store-${st.id}`,
          category: 'GEAR',
          title: st.storeName,
          subtitle: `${st.cityZone || 'Gabon'} · ${tr('Commerce partenaire', 'Partner shop', 'متجر شريك')}`,
          badge: tr('Commerce', 'Shop', 'متجر'),
          imageUrl: st.logoUrl,
          score: score + 1,
          onSelect: () => {
            onNavigateTab('equipement');
            onClose();
          },
        });
      }
    }

    // 4. ANPN Guides & Professionals
    for (const exp of experts) {
      const score = scoreMatch([
        exp.name,
        exp.title,
        exp.parks.join(' '),
        exp.expertiseTags.join(' '),
      ]);
      if (score > 0) {
        collected.push({
          id: `exp-${exp.id}`,
          category: 'GUIDES',
          title: exp.name,
          subtitle: `${exp.title} · ${exp.outingsCount} ${tr('sorties', 'outings', 'رحلات')} · ${exp.dayRate.toLocaleString('fr-FR')} F/${tr('jour', 'day', 'يوم')}`,
          badge: exp.anpnCertified ? 'ANPN ✓' : tr('Indépendant', 'Independent', 'مستقل'),
          imageUrl: exp.photo,
          score: score + 2,
          onSelect: () => {
            onBookExpert(exp);
            onClose();
          },
        });
      }
    }

    for (const pro of proProfiles) {
      if (pro.status === 'PAUSED') continue;
      if (experts.some((e) => e.name === pro.displayName)) continue;
      const score = scoreMatch([pro.displayName, pro.title, pro.parks?.join(' '), pro.bio]);
      if (score > 0) {
        collected.push({
          id: `pro-${pro.id}`,
          category: 'GUIDES',
          title: pro.displayName,
          subtitle: `${pro.title} · ${(pro.parks || ['Gabon']).slice(0, 2).join(', ')}`,
          badge: (pro.anpnCertified ?? Boolean(pro.anpnLicense)) ? 'ANPN ✓' : tr('Indépendant', 'Independent', 'مستقل'),
          imageUrl: pro.photoUrl,
          score,
          onSelect: () => {
            onOpenSocialSubTab('network');
            onNavigateTab('social');
            onClose();
          },
        });
      }
    }

    // 5. Social Feed & Explorers
    for (const act of communityActivities.slice(0, 40)) {
      const score = scoreMatch([act.title, act.description, act.authorName, act.parkName]);
      if (score > 0) {
        collected.push({
          id: `act-${act.id}`,
          category: 'SOCIAL',
          title: act.title,
          subtitle: `${act.authorName} · ${act.parkName}`,
          badge: act.activityType,
          imageUrl: act.photoUrl || act.authorAvatar,
          score,
          onSelect: () => {
            onOpenSocialSubTab('feed');
            onNavigateTab('social');
            onClose();
          },
        });
      }
    }

    for (const member of publicProfiles.slice(0, 30)) {
      if (member.isDiscoverable === false) continue;
      const score = scoreMatch([
        member.displayName,
        member.role,
        member.homeCity,
        member.favoritePark,
      ]);
      if (score > 0) {
        collected.push({
          id: `mbr-${member.uid}`,
          category: 'SOCIAL',
          title: member.displayName,
          subtitle: `${member.role}${member.homeCity ? ` · ${member.homeCity}` : ''}`,
          badge: member.identityVerified
            ? tr('Vérifié', 'Verified', 'موثق')
            : tr('Membre', 'Member', 'عضو'),
          imageUrl: member.avatarUrl,
          score: score - 1,
          onSelect: () => {
            onOpenSocialSubTab('network');
            onNavigateTab('social');
            onClose();
          },
        });
      }
    }

    // 4b. NGOs & Environmental / Ecotourism Associations
    for (const org of ecoOrganizations) {
      const pillarLabels = org.pillars.map((p) => formatEcoPillarLabel(p, lang)).join(' · ');
      const score = scoreMatch([
        org.acronym,
        org.name,
        org.nameEn,
        org.missionSummary,
        org.headquarters,
        pillarLabels,
        org.activeZoneLabels.join(' '),
        org.activities.map((a) => a.title).join(' '),
      ]);
      if (score > 0) {
        collected.push({
          id: `ngo-${org.id}`,
          category: 'NGOS',
          title: `${org.acronym} · ${lang === 'en' ? org.nameEn : lang === 'ar' ? org.nameAr : org.name}`,
          subtitle: `${pillarLabels} · ${org.headquarters}`,
          badge: formatEcoOrgKindLabel(org.orgKind, lang),
          score: score + 1,
          onSelect: () => {
            onNavigateTab('explorer');
            onClose();
          },
        });
      }
    }

    const filtered =
      category === 'ALL'
        ? collected
        : collected.filter((item) => item.category === category);

    return filtered
      .sort((a, b) => b.score - a.score)
      .slice(0, q ? 24 : 14);
  }, [
    query,
    category,
    events,
    experts,
    rentals,
    vendorListings,
    proProfiles,
    storeProfiles,
    communityActivities,
    publicProfiles,
    ecoOrganizations,
    lang,
    tr,
    onNavigateTab,
    onClose,
    onSelectEvent,
    onFocusEventOnMap,
    onBookExpert,
    onOpenRentalModal,
    onOpenSocialSubTab,
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, category]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown' && results.length > 0) {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % results.length);
      } else if (e.key === 'ArrowUp' && results.length > 0) {
        e.preventDefault();
        setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
      } else if (e.key === 'Enter' && results[activeIndex]) {
        e.preventDefault();
        results[activeIndex].onSelect();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, results, activeIndex, onClose]);

  if (!isOpen) return null;

  const categoryChips: Array<{
    id: SearchCategoryFilter;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'ALL', label: tr('Tout', 'All', 'الكل'), icon: Sparkles },
    { id: 'PARKS', label: tr('Parcs', 'Parks', 'المنتزهات'), icon: Trees },
    { id: 'EVENTS', label: tr('Sorties', 'Outings', 'الرحلات'), icon: Compass },
    { id: 'GEAR', label: tr('Équipement', 'Gear & Shops', 'المعدات'), icon: Package },
    { id: 'GUIDES', label: tr('Guides ANPN', 'ANPN Guides', 'المرشدون'), icon: Award },
    { id: 'NGOS', label: tr('ONG & Assoc.', 'NGOs & Assoc.', 'الجمعيات'), icon: Trees },
    { id: 'SOCIAL', label: tr('Social', 'Social', 'المجتمع'), icon: Users },
  ];

  const getCategoryIcon = (cat: Exclude<SearchCategoryFilter, 'ALL'>) => {
    switch (cat) {
      case 'PARKS':
        return Trees;
      case 'EVENTS':
        return Compass;
      case 'GEAR':
        return Store;
      case 'GUIDES':
        return Award;
      case 'SOCIAL':
        return Users;
      default:
        return MapPin;
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center bg-black/75 p-3 sm:p-6 pt-12 sm:pt-20 animate-in fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={tr('Recherche globale MANGOREMA', 'Global MANGOREMA search', 'البحث الشامل MANGOREMA')}
        className="w-full max-w-2xl bg-white dark:bg-[#111714] border border-amber-500/40 dark:border-white/15 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
      >
        {/* Search Input Header */}
        <div className="p-3.5 sm:p-4 border-b border-stone-200 dark:border-white/10 flex items-center gap-3">
          <Search className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr(
              'Rechercher un parc, une expédition, du matériel, un guide ANPN ou un membre...',
              'Search a park, expedition, gear, ANPN guide, or member...',
              'ابحث عن منتزه أو رحلة أو معدات أو مرشد ANPN أو عضو...'
            )}
            className="flex-1 bg-transparent text-sm sm:text-base text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-lg bg-stone-100 dark:bg-white/10 text-[10px] font-mono text-slate-500 dark:text-slate-300">
            ESC
          </kbd>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr('Fermer', 'Close', 'إغلاق')}
            className="w-8 h-8 rounded-full bg-stone-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:bg-stone-200 dark:hover:bg-white/20 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Filters */}
        <div className="px-3.5 py-2.5 border-b border-stone-200 dark:border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar bg-stone-50/80 dark:bg-slate-950/60">
          {categoryChips.map((chip) => {
            const Icon = chip.icon;
            const active = category === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setCategory(chip.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                    : 'bg-white dark:bg-white/5 border border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{chip.label}</span>
              </button>
            );
          })}
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-2.5 sm:p-3 space-y-1.5">
          {results.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <Search className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                {tr('Aucun résultat trouvé', 'No matching results found', 'لم يتم العثور على نتائج')}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {tr(
                  'Essayez « Ivindo », « Mondah », « Tente », « Bivouac » ou changez de catégorie.',
                  'Try "Ivindo", "Mondah", "Tent", "Bivouac", or switch category.',
                  'جرّب "Ivindo" أو "Mondah" أو غيّر التصنيف.'
                )}
              </p>
            </div>
          ) : (
            results.map((item, idx) => {
              const Icon = getCategoryIcon(item.category);
              const isSelected = idx === activeIndex;
              const safeImg = sanitizeImageUrl(item.imageUrl);
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={item.onSelect}
                  className={`w-full p-2.5 sm:p-3 rounded-2xl text-start flex items-center justify-between gap-3 transition ${
                    isSelected
                      ? 'bg-amber-500/15 border border-amber-500/45'
                      : 'border border-transparent hover:bg-stone-100 dark:hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {safeImg ? (
                      <img
                        src={safeImg}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-xl object-cover border border-stone-200 dark:border-white/10 shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                          {item.title}
                        </span>
                        {item.badge && (
                          <span className="px-1.5 py-0.5 rounded-md bg-stone-200/80 dark:bg-white/10 text-[10px] font-semibold text-slate-700 dark:text-slate-300 shrink-0">
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate mt-0.5">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0 rtl:rotate-180" />
                </button>
              );
            })
          )}
        </div>

        {/* Footer Shortcut Hint */}
        <div className="px-4 py-2 border-t border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-slate-950/70 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>
            {tr(
              `${results.length} résultat(s) · ↑↓ pour naviguer · Entrée pour ouvrir`,
              `${results.length} result(s) · ↑↓ to navigate · Enter to open`,
              `${results.length} نتيجة · ↑↓ للتنقل · Enter للفتح`
            )}
          </span>
          <span className="hidden sm:inline font-mono">Ctrl+K / ⌘K</span>
        </div>
      </div>
    </div>
  );
};
