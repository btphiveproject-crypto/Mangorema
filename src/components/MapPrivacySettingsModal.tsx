import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  EyeOff,
  Ghost,
  LocateFixed,
  Lock,
  LogIn,
  RefreshCw,
  Search,
  Settings,
  Shield,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  GhostModeDuration,
  LocationRefreshContextType,
  LocationVisibilityMode,
  UserLocationPrivacySettings,
} from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import {
  computeGhostUntilMs,
  formatContextBadgeLabel,
  formatGhostRemainingLabel,
  isGhostModeCurrentlyActive,
  resolveEffectiveGhostSettings,
} from '../utils/locationPrivacy';

export interface MapFriendOption {
  uid: string;
  displayName: string;
  avatarUrl?: string;
  roleLabel?: string;
  isFriend: boolean;
}

interface MapPrivacySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  isSignedIn: boolean;
  onSignInGoogle?: () => void;
  settings: UserLocationPrivacySettings;
  friends: MapFriendOption[];
  onSaveSettings: (next: UserLocationPrivacySettings) => Promise<void> | void;
  onToggleFriendFollow?: (uid: string) => void;
  onManualRefreshPosition?: () => Promise<void> | void;
  isRefreshingPosition?: boolean;
  lastSharedLocation?: {
    lat: number;
    lng: number;
    lastContextType: LocationRefreshContextType;
    lastContextTitle?: string;
    updatedAtLabel: string;
  } | null;
}

