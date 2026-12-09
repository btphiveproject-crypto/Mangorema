/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useId } from 'react';
import type { TotemAnimalId } from '../types';
import {
  TOTEM_GROWTH_STAGES,
  localizeTotemStage,
} from '../data/totemAnimals';
import { useLanguage } from '../contexts/LanguageContext';

interface TotemMedallion3DProps {
  animalId: TotemAnimalId;
  stage?: 1 | 2 | 3 | 4 | 5;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  selected?: boolean;
  dormant?: boolean;
  progressionScale?: boolean;
  className?: string;
}

const MEDALLION_SIZE_CLASSES: Record<'xs' | 'sm' | 'md' | 'lg', string> = {
  xs: 'w-12 h-12',
  sm: 'w-16 h-16',
  md: 'w-24 h-24',
  lg: 'w-28 h-28',
};

const STAGE_CREATURE_RATIO: Record<1 | 2 | 3 | 4 | 5, number> = {
  1: 0.72,
  2: 0.82,
  3: 0.92,
  4: 1.0,
  5: 1.08,
};

const renderCarvedBackdrop = (
  animalId: TotemAnimalId,
  stage: 1 | 2 | 3 | 4 | 5,
  uid: string
) => {
  switch (animalId) {
    case 'tortue_luth':
      return (
        <g opacity={stage === 1 ? 0.4 : 0.9}>
          {stage <= 2 ? (
            /* Coastal Pongara sand dunes for hatchling/young stage */
            <>
              <ellipse cx="70" cy="96" rx="48" ry="22" fill="#d6b992" opacity="0.55" />
              <path d="M24 88 Q52 78 78 86 T116 84" fill="none" stroke="#9d7b52" strokeWidth="1.6" opacity="0.5" />
            </>
          ) : (
            /* Deep carved Atlantic waves matching Reference Image 3 & 5 */
            <>
              <path
                d="M18 58 Q38 42 58 58 T98 58 T126 52"
                fill="none"
                stroke="#2dd4bf"
                strokeWidth="3.2"
                opacity="0.42"
              />
              <path
                d="M16 76 Q40 60 64 76 T108 74"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2.8"
                opacity="0.5"
              />
              <path
                d="M22 94 Q48 80 74 94 T118 90"
                fill="none"
                stroke="#0ea5e9"
                strokeWidth="3"
                opacity="0.45"
              />
              <circle cx="44" cy="48" r="9" fill="none" stroke="#38bdf8" strokeWidth="1.5" opacity="0.3" />
              <circle cx="96" cy="86" r="11" fill="none" stroke="#2dd4bf" strokeWidth="1.5" opacity="0.3" />
            </>
          )}
        </g>
      );

    case 'elephant_foret':
      return (
        /* Carved walnut geometric chevron pattern matching Reference Image 3 */
        <g stroke="#8b5e3c" strokeWidth="2.2" fill="none" opacity="0.65">
          <path d="M22 44 L44 32 L66 44 L88 32 L114 44" />
          <path d="M18 62 L44 50 L68 62 L92 50 L118 62" />
          <path d="M18 80 L44 68 L68 80 L92 68 L118 80" />
          <path d="M24 98 L48 86 L70 98 L94 86 L114 98" />
          <path d="M70 20 L70 120" stroke={`url(#goldBezel-${uid})`} strokeWidth="1.2" opacity="0.28" />
        </g>
      );

    case 'gorille_plaines':
      return (
        /* Twin carved emerald fern fronds behind Gorilla matching Reference Image 3 */
        <g>
          <path d="M36 106 Q26 70 42 32" fill="none" stroke="#365314" strokeWidth="2.4" />
          <path d="M104 106 Q114 70 98 32" fill="none" stroke="#365314" strokeWidth="2.4" />
          {[0, 1, 2, 3, 4].map((idx) => {
            const y = 92 - idx * 14;
            return (
              <g key={idx}>
                <ellipse cx="32" cy={y} rx="9" ry="4" transform={`rotate(-28 32 ${y})`} fill="#4d7c0f" opacity="0.72" />
                <ellipse cx="108" cy={y} rx="9" ry="4" transform={`rotate(28 108 ${y})`} fill="#4d7c0f" opacity="0.72" />
              </g>
            );
          })}
        </g>
      );

    case 'panthere_gabon':
      return (
        /* Carved canopy branch & shadowy tropical leaves */
        <g>
          <path d="M18 95 Q64 82 118 92" stroke="#5c3a21" strokeWidth="8" strokeLinecap="round" />
          <path d="M18 95 Q64 82 118 92" stroke="#925e36" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
          <path d="M26 42 Q42 28 54 44" fill="none" stroke="#3f6212" strokeWidth="3" opacity="0.55" />
          <path d="M84 34 Q102 28 114 48" fill="none" stroke="#3f6212" strokeWidth="3" opacity="0.55" />
        </g>
      );

    case 'calao_casque':
      return (
        /* Layered carved emerald foliage & dark jungle branch */
        <g>
          <path d="M20 96 Q70 86 118 98" stroke="#5c3a21" strokeWidth="7" strokeLinecap="round" />
          <ellipse cx="34" cy="48" rx="14" ry="6" transform="rotate(-35 34 48)" fill="#3f6212" opacity="0.7" />
          <ellipse cx="104" cy="48" rx="14" ry="6" transform="rotate(35 104 48)" fill="#4d7c0f" opacity="0.7" />
          <ellipse cx="32" cy="76" rx="12" ry="5" transform="rotate(-15 32 76)" fill="#365314" opacity="0.75" />
          <ellipse cx="106" cy="78" rx="12" ry="5" transform="rotate(18 106 78)" fill="#365314" opacity="0.75" />
        </g>
      );

    case 'perroquet_gris':
    default:
      return (
        /* Warm forest autumn-and-jade carved leaves matching Reference Image 3 */
        <g>
          <path d="M24 98 Q70 88 116 96" stroke="#6b4226" strokeWidth="6" strokeLinecap="round" />
          <ellipse cx="34" cy="52" rx="13" ry="5.5" transform="rotate(-35 34 52)" fill="#b45309" opacity="0.78" />
          <ellipse cx="105" cy="52" rx="13" ry="5.5" transform="rotate(35 105 52)" fill="#991b1b" opacity="0.78" />
          <ellipse cx="30" cy="78" rx="13" ry="5" transform="rotate(-12 30 78)" fill="#3f6212" opacity="0.78" />
          <ellipse cx="109" cy="78" rx="13" ry="5" transform="rotate(12 109 78)" fill="#d97706" opacity="0.78" />
        </g>
      );
  }
};

