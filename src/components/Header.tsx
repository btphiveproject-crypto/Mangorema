import React, { useEffect, useRef, useState } from 'react';
import {
  ShieldAlert,
  Download,
  WifiOff,
  Bell,
  MessageCircle,
  MessageSquare,
  Globe,
  Check,
  ShoppingBag,
  Image as ImageIcon,
  Search,
  Radio,
  SlidersHorizontal,
  Users,
  Bus,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import {
  AppLanguage,
  AppWorkspaceMode,
  ProTabType,
  StoreTabType,
  TabType,
  UserProfile,
} from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useCart } from '../contexts/CartContext';
import { LANGUAGE_OPTIONS } from '../i18n/translations';
import { sanitizeImageUrl } from '../utils/urlSecurity';

interface HeaderProps {
  user: UserProfile;
  workspaceMode?: AppWorkspaceMode;
  activeTab?: TabType;
  onChangeTab?: (tab: TabType) => void;
  activeProTab?: ProTabType;
  onChangeProTab?: (tab: ProTabType) => void;
  activeStoreTab?: StoreTabType;
  onChangeStoreTab?: (tab: StoreTabType) => void;
  onOpenSOS: () => void;
  onOpenCapacitorGuide: () => void;
  onOpenProfile: () => void;
  onOpenNotifications?: () => void;
  onOpenGallery?: () => void;
  onOpenCommunity?: () => void;
  onOpenPrivateChat?: () => void;
  onOpenGlobalSearch?: () => void;
  onLanguageChanged?: (lang: AppLanguage) => void;
  communityCount?: number;
  directChatsCount?: number;
  activeAlertsCount?: number;
  isAuthenticated?: boolean;
  isAdmin?: boolean;
  liveTrackingCount?: number;
  liveSosCount?: number;
  onOpenSuperadminLiveTracking?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  workspaceMode = 'explorer',
  activeTab = 'accueil',
  onChangeTab,
  activeProTab = 'pro_dashboard',
  onChangeProTab,
  activeStoreTab = 'store_dashboard',
  onChangeStoreTab,
  onOpenSOS,
  onOpenCapacitorGuide,
  onOpenProfile,
  onOpenNotifications,
  onOpenGallery,
  onOpenCommunity,
  onOpenPrivateChat,
  onOpenGlobalSearch,
  onLanguageChanged,
  communityCount = 0,
  directChatsCount = 0,
  activeAlertsCount = 0,
  isAuthenticated = false,
  isAdmin = false,
  liveTrackingCount = 0,
  liveSosCount = 0,
  onOpenSuperadminLiveTracking,
}) => {
  const { isInstallable, install } = usePWAInstall();
  const isOnline = useOnlineStatus();
  const { lang, setLang, t, tr } = useLanguage();
  const { totalCount, setIsCartOpen } = useCart();
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const toolsMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!toolsMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (toolsMenuRef.current && !toolsMenuRef.current.contains(e.target as Node)) {
        setToolsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [toolsMenuOpen]);

  const currentLangOption = LANGUAGE_OPTIONS.find((opt) => opt.code === lang) || LANGUAGE_OPTIONS[0];
  const combinedMenuBadge =
    (activeAlertsCount > 0 ? activeAlertsCount : 0) +
    (directChatsCount > 0 ? directChatsCount : 0);

  const handleSelectLanguage = (next: AppLanguage) => {
    setLang(next);
    if (onLanguageChanged) {
      onLanguageChanged(next);
    }
  };

  const desktopNavItems: Array<{ id: string; label: string; isActive: boolean; onClick: () => void }> =
    workspaceMode === 'professional'
      ? [
          {
            id: 'pro_dashboard',
            label: t.workspace.proTabs.dashboard,
            isActive: activeProTab === 'pro_dashboard',
            onClick: () => onChangeProTab?.('pro_dashboard'),
          },
          {
            id: 'pro_offers',
            label: t.workspace.proTabs.offers,
            isActive: activeProTab === 'pro_offers',
            onClick: () => onChangeProTab?.('pro_offers'),
          },
          {
            id: 'pro_bookings',
            label: t.workspace.proTabs.bookings,
            isActive: activeProTab === 'pro_bookings',
            onClick: () => onChangeProTab?.('pro_bookings'),
          },
          {
            id: 'pro_profile',
            label: t.workspace.proTabs.profile,
            isActive: activeProTab === 'pro_profile',
            onClick: () => onChangeProTab?.('pro_profile'),
          },
        ]
      : workspaceMode === 'store'
      ? [
          {
            id: 'store_dashboard',
            label: t.workspace.storeTabs.dashboard,
            isActive: activeStoreTab === 'store_dashboard',
            onClick: () => onChangeStoreTab?.('store_dashboard'),
          },
          {
            id: 'store_catalog',
            label: t.workspace.storeTabs.catalog,
            isActive: activeStoreTab === 'store_catalog',
            onClick: () => onChangeStoreTab?.('store_catalog'),
          },
          {
            id: 'store_rentals',
            label: t.workspace.storeTabs.rentals,
            isActive: activeStoreTab === 'store_rentals',
            onClick: () => onChangeStoreTab?.('store_rentals'),
          },
          {
            id: 'store_orders',
            label: t.workspace.storeTabs.orders,
            isActive: activeStoreTab === 'store_orders',
            onClick: () => onChangeStoreTab?.('store_orders'),
          },
          {
            id: 'store_profile',
            label: t.workspace.storeTabs.profile,
            isActive: activeStoreTab === 'store_profile',
            onClick: () => onChangeStoreTab?.('store_profile'),
          },
        ]
      : [
          {
            id: 'accueil',
            label: t.nav.accueil,
            isActive: activeTab === 'accueil',
            onClick: () => onChangeTab?.('accueil'),
          },
          {
            id: 'explorer',
            label: t.nav.explorer,
            isActive: activeTab === 'explorer',
            onClick: () => onChangeTab?.('explorer'),
          },
          {
            id: 'sorties',
            label: t.nav.sorties,
            isActive: activeTab === 'sorties',
            onClick: () => onChangeTab?.('sorties'),
          },
          {
            id: 'equipement',
            label: t.nav.equipement,
            isActive: activeTab === 'equipement',
            onClick: () => onChangeTab?.('equipement'),
          },
          {
            id: 'transports',
            label: t.home.poleShuttles,
            isActive: activeTab === 'transports',
            onClick: () => onChangeTab?.('transports'),
          },
        ];

  return (
    <header className="sticky top-0 z-40 w-full max-w-full overflow-x-clip glass-chrome pt-safe px-safe border-b border-stone-200/75 dark:border-white/10 transition-colors duration-200">
      <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 h-13 sm:h-14 flex items-center justify-between gap-2 sm:gap-6 lg:gap-8 min-w-0">
        {/* Zone 1: Brand wordmark (clean single-line anchor) */}
        <button
          type="button"
          onClick={() => {
            if (workspaceMode === 'explorer' && onChangeTab) {
              onChangeTab('accueil');
            }
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex items-center gap-1.5 sm:gap-2.5 text-start whitespace-nowrap min-w-0 shrink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-lg"
        >
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full overflow-hidden border border-amber-600/80 dark:border-amber-500/80 bg-[#F4F1EA] shrink-0 flex items-center justify-center shadow-xs">
            <img
              src="/logo-badge.png"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/icon.svg';
              }}
              alt="MANGOREMA"
              className="w-full h-full object-contain"
            />
          </div>
          <span className="font-serif-display text-[13px] min-[375px]:text-sm sm:text-lg font-bold tracking-tight text-slate-900 dark:text-amber-400 leading-none truncate">
            MANGOREMA
          </span>
        </button>

        {/* Zone 2: Clean Desktop Navigation Links */}
        <nav
          aria-label={tr('Navigation principale', 'Main navigation', 'التنقل الرئيسي')}
          className="hidden lg:flex items-center gap-4 xl:gap-5 text-[13px] font-semibold"
        >
          {desktopNavItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                item.onClick();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                item.isActive
                  ? 'text-amber-700 dark:text-amber-400 font-bold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              <span>{item.label}</span>
              {item.isActive && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-600 dark:bg-amber-400 rounded-full"
                />
              )}
            </button>
          ))}
        </nav>

        {/* Zone 3: Focused Utility & Primary Safety Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {!isOnline && (
            <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/35 text-[11px] font-semibold shrink-0 whitespace-nowrap">
              <WifiOff className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{t.header.offline}</span>
            </div>
          )}

          {/* Global Search Trigger (Ctrl/Cmd + K) */}
          {onOpenGlobalSearch && (
            <button
              type="button"
              onClick={onOpenGlobalSearch}
              title={tr('Recherche globale (Ctrl+K)', 'Global search (Ctrl+K)', 'بحث شامل (Ctrl+K)')}
              aria-label={tr('Recherche globale', 'Global search', 'بحث شامل')}
              className="h-9 px-2.5 rounded-xl bg-stone-100/90 dark:bg-white/8 hover:bg-stone-200/80 dark:hover:bg-white/14 border border-stone-200/80 dark:border-white/12 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition active:scale-95 shrink-0"
            >
              <Search className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              <span className="hidden xl:inline text-[11px] font-mono opacity-75">⌘K</span>
            </button>
          )}

          {/* Unified Cart */}
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            title={t.header.cartTooltip}
            aria-label={t.header.cartTooltip}
            className="w-9 h-9 rounded-xl bg-stone-100/90 dark:bg-white/8 hover:bg-stone-200/80 dark:hover:bg-white/14 border border-stone-200/80 dark:border-white/12 text-amber-700 dark:text-amber-400 flex items-center justify-center transition relative active:scale-95 shrink-0"
          >
            <ShoppingBag className="w-4 h-4" />
            {totalCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-amber-600 text-slate-950 font-black text-[9px] rounded-full flex items-center justify-center shadow tabular-nums">
                {totalCount > 9 ? '9+' : totalCount}
              </span>
            )}
          </button>

          {/* Consolidated Tools, Spaces, Notifications & Language Menu */}
          <div className="relative" ref={toolsMenuRef}>
            <button
              type="button"
              onClick={() => setToolsMenuOpen((v) => !v)}
              aria-expanded={toolsMenuOpen}
              aria-haspopup="menu"
              title={tr('Espaces, alertes & langue', 'Spaces, alerts & language', 'المساحات والتنبيهات واللغة')}
              aria-label={tr('Espaces, alertes & langue', 'Spaces, alerts & language', 'المساحات والتنبيهات واللغة')}
              className="h-9 px-2.5 rounded-xl bg-stone-100/90 dark:bg-white/8 hover:bg-stone-200/80 dark:hover:bg-white/14 border border-stone-200/80 dark:border-white/12 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center gap-1.5 transition relative active:scale-95 shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              <span className="hidden sm:inline font-mono text-[11px]">{currentLangOption.shortCode}</span>
              {combinedMenuBadge > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-amber-500 text-slate-950 font-black text-[9px] rounded-full flex items-center justify-center shadow tabular-nums">
                  {combinedMenuBadge > 9 ? '9+' : combinedMenuBadge}
                </span>
              )}
            </button>

            {toolsMenuOpen && (
              <div
                role="menu"
                aria-label={tr('Outils et espaces', 'Tools and spaces', 'الأدوات والمساحات')}
                className="absolute top-full mt-2 end-0 w-64 glass-modal border border-stone-200/90 dark:border-white/15 rounded-2xl p-2 z-50 space-y-1.5"
              >
                {workspaceMode === 'explorer' && onChangeTab && (
                  <div className="space-y-0.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onChangeTab('transports');
                        setToolsMenuOpen(false);
                      }}
                      className="w-full px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-stone-100 dark:hover:bg-white/10 flex items-center justify-between gap-2 transition"
                    >
                      <span className="flex items-center gap-2">
                        <Bus className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        <span>{t.home.poleShuttles}</span>
                      </span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onChangeTab('social');
                        setToolsMenuOpen(false);
                      }}
                      className="w-full px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-stone-100 dark:hover:bg-white/10 flex items-center justify-between gap-2 transition"
                    >
                      <span className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span>{t.nav.social}</span>
                      </span>
                      {communityCount > 0 && (
                        <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {communityCount}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onChangeTab('safety');
                        setToolsMenuOpen(false);
                      }}
                      className="w-full px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-stone-100 dark:hover:bg-white/10 flex items-center justify-between gap-2 transition"
                    >
                      <span className="flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4 text-red-600 dark:text-red-400" />
                        <span>{t.nav.safety}</span>
                      </span>
                    </button>
                  </div>
                )}

                <div className="h-px bg-stone-200 dark:bg-white/10" />

                <div className="space-y-0.5">
                  {onOpenNotifications && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onOpenNotifications();
                        setToolsMenuOpen(false);
                      }}
                      className="w-full px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-stone-100 dark:hover:bg-white/10 flex items-center justify-between gap-2 transition"
                    >
                      <span className="flex items-center gap-2">
                        <Bell className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        <span>{t.header.notificationsTooltip}</span>
                      </span>
                      {activeAlertsCount > 0 && (
                        <span className="font-mono text-[11px] font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                          {activeAlertsCount}
                        </span>
                      )}
                    </button>
                  )}

                  {onOpenPrivateChat && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onOpenPrivateChat();
                        setToolsMenuOpen(false);
                      }}
                      className="w-full px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-stone-100 dark:hover:bg-white/10 flex items-center justify-between gap-2 transition"
                    >
                      <span className="flex items-center gap-2">
                        <MessageSquare className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        <span>{t.header.privateChatTooltip}</span>
                      </span>
                      {directChatsCount > 0 && (
                        <span className="font-mono text-[11px] font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                          {directChatsCount}
                        </span>
                      )}
                    </button>
                  )}

                  {onOpenCommunity && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onOpenCommunity();
                        setToolsMenuOpen(false);
                      }}
                      className="w-full px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-stone-100 dark:hover:bg-white/10 flex items-center justify-between gap-2 transition"
                    >
                      <span className="flex items-center gap-2">
                        <MessageCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span>{t.header.communityTooltip}</span>
                      </span>
                    </button>
                  )}

                  {onOpenGallery && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onOpenGallery();
                        setToolsMenuOpen(false);
                      }}
                      className="w-full px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-stone-100 dark:hover:bg-white/10 flex items-center justify-between gap-2 transition"
                    >
                      <span className="flex items-center gap-2">
                        <ImageIcon className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        <span>{t.nav.galerie}</span>
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      if (isInstallable) {
                        void install();
                      } else {
                        onOpenCapacitorGuide();
                      }
                      setToolsMenuOpen(false);
                    }}
                    className="w-full px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-stone-100 dark:hover:bg-white/10 flex items-center justify-between gap-2 transition"
                  >
                    <span className="flex items-center gap-2">
                      <Download className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      <span>{t.header.app}</span>
                    </span>
                  </button>
                </div>

                <div className="h-px bg-stone-200 dark:bg-white/10" />

                {/* Compact Language Segmented Switch */}
                <div className="px-1 pt-0.5 space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 px-1.5">
                    <Globe className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>{t.language.sectionTitle}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {LANGUAGE_OPTIONS.map((opt) => {
                      const isSelected = lang === opt.code;
                      return (
                        <button
                          key={opt.code}
                          type="button"
                          onClick={() => handleSelectLanguage(opt.code)}
                          className={`min-h-[34px] px-2 py-1 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition ${
                            isSelected
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-stone-100 dark:bg-white/8 text-slate-700 dark:text-slate-200 hover:bg-stone-200 dark:hover:bg-white/15'
                          }`}
                        >
                          <span>{opt.shortCode}</span>
                          {isSelected && <Check className="w-3 h-3" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Superadmin Live Participants GPS Radar */}
          {isAdmin && onOpenSuperadminLiveTracking && (
            <button
              type="button"
              onClick={onOpenSuperadminLiveTracking}
              title={tr('Suivi GPS Live Participants (Superadmin)', 'Live Participant GPS Tracking (Superadmin)', 'تتبع GPS للمشاركين (المشرف الأعلى)')}
              className={`h-9 px-2.5 rounded-xl font-bold text-xs flex items-center gap-1 transition active:scale-95 whitespace-nowrap shrink-0 border ${
                liveSosCount > 0
                  ? 'bg-rose-600 text-white border-rose-400 shadow-sm'
                  : liveTrackingCount > 0
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400/50 shadow-sm'
                  : 'bg-stone-100/90 dark:bg-white/8 border-stone-200/80 dark:border-white/12 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              <Radio className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">
                {liveSosCount > 0
                  ? `SOS (${liveSosCount})`
                  : tr('Live GPS', 'Live GPS', 'مباشر GPS')}
              </span>
              {(liveTrackingCount > 0 || liveSosCount > 0) && (
                <span className="font-mono text-[10px] tabular-nums">
                  {liveTrackingCount}
                </span>
              )}
            </button>
          )}

          {/* Primary Safety SOS Action */}
          <button
            type="button"
            onClick={onOpenSOS}
            className="h-9 px-2.5 sm:px-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs flex items-center gap-1.5 transition active:scale-95 shadow-sm whitespace-nowrap shrink-0"
          >
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span>{t.header.sos}</span>
          </button>

          {/* User Avatar -> Profile */}
          <button
            type="button"
            onClick={onOpenProfile}
            title={isAuthenticated ? t.profile.cloudActive : t.profile.cloudInactive}
            className={`w-9 h-9 rounded-full border-2 overflow-hidden active:scale-95 transition relative shrink-0 ${
              isAuthenticated
                ? 'border-emerald-500'
                : 'border-amber-600/70'
            }`}
          >
            <img
              src={sanitizeImageUrl(user.avatar, {
                fallback: '/logo-badge.png',
              })}
              alt={user.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </button>
        </div>
      </div>
    </header>
  );
};
