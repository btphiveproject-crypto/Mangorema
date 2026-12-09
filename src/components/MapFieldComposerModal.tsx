import React, { useEffect, useState } from 'react';
import {
  MapFieldMarkerKind,
  TrailDifficultyLevel,
} from '../types';
import {
  calculateTrailDistanceKm,
  formatCoordsPair,
} from '../utils/activityLocation';
import { useLanguage } from '../contexts/LanguageContext';
import { MediaCaptureBox } from './MediaCaptureBox';
import {
  formatActivityPointsLabel,
  getMapMarkerPoints,
  getTrailActivityPoints,
} from '../data/activityPoints';
import {
  AlertCircle,
  CheckCircle2,
  Droplets,
  Loader2,
  PawPrint,
  Route,
  TreePine,
  X,
} from 'lucide-react';

export interface TrailDraftInput {
  name: string;
  parkId: string;
  parkName: string;
  difficulty: TrailDifficultyLevel;
  elevationM?: number;
  description: string;
  coords: [number, number][];
  color: string;
}

export interface MapMarkerDraftInput {
  kind: MapFieldMarkerKind;
  parkId: string;
  parkName: string;
  title: string;
  subLabel?: string;
  description: string;
  coords: [number, number];
  photoBlob: Blob | null;
  onUploadProgress?: (percent: number) => void;
}

interface MapFieldComposerModalProps {
  isOpen: boolean;
  mode: 'trail' | 'marker';
  initialMarkerKind?: MapFieldMarkerKind;
  trailPoints?: [number, number][];
  markerCoords?: [number, number] | null;
  defaultParkId?: string;
  authUser?: { uid: string; displayName: string | null } | null;
  onSignInGoogle?: () => void;
  onClose: () => void;
  onSubmitTrail?: (input: TrailDraftInput) => Promise<void>;
  onSubmitMarker?: (input: MapMarkerDraftInput) => Promise<void>;
}

const PARK_OPTIONS: Array<{ id: string; name: string }> = [
  { id: 'mondah', name: 'Parc National de la Mondah' },
  { id: 'ivindo', name: "Parc National de l'Ivindo" },
  { id: 'denis', name: 'Parc National de Pongara' },
  { id: 'cristal', name: 'Monts de Cristal' },
  { id: 'loango', name: 'Parc National de Loango' },
  { id: 'lope', name: 'Parc National de la Lopé' },
  { id: 'autre', name: 'Autre zone naturelle du Gabon' },
];

const TRAIL_COLORS = [
  { hex: '#10b981', label: 'Émeraude' },
  { hex: '#f59e0b', label: 'Cuivre' },
  { hex: '#0ea5e9', label: 'Lagune' },
  { hex: '#ec4899', label: 'Corail' },
];