const renderSculptedSubject = (
  animalId: TotemAnimalId,
  stage: 1 | 2 | 3 | 4 | 5,
  uid: string
) => {
  switch (animalId) {
    case 'gorille_plaines':
      return (
        <g filter={`url(#reliefShadow-${uid})`}>
          {/* Broad sculpted ebony shoulders & silverback sheen */}
          <path
            d="M39 102 Q42 66 70 64 Q98 66 101 102 Z"
            fill={`url(#ebonyGrad-${uid})`}
            stroke="#856546"
            strokeWidth="1.2"
          />
          {stage >= 3 && (
            <path
              d="M44 88 Q70 74 96 88"
              fill="none"
              stroke="#cbd5e1"
              strokeWidth="4"
              strokeLinecap="round"
              opacity="0.72"
            />
          )}
          {/* Muscular chest & bronze knuckles */}
          <ellipse cx="70" cy="84" rx="15" ry="12" fill="#3b2f28" opacity="0.85" />
          <circle cx="52" cy="96" r="7" fill="#271f1a" stroke="#8b6948" strokeWidth="1" />
          <circle cx="88" cy="96" r="7" fill="#271f1a" stroke="#8b6948" strokeWidth="1" />
          {/* Head & sculpted brow */}
          <path
            d="M55 56 C55 37, 85 37, 85 56 C85 70, 78 75, 70 75 C62 75, 55 70, 55 56 Z"
            fill={`url(#ebonyGrad-${uid})`}
            stroke="#9a7550"
            strokeWidth="1.4"
          />
          <path d="M58 51 Q70 46 82 51" fill="none" stroke="#c49a6c" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="63" cy="56" r="2.2" fill="#fde68a" />
          <circle cx="77" cy="56" r="2.2" fill="#fde68a" />
          <ellipse cx="70" cy="65" rx="7" ry="4.8" fill="#443830" />
          <circle cx="67.5" cy="64.5" r="1.2" fill="#18120e" />
          <circle cx="72.5" cy="64.5" r="1.2" fill="#18120e" />
        </g>
      );

    case 'elephant_foret':
      return (
        <g filter={`url(#reliefShadow-${uid})`}>
          {/* Carved ivory ears */}
          <path
            d="M56 50 Q26 32 24 62 Q26 84 52 74 Z"
            fill={`url(#ivoryGrad-${uid})`}
            stroke="#c6a278"
            strokeWidth="1.3"
          />
          <path
            d="M84 50 Q114 32 116 62 Q114 84 88 74 Z"
            fill={`url(#ivoryGrad-${uid})`}
            stroke="#c6a278"
            strokeWidth="1.3"
          />
          {/* Sculpted ivory head */}
          <ellipse cx="70" cy="58" rx="19" ry="20" fill={`url(#ivoryGrad-${uid})`} stroke="#b8926a" strokeWidth="1.4" />
          {/* Bronze/gold forest tusks */}
          <path
            d="M57 68 Q45 84 38 92 Q47 89 59 73 Z"
            fill="#d99a5b"
            stroke="#fef3c7"
            strokeWidth="0.9"
          />
          <path
            d="M83 68 Q95 84 102 92 Q93 89 81 73 Z"
            fill="#d99a5b"
            stroke="#fef3c7"
            strokeWidth="0.9"
          />
          {/* Carved trunk with ring grooves */}
          <path
            d="M64 63 Q67 88 77 95 Q82 97 80 88 Q75 84 74 63 Z"
            fill={`url(#ivoryGrad-${uid})`}
            stroke="#b8926a"
            strokeWidth="1.3"
          />
          <path d="M67 74 L74 74 M68 80 L74 80 M70 86 L76 85" stroke="#b8926a" strokeWidth="1.1" />
          <circle cx="61" cy="54" r="2.1" fill="#451a03" />
          <circle cx="79" cy="54" r="2.1" fill="#451a03" />
        </g>
      );

    case 'panthere_gabon':
      return (
        <g filter={`url(#reliefShadow-${uid})`}>
          {/* Sleek panther body crouching on carved branch */}
          <path
            d="M42 84 Q56 64 84 68 Q98 71 96 86 Q86 88 76 84 Q58 84 44 92 Z"
            fill={`url(#ebonyGrad-${uid})`}
            stroke="#b47b44"
            strokeWidth="1.2"
          />
          {/* Tail curling gracefully */}
          <path d="M92 80 Q108 86 98 100 Q86 104 78 98" fill="none" stroke="#1c1917" strokeWidth="5.5" strokeLinecap="round" />
          <path d="M92 80 Q108 86 98 100" fill="none" stroke="#d97706" strokeWidth="1.1" opacity="0.6" strokeLinecap="round" />
          {/* Head & alert ears */}
          <path d="M40 50 L36 38 L48 45 Z" fill="#18181b" stroke="#fbbf24" strokeWidth="1.1" />
          <path d="M62 50 L66 38 L54 45 Z" fill="#18181b" stroke="#fbbf24" strokeWidth="1.1" />
          <ellipse cx="51" cy="56" rx="14" ry="12" fill={`url(#ebonyGrad-${uid})`} stroke="#d97706" strokeWidth="1.2" />
          <ellipse cx="45" cy="54" rx="2.6" ry="1.6" fill="#fbbf24" />
          <ellipse cx="56" cy="54" rx="2.6" ry="1.6" fill="#fbbf24" />
          {/* Front paws gripping branch */}
          <ellipse cx="42" cy="91" rx="6" ry="4" fill="#1c1917" stroke="#b47b44" strokeWidth="1" />
          <ellipse cx="64" cy="89" rx="6" ry="4" fill="#1c1917" stroke="#b47b44" strokeWidth="1" />
        </g>
      );

    case 'tortue_luth':
      return (
        <g filter={`url(#reliefShadow-${uid})`}>
          {/* Jade & bronze leatherback turtle swimming diagonally */}
          <path d="M56 54 Q30 42 28 64 Q40 70 55 62 Z" fill={`url(#jadeGrad-${uid})`} stroke="#a7f3d0" strokeWidth="1.2" />
          <path d="M82 64 Q102 82 88 94 Q75 84 74 72 Z" fill={`url(#jadeGrad-${uid})`} stroke="#a7f3d0" strokeWidth="1.2" />
          <path d="M48 84 Q38 96 48 98 Q56 92 56 84 Z" fill="#115e59" stroke="#5eead4" strokeWidth="1" />
          {/* Head looking forward */}
          <ellipse cx="86" cy="48" rx="9" ry="7.5" transform="rotate(-24 86 48)" fill={`url(#jadeGrad-${uid})`} stroke="#99f6e4" strokeWidth="1.2" />
          <circle cx="88" cy="46" r="1.6" fill="#fde68a" />
          {/* Ridged jade carapace with luminous markings at Stage 4-5 */}
          <ellipse
            cx="65"
            cy="70"
            rx="22"
            ry="17"
            transform="rotate(-32 65 70)"
            fill={`url(#jadeGrad-${uid})`}
            stroke={stage >= 4 ? '#fde68a' : '#5eead4'}
            strokeWidth="1.8"
          />
          <path
            d="M49 82 L81 58 M45 73 Q65 60 77 51 M57 86 Q72 74 84 64"
            fill="none"
            stroke={stage >= 4 ? '#38bdf8' : '#a7f3d0'}
            strokeWidth={stage === 5 ? '2.4' : '1.6'}
            strokeLinecap="round"
          />
        </g>
      );

    case 'calao_casque':
      return (
        <g filter={`url(#reliefShadow-${uid})`}>
          {/* Mahogany-carved Hornbill body */}
          <ellipse cx="72" cy="76" rx="14" ry="18" fill="#7c2d12" stroke="#d97706" strokeWidth="1.3" />
          <path d="M62 84 L58 106 L74 106 L76 88 Z" fill="#9a3412" stroke="#d97706" strokeWidth="1" />
          {/* Sculpted wing */}
          <path d="M64 68 Q84 72 80 94 Q64 90 62 74 Z" fill="#b45309" stroke="#fde047" strokeWidth="1" />
          {/* Head + iconic yellow casque & long curved bill */}
          <circle cx="66" cy="52" r="11" fill="#9a3412" stroke="#f59e0b" strokeWidth="1.2" />
          <path
            d="M54 38 C64 33, 78 36, 77 45 C68 46, 59 46, 54 43 Z"
            fill="#facc15"
            stroke="#713f12"
            strokeWidth="1.1"
          />
          <path
            d="M60 47 Q36 49 32 62 Q48 60 61 55 Z"
            fill="#f59e0b"
            stroke="#fef08a"
            strokeWidth="1.1"
          />
          <circle cx="63" cy="51" r="2.2" fill="#fef08a" />
          <circle cx="63" cy="51" r="1" fill="#0c0a09" />
        </g>
      );

    case 'perroquet_gris':
    default:
      return (
        <g filter={`url(#reliefShadow-${uid})`}>
          {/* Crimson Ogooué tail */}
          <path d="M58 84 L48 106 L64 104 L68 86 Z" fill="#e11d48" stroke="#fda4af" strokeWidth="1" />
          {/* Scalloped pearled granite plumage */}
          <ellipse cx="69" cy="72" rx="14" ry="18" fill="#94a3b8" stroke="#e2e8f0" strokeWidth="1.3" />
          <path d="M60 66 Q72 72 72 86 M64 74 Q74 78 75 88" fill="none" stroke="#475569" strokeWidth="1.4" />
          {/* Head & white mask */}
          <circle cx="72" cy="48" r="11" fill="#cbd5e1" stroke="#f8fafc" strokeWidth="1.2" />
          <ellipse cx="76" cy="47" rx="4.5" ry="3.5" fill="#ffffff" />
          <circle cx="76.5" cy="47" r="1.5" fill="#0f172a" />
          {/* Sculpted hooked black beak */}
          <path d="M82 46 Q92 48 89 57 Q84 54 81 51 Z" fill="#1e293b" stroke="#94a3b8" strokeWidth="1" />
        </g>
      );
  }
};

