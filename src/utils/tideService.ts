/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { AppLanguage } from '../types';

export interface CoastalTideStation {
  zoneId: string;
  stationName: string;
  meanLevelM: number;
  m2AmplitudeM: number;
  s2AmplitudeM: number;
  phaseOffsetMin: number;
  rangeLabel: string;
}

export interface TideSamplePoint {
  offsetHours: number;
  timestampMs: number;
  heightM: number;
  label: string;
}

export interface TideExtremeEvent {
  type: 'HIGH' | 'LOW';
  timestampMs: number;
  timeLabel: string;
  heightM: number;
}

export interface ZoneTideForecast {
  zoneId: string;
  stationName: string;
  isCoastal: true;
  currentHeightM: number;
  trend: 'rising' | 'falling';
  coefficient: number;
  cyclePercent: number;
  nextHigh: TideExtremeEvent;
  nextLow: TideExtremeEvent;
  events: TideExtremeEvent[];
  samples: TideSamplePoint[];
  advisory: {
    level: 'optimal' | 'caution';
    text: string;
  };
}

// Principal lunar (M2) and solar (S2) semi-diurnal periods in hours
const M2_PERIOD_HOURS = 12.4206012;
const S2_PERIOD_HOURS = 12.0;

// Reference epoch (UTC) near a known full-moon spring-tide cycle for coherent phase alignment
const REF_EPOCH_MS = Date.UTC(2026, 0, 1, 3, 15, 0);

export const COASTAL_TIDE_STATIONS: Record<string, CoastalTideStation> = {
  mondah: {
    zoneId: 'mondah',
    stationName: 'Estuaire Libreville · Cap Estérias',
    meanLevelM: 1.25,
    m2AmplitudeM: 0.72,
    s2AmplitudeM: 0.24,
    phaseOffsetMin: 0,
    rangeLabel: '0,3 – 2,2 m',
  },
  pongara: {
    zoneId: 'pongara',
    stationName: 'Pointe-Denis · Parc de Pongara',
    meanLevelM: 1.28,
    m2AmplitudeM: 0.75,
    s2AmplitudeM: 0.25,
    phaseOffsetMin: 18,
    rangeLabel: '0,3 – 2,3 m',
  },
  loango: {
    zoneId: 'loango',
    stationName: 'Lagune Iguéla · Côte de Loango',
    meanLevelM: 1.18,
    m2AmplitudeM: 0.64,
    s2AmplitudeM: 0.21,
    phaseOffsetMin: 38,
    rangeLabel: '0,3 – 2,0 m',
  },
};

export function isCoastalWeatherZone(zoneId: string): boolean {
  return Boolean(COASTAL_TIDE_STATIONS[zoneId]);
}

function formatHourMin(tsMs: number): string {
  const d = new Date(tsMs);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}h${mm}`;
}

export function evaluateTideHeightM(station: CoastalTideStation, timestampMs: number): number {
  const elapsedHours =
    (timestampMs - REF_EPOCH_MS) / 3600000 - station.phaseOffsetMin / 60;
  const omegaM2 = (2 * Math.PI) / M2_PERIOD_HOURS;
  const omegaS2 = (2 * Math.PI) / S2_PERIOD_HOURS;

  const h =
    station.meanLevelM +
    station.m2AmplitudeM * Math.cos(omegaM2 * elapsedHours) +
    station.s2AmplitudeM * Math.cos(omegaS2 * elapsedHours);

  return Math.round(h * 100) / 100;
}

export function computeTideCoefficient(station: CoastalTideStation, timestampMs: number): number {
  const elapsedHours =
    (timestampMs - REF_EPOCH_MS) / 3600000 - station.phaseOffsetMin / 60;
  const phaseDiff =
    2 * Math.PI * elapsedHours * (1 / M2_PERIOD_HOURS - 1 / S2_PERIOD_HOURS);
  const effectiveAmp = Math.sqrt(
    station.m2AmplitudeM * station.m2AmplitudeM +
      station.s2AmplitudeM * station.s2AmplitudeM +
      2 * station.m2AmplitudeM * station.s2AmplitudeM * Math.cos(phaseDiff)
  );
  const maxAmp = station.m2AmplitudeM + station.s2AmplitudeM;
  const minAmp = Math.max(0.05, Math.abs(station.m2AmplitudeM - station.s2AmplitudeM));
  const normalized = (effectiveAmp - minAmp) / Math.max(0.01, maxAmp - minAmp);
  return Math.round(35 + Math.max(0, Math.min(1, normalized)) * 75);
}

function buildCoastalAdvisory(
  zoneId: string,
  trend: 'rising' | 'falling',
  coefficient: number,
  lang: AppLanguage
): { level: 'optimal' | 'caution'; text: string } {
  if (coefficient >= 85) {
    if (lang === 'en') {
      return {
        level: 'caution',
        text: `Spring tide (coeff. ${coefficient}): strong currents on mangrove channels & estuary crossings.`,
      };
    }
    if (lang === 'ar') {
      return {
        level: 'caution',
        text: `مد قوي (معامل ${coefficient}): تيارات قوية في قنوات المانغروف وعبور المصب.`,
      };
    }
    return {
      level: 'caution',
      text: `Vives-eaux (coeff. ${coefficient}) : courants marqués dans les chenaux de mangrove et traversées d'estuaire.`,
    };
  }

  if (zoneId === 'pongara') {
    if (lang === 'en') {
      return {
        level: 'optimal',
        text:
          trend === 'rising'
            ? 'Rising tide: ideal window for Pointe-Denis shuttle landings.'
            : 'Falling tide: wide sandy beaches ideal for turtle track walks.',
      };
    }
    if (lang === 'ar') {
      return {
        level: 'optimal',
        text:
          trend === 'rising'
            ? 'مد صاعد: توقيت مثالي لعبور القوارب نحو بوانت دينيس.'
            : 'جزر نازل: شواطئ واسعة مثالية للمشي ومراقبة آثار السلاحف.',
      };
    }
    return {
      level: 'optimal',
      text:
        trend === 'rising'
          ? 'Marée montante : fenêtre favorable pour l’accostage des navettes Pointe-Denis.'
          : 'Marée descendante : grande plage dégagée, idéal pour l’observation des traces de tortues.',
    };
  }

  if (zoneId === 'loango') {
    if (lang === 'en') {
      return {
        level: 'optimal',
        text:
          trend === 'rising'
            ? 'Rising tide: smooth lagoon navigation toward Iguéla.'
            : 'Falling tide: coastal sandbanks emerging along Loango beaches.',
      };
    }
    if (lang === 'ar') {
      return {
        level: 'optimal',
        text:
          trend === 'rising'
            ? 'مد صاعد: ملاحة سلسة في بحيرة إيغويلا.'
            : 'جزر نازل: انكشاف الضفاف الرملية على سواحل لوانغو.',
      };
    }
    return {
      level: 'optimal',
      text:
        trend === 'rising'
          ? 'Marée montante : navigation fluide sur la lagune Iguéla.'
          : 'Marée descendante : bancs de sable côtiers découverts sur les plages de Loango.',
    };
  }

  if (lang === 'en') {
    return {
      level: 'optimal',
      text:
        trend === 'rising'
          ? 'Rising tide: deep water in Cap Estérias & Mondah mangroves.'
          : 'Falling tide: exposed rocky shore & estuarine biodiversity.',
    };
  }
  if (lang === 'ar') {
    return {
      level: 'optimal',
      text:
        trend === 'rising'
          ? 'مد صاعد: مياه عميقة مناسبة لقنوات المانغروف في موندا.'
          : 'جزر نازل: انكشاف السواحل الصخرية وتنوعها الحيوي.',
    };
  }
  return {
    level: 'optimal',
    text:
      trend === 'rising'
        ? 'Marée montante : bonne profondeur pour le kayak en mangrove de la Mondah.'
        : 'Marée descendante : estran rocheux découvert au Cap Estérias, prudence sur les rochers glissants.',
  };
}

