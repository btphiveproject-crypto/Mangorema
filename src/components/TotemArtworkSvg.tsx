/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useId } from 'react';
import type { TotemAnimalId } from '../types';

interface TotemArtworkSvgProps {
  animalId: TotemAnimalId;
  stage: 1 | 2 | 3 | 4 | 5;
  primaryColor: string;
  accentColor: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const STAGE_CREATURE_SCALE: Record<1 | 2 | 3 | 4 | 5, number> = {
  1: 0.72,
  2: 0.84,
  3: 0.96,
  4: 1.07,
  5: 1.18,
};

const SIZE_CLASS_MAP: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-14 h-14',
  md: 'w-24 h-24',
  lg: 'w-36 h-36',
};

const renderSpeciesSilhouette = (
  animalId: TotemAnimalId,
  stage: 1 | 2 | 3 | 4 | 5,
  primaryColor: string,
  accentColor: string
) => {
  switch (animalId) {
    case 'panthere_gabon':
      return (
        <g>
          {/* Ears grow sharper with stage */}
          <path d="M51 54 L46 40 L60 48 Z" fill="#18181b" stroke={accentColor} strokeWidth="1.5" />
          <path d="M89 54 L94 40 L80 48 Z" fill="#18181b" stroke={accentColor} strokeWidth="1.5" />
          {/* Head */}
          <ellipse cx="70" cy="68" rx="22" ry="19" fill="#18181b" stroke={accentColor} strokeWidth="1.8" />
          {/* Ancestral panther forehead crest at stage 3+ */}
          {stage >= 3 && (
            <path d="M70 50 L74 58 L70 63 L66 58 Z" fill={accentColor} opacity="0.9" />
          )}
          {/* Piercing eyes */}
          <ellipse cx="60" cy="65" rx="3.4" ry="2.2" fill={accentColor} />
          <ellipse cx="80" cy="65" rx="3.4" ry="2.2" fill={accentColor} />
          <circle cx="60.5" cy="65" r="1.1" fill="#09090b" />
          <circle cx="80.5" cy="65" r="1.1" fill="#09090b" />
          {/* Nose & whiskers */}
          <polygon points="67,72 73,72 70,76" fill={primaryColor} />
          <path d="M62 79 Q70 83 78 79" fill="none" stroke={accentColor} strokeWidth="1.3" strokeLinecap="round" />
          <path d="M46 72 L56 73 M45 76 L56 76 M94 72 L84 73 M95 76 L84 76" stroke={accentColor} strokeWidth="1.1" opacity="0.7" strokeLinecap="round" />
        </g>
      );

    case 'elephant_foret':
      return (
        <g>
          {/* Large forest elephant ears */}
          <ellipse cx="47" cy="66" rx="14" ry="18" fill="#1e293b" stroke={accentColor} strokeWidth="1.6" />
          <ellipse cx="93" cy="66" rx="14" ry="18" fill="#1e293b" stroke={accentColor} strokeWidth="1.6" />
          {/* Head */}
          <circle cx="70" cy="64" r="18" fill="#334155" stroke={accentColor} strokeWidth="1.8" />
          {/* Tusks grow longer by stage */}
          <path
            d={`M59 73 Q52 ${82 + stage * 1.4} 57 ${87 + stage * 1.6}`}
            fill="none"
            stroke="#fef3c7"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d={`M81 73 Q88 ${82 + stage * 1.4} 83 ${87 + stage * 1.6}`}
            fill="none"
            stroke="#fef3c7"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          {/* Trunk */}
          <path
            d="M66 68 Q68 85 75 90 Q79 92 78 86"
            fill="none"
            stroke="#475569"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <path
            d="M66 68 Q68 85 75 90 Q79 92 78 86"
            fill="none"
            stroke={accentColor}
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.75"
          />
          {/* Eyes & forehead mark */}
          <circle cx="62" cy="60" r="2.2" fill={accentColor} />
          <circle cx="78" cy="60" r="2.2" fill={accentColor} />
          {stage >= 3 && <circle cx="70" cy="53" r="2.5" fill={primaryColor} />}
        </g>
      );

    case 'gorille_plaines':
      return (
        <g>
          {/* Broad shoulders */}
          <path d="M44 92 Q50 74 70 74 Q90 74 96 92 Z" fill="#1e293b" stroke={primaryColor} strokeWidth="1.4" />
          {/* Silverback collar at stage 3+ */}
          {stage >= 3 && (
            <path d="M47 88 Q70 78 93 88" fill="none" stroke="#cbd5e1" strokeWidth="3.2" strokeLinecap="round" opacity="0.85" />
          )}
          {/* Head & sagittal crest */}
          <path
            d="M54 64 C54 47, 86 47, 86 64 C86 77, 79 82, 70 82 C61 82, 54 77, 54 64 Z"
            fill="#0f172a"
            stroke={accentColor}
            strokeWidth="1.8"
          />
          {/* Brow ridge */}
          <path d="M57 59 Q70 55 83 59" fill="none" stroke={accentColor} strokeWidth="2.4" strokeLinecap="round" />
          {/* Eyes & nostrils */}
          <circle cx="63" cy="63" r="2.2" fill={accentColor} />
          <circle cx="77" cy="63" r="2.2" fill={accentColor} />
          <ellipse cx="70" cy="72" rx="6.5" ry="4.5" fill="#334155" />
          <circle cx="67.5" cy="71.5" r="1.2" fill="#0f172a" />
          <circle cx="72.5" cy="71.5" r="1.2" fill="#0f172a" />
        </g>
      );

    case 'tortue_luth':
      return (
        <g>
          {/* Front & rear flippers */}
          <path d="M52 56 Q34 49 38 66 Q45 69 53 64 Z" fill="#0f766e" stroke={accentColor} strokeWidth="1.4" />
          <path d="M88 56 Q106 49 102 66 Q95 69 87 64 Z" fill="#0f766e" stroke={accentColor} strokeWidth="1.4" />
          <path d="M56 84 Q47 96 56 97 Q62 93 64 85 Z" fill="#0f766e" stroke={accentColor} strokeWidth="1.2" />
          <path d="M84 84 Q93 96 84 97 Q78 93 76 85 Z" fill="#0f766e" stroke={accentColor} strokeWidth="1.2" />
          {/* Head */}
          <ellipse cx="70" cy="45" rx="7" ry="8.5" fill="#115e59" stroke={accentColor} strokeWidth="1.5" />
          <circle cx="67" cy="42" r="1.4" fill={accentColor} />
          <circle cx="73" cy="42" r="1.4" fill={accentColor} />
          {/* Teardrop ridged carapace */}
          <path
            d="M70 50 C85 50, 88 73, 70 91 C52 73, 55 50, 70 50 Z"
            fill="#0c4a6e"
            stroke={accentColor}
            strokeWidth="1.8"
          />
          {/* Longitudinal leatherback ridges */}
          <path d="M70 52 L70 89" stroke={accentColor} strokeWidth="1.8" />
          <path d="M62 55 Q60 72 66 86" fill="none" stroke={primaryColor} strokeWidth="1.4" />
          <path d="M78 55 Q80 72 74 86" fill="none" stroke={primaryColor} strokeWidth="1.4" />
        </g>
      );

    case 'calao_casque':
      return (
        <g>
          {/* Tail & chest silhouette */}
          <path d="M54 88 Q56 70 70 68 Q83 70 83 90 Z" fill="#1c1917" stroke={primaryColor} strokeWidth="1.5" />
          {/* Head */}
          <circle cx="64" cy="59" r="12" fill="#292524" stroke={accentColor} strokeWidth="1.6" />
          {/* Iconic yellow casque & curved beak */}
          <path
            d="M65 44 C78 41, 88 47, 86 55 C78 55, 70 55, 65 53 Z"
            fill={accentColor}
            stroke="#713f12"
            strokeWidth="1.2"
          />
          <path
            d="M71 54 Q96 55 100 66 Q84 65 71 62 Z"
            fill={primaryColor}
            stroke={accentColor}
            strokeWidth="1.2"
          />
          {/* Eye */}
          <circle cx="63" cy="58" r="2.4" fill="#fef08a" />
          <circle cx="63.4" cy="58" r="1.1" fill="#0c0a09" />
          {/* Wing accent */}
          <path d="M57 74 Q68 78 75 88" fill="none" stroke={accentColor} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );

    case 'perroquet_gris':
    default:
      return (
        <g>
          {/* Crimson tail feather */}
          <path d="M54 80 L43 96 L58 92 Z" fill="#e11d48" stroke="#fda4af" strokeWidth="1.1" />
          {/* Body */}
          <ellipse cx="67" cy="75" rx="14" ry="17" fill="#64748b" stroke={accentColor} strokeWidth="1.6" />
          {/* Wing scallop */}
          <path d="M58 69 Q70 74 72 88" fill="none" stroke="#cbd5e1" strokeWidth="1.6" strokeLinecap="round" />
          {/* Head */}
          <circle cx="71" cy="54" r="11.5" fill="#94a3b8" stroke={accentColor} strokeWidth="1.6" />
          {/* White facial mask & eye */}
          <ellipse cx="74" cy="53" rx="4.5" ry="3.5" fill="#f8fafc" />
          <circle cx="74.5" cy="53" r="1.6" fill="#0f172a" />
          {/* Hooked beak */}
          <path d="M81 52 Q91 53 88 62 Q83 59 80 57 Z" fill="#0f172a" stroke={accentColor} strokeWidth="1.1" />
        </g>
      );
  }
};