export const TotemMedallion3D: React.FC<TotemMedallion3DProps> = ({
  animalId,
  stage = 3,
  size = 'md',
  selected = false,
  dormant = false,
  progressionScale = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const creatureScale = progressionScale ? STAGE_CREATURE_RATIO[stage] : 1;

  const discBgByStage =
    stage === 1
      ? '#4b3b2c'
      : stage === 2
      ? '#2b3e31'
      : stage === 3
      ? '#0f3644'
      : stage === 4
      ? '#1a2d3d'
      : '#3b2b10';

  const solarRays =
    stage === 5 && !dormant
      ? Array.from({ length: 12 }, (_, idx) => {
          const angle = (idx * 30 * Math.PI) / 180;
          return {
            x1: 70 + Math.cos(angle) * 58,
            y1: 70 + Math.sin(angle) * 58,
            x2: 70 + Math.cos(angle) * 67,
            y2: 70 + Math.sin(angle) * 67,
          };
        })
      : [];

  return (
    <div
      className={`relative ${MEDALLION_SIZE_CLASSES[size]} flex items-center justify-center select-none shrink-0 transition-transform duration-300 ${
        selected ? 'scale-105' : ''
      } ${dormant ? 'grayscale-[45%] opacity-85' : ''} ${className}`}
    >
      <svg viewBox="0 0 140 140" className="w-full h-full overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id={`bronzeRim-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={stage === 5 && !dormant ? '#fde68a' : '#e5aa70'} />
            <stop offset="45%" stopColor="#9d6332" />
            <stop offset="100%" stopColor="#43230c" />
          </linearGradient>
          <linearGradient id={`goldBezel-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#92400e" />
          </linearGradient>
          <radialGradient id={`discDepth-${uid}`} cx="45%" cy="35%" r="65%">
            <stop offset="0%" stopColor={stage === 5 && !dormant ? '#f59e0b' : discBgByStage} stopOpacity={stage === 5 ? 0.55 : 1} />
            <stop offset="72%" stopColor={discBgByStage} />
            <stop offset="100%" stopColor="#0b0907" />
          </radialGradient>
          <linearGradient id={`ebonyGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3f342d" />
            <stop offset="55%" stopColor="#1b1613" />
            <stop offset="100%" stopColor="#090706" />
          </linearGradient>
          <linearGradient id={`ivoryGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fffbeb" />
            <stop offset="65%" stopColor="#e7d5b5" />
            <stop offset="100%" stopColor="#b08b60" />
          </linearGradient>
          <linearGradient id={`jadeGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2dd4bf" />
            <stop offset="55%" stopColor="#115e59" />
            <stop offset="100%" stopColor="#042f2e" />
          </linearGradient>
          <filter id={`reliefShadow-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#000000" floodOpacity="0.65" />
          </filter>
          <clipPath id={`innerClip-${uid}`}>
            <circle cx="70" cy="70" r="51" />
          </clipPath>
        </defs>

        {/* Stage 4-5 Outer Luminous Halo */}
        {stage >= 4 && !dormant && (
          <circle
            cx="70"
            cy="70"
            r={stage === 5 ? 64 : 60}
            fill="none"
            stroke={stage === 5 ? '#fde047' : '#fbbf24'}
            strokeWidth={stage === 5 ? '2.5' : '1.6'}
            opacity={stage === 5 ? 0.72 : 0.45}
          />
        )}

        {/* Stage 5 Golden Solar Rays */}
        {solarRays.map((ray, i) => (
          <line
            key={i}
            x1={ray.x1}
            y1={ray.y1}
            x2={ray.x2}
            y2={ray.y2}
            stroke="#fde047"
            strokeWidth="1.9"
            strokeLinecap="round"
            opacity="0.82"
          />
        ))}

        {/* Carved Outer Metallic Rim */}
        <circle
          cx="70"
          cy="70"
          r="58"
          fill={`url(#bronzeRim-${uid})`}
          stroke={selected ? '#fbbf24' : '#261408'}
          strokeWidth={selected ? '2.5' : '1.4'}
        />
        <circle cx="70" cy="70" r="54" fill="none" stroke="#fce7b2" strokeWidth="0.9" opacity="0.45" />

        {/* Recessed Sculpted Medallion Disc */}
        <circle cx="70" cy="70" r="51" fill={`url(#discDepth-${uid})`} />

        {/* Clipped Relief Backdrop + Sculpted Creature */}
        <g clipPath={`url(#innerClip-${uid})`}>
          {renderCarvedBackdrop(animalId, stage, uid)}
          <g transform={`translate(70 70) scale(${creatureScale}) translate(-70 -70)`}>
            {renderSculptedSubject(animalId, stage, uid)}
          </g>
          {/* Specular Dome Sheen */}
          <ellipse cx="56" cy="40" rx="34" ry="18" fill="#ffffff" opacity="0.09" />
        </g>

        {/* Dormant Forest Dust / Leaves Veil */}
        {dormant && (
          <g opacity="0.72">
            <ellipse cx="48" cy="88" rx="7" ry="3" transform="rotate(-18 48 88)" fill="#a16207" />
            <ellipse cx="89" cy="84" rx="6" ry="2.8" transform="rotate(24 89 84)" fill="#854d0e" />
            <circle cx="62" cy="48" r="1.4" fill="#d6d3d1" />
            <circle cx="82" cy="56" r="1.2" fill="#d6d3d1" />
          </g>
        )}
      </svg>
    </div>
  );
};

interface TotemStageTimelineProps {
  animalId: TotemAnimalId;
  currentEarnedStage: 1 | 2 | 3 | 4 | 5;
  activePreviewStage: 1 | 2 | 3 | 4 | 5;
  onSelectStage: (stage: 1 | 2 | 3 | 4 | 5) => void;
}

export const TotemStageTimeline: React.FC<TotemStageTimelineProps> = ({
  animalId,
  currentEarnedStage,
  activePreviewStage,
  onSelectStage,
}) => {
  const { lang, tr } = useLanguage();
  const progressFraction = ((currentEarnedStage - 1) / 4) * 100;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
          {tr(
            'Mon grand voyage · De l’Éveil à la Légende (touchez un stade pour le voir en 3D) :',
            'My Great Journey · Hatchling to Legend (tap any stage to preview in 3D):',
            'رحلتي الكبرى · من الولادة إلى الأسطورة (اضغط لمعاينة أي مرحلة ثلاثية الأبعاد):'
          )}
        </span>
      </div>

      {/* Carved Wood Display Shelf matching Reference Image 5 */}
      <div className="relative rounded-3xl bg-gradient-to-b from-[#5b381e] via-[#452814] to-[#2e1a0c] border border-amber-700/45 p-3 sm:p-4 shadow-inner overflow-x-auto no-scrollbar">
        {/* Horizontal energy track connecting the 5 sculpted medallions */}
        <div className="relative min-w-[540px] sm:min-w-0">
          <div
            aria-hidden="true"
            className="absolute left-[10%] right-[10%] top-[44px] sm:top-[52px] h-1.5 rounded-full bg-black/45 overflow-hidden"
          >
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.max(4, progressFraction)}%`,
                background: 'linear-gradient(90deg, #34d399, #38bdf8, #fbbf24)',
              }}
            />
          </div>

          <div className="relative z-10 grid grid-cols-5 gap-2 sm:gap-3">
            {TOTEM_GROWTH_STAGES.map((rawStage) => {
              const stageInfo = localizeTotemStage(rawStage, lang);
              const isUnlocked = currentEarnedStage >= rawStage.stage;
              const isSelected = activePreviewStage === rawStage.stage;

              return (
                <button
                  key={rawStage.stage}
                  type="button"
                  onClick={() => onSelectStage(rawStage.stage)}
                  aria-pressed={isSelected}
                  className={`group rounded-2xl p-2 flex flex-col items-center text-center gap-1.5 transition active:scale-[0.97] ${
                    isSelected
                      ? 'bg-amber-500/20 ring-2 ring-amber-400 shadow-lg'
                      : isUnlocked
                      ? 'hover:bg-white/10'
                      : 'opacity-75 hover:opacity-100 hover:bg-white/5'
                  }`}
                >
                  <TotemMedallion3D
                    animalId={animalId}
                    stage={rawStage.stage}
                    size="sm"
                    selected={isSelected}
                    progressionScale
                    className="sm:w-20 sm:h-20"
                  />
                  <div className="space-y-0.5">
                    <span
                      className={`text-[11px] font-bold block leading-tight ${
                        isSelected
                          ? 'text-amber-200'
                          : isUnlocked
                          ? 'text-white'
                          : 'text-stone-300'
                      }`}
                    >
                      {stageInfo.shortTitle}
                    </span>
                    <span className="text-[10px] font-mono text-amber-300/90 tabular-nums block">
                      Niv.{rawStage.stage} · {rawStage.minXp} XP
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
