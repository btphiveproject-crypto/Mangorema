import React, { useState } from 'react';
import { Bus, Car, ShieldCheck, Ship } from 'lucide-react';
import { sanitizeImageUrl } from '../utils/urlSecurity';
import { useLanguage } from '../contexts/LanguageContext';

interface ShuttleDriverAvatarProps {
  driverName: string;
  driverPhoto?: string;
  vehicleType?: string;
  size?: 'sm' | 'md' | 'lg';
}

function getDriverInitials(name: string): string {
  const cleaned = String(name || 'CH')
    .replace(/^Capitaine\s+/i, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CH';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const ShuttleDriverAvatar: React.FC<ShuttleDriverAvatarProps> = ({
  driverName,
  driverPhoto,
  vehicleType = '',
  size = 'md',
}) => {
  const [imgBroken, setImgBroken] = useState(false);
  const safePhoto = !imgBroken
    ? sanitizeImageUrl(driverPhoto, { allowDataImage: true, fallback: '' })
    : '';
  const initials = getDriverInitials(driverName);

  const dims =
    size === 'sm'
      ? 'w-10 h-10 rounded-xl text-xs'
      : size === 'lg'
      ? 'w-14 h-14 rounded-2xl text-sm'
      : 'w-12 h-12 rounded-2xl text-xs';

  const isBoat = /pirogue|bateau|vedette|catamaran/i.test(vehicleType);
  const is4x4 = /4x4|safari|pick-up/i.test(vehicleType);
  const fallbackTone = isBoat
    ? 'bg-gradient-to-br from-sky-600/20 to-emerald-600/20 text-sky-900 dark:text-sky-200 border-sky-500/35'
    : is4x4
    ? 'bg-gradient-to-br from-amber-500/20 to-stone-500/20 text-amber-950 dark:text-amber-200 border-amber-500/35'
    : 'bg-gradient-to-br from-emerald-600/20 to-amber-500/15 text-emerald-950 dark:text-emerald-200 border-emerald-500/35';

  return (
    <div className="relative shrink-0">
      {safePhoto ? (
        <img
          src={safePhoto}
          alt={driverName}
          referrerPolicy="no-referrer"
          onError={() => setImgBroken(true)}
          className={`${dims} object-cover border border-stone-200 dark:border-white/15 shadow-sm bg-stone-100 dark:bg-slate-800`}
        />
      ) : (
        <div
          aria-label={driverName}
          className={`${dims} ${fallbackTone} border font-extrabold tracking-tight flex items-center justify-center shadow-sm select-none`}
        >
          {initials}
        </div>
      )}
      <span
        title="Chauffeur vérifié MANGOREMA"
        className="absolute -bottom-1 -end-1 w-4 h-4 rounded-full bg-emerald-600 text-white border-2 border-white dark:border-slate-900 flex items-center justify-center shadow-sm"
      >
        <ShieldCheck className="w-2.5 h-2.5" />
      </span>
    </div>
  );
};

interface VehiclePlateBadgeProps {
  plate?: string;
  compact?: boolean;
}

export const VehiclePlateBadge: React.FC<VehiclePlateBadgeProps> = ({
  plate,
  compact = false,
}) => {
  if (!plate || !plate.trim()) return null;

  return (
    <span
      className={`inline-flex items-stretch overflow-hidden rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs shrink-0 ${
        compact ? 'text-[10px]' : 'text-[11px]'
      }`}
    >
      <span className="flex flex-col w-1 shrink-0" aria-hidden="true">
        <span className="flex-1 bg-emerald-600" />
        <span className="flex-1 bg-amber-400" />
        <span className="flex-1 bg-sky-600" />
      </span>
      <span className={`font-mono tabular-nums font-bold tracking-wider uppercase ${compact ? 'px-1.5 py-0.5' : 'px-2 py-0.5'}`}>
        {plate.trim()}
      </span>
    </span>
  );
};

interface ShuttleDriverVehiclePanelProps {
  driverName: string;
  driverPhoto?: string;
  vehicleType: string;
  vehicleModel: string;
  vehiclePlate?: string;
  compact?: boolean;
}

export const ShuttleDriverVehiclePanel: React.FC<ShuttleDriverVehiclePanelProps> = ({
  driverName,
  driverPhoto,
  vehicleType,
  vehicleModel,
  vehiclePlate,
  compact = false,
}) => {
  const { tr } = useLanguage();
  const isBoat = /pirogue|bateau|vedette|catamaran/i.test(vehicleType);
  const is4x4 = /4x4|safari|pick-up/i.test(vehicleType);
  const VehicleIcon = isBoat ? Ship : is4x4 ? Car : Bus;

  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-xl border border-stone-200/90 dark:border-white/10 bg-white/80 dark:bg-slate-950/55 ${
        compact ? 'p-2.5' : 'p-3'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <ShuttleDriverAvatar
          driverName={driverName}
          driverPhoto={driverPhoto}
          vehicleType={vehicleType}
          size={compact ? 'sm' : 'md'}
        />
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
              {tr('Chauffeur :', 'Driver:', 'السائق:')}
            </span>
            <strong className="text-slate-900 dark:text-white font-bold truncate">
              {driverName}
            </strong>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-700 dark:text-slate-300 min-w-0">
            <VehicleIcon className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="truncate font-medium">
              {vehicleType}
              {vehicleModel && vehicleModel !== vehicleType ? ` · ${vehicleModel}` : ''}
            </span>
          </div>
        </div>
      </div>

      {vehiclePlate && (
        <div className="flex flex-col items-end gap-0.5 shrink-0">
          <span className="text-[9px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {tr('Plaque', 'Plate', 'اللوحة')}
          </span>
          <VehiclePlateBadge plate={vehiclePlate} compact={compact} />
        </div>
      )}
    </div>
  );
};
