import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Play,
  Pause,
  RotateCcw,
  Flag,
  Battery,
  BatteryCharging,
  Flame,
  Compass,
  AlertTriangle,
  ShieldAlert,
} from 'lucide-react';
import { CommunityTrail } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import {
  calculateDistanceKm,
  computeMinDistanceToTrailMeters,
  OFF_TRAIL_THRESHOLD_METERS,
} from '../utils/activityLocation';

interface GPSTrackerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFinishActivity: (stats: { km: number; ascent: number; durationSeconds: number }) => void;
  referenceTrails?: CommunityTrail[];
  onTriggerOffTrailAlert?: (payload: {
    deviationMeters: number;
    coords?: [number, number] | null;
    trailName?: string;
  }) => void;
}

export const GPSTrackerModal: React.FC<GPSTrackerModalProps> = ({
  isOpen,
  onClose,
  onFinishActivity,
  referenceTrails = [],
  onTriggerOffTrailAlert,
}) => {
  const { tr } = useLanguage();
  const [isActive, setIsActive] = useState(false);
  const [batterySaver, setBatterySaver] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const [elevation, setElevation] = useState(140);
  const [savedNotice, setSavedNotice] = useState(false);
  const [recordedPoints, setRecordedPoints] = useState<Array<[number, number]>>([]);
  const [gpsDistanceKm, setGpsDistanceKm] = useState(0);
  const [deviationMeters, setDeviationMeters] = useState(0);
  const [offTrailAlertSent, setOffTrailAlertSent] = useState(false);
  const [lastFixAccuracyM, setLastFixAccuracyM] = useState<number | null>(null);
  const autoAlertFiredRef = useRef(false);

  const anchorPoints = useMemo(() => {
    const firstTrail = referenceTrails[0];
    if (firstTrail && firstTrail.coords.length > 0) {
      return {
        trailName: firstTrail.name,
        coords: firstTrail.coords,
      };
    }
    return {
      trailName: tr('Tracé de départ enregistré', 'Recorded start route', 'المسار المسجل'),
      coords: recordedPoints.length > 0 ? [recordedPoints[0]] : [],
    };
  }, [referenceTrails, recordedPoints, tr]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (isActive) {
      interval = setInterval(() => {
        setSeconds((s) => {
          const next = s + 1;
          if (next % 15 === 0) {
            setElevation((e) => e + 2);
          }
          return next;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive]);

  useEffect(() => {
    if (!isActive || typeof navigator === 'undefined' || !navigator.geolocation) {
      return;
    }

    const handlePosition = (pos: GeolocationPosition) => {
      const point: [number, number] = [pos.coords.latitude, pos.coords.longitude];
      if (typeof pos.coords.accuracy === 'number') {
        setLastFixAccuracyM(Math.round(pos.coords.accuracy));
      }

      setRecordedPoints((prev) => {
        const last = prev[prev.length - 1];
        if (!last) {
          return [point];
        }
        const deltaKm = calculateDistanceKm(last, point);
        if (deltaKm >= 0.005) {
          setGpsDistanceKm((d) => Number((d + deltaKm).toFixed(3)));
          return [...prev, point];
        }
        return prev;
      });

      const refCoords =
        referenceTrails[0]?.coords && referenceTrails[0].coords.length > 0
          ? referenceTrails[0].coords
          : recordedPoints.length > 0
          ? [recordedPoints[0]]
          : [point];

      const distM = computeMinDistanceToTrailMeters(point, refCoords);
      setDeviationMeters(distM);

      if (distM > OFF_TRAIL_THRESHOLD_METERS && !autoAlertFiredRef.current) {
        autoAlertFiredRef.current = true;
        setOffTrailAlertSent(true);
        onTriggerOffTrailAlert?.({
          deviationMeters: distM,
          coords: point,
          trailName: referenceTrails[0]?.name,
        });
      }
    };

    if (batterySaver) {
      navigator.geolocation.getCurrentPosition(handlePosition, () => undefined, {
        enableHighAccuracy: false,
        maximumAge: 15000,
        timeout: 15000,
      });
      const pollId = setInterval(() => {
        navigator.geolocation.getCurrentPosition(handlePosition, () => undefined, {
          enableHighAccuracy: false,
          maximumAge: 15000,
          timeout: 15000,
        });
      }, 15000);
      return () => clearInterval(pollId);
    }

    const watchId = navigator.geolocation.watchPosition(handlePosition, () => undefined, {
      enableHighAccuracy: true,
      maximumAge: 0,
      timeout: 12000,
    });
    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [isActive, batterySaver, referenceTrails, onTriggerOffTrailAlert]);

  if (!isOpen) return null;

  const formatTimer = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) {
      return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const distanceKm =
    gpsDistanceKm > 0.02 ? Number(gpsDistanceKm.toFixed(2)) : Number((seconds * 0.00135).toFixed(2));
  const calories = Math.floor(seconds * 0.12);
  const pace = seconds > 0 ? "5'45\"" : "0'00\"";
  const isOffTrail = deviationMeters > OFF_TRAIL_THRESHOLD_METERS;

  const handleFinish = () => {
    if (seconds < 5) {
      onClose();
      return;
    }
    setIsActive(false);
    onFinishActivity({
      km: distanceKm,
      ascent: elevation - 140,
      durationSeconds: seconds,
    });
    setSavedNotice(true);
    setTimeout(() => {
      setSavedNotice(false);
      onClose();
    }, 1300);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 dark:bg-black/90 backdrop-blur-md p-4 animate-in fade-in">
      <div className="bg-white dark:bg-[#0f1512] border border-amber-500/40 dark:border-amber-600/30 w-full max-w-sm rounded-3xl p-5 text-center space-y-4 shadow-2xl relative max-h-[92vh] overflow-y-auto no-scrollbar">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 dark:border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="text-xs font-bold text-amber-700 dark:text-amber-400">
              {tr('Traceur Sentier GPS', 'Trail GPS Tracker', 'متتبع المسار GPS')}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr('Fermer', 'Close', 'إغلاق')}
            className="min-h-[40px] min-w-[40px] rounded-full bg-stone-100 dark:bg-white/5 border border-stone-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Battery-Saver Mode Switcher */}
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-stone-50 dark:bg-slate-950/75 border border-stone-200 dark:border-white/10 px-3 py-2 text-start">
          <div className="min-w-0">
            <span className="text-[11px] font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              {batterySaver ? (
                <BatteryCharging className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <Battery className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              )}
              <span className="truncate">
                {batterySaver
                  ? tr('Économie batterie (15s)', 'Battery Saver (15s)', 'توفير البطارية (15ث)')
                  : tr('Haute précision (1s)', 'High Accuracy (1s)', 'دقة عالية (1ث)')}
              </span>
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">
              {batterySaver
                ? tr(
                    'Autonomie étendue en forêt · veille dérive 250 m',
                    'Extended forest battery · 250 m off-trail guard',
                    'بطارية ممتدة في الغابة · حارس الانحراف 250 م'
                  )
                : tr(
                    'Suivi continu haute fréquence',
                    'Continuous high-frequency GPS watch',
                    'تتبع مستمر عالي التردد'
                  )}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setBatterySaver((v) => !v)}
            aria-pressed={batterySaver}
            className={`min-h-[36px] px-2.5 py-1 rounded-xl text-[11px] font-bold border transition shrink-0 ${
              batterySaver
                ? 'bg-emerald-600 text-white border-emerald-500'
                : 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40'
            }`}
          >
            {batterySaver ? tr('Éco ON', 'Eco ON', 'مفعل') : tr('Précis', 'High', 'عالي')}
          </button>
        </div>

        {/* Big Chronometer */}
        <div className="py-1">
          <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-widest block font-bold mb-1">
            {tr("DURÉE D'ACTIVITÉ", 'ACTIVITY DURATION', 'مدة النشاط')}
          </span>
          <div className="text-5xl font-black font-mono tracking-tight text-amber-700 dark:text-amber-400 tabular-nums">
            {formatTimer(seconds)}
          </div>
        </div>

        {isOffTrail && (
          <div className="rounded-2xl bg-red-50 dark:bg-red-950/60 border border-red-500/50 p-3 text-start space-y-2">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <strong className="text-xs font-extrabold text-red-800 dark:text-red-200 block tabular-nums">
                  {tr(
                    `Écart détecté : ${deviationMeters} m hors du tracé`,
                    `Off-trail warning: ${deviationMeters} m away`,
                    `تحذير انحراف: ${deviationMeters} م خارج المسار`
                  )}
                </strong>
                <p className="text-[11px] text-red-700 dark:text-red-300">
                  {offTrailAlertSent
                    ? tr(
                        'Alerte préparée pour vos proches avec vos dernières coordonnées.',
                        'Alert queued for trusted contacts with your coordinates.',
                        'تم تجهيز التنبيه لجهات الاتصال الموثوقة.'
                      )
                    : tr(
                        `Seuil de sécurité (${OFF_TRAIL_THRESHOLD_METERS} m) dépassé sur ${anchorPoints.trailName}.`,
                        `Safety threshold (${OFF_TRAIL_THRESHOLD_METERS} m) exceeded.`,
                        `تم تجاوز حد الأمان (${OFF_TRAIL_THRESHOLD_METERS} م).`
                      )}
                </p>
              </div>
            </div>
            {onTriggerOffTrailAlert && (
              <button
                type="button"
                onClick={() => {
                  setOffTrailAlertSent(true);
                  onTriggerOffTrailAlert({
                    deviationMeters,
                    coords: recordedPoints[recordedPoints.length - 1] || null,
                    trailName: anchorPoints.trailName,
                  });
                }}
                className="w-full min-h-[40px] py-2 px-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>{tr('Alerter mes proches', 'Alert trusted contacts', 'تنبيه المقربين')}</span>
              </button>
            )}
          </div>
        )}

        {savedNotice && (
          <div className="bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-500/40 rounded-xl p-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
            {tr(
              `Trace enregistrée : ${distanceKm} km et +${elevation - 140} m ajoutés au profil !`,
              `Track saved: ${distanceKm} km and +${elevation - 140} m added to your profile!`,
              `تم حفظ المسار: تمت إضافة ${distanceKm} كم و+${elevation - 140} م إلى ملفك!`
            )}
          </div>
        )}

        {/* Telemetry Grid */}
        <div className="grid grid-cols-3 gap-2 bg-stone-50 dark:bg-slate-950/80 border border-stone-200 dark:border-white/10 rounded-2xl p-3 text-center">
          <div>
            <span className="text-[9px] text-slate-500 dark:text-slate-400 uppercase block font-semibold">
              {tr('Distance', 'Distance', 'المسافة')}
            </span>
            <span className="text-lg font-black text-slate-900 dark:text-white tabular-nums">{distanceKm}</span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block">km</span>
          </div>
          <div>
            <span className="text-[9px] text-slate-500 dark:text-slate-400 uppercase block font-semibold">
              {tr('Allure', 'Pace', 'السرعة')}
            </span>
            <span className="text-lg font-black text-amber-600 dark:text-amber-500 tabular-nums">{pace}</span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block">/km</span>
          </div>
          <div>
            <span className="text-[9px] text-slate-500 dark:text-slate-400 uppercase block font-semibold">
              {tr('Dénivelé', 'Elevation', 'الارتفاع')}
            </span>
            <span className="text-lg font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
              +{elevation - 140}
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
              {tr('mètres', 'meters', 'متر')}
            </span>
          </div>
        </div>

        {/* Energy & Trail Guard Status */}
        <div className="flex items-center justify-around text-xs text-slate-600 dark:text-slate-400 border-y border-stone-200 dark:border-white/5 py-2 tabular-nums">
          <span className="flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-amber-600 dark:text-amber-500" /> {calories} kcal
          </span>
          <span className="flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            {recordedPoints.length > 0
              ? `${deviationMeters} m (${lastFixAccuracyM ? `±${lastFixAccuracyM}m` : 'GPS'})`
              : tr('Veille tracé', 'Trail guard', 'حارس المسار')}
          </span>
          <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
            <Battery className="w-3.5 h-3.5" /> {batterySaver ? tr('Éco 15s', 'Eco 15s', 'موفر') : '1s'}
          </span>
        </div>

        {/* Controls */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setIsActive(!isActive)}
            className={`w-full min-h-[44px] py-3 rounded-2xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition active:scale-95 ${
              isActive
                ? 'bg-red-600 hover:bg-red-500 text-white shadow-red-950/30 dark:shadow-red-950/60'
                : 'copper-gradient text-slate-950 shadow-amber-900/20 dark:shadow-amber-950/60'
            }`}
          >
            {isActive ? (
              <>
                <Pause className="w-4 h-4 fill-current" /> {tr('Pause la Rando', 'Pause Hike', 'إيقاف مؤقت')}
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />{' '}
                {seconds === 0
                  ? tr("Démarrer l'Enregistrement", 'Start Recording', 'بدء التسجيل')
                  : tr('Reprendre', 'Resume', 'استئناف')}
              </>
            )}
          </button>

          {seconds > 0 && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsActive(false);
                  setSeconds(0);
                  setElevation(140);
                  setRecordedPoints([]);
                  setGpsDistanceKm(0);
                  setDeviationMeters(0);
                  setOffTrailAlertSent(false);
                  autoAlertFiredRef.current = false;
                }}
                className="flex-1 min-h-[40px] py-2 bg-stone-100 dark:bg-slate-900 border border-stone-200 dark:border-white/10 hover:bg-stone-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" /> {tr('Réinitialiser', 'Reset', 'إعادة ضبط')}
              </button>
              <button
                type="button"
                onClick={handleFinish}
                className="flex-1 min-h-[40px] py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-1.5 transition"
              >
                <Flag className="w-3.5 h-3.5" /> {tr('Sauvegarder', 'Save', 'حفظ')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
