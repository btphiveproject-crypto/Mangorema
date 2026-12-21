/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  CloudSun,
  Droplets,
  Wind,
  CloudRain,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Compass,
  Thermometer,
  ChevronDown,
  Waves,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import {
  KEY_WEATHER_ZONES,
  WeatherZone,
  ZoneWeatherData,
  fetchAllParksWeather,
  getAllCachedParksWeather,
  mapWmoCodeToLocalized,
  getTrailAdvisory,
  formatDayLabel,
} from '../utils/weatherService';
import { getZoneTideForecast, isCoastalWeatherZone } from '../utils/tideService';
import { useLanguage } from '../contexts/LanguageContext';

export const WeatherWidget: React.FC = () => {
  const { lang, t, tr } = useLanguage();
  const [selectedZone, setSelectedZone] = useState<WeatherZone>(KEY_WEATHER_ZONES[0]);
  const [weatherByZone, setWeatherByZone] = useState<Record<string, ZoneWeatherData>>(() =>
    getAllCachedParksWeather()
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showMobileForecast, setShowMobileForecast] = useState<boolean>(false);

  const loadAllWeather = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    const cached = getAllCachedParksWeather();
    if (Object.keys(cached).length > 0) {
      setWeatherByZone((prev) => ({ ...cached, ...prev }));
    }

    try {
      const liveMap = await fetchAllParksWeather(KEY_WEATHER_ZONES);
      setWeatherByZone(liveMap);
    } catch {
      if (Object.keys(cached).length === 0) {
        setErrorMsg(t.weather.errorMsg);
      }
    } finally {
      setIsLoading(false);
    }
  }, [t.weather.errorMsg]);

  useEffect(() => {
    loadAllWeather();
  }, [loadAllWeather]);

  const weather = weatherByZone[selectedZone.id] || null;
  const localizedZone = t.weather.parkNames[selectedZone.id] || {
    name: selectedZone.name,
    shortName: selectedZone.shortName,
    region: selectedZone.region,
  };

  const localizedCondition = weather
    ? mapWmoCodeToLocalized(weather.weatherCode, lang)
    : null;
  const localizedAdvisory = weather
    ? getTrailAdvisory(weather.weatherCode, weather.precipitation, weather.windSpeed, lang)
    : null;

  const tideForecast = getZoneTideForecast(selectedZone.id, Date.now(), lang);

  const buildTideSvgPaths = (samples: NonNullable<typeof tideForecast>['samples']) => {
    const width = 280;
    const height = 56;
    const padX = 4;
    const padY = 6;
    const heights = samples.map((s) => s.heightM);
    const minH = Math.min(...heights) - 0.15;
    const maxH = Math.max(...heights) + 0.15;
    const range = Math.max(0.2, maxH - minH);

    const coords = samples.map((s, idx) => {
      const x = padX + (idx / Math.max(1, samples.length - 1)) * (width - padX * 2);
      const y = padY + (1 - (s.heightM - minH) / range) * (height - padY * 2);
      return { x, y };
    });

    const linePath = coords
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');
    const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height} L ${coords[0].x.toFixed(1)} ${height} Z`;

    return { width, height, linePath, areaPath, start: coords[0] };
  };

  return (
    <section
      aria-label={t.weather.title}
      className="glass-card border border-white/60 dark:border-white/12 rounded-3xl p-4 space-y-3"
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl copper-gradient text-slate-950 flex items-center justify-center shadow-sm shrink-0">
            <CloudSun className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-serif-display font-bold text-sm text-slate-900 dark:text-white truncate">
              {t.weather.title}
            </h2>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
              {t.weather.subtitle}
              <span aria-hidden="true"> · </span>
              <span className={weather?.isCached ? 'text-amber-700 dark:text-amber-400 font-medium' : 'text-emerald-700 dark:text-emerald-400 font-medium'}>
                {weather?.isCached ? t.weather.cachedTag : t.weather.liveTag}
              </span>
              {weather?.fetchedAt && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono tabular-nums">{weather.fetchedAt}</span>
                </>
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadAllWeather}
          disabled={isLoading}
          title={t.weather.refreshTooltip}
          aria-label={t.weather.refreshTooltip}
          className="min-h-[44px] min-w-[44px] rounded-xl glass-surface hover:bg-white/75 dark:hover:bg-white/12 border border-white/60 dark:border-white/12 text-amber-700 dark:text-amber-400 flex items-center justify-center transition active:scale-95 disabled:opacity-50 shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Interactive Multi-Park Selector Strip with Live Temp Preview */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5" role="tablist" aria-label={t.weather.title}>
        {KEY_WEATHER_ZONES.map((zone) => {
          const isSelected = zone.id === selectedZone.id;
          const zoneData = weatherByZone[zone.id];
          const zoneLabels = t.weather.parkNames[zone.id] || zone;
          const zoneCond = zoneData ? mapWmoCodeToLocalized(zoneData.weatherCode, lang) : null;

          return (
            <button
              key={zone.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedZone(zone)}
              className={`min-h-[44px] px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition flex items-center gap-1.5 shrink-0 ${
                isSelected
                  ? 'copper-gradient text-slate-950 shadow-sm'
                  : 'glass-surface border border-white/55 dark:border-white/12 text-slate-800 dark:text-slate-200 hover:border-amber-500/45 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              {zoneCond && (
                <span className="text-sm leading-none" aria-hidden="true">
                  {zoneCond.emoji}
                </span>
              )}
              <span>{zoneLabels.shortName}</span>
              {isCoastalWeatherZone(zone.id) && (
                <Waves
                  className={`w-3 h-3 shrink-0 ${
                    isSelected ? 'text-slate-950/75' : 'text-sky-600 dark:text-sky-400'
                  }`}
                  aria-hidden="true"
                />
              )}
              {zoneData && (
                <span
                  className={`font-mono tabular-nums text-[10.5px] ${
                    isSelected ? 'text-slate-950/90 font-black' : 'text-amber-700 dark:text-amber-400 font-bold'
                  }`}
                >
                  {zoneData.temperature}°
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Park Weather Detail */}
      {errorMsg && !weather ? (
        <div className="bg-red-50 dark:bg-red-950/30 border border-red-500/35 rounded-2xl p-3 flex items-center justify-between gap-3 text-xs text-red-800 dark:text-red-200">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
            <span className="text-[11px] leading-snug">{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={loadAllWeather}
            className="min-h-[40px] px-3 py-1.5 bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 rounded-xl text-[11px] font-bold shrink-0"
          >
            {t.weather.retryBtn}
          </button>
        </div>
      ) : weather && localizedCondition && localizedAdvisory ? (
        <div className="space-y-3 pt-1">
          {/* Focused Park Summary (unboxed, spacious) */}
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 text-start">
              <span className="text-xs font-bold text-amber-800 dark:text-amber-400 block truncate">
                {localizedZone.name}
              </span>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xl leading-none" aria-hidden="true">
                  {localizedCondition.emoji}
                </span>
                <div className="min-w-0">
                  <span className="text-xs font-bold text-slate-900 dark:text-white block truncate">
                    {localizedCondition.label}
                  </span>
                  <span className="text-[10.5px] text-slate-600 dark:text-slate-400 flex items-center gap-1 tabular-nums">
                    <Thermometer className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                    {t.weather.feelsLike} {weather.apparentTemperature}°C
                  </span>
                </div>
              </div>
            </div>

            <div className="text-end shrink-0">
              <div className="text-2xl sm:text-3xl font-black text-amber-700 dark:text-amber-400 font-mono tabular-nums leading-none">
                {weather.temperature}°C
              </div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-1 truncate max-w-[110px]">
                {localizedZone.region}
              </span>
            </div>
          </div>

          {/* 3 Outdoor Telemetry Metrics (hairline divided, zero nested clutter) */}
          <div className="grid grid-cols-3 divide-x divide-stone-200 dark:divide-white/10 py-2 border-y border-stone-200/80 dark:border-white/10">
            <div className="pe-2 flex items-center gap-1.5 sm:gap-2">
              <Droplets className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-600 dark:text-sky-400 shrink-0" />
              <div className="min-w-0">
                <span className="text-[10px] text-slate-600 dark:text-slate-400 block truncate">
                  {t.weather.humidity}
                </span>
                <strong className="text-xs text-slate-900 dark:text-white font-mono tabular-nums">
                  {weather.humidity}%
                </strong>
              </div>
            </div>

            <div className="px-2 flex items-center gap-1.5 sm:gap-2">
              <Wind className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <span className="text-[10px] text-slate-600 dark:text-slate-400 block truncate">
                  {t.weather.wind}
                </span>
                <strong className="text-xs text-slate-900 dark:text-white font-mono tabular-nums">
                  {weather.windSpeed} km/h
                </strong>
              </div>
            </div>

            <div className="ps-2 flex items-center gap-1.5 sm:gap-2">
              <CloudRain className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <div className="min-w-0">
                <span className="text-[10px] text-slate-600 dark:text-slate-400 block truncate">
                  {t.weather.precip}
                </span>
                <strong className="text-xs text-slate-900 dark:text-white font-mono tabular-nums">
                  {weather.precipitation} mm
                </strong>
              </div>
            </div>
          </div>

          {/* ANPN Trail Condition Advisory + Mobile 4-Day Toggle */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[11px] min-w-0">
              {localizedAdvisory.level === 'optimal' ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : localizedAdvisory.level === 'caution' ? (
                <Compass className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" />
              )}
              <span
                className={`leading-snug font-medium ${
                  localizedAdvisory.level === 'alert'
                    ? 'text-red-700 dark:text-red-300'
                    : localizedAdvisory.level === 'caution'
                    ? 'text-amber-800 dark:text-amber-300'
                    : 'text-emerald-800 dark:text-emerald-300'
                }`}
              >
                {localizedAdvisory.text}
              </span>
            </div>

            {weather.daily.length > 0 && (
              <button
                type="button"
                onClick={() => setShowMobileForecast((v) => !v)}
                className="sm:hidden shrink-0 px-2.5 py-1 rounded-lg glass-surface text-[10.5px] font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1"
              >
                <span>{tr('4j', '4d', '4 أيام')}</span>
                <ChevronDown
                  className={`w-3 h-3 transition-transform ${showMobileForecast ? 'rotate-180' : ''}`}
                />
              </button>
            )}
          </div>

          {/* 4-Day Forecast Strip (always visible on sm+, toggleable on mobile) */}
          {weather.daily.length > 0 && (
            <div
              className={`${
                showMobileForecast ? 'grid' : 'hidden sm:grid'
              } grid-cols-4 gap-1.5 pt-1`}
              aria-label={t.weather.forecast4Days}
            >
              {weather.daily.map((day, idx) => {
                const dayCond = mapWmoCodeToLocalized(day.weatherCode, lang);
                const label = formatDayLabel(day.date, idx, lang);
                return (
                  <div
                    key={day.date}
                    className="glass-surface border border-white/45 dark:border-white/10 rounded-xl p-2 text-center space-y-0.5"
                  >
                    <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 block truncate">
                      {label}
                    </span>
                    <span className="text-base block leading-tight" title={dayCond.label}>
                      {dayCond.emoji}
                    </span>
                    <div className="text-[10.5px] font-mono tabular-nums">
                      <strong className="text-slate-900 dark:text-white">{day.tempMax}°</strong>
                      <span className="text-slate-500">/{day.tempMin}°</span>
                    </div>
                    <span className="text-[9.5px] text-sky-700 dark:text-sky-400 font-semibold font-mono tabular-nums block">
                      {day.precipProbMax}%
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Coastal Tidal Movements Panel */}
          <div className="pt-3 border-t border-stone-200/80 dark:border-white/10 space-y-2.5">
            {tideForecast ? (
              (() => {
                const svg = buildTideSvgPaths(tideForecast.samples);
                const isRising = tideForecast.trend === 'rising';
                return (
                  <>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Waves className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                        <div className="min-w-0">
                          <h3 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {tr('Mouvements des marées', 'Tide movements', 'حركة المد والجزر')}
                          </h3>
                          <p className="text-[10.5px] text-slate-600 dark:text-slate-400 truncate">
                            {tideForecast.stationName}
                            <span aria-hidden="true"> · </span>
                            <span className="font-mono tabular-nums">
                              {tr('Coeff.', 'Coeff.', 'المعامل')} {tideForecast.coefficient}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="text-end shrink-0">
                        <div className="inline-flex items-center gap-1 text-xs font-black font-mono tabular-nums text-sky-700 dark:text-sky-400">
                          {isRising ? (
                            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <ArrowDownRight className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{tideForecast.currentHeightM.toFixed(2)} m</span>
                        </div>
                        <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 block">
                          {isRising
                            ? tr('Marée montante', 'Rising tide', 'مد صاعد')
                            : tr('Marée descendante', 'Falling tide', 'جزر نازل')}
                        </span>
                      </div>
                    </div>

                    {/* 24h Tide Curve SVG */}
                    <div className="space-y-1">
                      <svg
                        viewBox={`0 0 ${svg.width} ${svg.height}`}
                        role="img"
                        aria-label={tr(
                          'Courbe des marées sur 24 heures',
                          '24-hour tide curve',
                          'منحنى المد والجزر لمدة 24 ساعة'
                        )}
                        className="w-full h-14 overflow-visible"
                        preserveAspectRatio="none"
                      >
                        <defs>
                          <linearGradient id={`tide-grad-${tideForecast.zoneId}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="rgb(14 165 233)" stopOpacity="0.32" />
                            <stop offset="100%" stopColor="rgb(14 165 233)" stopOpacity="0.02" />
                          </linearGradient>
                        </defs>
                        <path d={svg.areaPath} fill={`url(#tide-grad-${tideForecast.zoneId})`} />
                        <path
                          d={svg.linePath}
                          fill="none"
                          stroke="rgb(2 132 199)"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <circle
                          cx={svg.start.x}
                          cy={svg.start.y}
                          r="3.5"
                          fill="rgb(245 158 11)"
                          stroke="white"
                          strokeWidth="1.5"
                        />
                      </svg>
                      <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        <span>{tr('Maint.', 'Now', 'الآن')}</span>
                        <span>+6h</span>
                        <span>+12h</span>
                        <span>+18h</span>
                        <span>+24h</span>
                      </div>
                    </div>

                    {/* Next High / Low Tide Times */}
                    <div className="grid grid-cols-2 divide-x divide-stone-200 dark:divide-white/10 pt-1 text-[11px]">
                      <div className="pe-3 flex items-center justify-between gap-2">
                        <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1 truncate">
                          <ArrowUpRight className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                          {tr('Pleine mer', 'High tide', 'المد الأعلى')}
                        </span>
                        <strong className="font-mono tabular-nums text-slate-900 dark:text-white shrink-0">
                          {tideForecast.nextHigh.timeLabel} · {tideForecast.nextHigh.heightM.toFixed(1)}m
                        </strong>
                      </div>
                      <div className="ps-3 flex items-center justify-between gap-2">
                        <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1 truncate">
                          <ArrowDownRight className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                          {tr('Basse mer', 'Low tide', 'الجزر الأدنى')}
                        </span>
                        <strong className="font-mono tabular-nums text-slate-900 dark:text-white shrink-0">
                          {tideForecast.nextLow.timeLabel} · {tideForecast.nextLow.heightM.toFixed(1)}m
                        </strong>
                      </div>
                    </div>

                    {/* Coastal Safety & Activity Advisory */}
                    <p
                      className={`text-[11px] leading-snug ${
                        tideForecast.advisory.level === 'caution'
                          ? 'text-amber-800 dark:text-amber-300 font-medium'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {tideForecast.advisory.text}{' '}
                      <span className="opacity-75">
                        ({tr('prévision astronomique locale', 'estimated astronomical tide', 'تقدير فلكي محلي')})
                      </span>
                    </p>
                  </>
                );
              })()
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <Waves className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  {tr(
                    'Zone intérieure (hors marée atlantique)',
                    'Inland park (no Atlantic tide)',
                    'منتزه داخلي (خارج نطاق المد)'
                  )}
                </span>
                <div className="flex items-center gap-1.5">
                  {(['mondah', 'pongara', 'loango'] as const).map((cid) => {
                    const target = KEY_WEATHER_ZONES.find((z) => z.id === cid);
                    if (!target) return null;
                    const label = t.weather.parkNames[cid]?.shortName || target.shortName;
                    return (
                      <button
                        key={cid}
                        type="button"
                        onClick={() => setSelectedZone(target)}
                        className="px-2 py-1 rounded-lg bg-sky-500/12 hover:bg-sky-500/20 text-sky-800 dark:text-sky-300 font-semibold text-[10.5px] transition"
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="glass-surface border border-white/50 dark:border-white/10 rounded-2xl p-5 flex items-center justify-center gap-2.5 text-xs text-slate-700 dark:text-slate-300">
          <RefreshCw className="w-4 h-4 text-amber-600 dark:text-amber-400 animate-spin shrink-0" />
          <span>{t.weather.loadingText}</span>
        </div>
      )}
    </section>
  );
};
