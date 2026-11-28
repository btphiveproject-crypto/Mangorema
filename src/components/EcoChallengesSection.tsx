/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import confetti from 'canvas-confetti';
import {
  Leaf,
  Award,
  CheckCircle2,
  Lock,
  Sparkles,
  Cloud,
  LogIn,
  Loader2,
  Trash2,
  X,
  ShieldCheck,
  AlertCircle,
  Recycle,
  Camera,
  SwitchCamera,
  ImagePlus,
  RotateCcw,
  Maximize2,
} from 'lucide-react';
import {
  EcoChallengeDefinition,
  EcoChallengeCompletion,
  WeeklyEcoChallengeDefinition,
} from '../types';
import {
  ECO_CHALLENGES_CATALOG,
  ALL_VIRTUAL_ECO_BADGES,
  computeEcoProgress,
} from '../data/ecoChallenges';
import { uploadEcoChallengeProofPhoto } from '../firebase';
import { sanitizeImageUrl } from '../utils/urlSecurity';
import { useLanguage } from '../contexts/LanguageContext';
import {
  localizeEcoChallenge,
  localizeEcoRankLabel,
  localizeVirtualBadge,
  localizeWeeklyChallenge,
} from '../i18n/catalogTranslations';

interface AuthUserSummary {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

const MAX_PHOTO_DIMENSION = 1280;
const JPEG_COMPRESSION_QUALITY = 0.82;

async function compressImageBlobToJpeg(source: Blob | File): Promise<Blob> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return source;
  }

  const objectUrl = URL.createObjectURL(source);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image illisible pour la compression.'));
      el.src = objectUrl;
    });

    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;
    if (!width || !height) return source;

    const scale = Math.min(1, MAX_PHOTO_DIMENSION / Math.max(width, height));
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return source;

    ctx.drawImage(img, 0, 0, targetW, targetH);

    const compressed = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', JPEG_COMPRESSION_QUALITY)
    );
    return compressed && compressed.size > 0 ? compressed : source;
  } catch {
    return source;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function formatPhotoSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

interface EcoChallengeValidationModalProps {
  challenge: EcoChallengeDefinition | null;
  existingCompletion?: EcoChallengeCompletion;
  isOpen: boolean;
  onClose: () => void;
  authUser: AuthUserSummary | null;
  isAuthLoading?: boolean;
  onSignInGoogle?: () => void;
  onConfirmCompletion: (payload: {
    challenge: EcoChallengeDefinition;
    wasteNote?: string;
    proofPhotoUrl?: string;
    proofStoragePath?: string;
  }) => Promise<void>;
  onRemoveCompletion?: (challengeId: string) => Promise<void>;
}

export const EcoChallengeValidationModal: React.FC<EcoChallengeValidationModalProps> = ({
  challenge,
  existingCompletion,
  isOpen,
  onClose,
  authUser,
  isAuthLoading = false,
  onSignInGoogle,
  onConfirmCompletion,
  onRemoveCompletion,
}) => {
  const { lang, tr } = useLanguage();
  const localizedChallenge = challenge
    ? 'weekKey' in challenge
      ? localizeWeeklyChallenge(challenge as WeeklyEcoChallengeDefinition, lang)
      : localizeEcoChallenge(challenge, lang)
    : null;
  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} ${tr('o', 'B', 'بايت')}`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} ${tr('Ko', 'KB', 'ك.ب')}`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} ${tr('Mo', 'MB', 'م.ب')}`;
  };
  const [wasteBagReturned, setWasteBagReturned] = useState(false);
  const [leaveNoTracePledge, setLeaveNoTracePledge] = useState(false);
  const [wasteNote, setWasteNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Camera & proof photo states
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isStartingCamera, setIsStartingCamera] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [expandedProofUrl, setExpandedProofUrl] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors on already-ended streams
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
    setIsStartingCamera(false);
  }, []);

  const clearCapturedPhoto = useCallback(() => {
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setCapturedBlob(null);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setWasteBagReturned(false);
      setLeaveNoTracePledge(false);
      setWasteNote('');
      setErrorMsg(null);
      setCameraError(null);
      setIsSubmitting(false);
      setUploadProgress(null);
      setExpandedProofUrl(null);
      clearCapturedPhoto();
    } else {
      stopCameraStream();
      clearCapturedPhoto();
      setExpandedProofUrl(null);
    }
  }, [isOpen, challenge?.challengeId, stopCameraStream, clearCapturedPhoto]);

  // Attach active MediaStream once <video> mounts
  useEffect(() => {
    if (isCameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {
        // Autoplay fallback handled by muted + playsInline
      });
    }
  }, [isCameraActive]);

  // Always release hardware camera on unmount
  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, [stopCameraStream]);

  const startCamera = async (requestedFacing: 'environment' | 'user' = facingMode) => {
    setCameraError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        tr(
          'Votre navigateur ne permet pas le flux caméra direct. Utilisez le bouton « Appareil / Photo » ci-dessous.',
          'Your browser does not support direct camera streaming. Use the "Device / Photo" button below.',
          'متصفحك لا يدعم البث المباشر للكاميرا. استخدم زر « الجهاز / صورة » أدناه.'
        )
      );
      return;
    }

    stopCameraStream();
    setIsStartingCamera(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: requestedFacing },
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setFacingMode(requestedFacing);
      setIsCameraActive(true);
    } catch (err) {
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCameraError(
          tr(
            'Accès à la caméra refusé. Autorisez la caméra dans votre navigateur ou utilisez « Appareil / Photo ».',
            'Camera access denied. Allow camera access in your browser or use "Device / Photo".',
            'تم رفض الوصول إلى الكاميرا. اسمح بها في متصفحك أو استخدم « الجهاز / صورة ».'
          )
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setCameraError(
          tr(
            'Aucune caméra détectée sur cet appareil. Vous pouvez importer une photo avec le bouton ci-dessous.',
            'No camera detected on this device. You can upload a photo using the button below.',
            'لم يتم اكتشاف كاميرا على هذا الجهاز. يمكنك رفع صورة عبر الزر أدناه.'
          )
        );
      } else {
        setCameraError(
          tr(
            'Flux caméra indisponible dans ce contexte. Utilisez « Appareil / Photo » pour prendre ou choisir une image.',
            'Camera stream unavailable here. Use "Device / Photo" to take or select a picture.',
            'بث الكاميرا غير متاح هنا. استخدم « الجهاز / صورة » لالتقاط أو اختيار صورة.'
          )
        );
      }
      stopCameraStream();
    } finally {
      setIsStartingCamera(false);
    }
  };

  const handleToggleFacingCamera = () => {
    const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
    startCamera(nextFacing);
  };

  const handleCapturePhoto = async () => {
    const video = videoRef.current;
    if (!video) return;

    const rawW = video.videoWidth || 1280;
    const rawH = video.videoHeight || 720;
    if (!rawW || !rawH) {
      setCameraError(
        tr(
          'La caméra démarre encore. Patientez une seconde avant de capturer.',
          'Camera is still starting. Wait a moment before capturing.',
          'الكاميرا لا تزال قيد التشغيل. انتظر لحظة قبل الالتقاط.'
        )
      );
      return;
    }

    setIsProcessingPhoto(true);
    setCameraError(null);
    try {
      const scale = Math.min(1, MAX_PHOTO_DIMENSION / Math.max(rawW, rawH));
      const targetW = Math.max(1, Math.round(rawW * scale));
      const targetH = Math.max(1, Math.round(rawH * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error(tr('Canvas indisponible pour capturer la photo.', 'Canvas unavailable to capture photo.', 'تعذر التقاط الصورة.'));
      }
      ctx.drawImage(video, 0, 0, targetW, targetH);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', JPEG_COMPRESSION_QUALITY)
      );
      if (!blob || blob.size === 0) {
        throw new Error(tr('Impossible de capturer l’image.', 'Unable to capture image.', 'تعذر التقاط الصورة.'));
      }

      clearCapturedPhoto();
      const nextUrl = URL.createObjectURL(blob);
      setCapturedBlob(blob);
      setPreviewUrl(nextUrl);
      stopCameraStream();
    } catch (err) {
      setCameraError(
        err instanceof Error ? err.message : tr('Erreur lors de la capture photo.', 'Error capturing photo.', 'خطأ أثناء التقاط الصورة.')
      );
    } finally {
      setIsProcessingPhoto(false);
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!/^image\/(png|jpe?g|webp|gif)$/i.test(file.type)) {
      setCameraError(
        tr(
          'Veuillez sélectionner un fichier image valide (JPG, PNG, WEBP).',
          'Please select a valid image file (JPG, PNG, WEBP).',
          'يرجى اختيار ملف صورة صالح (JPG, PNG, WEBP).'
        )
      );
      return;
    }

    setIsProcessingPhoto(true);
    setCameraError(null);
    stopCameraStream();
    try {
      const compressed = await compressImageBlobToJpeg(file);
      if (compressed.size > 6 * 1024 * 1024) {
        setCameraError(
          tr(
            'La photo reste trop lourde (> 6 Mo). Essayez une photo plus compacte.',
            'Photo is still too large (> 6 MB). Try a smaller image.',
            'الصورة كبيرة جدًا (> 6 م.ب). جرب صورة أصغر.'
          )
        );
        return;
      }
      clearCapturedPhoto();
      const nextUrl = URL.createObjectURL(compressed);
      setCapturedBlob(compressed);
      setPreviewUrl(nextUrl);
    } catch {
      setCameraError(tr('Impossible de traiter cette image.', 'Unable to process this image.', 'تعذر معالجة هذه الصورة.'));
    } finally {
      setIsProcessingPhoto(false);
    }
  };

  if (!isOpen || !challenge || !localizedChallenge) return null;

  const canSubmit =
    wasteBagReturned &&
    leaveNoTracePledge &&
    Boolean(authUser) &&
    !isSubmitting &&
    !isProcessingPhoto;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || !authUser) return;

    setIsSubmitting(true);
    setErrorMsg(null);
    setUploadProgress(null);

    try {
      let proofPhotoUrl: string | undefined;
      let proofStoragePath: string | undefined;

      if (capturedBlob) {
        setUploadProgress(5);
        const uploaded = await uploadEcoChallengeProofPhoto(
          authUser.uid,
          challenge.challengeId,
          capturedBlob,
          (pct) => setUploadProgress(pct)
        );
        proofPhotoUrl = uploaded.downloadUrl;
        proofStoragePath = uploaded.storagePath;
      }

      await onConfirmCompletion({
        challenge,
        wasteNote: wasteNote.trim() || undefined,
        proofPhotoUrl,
        proofStoragePath,
      });

      confetti({
        particleCount: 55,
        spread: 65,
        origin: { y: 0.68 },
      });
      onClose();
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : tr(
              'Impossible de synchroniser le défi avec Firebase.',
              'Unable to sync challenge with cloud.',
              'تعذر مزامنة التحدي سحابيًا.'
            );
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
      setUploadProgress(null);
    }
  };

  const handleDelete = async () => {
    if (!existingCompletion || !onRemoveCompletion || isSubmitting) return;
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      await onRemoveCompletion(existingCompletion.id);
      onClose();
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : tr(
              'Impossible de retirer la validation sur Firestore.',
              'Unable to remove validation.',
              'تعذر إلغاء التوثيق.'
            );
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-[#101613] border-t sm:border border-stone-200 dark:border-white/10 rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 dark:bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-2xl shrink-0">
              {localizedChallenge.badge.icon}
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block truncate">
                {tr(`Défi Écologique · ${localizedChallenge.parkName}`, `Eco-Challenge · ${localizedChallenge.parkName}`, `تحدي بيئي · ${localizedChallenge.parkName}`)}
              </span>
              <h3 className="font-serif-display font-bold text-base text-slate-900 dark:text-white leading-snug">
                {localizedChallenge.challengeTitle}
              </h3>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                {localizedChallenge.eventTitle} ·{' '}
                <strong className="text-amber-700 dark:text-amber-400 tabular-nums">
                  +{localizedChallenge.ecoPoints} {tr('pts éco', 'eco pts', 'نقطة بيئية')}
                </strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={tr('Fermer la fenêtre', 'Close window', 'إغلاق النافذة')}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-stone-100 dark:bg-white/5 hover:bg-stone-200 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 flex items-center justify-center transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Badge Reward Preview */}
        <div className="rounded-2xl bg-stone-50 dark:bg-slate-950/75 border border-stone-200 dark:border-white/10 p-3.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              {tr(`Badge virtuel : ${localizedChallenge.badge.name}`, `Virtual badge: ${localizedChallenge.badge.name}`, `الشارة الافتراضية: ${localizedChallenge.badge.name}`)}
            </span>
            <span className="text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              +{localizedChallenge.ecoPoints} {tr('pts', 'pts', 'نقطة')}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {localizedChallenge.challengeRules}
          </p>
        </div>

        {/* Error Banner */}
        {errorMsg && (
          <div className="rounded-2xl bg-red-50 dark:bg-red-950/60 border border-red-500/40 p-3 flex items-start gap-2 text-xs text-red-800 dark:text-red-200">
            <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Auth Check */}
        {!authUser ? (
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/35 border border-amber-500/40 p-4 space-y-3 text-center">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-400 flex items-center justify-center mx-auto">
              <Cloud className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                {tr('Synchronisation Firebase requise', 'Cloud sync required', 'يلزم المزامنة السحابية')}
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {tr(
                  'Connectez votre compte Google pour valider ce défi Zéro Déchet, joindre une preuve photo et enregistrer votre badge virtuel dans votre profil cloud.',
                  'Sign in with Google to validate this Zero-Waste challenge, attach a photo proof, and save your virtual badge.',
                  'سجّل الدخول بحساب غوغل لتوثيق تحدي صفر نفايات وإرفاق صورة إثبات وحفظ شارتك.'
                )}
              </p>
            </div>
            {onSignInGoogle && (
              <button
                type="button"
                onClick={onSignInGoogle}
                disabled={isAuthLoading}
                className="w-full min-h-[44px] px-4 py-2.5 copper-gradient text-slate-950 font-black rounded-xl text-xs flex items-center justify-center gap-2 shadow-md active:scale-95 transition disabled:opacity-60"
              >
                {isAuthLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <LogIn className="w-4 h-4" />
                )}
                <span>{tr('Connexion Google pour valider', 'Sign in with Google to validate', 'تسجيل الدخول عبر غوغل للتوثيق')}</span>
              </button>
            )}
          </div>
        ) : existingCompletion ? (
          <div className="space-y-3">
            <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-500/40 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  {tr('Défi validé & synchronisé', 'Challenge validated & synced', 'تم توثيق التحدي ومزامنته')}
                </span>
                <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                  {existingCompletion.completedAtLabel}
                </span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-200">
                {tr('Le badge', 'The badge', 'الشارة')}{' '}
                <strong>{localizedChallenge.badge.icon} {localizedChallenge.badge.name}</strong>{' '}
                {tr('est actif sur votre profil Firebase.', 'is active on your cloud profile.', 'نشطة على ملفك السحابي.')}
              </p>
              {existingCompletion.wasteNote && (
                <p className="text-xs text-slate-600 dark:text-slate-300 italic border-t border-emerald-500/20 pt-2">
                  {tr(`Note terrain : « ${existingCompletion.wasteNote} »`, `Field note: "${existingCompletion.wasteNote}"`, `ملاحظة ميدانية: « ${existingCompletion.wasteNote} »`)}
                </p>
              )}

              {sanitizeImageUrl(existingCompletion.proofPhotoUrl) && (
                <div className="pt-2 border-t border-emerald-500/20 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                    <span className="flex items-center gap-1.5">
                      <Camera className="w-3.5 h-3.5" />
                      {tr('Preuve photo ramassage', 'Cleanup photo proof', 'صورة إثبات النظافة')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setExpandedProofUrl(sanitizeImageUrl(existingCompletion.proofPhotoUrl) || null)}
                      className="text-emerald-700 dark:text-emerald-300 hover:underline flex items-center gap-1 font-bold"
                    >
                      <Maximize2 className="w-3 h-3" />
                      <span>{tr('Agrandir', 'Enlarge', 'تكبير')}</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setExpandedProofUrl(sanitizeImageUrl(existingCompletion.proofPhotoUrl) || null)}
                    className="block w-full rounded-xl overflow-hidden border border-emerald-500/30 bg-black/20 group relative"
                  >
                    <img
                      src={sanitizeImageUrl(existingCompletion.proofPhotoUrl)}
                      alt={tr(`Preuve ramassage ${localizedChallenge.parkName}`, `Cleanup proof ${localizedChallenge.parkName}`, `إثبات النظافة ${localizedChallenge.parkName}`)}
                      referrerPolicy="no-referrer"
                      className="w-full h-44 object-cover group-hover:scale-[1.02] transition duration-300"
                    />
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              {onRemoveCompletion && (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={isSubmitting}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-red-500/40 bg-red-50 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-950/50 text-red-700 dark:text-red-300 text-xs font-bold flex items-center gap-1.5 transition disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5" />
                  )}
                  <span>{tr('Annuler la validation', 'Cancel validation', 'إلغاء التوثيق')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="flex-1 min-h-[44px] px-4 py-2 rounded-xl copper-gradient text-slate-950 font-black text-xs transition active:scale-95"
              >
                {tr('Fermer', 'Close', 'إغلاق')}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-2">
              <label className="flex items-start gap-3 p-3 rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-slate-950/60 cursor-pointer min-h-[44px] hover:border-emerald-500/50 transition">
                <input
                  type="checkbox"
                  checked={wasteBagReturned}
                  onChange={(e) => setWasteBagReturned(e.target.checked)}
                  className="mt-0.5 w-5 h-5 rounded accent-emerald-600 shrink-0"
                />
                <span className="text-xs text-slate-800 dark:text-slate-200 leading-snug">
                  <strong>{tr('Sac de tri rapatrié :', 'Waste bag returned:', 'إرجاع كيس الفرز:')}</strong>{' '}
                  {tr(
                    "j'ai ramené 100 % de mes emballages, plastiques et piles hors du parc.",
                    'I carried out 100% of my wrappers, plastics, and batteries from the park.',
                    'أعدت 100% من الأغلفة والبلاستيك والبطاريات خارج المحمية.'
                  )}
                </span>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-slate-950/60 cursor-pointer min-h-[44px] hover:border-emerald-500/50 transition">
                <input
                  type="checkbox"
                  checked={leaveNoTracePledge}
                  onChange={(e) => setLeaveNoTracePledge(e.target.checked)}
                  className="mt-0.5 w-5 h-5 rounded accent-emerald-600 shrink-0"
                />
                <span className="text-xs text-slate-800 dark:text-slate-200 leading-snug">
                  <strong>{tr('Charte Sans Trace ANPN :', 'ANPN Leave-No-Trace Charter:', 'ميثاق ANPN بلا أثر:')}</strong>{' '}
                  {tr(
                    "aucun déchet abandonné sur le campement, le sentier ou dans les cours d'eau.",
                    'zero waste left at camp, on trails, or in waterways.',
                    'لا نفايات متروكة في المخيم أو المسار أو المجاري المائية.'
                  )}
                </span>
              </label>
            </div>

            {/* Camera Photo Proof Capture Box */}
            <div className="rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-slate-950/60 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Camera className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>{tr('Preuve photo de ramassage', 'Cleanup photo proof', 'صورة إثبات النظافة')}</span>
                </span>
                <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                  {tr('Synchronisée cloud', 'Cloud synced', 'متزامنة سحابيًا')}
                </span>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileInputChange}
                className="hidden"
              />

              {cameraError && (
                <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-500/35 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-200 flex items-start gap-2">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>{cameraError}</span>
                </div>
              )}

              {isCameraActive ? (
                <div className="space-y-2">
                  <div className="relative rounded-xl overflow-hidden bg-black border border-emerald-500/40 aspect-[4/3]">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 start-2 bg-black/65 text-white text-[10px] font-bold px-2 py-1 rounded-lg backdrop-blur-sm">
                      {tr('Visée directe · Sac de déchets / site propre', 'Live view · Waste bag / clean site', 'معاينة مباشرة · كيس النفايات / موقع نظيف')}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCapturePhoto}
                      disabled={isProcessingPhoto}
                      className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center justify-center gap-1.5 transition active:scale-95 disabled:opacity-60"
                    >
                      {isProcessingPhoto ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Camera className="w-4 h-4" />
                      )}
                      <span>{tr('Capturer', 'Capture', 'التقاط')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleToggleFacingCamera}
                      title={tr('Changer de caméra', 'Switch camera', 'تبديل الكاميرا')}
                      className="min-w-[44px] min-h-[44px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-200 flex items-center justify-center transition"
                    >
                      <SwitchCamera className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={stopCameraStream}
                      className="min-h-[44px] px-3 rounded-xl bg-stone-200 dark:bg-white/10 text-slate-700 dark:text-slate-200 text-xs font-bold transition"
                    >
                      {tr('Annuler', 'Cancel', 'إلغاء')}
                    </button>
                  </div>
                </div>
              ) : previewUrl && capturedBlob ? (
                <div className="space-y-2">
                  <div className="relative rounded-xl overflow-hidden border border-emerald-500/45 bg-black/10">
                    <img
                      src={sanitizeImageUrl(previewUrl, { allowBlob: true })}
                      alt={tr('Aperçu preuve ramassage de déchets', 'Cleanup proof preview', 'معاينة صورة الإثبات')}
                      className="w-full h-44 object-cover"
                    />
                    <div className="absolute bottom-2 start-2 end-2 flex items-center justify-between gap-2 bg-black/70 text-white text-[10px] font-semibold px-2.5 py-1.5 rounded-lg backdrop-blur-sm">
                      <span className="truncate">
                        {tr('Photo prête', 'Photo ready', 'الصورة جاهزة')} · {formatSize(capturedBlob.size)} (JPEG)
                      </span>
                      <span className="text-emerald-300 font-bold shrink-0">{tr('Prêt', 'Ready', 'جاهز')}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startCamera(facingMode)}
                      disabled={isSubmitting}
                      className="flex-1 min-h-[44px] px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 hover:border-emerald-500/40 text-slate-800 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{tr('Reprendre', 'Retake', 'إعادة الالتقاط')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={clearCapturedPhoto}
                      disabled={isSubmitting}
                      className="min-h-[44px] px-3 py-1.5 rounded-xl border border-red-500/35 text-red-700 dark:text-red-300 text-xs font-bold flex items-center gap-1.5 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{tr('Retirer', 'Remove', 'إزالة')}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => startCamera(facingMode)}
                    disabled={isStartingCamera || isProcessingPhoto || isSubmitting}
                    className="min-h-[44px] px-3 py-2 rounded-xl copper-gradient text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition disabled:opacity-60"
                  >
                    {isStartingCamera ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Camera className="w-4 h-4" />
                    )}
                    <span>{tr('Caméra directe', 'Live camera', 'كاميرا مباشرة')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isStartingCamera || isProcessingPhoto || isSubmitting}
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 hover:border-emerald-500/50 text-slate-800 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 transition disabled:opacity-60"
                  >
                    {isProcessingPhoto ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ImagePlus className="w-4 h-4" />
                    )}
                    <span>{tr('Appareil / Photo', 'Device / Photo', 'الجهاز / صورة')}</span>
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400">
                <label htmlFor="eco-waste-note" className="font-semibold">
                  {tr('Note terrain optionnelle (bilan tri / collecte)', 'Optional field note (sorting / cleanup summary)', 'ملاحظة ميدانية اختيارية (ملخص الفرز / الجمع)')}
                </label>
                <span className="font-mono tabular-nums">{wasteNote.length}/300</span>
              </div>
              <textarea
                id="eco-waste-note"
                rows={2}
                maxLength={300}
                value={wasteNote}
                onChange={(e) => setWasteNote(e.target.value)}
                placeholder={tr(
                  'Ex : Gourdes réutilisables utilisées, sac de tri déposé à la sortie du parc.',
                  'e.g. Reusable flasks used, sorted waste bag dropped at park exit.',
                  'مثال: استخدام قوارير قابلة لإعادة الاستخدام وتسليم كيس الفرز عند المخرج.'
                )}
                className="w-full rounded-2xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-white/10 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={!canSubmit}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-stone-300 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition active:scale-95"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
              <span>
                {isSubmitting
                  ? uploadProgress !== null && uploadProgress < 100
                    ? tr(`Envoi photo (${uploadProgress}%)...`, `Uploading photo (${uploadProgress}%)...`, `جارٍ رفع الصورة (${uploadProgress}%)...`)
                    : tr('Synchronisation Firestore...', 'Syncing to cloud...', 'جارٍ المزامنة سحابيًا...')
                  : capturedBlob
                  ? tr(`Valider avec photo (+${localizedChallenge.ecoPoints} pts)`, `Validate with photo (+${localizedChallenge.ecoPoints} pts)`, `توثيق مع صورة (+${localizedChallenge.ecoPoints} نقطة)`)
                  : tr(`Valider Zéro Déchet (+${localizedChallenge.ecoPoints} pts)`, `Validate Zero Waste (+${localizedChallenge.ecoPoints} pts)`, `توثيق صفر نفايات (+${localizedChallenge.ecoPoints} نقطة)`)}
              </span>
            </button>
          </form>
        )}
      </div>

      {/* Fullscreen Proof Photo Lightbox */}
      {expandedProofUrl && (
        <div
          className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-4"
          onClick={(e) => {
            e.stopPropagation();
            setExpandedProofUrl(null);
          }}
        >
          <button
            type="button"
            aria-label={tr("Fermer l'aperçu photo", 'Close photo preview', 'إغلاق معاينة الصورة')}
            onClick={() => setExpandedProofUrl(null)}
            className="absolute top-4 end-4 min-w-[44px] min-h-[44px] rounded-xl bg-white/15 text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={sanitizeImageUrl(expandedProofUrl)}
            alt={tr('Preuve photo ramassage de déchets', 'Cleanup photo proof', 'صورة إثبات النظافة')}
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[85vh] rounded-2xl object-contain border border-white/20 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};

interface EcoChallengesSectionProps {
  completions: EcoChallengeCompletion[];
  authUser: AuthUserSummary | null;
  isAuthLoading?: boolean;
  onSignInGoogle?: () => void;
  onOpenChallengeModal: (challenge: EcoChallengeDefinition) => void;
  unlockedBadgeIds?: string[];
  ecoPoints?: number;
  onOpenBadgesGallery?: (badgeId?: string) => void;
}

export const EcoChallengesSection: React.FC<EcoChallengesSectionProps> = ({
  completions,
  authUser,
  isAuthLoading = false,
  onSignInGoogle,
  onOpenChallengeModal,
  unlockedBadgeIds,
  ecoPoints,
  onOpenBadgesGallery,
}) => {
  const { lang, tr } = useLanguage();
  const [filter, setFilter] = useState<'ALL' | 'PENDING' | 'COMPLETED'>('ALL');

  const computed = computeEcoProgress(completions);
  const localizedRankLabel = localizeEcoRankLabel(computed.currentRankLabel, lang);
  const effectiveEcoPoints =
    completions.length > 0 ? computed.ecoPoints : (ecoPoints ?? 0);
  const effectiveUnlockedIds = new Set<string>([
    ...computed.unlockedBadgeIds,
    ...(unlockedBadgeIds || []),
  ]);
  const completedCount = completions.length > 0
    ? computed.zeroWasteExpeditionsCount
    : ECO_CHALLENGES_CATALOG.filter((c) => effectiveUnlockedIds.has(c.badge.id)).length;
  const totalCatalog = ECO_CHALLENGES_CATALOG.length;
  const progressPct = Math.min(100, Math.round((completedCount / totalCatalog) * 100));

  const completionByEventId = new Map<string, EcoChallengeCompletion>(
    completions.map((c) => [c.eventId, c])
  );

  const visibleChallenges = ECO_CHALLENGES_CATALOG.map((c) => localizeEcoChallenge(c, lang)).filter(
    (challenge) => {
      const isDone = completionByEventId.has(challenge.eventId);
      if (filter === 'PENDING') return !isDone;
      if (filter === 'COMPLETED') return isDone;
      return true;
    }
  );

  const localizedVirtualBadges = ALL_VIRTUAL_ECO_BADGES.map((b) => localizeVirtualBadge(b, lang));

  return (
    <section className="bg-white dark:bg-slate-900/90 border border-emerald-500/35 rounded-3xl p-4 space-y-4 shadow-lg">
      {/* Section Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 dark:bg-emerald-500/20 border border-emerald-500/40 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Leaf className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="font-serif-display font-bold text-sm text-slate-900 dark:text-white truncate">
              {tr('Défis Écologiques Zéro Déchet', 'Zero-Waste Eco-Challenges', 'تحديات بيئية صفر نفايات')}
            </h3>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
              {localizedRankLabel} · {tr('Badges & preuves photo Firebase', 'Badges & cloud photo proofs', 'شارات وإثباتات صور سحابية')}
            </p>
          </div>
        </div>

        <span className="text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 rounded-xl shrink-0 tabular-nums">
          {completedCount}/{totalCatalog}
        </span>
      </div>

      {/* Sync Status Notice if Signed Out */}
      {!authUser && (
        <div className="rounded-2xl bg-stone-50 dark:bg-slate-950/70 border border-stone-200 dark:border-white/10 p-3 flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <span className="text-xs font-bold text-slate-900 dark:text-white block">
              {tr('Synchronisez vos badges écologiques', 'Sync your eco-badges', 'زامِن شاراتك البيئية')}
            </span>
            <span className="text-[11px] text-slate-600 dark:text-slate-400 block truncate">
              {tr(
                'Connectez Google pour sauvegarder vos défis & preuves photo sur Firebase',
                'Sign in with Google to save your challenges & photo proofs',
                'سجّل الدخول عبر غوغل لحفظ تحدياتك وصور الإثبات'
              )}
            </span>
          </div>
          {onSignInGoogle && (
            <button
              type="button"
              onClick={onSignInGoogle}
              disabled={isAuthLoading}
              className="min-h-[44px] px-3 py-1.5 copper-gradient text-slate-950 font-black rounded-xl text-[11px] flex items-center gap-1.5 shrink-0 active:scale-95 transition disabled:opacity-60"
            >
              {isAuthLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <LogIn className="w-3.5 h-3.5" />
              )}
              <span>{tr('Connexion', 'Sign in', 'دخول')}</span>
            </button>
          )}
        </div>
      )}

      {/* Key Metrics + Progress Bar */}
      <div className="rounded-2xl bg-stone-50 dark:bg-slate-950/65 border border-stone-200 dark:border-white/10 p-3.5 space-y-2.5">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <span className="text-sm font-black text-emerald-700 dark:text-emerald-400 font-mono tabular-nums block">
              {effectiveEcoPoints}
            </span>
            <span className="text-[10px] text-slate-600 dark:text-slate-400 block">
              {tr('Points Éco', 'Eco Points', 'نقاط بيئية')}
            </span>
          </div>
          <div>
            <span className="text-sm font-black text-slate-900 dark:text-white font-mono tabular-nums block">
              {completedCount}/{totalCatalog}
            </span>
            <span className="text-[10px] text-slate-600 dark:text-slate-400 block">
              {tr('Zéro Déchet', 'Zero Waste', 'صفر نفايات')}
            </span>
          </div>
          <div>
            <span className="text-sm font-black text-amber-700 dark:text-amber-400 font-mono tabular-nums block">
              {effectiveUnlockedIds.size}/{ALL_VIRTUAL_ECO_BADGES.length}
            </span>
            <span className="text-[10px] text-slate-600 dark:text-slate-400 block">
              {tr('Badges Éco', 'Eco Badges', 'شارات بيئية')}
            </span>
          </div>
        </div>

        <div className="space-y-1">
          <div className="h-2 rounded-full bg-stone-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-600 dark:text-slate-400">
            <span>{tr('Progression Clean Parks Gabon', 'Clean Parks Gabon Progress', 'تقدم محميات الغابون النظيفة')}</span>
            <span className="font-mono font-bold tabular-nums">{progressPct}%</span>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-stone-100 dark:bg-slate-950/80 border border-stone-200 dark:border-white/10 text-xs">
        {[
          { id: 'ALL' as const, label: tr(`Tous (${totalCatalog})`, `All (${totalCatalog})`, `الكل (${totalCatalog})`) },
          { id: 'PENDING' as const, label: tr(`À relever (${totalCatalog - completedCount})`, `To do (${totalCatalog - completedCount})`, `المتبقي (${totalCatalog - completedCount})`) },
          { id: 'COMPLETED' as const, label: tr(`Validés (${completedCount})`, `Validated (${completedCount})`, `المكتمل (${completedCount})`) },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`min-h-[44px] px-2 rounded-xl font-bold transition text-[11px] ${
              filter === tab.id
                ? 'copper-gradient text-slate-950 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Challenges List */}
      <div className="space-y-2.5">
        {visibleChallenges.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 dark:border-white/10 p-4 text-center text-xs text-slate-600 dark:text-slate-400">
            {filter === 'PENDING'
              ? tr(
                  'Bravo ! Tous les défis écologiques des 5 parcs ont été validés sans laisser de déchets.',
                  'Bravo! All eco-challenges across the 5 parks have been validated leave-no-trace.',
                  'أحسنت! تم توثيق جميع التحديات البيئية في المحميات الخمس بنجاح.'
                )
              : tr(
                  'Aucun défi validé pour le moment. Relevez votre première expédition sans déchets !',
                  'No challenges validated yet. Complete your first zero-waste expedition!',
                  'لا توجد تحديات موثقة بعد. أنجز أول رحلة لك بلا نفايات!'
                )}
          </div>
        ) : (
          visibleChallenges.map((challenge) => {
            const completion = completionByEventId.get(challenge.eventId);
            const isCompleted = Boolean(completion);

            return (
              <div
                key={challenge.challengeId}
                className={`rounded-2xl border p-3.5 space-y-2.5 transition ${
                  isCompleted
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-500/40'
                    : 'bg-stone-50 dark:bg-slate-950/60 border-stone-200 dark:border-white/10'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 flex items-center justify-center text-xl shrink-0">
                      {challenge.badge.icon}
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 block truncate">
                        {challenge.parkName} · +{challenge.ecoPoints} {tr('pts', 'pts', 'نقطة')}
                      </span>
                      <h4 className="font-bold text-xs text-slate-900 dark:text-white leading-snug">
                        {challenge.challengeTitle}
                      </h4>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                        {challenge.challengeRules}
                      </p>
                    </div>
                  </div>

                  {sanitizeImageUrl(completion?.proofPhotoUrl) && (
                    <button
                      type="button"
                      onClick={() => onOpenChallengeModal(challenge)}
                      title={tr('Voir la preuve photo', 'View photo proof', 'عرض صورة الإثبات')}
                      className="w-12 h-12 rounded-xl overflow-hidden border border-emerald-500/40 shrink-0"
                    >
                      <img
                        src={sanitizeImageUrl(completion?.proofPhotoUrl)}
                        alt={tr(`Preuve ${challenge.parkName}`, `Proof ${challenge.parkName}`, `إثبات ${challenge.parkName}`)}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  )}
                </div>

                <div className="pt-2 border-t border-stone-200/80 dark:border-white/5 flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-slate-700 dark:text-slate-300 font-medium truncate">
                    {tr('Badge :', 'Badge:', 'الشارة:')} <strong>{challenge.badge.name}</strong>
                    {completion?.proofPhotoUrl && (
                      <span className="ms-1.5 text-emerald-700 dark:text-emerald-400 font-bold">
                        · {tr('Photo jointe', 'Photo attached', 'صورة مرفقة')}
                      </span>
                    )}
                  </span>

                  <button
                    type="button"
                    onClick={() => onOpenChallengeModal(challenge)}
                    className={`min-h-[44px] px-3 py-1.5 rounded-xl font-bold text-[11px] flex items-center gap-1.5 shrink-0 transition active:scale-95 ${
                      isCompleted
                        ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                        : 'copper-gradient text-slate-950 hover:brightness-110'
                    }`}
                  >
                    {isCompleted ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{tr('Validé · Détails', 'Validated · Details', 'موثق · التفاصيل')}</span>
                      </>
                    ) : (
                      <>
                        <Recycle className="w-3.5 h-3.5" />
                        <span>{tr('Valider Zéro Déchet', 'Validate Zero Waste', 'توثيق صفر نفايات')}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Virtual Eco-Badges Vitrine */}
      <div className="pt-2 border-t border-stone-200 dark:border-white/10 space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5 min-w-0 truncate">
            <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="truncate">
              {tr(
                `Vitrine Badges Zéro Déchet (${effectiveUnlockedIds.size}/${ALL_VIRTUAL_ECO_BADGES.length})`,
                `Zero-Waste Badges Showcase (${effectiveUnlockedIds.size}/${ALL_VIRTUAL_ECO_BADGES.length})`,
                `عرض شارات صفر نفايات (${effectiveUnlockedIds.size}/${ALL_VIRTUAL_ECO_BADGES.length})`
              )}
            </span>
          </span>
          {onOpenBadgesGallery ? (
            <button
              type="button"
              onClick={() => onOpenBadgesGallery()}
              className="min-h-[44px] px-2.5 py-1 text-[11px] font-bold text-amber-700 dark:text-amber-400 hover:underline shrink-0"
            >
              {tr('Galerie complète →', 'Full gallery →', 'المعرض الكامل ←')}
            </button>
          ) : (
            <span className="text-[11px] font-mono text-slate-600 dark:text-slate-400 tabular-nums">
              {effectiveUnlockedIds.size}/{ALL_VIRTUAL_ECO_BADGES.length}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {localizedVirtualBadges.map((badge) => {
            const unlocked = effectiveUnlockedIds.has(badge.id);
            return (
              <button
                key={badge.id}
                type="button"
                onClick={() => onOpenBadgesGallery?.(badge.id)}
                className={`p-2.5 rounded-2xl border text-start flex items-start gap-2 transition active:scale-95 ${
                  unlocked
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-500/40 hover:border-emerald-500'
                    : 'bg-stone-50 dark:bg-slate-950/50 border-stone-200 dark:border-white/5 opacity-70 hover:opacity-95'
                }`}
              >
                <span className={`text-xl shrink-0 ${unlocked ? '' : 'grayscale opacity-60'}`}>
                  {badge.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-[11px] text-slate-900 dark:text-slate-100 truncate">
                      {badge.name}
                    </span>
                    {unlocked ? (
                      <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                    )}
                  </div>
                  <span className="text-[10px] text-slate-600 dark:text-slate-400 block line-clamp-2 leading-snug mt-0.5">
                    {unlocked ? badge.desc : badge.requirementText}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