export const MapFieldComposerModal: React.FC<MapFieldComposerModalProps> = ({
  isOpen,
  mode,
  initialMarkerKind = 'RIVER',
  trailPoints = [],
  markerCoords = null,
  defaultParkId = 'all',
  authUser,
  onSignInGoogle,
  onClose,
  onSubmitTrail,
  onSubmitMarker,
}) => {
  const { lang, tr } = useLanguage();

  const resolvedDefaultPark =
    defaultParkId && defaultParkId !== 'all' && PARK_OPTIONS.some((p) => p.id === defaultParkId)
      ? defaultParkId
      : 'mondah';

  const [parkId, setParkId] = useState<string>(resolvedDefaultPark);
  const [name, setName] = useState('');
  const [difficulty, setDifficulty] = useState<TrailDifficultyLevel>('Modéré');
  const [elevationText, setElevationText] = useState('');
  const [trailColor, setTrailColor] = useState('#10b981');

  const [markerKind, setMarkerKind] = useState<MapFieldMarkerKind>(initialMarkerKind);
  const [subLabel, setSubLabel] = useState('');
  const [description, setDescription] = useState('');
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setParkId(resolvedDefaultPark);
    setMarkerKind(initialMarkerKind);
    setName('');
    setSubLabel('');
    setDescription('');
    setElevationText('');
    setPhotoBlob(null);
    setUploadProgress(null);
    setErrorMsg(null);
  }, [initialMarkerKind, isOpen, mode, resolvedDefaultPark]);

  if (!isOpen) return null;

  const selectedParkName =
    PARK_OPTIONS.find((p) => p.id === parkId)?.name || 'Parc National du Gabon';
  const computedDistanceKm = calculateTrailDistanceKm(trailPoints);

  const quickPresets: Record<MapFieldMarkerKind, string[]> = {
    RIVER: [
      tr('Gué praticable', 'Fordable crossing', 'معبر مائي آمن'),
      tr('Courant fort / Crue', 'Strong current / Flood', 'تيار قوي / فيضان'),
      tr('Cascade / Chute', 'Waterfall', 'شلال'),
      tr("Source d'eau claire", 'Fresh spring water', 'ينبوع مياه عذبة'),
    ],
    WILDLIFE: [
      tr('Gorille des plaines', 'Lowland gorilla', 'غوريلا السهول'),
      tr('Éléphant de forêt', 'Forest elephant', 'فيل الغابات'),
      tr('Panthère du Gabon', 'Gabon leopard', 'نمر الغابون'),
      tr('Tortue luth', 'Leatherback turtle', 'سلحفاة جلدية الظهر'),
      tr('Mandrills / Singes', 'Mandrills / Monkeys', 'قرود الماندريل'),
      tr('Calao / Oiseau rare', 'Hornbill / Rare bird', 'طائر أبو قرن / نادر'),
    ],
    TREE: [
      tr('Okoumé centenaire', 'Century-old Okoumé', 'شجرة أوكومي معمرة'),
      tr('Moabi géant', 'Giant Moabi', 'شجرة موابي عملاقة'),
      tr('Ozigo / Bilinga', 'Ozigo / Bilinga', 'أوزيغو / بيلينغا'),
      tr('Palétuvier géant', 'Giant mangrove tree', 'شجرة مانغروف عملاقة'),
      tr('Arbre repère / sacré', 'Landmark / sacred tree', 'شجرة معلم / مقدسة'),
    ],
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!authUser) {
      onSignInGoogle?.();
      setErrorMsg(
        tr(
          'Connectez-vous avec Google pour enregistrer sur la carte.',
          'Sign in with Google to save on the map.',
          'سجّل الدخول عبر Google للحفظ على الخريطة.'
        )
      );
      return;
    }

    const cleanName = name.trim();
    const cleanDesc = description.trim();
    if (cleanName.length < 2) {
      setErrorMsg(
        tr(
          'Veuillez saisir un nom ou titre (au moins 2 caractères).',
          'Please enter a name or title (at least 2 characters).',
          'يرجى إدخال اسم أو عنوان (حرفين على الأقل).'
        )
      );
      return;
    }
    if (cleanDesc.length < 2) {
      setErrorMsg(
        tr(
          'Veuillez ajouter quelques précisions de terrain (min. 2 car.).',
          'Please add field details (min. 2 chars).',
          'يرجى إضافة تفاصيل ميدانية (حرفين على الأقل).'
        )
      );
      return;
    }

    setIsSaving(true);
    try {
      if (mode === 'trail') {
        if (trailPoints.length < 2) {
          throw new Error(
            tr(
              'Placez au moins 2 points sur la carte pour créer un sentier.',
              'Place at least 2 points on the map to create a trail.',
              'ضع نقطتين على الأقل على الخريطة لإنشاء مسار.'
            )
          );
        }
        const parsedElev = elevationText.trim() ? Number(elevationText) : undefined;
        await onSubmitTrail?.({
          name: cleanName,
          parkId,
          parkName: selectedParkName,
          difficulty,
          elevationM:
            typeof parsedElev === 'number' && Number.isFinite(parsedElev) && parsedElev >= 0
              ? Math.round(parsedElev)
              : undefined,
          description: cleanDesc,
          coords: trailPoints,
          color: trailColor,
        });
      } else {
        if (!markerCoords) {
          throw new Error(
            tr(
              'Veuillez placer le repère sur la carte.',
              'Please place the pin on the map.',
              'يرجى وضع العلامة على الخريطة.'
            )
          );
        }
        await onSubmitMarker?.({
          kind: markerKind,
          parkId,
          parkName: selectedParkName,
          title: cleanName,
          subLabel: subLabel.trim() || undefined,
          description: cleanDesc,
          coords: markerCoords,
          photoBlob,
          onUploadProgress: (pct) => setUploadProgress(pct),
        });
      }
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : tr('Impossible d’enregistrer.', 'Unable to save.', 'تعذر الحفظ.')
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-[#0f1412] border border-stone-200 dark:border-white/15 rounded-t-3xl sm:rounded-3xl shadow-2xl p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl copper-gradient text-slate-950 flex items-center justify-center shrink-0 shadow-sm">
              {mode === 'trail' ? (
                <Route className="w-5 h-5" />
              ) : markerKind === 'RIVER' ? (
                <Droplets className="w-5 h-5" />
              ) : markerKind === 'WILDLIFE' ? (
                <PawPrint className="w-5 h-5" />
              ) : (
                <TreePine className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="font-serif-display font-bold text-base sm:text-lg text-slate-900 dark:text-white truncate">
                {mode === 'trail'
                  ? tr('Enregistrer le sentier tracé', 'Save Drawn Trail', 'حفظ المسار المرسوم')
                  : tr('Signaler sur la carte', 'Report Field Sighting', 'الإبلاغ على الخريطة')}
              </h3>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                {mode === 'trail'
                  ? `${trailPoints.length} ${tr('points GPS', 'GPS points', 'نقاط GPS')} · ${computedDistanceKm} km`
                  : markerCoords
                  ? formatCoordsPair(markerCoords)
                  : tr('Position sélectionnée', 'Selected coordinates', 'الإحداثيات المختارة')}{' '}
                ·{' '}
                <strong className="font-mono font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {formatActivityPointsLabel(
                    mode === 'trail'
                      ? getTrailActivityPoints(computedDistanceKm)
                      : getMapMarkerPoints(Boolean(photoBlob)),
                    lang
                  )}
                </strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr('Fermer', 'Close', 'إغلاق')}
            className="w-10 h-10 rounded-xl bg-stone-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!authUser && (
          <div className="rounded-2xl bg-amber-500/12 border border-amber-500/40 p-3 flex items-center justify-between gap-2.5">
            <span className="text-xs font-medium text-amber-900 dark:text-amber-200">
              {tr(
                'Connectez-vous avec Google pour publier pour la communauté.',
                'Sign in with Google to publish to the community.',
                'سجّل الدخول عبر Google للنشر للمجتمع.'
              )}
            </span>
            {onSignInGoogle && (
              <button
                type="button"
                onClick={onSignInGoogle}
                className="min-h-[38px] px-3 py-1.5 rounded-xl copper-gradient text-slate-950 font-black text-xs shrink-0"
              >
                {tr('Connexion Google', 'Google Sign-In', 'تسجيل Google')}
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'marker' && (
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                {tr('Type de repère terrain', 'Sighting Category', 'نوع المعلم الميداني')}
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setMarkerKind('RIVER')}
                  className={`min-h-[46px] px-2 py-2 rounded-xl border text-xs font-bold flex flex-col items-center justify-center gap-0.5 transition ${
                    markerKind === 'RIVER'
                      ? 'bg-sky-600 text-white border-sky-400 shadow-sm'
                      : 'bg-stone-100 dark:bg-white/5 border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <span className="text-base leading-none">🌊</span>
                  <span>{tr('Rivière', 'River', 'نهر')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMarkerKind('WILDLIFE')}
                  className={`min-h-[46px] px-2 py-2 rounded-xl border text-xs font-bold flex flex-col items-center justify-center gap-0.5 transition ${
                    markerKind === 'WILDLIFE'
                      ? 'bg-orange-600 text-white border-orange-400 shadow-sm'
                      : 'bg-stone-100 dark:bg-white/5 border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <span className="text-base leading-none">🦍</span>
                  <span>{tr('Animal', 'Wildlife', 'حيوان')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMarkerKind('TREE')}
                  className={`min-h-[46px] px-2 py-2 rounded-xl border text-xs font-bold flex flex-col items-center justify-center gap-0.5 transition ${
                    markerKind === 'TREE'
                      ? 'bg-emerald-600 text-white border-emerald-400 shadow-sm'
                      : 'bg-stone-100 dark:bg-white/5 border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <span className="text-base leading-none">🌳</span>
                  <span>{tr('Arbre', 'Tree', 'شجرة')}</span>
                </button>
              </div>
            </div>
          )}

          {/* Quick Tag Suggestions for Marker */}
          {mode === 'marker' && (
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                {markerKind === 'RIVER'
                  ? tr('État du cours d’eau (optionnel) :', 'River condition (optional):', 'حالة النهر:')
                  : markerKind === 'WILDLIFE'
                  ? tr('Espèce observée (optionnel) :', 'Species observed (optional):', 'النوع المرصود:')
                  : tr('Essence d’arbre (optionnel) :', 'Tree species (optional):', 'نوع الشجرة:')}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {quickPresets[markerKind].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setSubLabel(preset);
                      if (!name.trim()) setName(preset);
                    }}
                    className={`min-h-[34px] px-2.5 py-1 rounded-xl text-[11px] font-semibold border transition ${
                      subLabel === preset
                        ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                        : 'bg-stone-100 dark:bg-white/5 border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">
              {mode === 'trail'
                ? tr('Nom du sentier', 'Trail Name', 'اسم المسار')
                : markerKind === 'RIVER'
                ? tr('Nom du passage / rivière', 'River / Crossing Name', 'اسم النهر / المعبر')
                : markerKind === 'WILDLIFE'
                ? tr('Titre de l’observation', 'Sighting Title', 'عنوان المشاهدة')
                : tr('Nom de l’arbre remarquable', 'Notable Tree Name', 'اسم الشجرة المميزة')}
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                mode === 'trail'
                  ? tr('Ex. Boucle des Okoumés Nord', 'e.g. North Okoume Loop', 'مثال: مسار أوكومي الشمالي')
                  : markerKind === 'RIVER'
                  ? tr('Ex. Gué rivière Mbei (accès pont)', 'e.g. Mbei River Crossing', 'مثال: معبر نهر مبي')
                  : markerKind === 'WILDLIFE'
                  ? tr('Ex. Groupe de 4 mandrills en lisière', 'e.g. Group of 4 mandrills', 'مثال: مجموعة ماندريل')
                  : tr('Ex. Okoumé centenaire de la crête', 'e.g. Century-old Ridge Okoume', 'مثال: شجرة أوكومي معمرة')
              }
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-stone-100 dark:bg-slate-900 border border-stone-200 dark:border-white/15 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">
                {tr('Parc / Zone', 'Park / Area', 'المحمية / المنطقة')}
              </label>
              <select
                value={parkId}
                onChange={(e) => setParkId(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-stone-100 dark:bg-slate-900 border border-stone-200 dark:border-white/15 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-amber-500"
              >
                {PARK_OPTIONS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            {mode === 'trail' ? (
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">
                  {tr('Difficulté', 'Difficulty', 'الصعوبة')}
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['Facile', 'Modéré', 'Sportif'] as TrailDifficultyLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setDifficulty(lvl)}
                      className={`min-h-[44px] px-2 rounded-xl text-[11px] font-bold border transition ${
                        difficulty === lvl
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : 'bg-stone-100 dark:bg-slate-900 border-stone-200 dark:border-white/15 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">
                  {markerKind === 'RIVER'
                    ? tr('Niveau / Débit', 'Water Level', 'مستوى المياه')
                    : markerKind === 'WILDLIFE'
                    ? tr('Espèce / Nombre', 'Species / Count', 'النوع / العدد')
                    : tr('Essence / Hauteur', 'Species / Height', 'النوع / الارتفاع')}
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={subLabel}
                  onChange={(e) => setSubLabel(e.target.value)}
                  placeholder={
                    markerKind === 'RIVER'
                      ? tr('Ex. Eau claire · Profondeur genou', 'e.g. Clear water · Knee deep', 'ماء صافٍ')
                      : markerKind === 'WILDLIFE'
                      ? tr('Ex. Gorille · 2 adultes + 1 jeune', 'e.g. Gorilla · 2 adults', 'غوريلا')
                      : tr('Ex. Okoumé · ~42 m', 'e.g. Okoume · ~42 m', 'أوكومي')
                  }
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-stone-100 dark:bg-slate-900 border border-stone-200 dark:border-white/15 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500"
                />
              </div>
            )}
          </div>

          {mode === 'trail' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">
                  {tr('Dénivelé estimé (m, optionnel)', 'Elevation gain (m, optional)', 'الارتفاع (م)')}
                </label>
                <input
                  type="number"
                  min={0}
                  max={6000}
                  value={elevationText}
                  onChange={(e) => setElevationText(e.target.value)}
                  placeholder="140"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-stone-100 dark:bg-slate-900 border border-stone-200 dark:border-white/15 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">
                  {tr('Couleur du tracé', 'Trail Color', 'لون المسار')}
                </label>
                <div className="flex items-center gap-2 min-h-[44px]">
                  {TRAIL_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setTrailColor(c.hex)}
                      title={c.label}
                      aria-label={c.label}
                      className={`w-9 h-9 rounded-full border-2 transition ${
                        trailColor === c.hex
                          ? 'border-slate-900 dark:border-white scale-110 shadow'
                          : 'border-transparent opacity-75'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">
              {tr('Notes terrain & conseils d’accès', 'Field notes & access tips', 'ملاحظات ميدانية')}
            </label>
            <textarea
              required
              rows={3}
              maxLength={800}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                mode === 'trail'
                  ? tr(
                      'État du sentier, boue éventuelle, points de repère, ombre...',
                      'Trail surface, mud notes, canopy landmarks...',
                      'حالة المسار والمعالم...'
                    )
                  : tr(
                      'Précisez l’heure d’observation, la visibilité ou les précautions...',
                      'Mention time observed, visibility, or safety precautions...',
                      'اذكر وقت الرصد أو الاحتياطات...'
                    )
              }
              className="w-full p-3 rounded-xl bg-stone-100 dark:bg-slate-900 border border-stone-200 dark:border-white/15 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500 resize-none"
            />
          </div>

          {mode === 'marker' && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                {tr('Photo terrain (optionnelle)', 'Field photo (optional)', 'صورة ميدانية (اختياري)')}
              </label>
              <MediaCaptureBox
                compact
                disabled={isSaving}
                uploadProgress={uploadProgress}
                selectedBlob={photoBlob}
                onBlobChange={setPhotoBlob}
              />
            </div>
          )}

          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-200 dark:border-white/10">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-stone-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 text-xs font-bold"
            >
              {tr('Annuler', 'Cancel', 'إلغاء')}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-[44px] px-5 py-2 rounded-xl copper-gradient text-slate-950 font-black text-xs flex items-center gap-1.5 shadow disabled:opacity-50"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              <span>
                {mode === 'trail'
                  ? tr('Publier le sentier', 'Publish Trail', 'نشر المسار')
                  : tr('Publier sur la carte', 'Publish Pin', 'نشر على الخريطة')}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const MAP_MARKER_META: Record<
  MapFieldMarkerKind,
  {
    emoji: string;
    color: string;
    labelFr: string;
    labelEn: string;
    labelAr: string;
  }
> = {
  RIVER: {
    emoji: '🌊',
    color: '#0ea5e9',
    labelFr: 'Rivière / Eau',
    labelEn: 'River / Water',
    labelAr: 'نهر / مياه',
  },
  WILDLIFE: {
    emoji: '🦍',
    color: '#f97316',
    labelFr: 'Observation Faune',
    labelEn: 'Wildlife Sighting',
    labelAr: 'مشاهدة حيوان',
  },
  TREE: {
    emoji: '🌳',
    color: '#22c55e',
    labelFr: 'Arbre Remarquable',
    labelEn: 'Notable Tree',
    labelAr: 'شجرة مميزة',
  },
};