export const MapPrivacySettingsModal: React.FC<MapPrivacySettingsModalProps> = ({
  isOpen,
  onClose,
  isSignedIn,
  onSignInGoogle,
  settings,
  friends,
  onSaveSettings,
  onToggleFriendFollow,
  onManualRefreshPosition,
  isRefreshingPosition = false,
  lastSharedLocation = null,
}) => {
  const { lang, tr } = useLanguage();
  const [draft, setDraft] = useState<UserLocationPrivacySettings>(() =>
    resolveEffectiveGhostSettings(settings)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDraft(resolveEffectiveGhostSettings(settings));
    setSearchQuery('');
    setStatusFeedback(null);
  }, [isOpen, settings]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    const interval = setInterval(() => setNowTick(Date.now()), 15_000);
    return () => {
      window.removeEventListener('keydown', handleKey);
      clearInterval(interval);
    };
  }, [isOpen, onClose]);

  const ghostActive = useMemo(() => isGhostModeCurrentlyActive(draft, nowTick), [draft, nowTick]);
  const followedFriends = useMemo(() => friends.filter((f) => f.isFriend), [friends]);

  const filteredFriendOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const sorted = [...friends].sort((a, b) => {
      if (a.isFriend !== b.isFriend) return a.isFriend ? -1 : 1;
      return a.displayName.localeCompare(b.displayName, 'fr');
    });
    if (!q) return sorted;
    return sorted.filter(
      (f) =>
        f.displayName.toLowerCase().includes(q) ||
        (f.roleLabel && f.roleLabel.toLowerCase().includes(q))
    );
  }, [friends, searchQuery]);

  if (!isOpen) return null;

  const handleSelectVisibility = (mode: LocationVisibilityMode) => {
    setDraft((prev) => ({
      ...prev,
      visibilityMode: mode,
    }));
  };

  const handleToggleSelectedFriend = (uid: string) => {
    setDraft((prev) => {
      const exists = prev.selectedFriendUids.includes(uid);
      const nextSelected = exists
        ? prev.selectedFriendUids.filter((id) => id !== uid)
        : prev.selectedFriendUids.length < 50
        ? [...prev.selectedFriendUids, uid]
        : prev.selectedFriendUids;
      return {
        ...prev,
        selectedFriendUids: nextSelected,
      };
    });
  };

  const handleToggleGhost = () => {
    setDraft((prev) => {
      const nextActive = !isGhostModeCurrentlyActive(prev);
      if (!nextActive) {
        return {
          ...prev,
          ghostMode: false,
          ghostUntilMs: 0,
        };
      }
      return {
        ...prev,
        ghostMode: true,
        ghostUntilMs: computeGhostUntilMs(prev.ghostDuration),
      };
    });
  };

  const handleSelectGhostDuration = (duration: GhostModeDuration) => {
    setDraft((prev) => ({
      ...prev,
      ghostMode: true,
      ghostDuration: duration,
      ghostUntilMs: computeGhostUntilMs(duration),
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSaveSettings(draft);
      setStatusFeedback(
        tr(
          'Réglages enregistrés et appliqués.',
          'Settings saved and applied.',
          'تم حفظ الإعدادات وتطبيقها.'
        )
      );
      setTimeout(() => {
        onClose();
      }, 350);
    } finally {
      setIsSaving(false);
    }
  };

  const durationOptions: Array<{ id: GhostModeDuration; label: string; hint: string }> = [
    {
      id: '2H',
      label: tr('2 heures', '2 hours', 'ساعتان'),
      hint: tr('Quelques heures', 'A few hours', 'بضع ساعات'),
    },
    {
      id: '4H',
      label: tr('4 heures', '4 hours', '4 ساعات'),
      hint: tr('Demi-journée', 'Half day', 'نصف يوم'),
    },
    {
      id: '24H',
      label: tr('24 heures', '24 hours', '24 ساعة'),
      hint: tr('1 journée complète', '1 full day', 'يوم كامل'),
    },
    {
      id: 'INDEFINITE',
      label: tr('Indéfiniment', 'Indefinitely', 'إلى أجل غير مسمى'),
      hint: tr("Jusqu'à désactivation", 'Until turned off', 'حتى الإيقاف'),
    },
  ];

  const visibilityOptions: Array<{
    id: LocationVisibilityMode;
    title: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'ALL_FRIENDS',
      title: tr('Tous vos amis', 'All your friends', 'جميع أصدقائك'),
      desc: tr(
        `${followedFriends.length} ami(s) suivi(s) peuvent voir votre position`,
        `${followedFriends.length} followed friend(s) can see your position`,
        `يمكن لـ ${followedFriends.length} من أصدقائك رؤية موقعك`
      ),
      icon: Users,
    },
    {
      id: 'SELECTED_FRIENDS',
      title: tr('Certains amis uniquement', 'Selected friends only', 'أصدقاء محددون فقط'),
      desc: tr(
        `${draft.selectedFriendUids.length} ami(s) sélectionné(s) manuellement`,
        `${draft.selectedFriendUids.length} manually selected friend(s)`,
        `${draft.selectedFriendUids.length} صديق محدد يدوياً`
      ),
      icon: UserCheck,
    },
    {
      id: 'NONE',
      title: tr('Personne', 'Nobody', 'لا أحد'),
      desc: tr(
        'Votre position reste strictement privée sur votre appareil',
        'Your position stays strictly private on your device',
        'يبقى موقعك خاصاً تماماً على جهازك'
      ),
      icon: Lock,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-[1200] bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="map-privacy-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[92vh] overflow-hidden glass-card bg-white/95 dark:bg-[#111613]/95 border border-white/60 dark:border-white/15 rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-stone-200 dark:border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Settings className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3
                id="map-privacy-modal-title"
                className="font-serif-display font-bold text-base sm:text-lg text-slate-900 dark:text-white truncate"
              >
                {tr(
                  'Localisation & Confidentialité',
                  'Location & Privacy',
                  'الموقع والخصوصية'
                )}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                {tr(
                  'Choisissez qui vous voit sur la carte',
                  'Choose who sees you on the map',
                  'اختر من يراك على الخريطة'
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={tr('Fermer', 'Close', 'إغلاق')}
            className="w-10 h-10 rounded-xl glass-surface border border-stone-200 dark:border-white/10 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:bg-stone-100 dark:hover:bg-white/10 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5 overflow-y-auto flex-1">
          {!isSignedIn && (
            <div className="rounded-2xl p-3.5 bg-amber-500/10 border border-amber-500/35 flex items-center justify-between gap-3">
              <div className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                {tr(
                  'Connectez-vous avec Google pour partager votre position avec vos amis sur la carte.',
                  'Sign in with Google to share your position with friends on the map.',
                  'سجّل الدخول عبر Google لمشاركة موقعك مع أصدقائك على الخريطة.'
                )}
              </div>
              {onSignInGoogle && (
                <button
                  type="button"
                  onClick={onSignInGoogle}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl copper-gradient text-slate-950 font-black text-xs flex items-center gap-1.5 shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{tr('Connexion', 'Sign in', 'دخول')}</span>
                </button>
              )}
            </div>
          )}

          {/* Section 1: Who sees you */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{tr('Choisir qui vous voit', 'Choose who sees you', 'اختر من يراك')}</span>
              </h4>
              {ghostActive && (
                <span className="text-[11px] font-bold text-violet-700 dark:text-violet-300 flex items-center gap-1">
                  <EyeOff className="w-3 h-3" />
                  {tr('Masqué par Mode Fantôme', 'Hidden by Ghost Mode', 'مخفي بوضع الشبح')}
                </span>
              )}
            </div>

            <div className="space-y-2">
              {visibilityOptions.map((opt) => {
                const Icon = opt.icon;
                const active = draft.visibilityMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectVisibility(opt.id)}
                    aria-pressed={active}
                    className={`w-full text-start rounded-2xl p-3.5 border transition flex items-center justify-between gap-3 ${
                      active
                        ? 'bg-emerald-500/12 border-emerald-500/60 shadow-sm'
                        : 'bg-stone-50/80 dark:bg-white/[0.03] border-stone-200 dark:border-white/10 hover:border-amber-500/40'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          active
                            ? 'bg-emerald-600 text-white'
                            : 'bg-stone-200/70 dark:bg-white/10 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                          {opt.title}
                        </p>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                          {opt.desc}
                        </p>
                      </div>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" />}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Friend Picker for SELECTED_FRIENDS */}
            {draft.visibilityMode === 'SELECTED_FRIENDS' && (
              <div className="mt-3 rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50/80 dark:bg-slate-950/60 p-3 space-y-2.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={tr(
                      'Rechercher un ami ou explorateur...',
                      'Search a friend or explorer...',
                      'ابحث عن صديق أو مستكشف...'
                    )}
                    className="w-full min-h-[38px] ps-8 pe-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                {filteredFriendOptions.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-3">
                    {tr(
                      'Ajoutez des explorateurs depuis Réseau pour les sélectionner ici.',
                      'Follow explorers in Network to select them here.',
                      'أضف أصدقاء من الشبكة لتحديدهم هنا.'
                    )}
                  </p>
                ) : (
                  <div className="max-h-44 overflow-y-auto space-y-1.5 pe-1">
                    {filteredFriendOptions.map((friend) => {
                      const isSelected = draft.selectedFriendUids.includes(friend.uid);
                      return (
                        <div
                          key={friend.uid}
                          className={`rounded-xl px-2.5 py-2 border flex items-center justify-between gap-2 transition ${
                            isSelected
                              ? 'bg-emerald-500/12 border-emerald-500/45'
                              : 'bg-white/80 dark:bg-white/[0.03] border-stone-200/80 dark:border-white/10'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleSelectedFriend(friend.uid)}
                            className="flex items-center gap-2.5 min-w-0 flex-1 text-start"
                          >
                            {friend.avatarUrl ? (
                              <img
                                src={friend.avatarUrl}
                                alt={friend.displayName}
                                referrerPolicy="no-referrer"
                                className="w-7 h-7 rounded-full object-cover shrink-0"
                              />
                            ) : (
                              <div className="w-7 h-7 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-300 font-bold text-[10px] flex items-center justify-center shrink-0">
                                {friend.displayName.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                {friend.displayName}
                              </p>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                {friend.isFriend
                                  ? tr('Ami suivi', 'Followed friend', 'صديق متابَع')
                                  : friend.roleLabel || tr('Explorateur', 'Explorer', 'مستكشف')}
                              </p>
                            </div>
                          </button>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {!friend.isFriend && onToggleFriendFollow && (
                              <button
                                type="button"
                                onClick={() => onToggleFriendFollow(friend.uid)}
                                title={tr('Ajouter en ami', 'Add as friend', 'إضافة كصديق')}
                                className="p-1.5 rounded-lg bg-amber-500/15 text-amber-800 dark:text-amber-300 hover:bg-amber-500/25"
                              >
                                <UserPlus className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleToggleSelectedFriend(friend.uid)}
                              aria-pressed={isSelected}
                              className={`w-7 h-7 rounded-lg flex items-center justify-center border transition ${
                                isSelected
                                  ? 'bg-emerald-600 border-emerald-600 text-white'
                                  : 'border-slate-300 dark:border-slate-600 text-transparent'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Section 2: Ghost Mode */}
          <section className="rounded-2xl border border-violet-500/30 bg-violet-500/[0.06] p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    ghostActive
                      ? 'bg-violet-600 text-white'
                      : 'bg-violet-500/15 text-violet-700 dark:text-violet-300'
                  }`}
                >
                  <Ghost className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    {tr('Mode Fantôme', 'Ghost Mode', 'وضع الشبح')}
                  </h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    {tr(
                      'Masque instantanément votre position sur la carte',
                      'Instantly hides your position on the map',
                      'يخفي موقعك فوراً عن الجميع على الخريطة'
                    )}
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={ghostActive}
                onClick={handleToggleGhost}
                className={`relative w-12 h-7 rounded-full transition-colors shrink-0 ${
                  ghostActive ? 'bg-violet-600' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow transform transition-transform ${
                    ghostActive ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {durationOptions.map((dur) => {
                const selected = draft.ghostDuration === dur.id && ghostActive;
                return (
                  <button
                    key={dur.id}
                    type="button"
                    onClick={() => handleSelectGhostDuration(dur.id)}
                    className={`rounded-xl p-2 text-start border transition ${
                      selected
                        ? 'bg-violet-600 text-white border-violet-500 shadow-sm'
                        : 'bg-white/80 dark:bg-slate-900/70 border-stone-200 dark:border-white/10 text-slate-800 dark:text-slate-200 hover:border-violet-400'
                    }`}
                  >
                    <p className="text-[11px] font-extrabold leading-tight">{dur.label}</p>
                    <p
                      className={`text-[10px] mt-0.5 leading-tight ${
                        selected ? 'text-violet-100' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {dur.hint}
                    </p>
                  </button>
                );
              })}
            </div>

            {ghostActive && (
              <div className="flex items-center gap-2 text-xs font-semibold text-violet-800 dark:text-violet-200 bg-violet-500/15 rounded-xl px-3 py-2">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>{formatGhostRemainingLabel(draft, lang, nowTick)}</span>
              </div>
            )}
          </section>

          {/* Section 3: Automatic Context Refresh */}
          <section className="rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50/75 dark:bg-white/[0.03] p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-start gap-2.5 min-w-0">
                <LocateFixed className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    {tr('Mise à jour automatique', 'Automatic location refresh', 'التحديث التلقائي للموقع')}
                  </h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed mt-0.5">
                    {tr(
                      'Votre position s’actualise lorsque vous ouvrez ou accédez à un parcours, une activité ou un challenge sur MANGOREMA.',
                      'Your position refreshes automatically when you open or access a trail, activity, or challenge on MANGOREMA.',
                      'يتحدث موقعك تلقائياً عند فتح مسار أو نشاط أو تحدٍ على مانغوريما.'
                    )}
                  </p>
                </div>
              </div>
            </div>

            {lastSharedLocation && (
              <div className="rounded-xl bg-white dark:bg-slate-900/70 border border-stone-200 dark:border-white/10 px-3 py-2 text-[11px] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">
                    {formatContextBadgeLabel(lastSharedLocation.lastContextType, lang)}
                  </span>
                  {lastSharedLocation.lastContextTitle && (
                    <span className="text-slate-700 dark:text-slate-300 truncate">
                      {' '}
                      · {lastSharedLocation.lastContextTitle}
                    </span>
                  )}
                  <span className="block font-mono text-[10px] text-slate-500 dark:text-slate-400">
                    {lastSharedLocation.lat.toFixed(4)}, {lastSharedLocation.lng.toFixed(4)} ·{' '}
                    {lastSharedLocation.updatedAtLabel}
                  </span>
                </div>
              </div>
            )}

            {isSignedIn && onManualRefreshPosition && (
              <button
                type="button"
                disabled={isRefreshingPosition}
                onClick={() => void onManualRefreshPosition()}
                className="w-full min-h-[40px] px-3.5 py-2 rounded-xl glass-surface border border-emerald-500/35 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-2 hover:bg-emerald-500/10 transition disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingPosition ? 'animate-spin' : ''}`} />
                <span>
                  {isRefreshingPosition
                    ? tr('Actualisation GPS...', 'Updating GPS...', 'جارٍ تحديث GPS...')
                    : tr('Actualiser ma position maintenant', 'Refresh my position now', 'تحديث موقعي الآن')}
                </span>
              </button>
            )}
          </section>

          {statusFeedback && (
            <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/12 border border-emerald-500/35 rounded-xl px-3.5 py-2 text-center">
              {statusFeedback}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-stone-200 dark:border-white/10 flex items-center justify-end gap-2.5 shrink-0 bg-stone-50/70 dark:bg-black/20">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl glass-surface border border-stone-200 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-slate-200"
          >
            {tr('Annuler', 'Cancel', 'إلغاء')}
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => void handleSave()}
            className="min-h-[44px] px-5 py-2 rounded-xl copper-gradient text-slate-950 font-black text-xs shadow-md active:scale-95 transition disabled:opacity-50"
          >
            {isSaving
              ? tr('Enregistrement...', 'Saving...', 'جارٍ الحفظ...')
              : tr('Enregistrer', 'Save settings', 'حفظ الإعدادات')}
          </button>
        </div>
      </div>
    </div>
  );
};