export function getZoneTideForecast(
  zoneId: string,
  nowMs: number = Date.now(),
  lang: AppLanguage = 'fr'
): ZoneTideForecast | null {
  const station = COASTAL_TIDE_STATIONS[zoneId];
  if (!station) return null;

  const currentHeightM = evaluateTideHeightM(station, nowMs);
  const aheadHeightM = evaluateTideHeightM(station, nowMs + 10 * 60 * 1000);
  const trend: 'rising' | 'falling' = aheadHeightM >= currentHeightM ? 'rising' : 'falling';
  const coefficient = computeTideCoefficient(station, nowMs);

  const minPossible = station.meanLevelM - (station.m2AmplitudeM + station.s2AmplitudeM);
  const maxPossible = station.meanLevelM + (station.m2AmplitudeM + station.s2AmplitudeM);
  const cyclePercent = Math.round(
    Math.max(0, Math.min(100, ((currentHeightM - minPossible) / (maxPossible - minPossible)) * 100))
  );

  // Sample 24h curve every hour for smooth SVG plotting
  const samples: TideSamplePoint[] = [];
  for (let h = 0; h <= 24; h += 1) {
    const ts = nowMs + h * 3600000;
    samples.push({
      offsetHours: h,
      timestampMs: ts,
      heightM: evaluateTideHeightM(station, ts),
      label: formatHourMin(ts),
    });
  }

  // Detect upcoming HIGH / LOW extrema over the next 28 hours using 10-minute steps
  const stepMs = 10 * 60 * 1000;
  const events: TideExtremeEvent[] = [];
  let prev = evaluateTideHeightM(station, nowMs - stepMs);
  let curr = currentHeightM;

  for (let offset = stepMs; offset <= 28 * 3600000; offset += stepMs) {
    const nextTs = nowMs + offset;
    const next = evaluateTideHeightM(station, nextTs);
    const eventTs = nextTs - stepMs;
    if (curr >= prev && curr > next) {
      events.push({
        type: 'HIGH',
        timestampMs: eventTs,
        timeLabel: formatHourMin(eventTs),
        heightM: curr,
      });
    } else if (curr <= prev && curr < next) {
      events.push({
        type: 'LOW',
        timestampMs: eventTs,
        timeLabel: formatHourMin(eventTs),
        heightM: curr,
      });
    }
    prev = curr;
    curr = next;
  }

  const nextHigh = events.find((e) => e.type === 'HIGH') || {
    type: 'HIGH',
    timestampMs: nowMs + 6 * 3600000,
    timeLabel: formatHourMin(nowMs + 6 * 3600000),
    heightM: Number((station.meanLevelM + station.m2AmplitudeM).toFixed(2)),
  };
  const nextLow = events.find((e) => e.type === 'LOW') || {
    type: 'LOW',
    timestampMs: nowMs + 6 * 3600000,
    timeLabel: formatHourMin(nowMs + 6 * 3600000),
    heightM: Number((station.meanLevelM - station.m2AmplitudeM).toFixed(2)),
  };

  return {
    zoneId,
    stationName: station.stationName,
    isCoastal: true,
    currentHeightM,
    trend,
    coefficient,
    cyclePercent,
    nextHigh,
    nextLow,
    events: events.slice(0, 4),
    samples,
    advisory: buildCoastalAdvisory(zoneId, trend, coefficient, lang),
  };
}