export const TotemArtworkSvg: React.FC<TotemArtworkSvgProps> = ({
  animalId,
  stage,
  primaryColor,
  accentColor,
  size = 'lg',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const auraId = `totemAura-${uid}`;
  const coreId = `totemCore-${uid}`;
  const scale = STAGE_CREATURE_SCALE[stage];

  const starPositions = Array.from({ length: stage }, (_, idx) => {
    const angle = (-90 + (idx - (stage - 1) / 2) * 28) * (Math.PI / 180);
    return {
      cx: 70 + Math.cos(angle) * 58,
      cy: 70 + Math.sin(angle) * 58,
    };
  });

  const solarRays =
    stage === 5
      ? Array.from({ length: 12 }, (_, idx) => {
          const angle = (idx * 30 * Math.PI) / 180;
          return {
            x1: 70 + Math.cos(angle) * 54,
            y1: 70 + Math.sin(angle) * 54,
            x2: 70 + Math.cos(angle) * 65,
            y2: 70 + Math.sin(angle) * 65,
          };
        })
      : [];

  return (
    <div
      className={`relative ${SIZE_CLASS_MAP[size]} flex items-center justify-center select-none shrink-0 ${className}`}
    >
      <svg viewBox="0 0 140 140" className="w-full h-full overflow-visible" aria-hidden="true">
        <defs>
          <radialGradient id={auraId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={accentColor} stopOpacity={stage >= 4 ? 0.42 : 0.24} />
            <stop offset="68%" stopColor={primaryColor} stopOpacity={stage >= 3 ? 0.25 : 0.1} />
            <stop offset="100%" stopColor={primaryColor} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={coreId} cx="50%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#050806" />
          </radialGradient>
        </defs>

        {/* Evolutionary Ambient Aura */}
        <circle cx="70" cy="70" r={42 + stage * 5} fill={`url(#${auraId})`} />

        {/* Stage 5: Ancestral Solar Radiance Rays */}
        {solarRays.map((ray, idx) => (
          <line
            key={idx}
            x1={ray.x1}
            y1={ray.y1}
            x2={ray.x2}
            y2={ray.y2}
            stroke={accentColor}
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.72"
          />
        ))}

        {/* Stage 4+: Topographic Diamond Shield */}
        {stage >= 4 && (
          <polygon
            points="70,8 132,70 70,132 8,70"
            fill="none"
            stroke={accentColor}
            strokeWidth="1.4"
            opacity="0.55"
          />
        )}

        {/* Stage 3+: Outer Canopy Crest Ring */}
        {stage >= 3 && (
          <circle
            cx="70"
            cy="70"
            r="53"
            fill="none"
            stroke={accentColor}
            strokeWidth="1.8"
            strokeDasharray="7 4"
            opacity="0.8"
          />
        )}

        {/* Stage 2+: Inner Forest Ring + Twin Gabon Fern Leaves */}
        {stage >= 2 && (
          <>
            <circle
              cx="70"
              cy="70"
              r="45"
              fill="none"
              stroke={primaryColor}
              strokeWidth="2.1"
              strokeDasharray={stage >= 3 ? 'none' : '5 4'}
              opacity="0.85"
            />
            <path
              d="M36 108 Q22 92 26 74 Q36 86 42 102 Z"
              fill={primaryColor}
              stroke={accentColor}
              strokeWidth="1"
              opacity="0.9"
            />
            <path
              d="M104 108 Q118 92 114 74 Q104 86 98 102 Z"
              fill={primaryColor}
              stroke={accentColor}
              strokeWidth="1"
              opacity="0.9"
            />
          </>
        )}

        {/* Core Medallion Disc */}
        <circle
          cx="70"
          cy="70"
          r="39"
          fill={`url(#${coreId})`}
          stroke={accentColor}
          strokeWidth={stage >= 4 ? '2.4' : '1.8'}
        />

        {/* Scaling Gabon Species Vector Silhouette */}
        <g
          transform={`translate(70 70) scale(${scale}) translate(-70 -70)`}
          className="transition-transform duration-500 ease-out"
        >
          {renderSpeciesSilhouette(animalId, stage, primaryColor, accentColor)}
        </g>

        {/* Stage Stars Arc */}
        {starPositions.map((pt, idx) => (
          <circle
            key={idx}
            cx={pt.cx}
            cy={pt.cy}
            r={stage === 5 ? 3.8 : 3}
            fill={accentColor}
            stroke="#080B09"
            strokeWidth="0.9"
          />
        ))}
      </svg>
    </div>
  );
};
