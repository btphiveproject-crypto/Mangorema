/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { Award, MapPin, Sparkles, Trophy, UserPlus } from 'lucide-react';
import { PublicExplorerProfile, UserProfile } from '../types';
import {
  computeMonthlyEcoLeaderboard,
  getCurrentMonthKey,
} from '../data/activityPoints';
import { sanitizeImageUrl } from '../utils/urlSecurity';
import { useLanguage } from '../contexts/LanguageContext';

interface MonthlyEcoLeaderboardCardProps {
  publicProfiles: PublicExplorerProfile[];
  currentUid?: string;
  currentUserProfile?: UserProfile;
  onOpenReferral?: () => void;
  compact?: boolean;
}

export const MonthlyEcoLeaderboardCard: React.FC<MonthlyEcoLeaderboardCardProps> = ({
  publicProfiles,
  currentUid,
  currentUserProfile,
  onOpenReferral,
  compact = false,
}) => {
  const { locale, tr } = useLanguage();
  const [selectedParkFilter, setSelectedParkFilter] = useState<string>('ALL');
  const monthKey = getCurrentMonthKey();

  const monthTitle = useMemo(() => {
    try {
      const [y, m] = monthKey.split('-').map(Number);
      return new Date(Date.UTC(y, (m || 1) - 1, 1)).toLocaleDateString(locale, {
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return monthKey;
    }
  }, [locale, monthKey]);

  const fullLeaderboard = useMemo(
    () =>
      computeMonthlyEcoLeaderboard({
        publicProfiles,
        currentUid,
        currentUserProfile,
        monthKey,
      }),
    [currentUid, currentUserProfile, monthKey, publicProfiles]
  );

  const availableParks = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of fullLeaderboard) {
      if (!row.favoritePark) continue;
      counts.set(row.favoritePark, (counts.get(row.favoritePark) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([park]) => park);
  }, [fullLeaderboard]);

  const filteredEntries = useMemo(() => {
    const list =
      selectedParkFilter === 'ALL'
        ? fullLeaderboard
        : fullLeaderboard.filter((e) => e.favoritePark === selectedParkFilter);
    return list.map((entry, idx) => ({ ...entry, rank: idx + 1 }));
  }, [fullLeaderboard, selectedParkFilter]);

  const topEntries = filteredEntries.slice(0, compact ? 5 : 8);
  const myEntry = filteredEntries.find((e) => e.isCurrentUser) || null;

  return (
    <section className="glass-card border border-emerald-500/30 rounded-3xl p-4 sm:p-5 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5" />
            <span>
              {tr('Défi mensuel inter-parcs', 'Monthly Inter-Park Challenge', 'التحدي الشهري بين المنتزهات')}
            </span>
          </span>
          <h3 className="font-serif-display text-sm sm:text-base font-bold text-slate-900 dark:text-white capitalize mt-0.5">
            {tr('Classement éco', 'Eco Leaderboard', 'ترتيب المساهمين')} · {monthTitle}
          </h3>
        </div>
        {onOpenReferral && (
          <button
            type="button"
            onClick={onOpenReferral}
            className="min-h-[36px] px-2.5 py-1 rounded-xl copper-gradient text-slate-950 font-black text-[11px] flex items-center gap-1 shrink-0 shadow-sm"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>+150 pts</span>
          </button>
        )}
      </div>

      <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
        {tr(
          'Signalements terrain, défis Zéro Déchet, sentiers tracés et sorties éco cumulés ce mois-ci.',
          'Field sightings, Zero-Waste challenges, mapped trails, and eco outings earned this month.',
          'البلاغات الميدانية وتحديات صفر نفايات والمسارات المرسومة هذا الشهر.'
        )}
      </p>

      {availableParks.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setSelectedParkFilter('ALL')}
            className={`min-h-[34px] px-2.5 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap transition ${
              selectedParkFilter === 'ALL'
                ? 'bg-emerald-600 text-white'
                : 'bg-stone-100 dark:bg-white/5 text-slate-600 dark:text-slate-300'
            }`}
          >
            {tr('Tous les parcs', 'All parks', 'كل المنتزهات')}
          </button>
          {availableParks.map((park) => (
            <button
              key={park}
              type="button"
              onClick={() => setSelectedParkFilter(park)}
              className={`min-h-[34px] px-2.5 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap transition ${
                selectedParkFilter === park
                  ? 'bg-emerald-600 text-white'
                  : 'bg-stone-100 dark:bg-white/5 text-slate-600 dark:text-slate-300'
              }`}
            >
              {park}
            </button>
          ))}
        </div>
      )}

      {topEntries.length === 0 ? (
        <div className="p-4 rounded-2xl bg-stone-50 dark:bg-slate-950/60 border border-dashed border-stone-200 dark:border-white/10 text-center text-xs text-slate-500">
          {tr(
            'Aucun contributeur classé pour ce parc ce mois-ci.',
            'No ranked contributors for this park yet this month.',
            'لا يوجد مساهمون مصنفون لهذا المنتزه بعد.'
          )}
        </div>
      ) : (
        <div className="space-y-1.5">
          {topEntries.map((entry) => {
            const avatar = sanitizeImageUrl(entry.avatarUrl);
            return (
              <div
                key={entry.uid}
                className={`px-3 py-2 rounded-2xl border flex items-center justify-between gap-2.5 text-xs ${
                  entry.isCurrentUser
                    ? 'bg-amber-500/12 border-amber-500/45'
                    : 'bg-white/75 dark:bg-slate-950/65 border-stone-200/80 dark:border-white/10'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-6 h-6 rounded-lg font-mono font-black text-[11px] flex items-center justify-center shrink-0 tabular-nums ${
                      entry.rank === 1
                        ? 'copper-gradient text-slate-950'
                        : entry.rank === 2
                        ? 'bg-slate-300 text-slate-900'
                        : entry.rank === 3
                        ? 'bg-amber-700 text-white'
                        : 'bg-stone-100 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {entry.rank}
                  </span>
                  {avatar ? (
                    <img
                      src={avatar}
                      alt={entry.displayName}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-full object-cover border border-amber-500/40 shrink-0"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-emerald-600/20 text-emerald-700 dark:text-emerald-300 font-bold text-[11px] flex items-center justify-center shrink-0">
                      {entry.displayName.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <strong className="text-slate-900 dark:text-white block truncate">
                      {entry.displayName}
                      {entry.isCurrentUser ? ` (${tr('Moi', 'Me', 'أنا')})` : ''}
                    </strong>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 text-emerald-600 shrink-0" />
                      <span className="truncate">{entry.favoritePark}</span>
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0 tabular-nums">
                  <strong className="font-mono text-emerald-700 dark:text-emerald-400 block">
                    {entry.monthlyEcoPoints.toLocaleString(locale)} pts
                  </strong>
                  <span className="text-[10px] text-slate-500 block">
                    {entry.monthlyContributionsCount} {tr('actions', 'actions', 'مبادرات')}
                  </span>
                </div>
              </div>
            );
          })}

          {myEntry && myEntry.rank > topEntries.length && (
            <div className="pt-1.5 border-t border-stone-200 dark:border-white/10 flex items-center justify-between text-[11px] px-2 text-amber-800 dark:text-amber-300 font-bold tabular-nums">
              <span className="flex items-center gap-1">
                <Award className="w-3.5 h-3.5" />
                {tr('Mon rang ce mois :', 'My rank this month:', 'ترتيبي هذا الشهر:')} #{myEntry.rank}
              </span>
              <span className="font-mono">{myEntry.monthlyEcoPoints.toLocaleString(locale)} pts</span>
            </div>
          )}
        </div>
      )}

      <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 pt-1 border-t border-stone-200/70 dark:border-white/10">
        <span className="flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-amber-500" />
          {tr('Top 3 parcs récompensés chaque fin de mois', 'Top 3 parks honored every month-end', 'تكريم أفضل 3 في نهاية الشهر')}
        </span>
      </div>
    </section>
  );
};
