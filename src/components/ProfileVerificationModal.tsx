/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  ShieldCheck,
  Smartphone,
  CreditCard,
  CheckCircle2,
  Clock,
  AlertCircle,
  Loader2,
  Camera,
  UserCheck,
  LogIn,
  Eye,
  XCircle,
  Send,
} from 'lucide-react';
import {
  IdentityDocumentType,
  IdentityVerification,
  UserProfile,
} from '../types';
import { MediaCaptureBox } from './MediaCaptureBox';
import { sanitizeImageUrl } from '../utils/urlSecurity';
import { useLanguage } from '../contexts/LanguageContext';

export interface SubmitIdentityDraftInput {
  documentType: IdentityDocumentType;
  documentNumber: string;
  fullNameOnId: string;
  birthDate: string;
  nationality: string;
  phoneNumber: string;
  frontBlob: Blob | null;
  backBlob: Blob | null;
  selfieBlob: Blob | null;
  onUploadProgress?: (stageLabel: string, pct: number) => void;
}

interface ProfileVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  authUser: { uid: string; email: string | null; displayName: string | null; photoURL: string | null } | null;
  myDossier: IdentityVerification | null;
  allDossiers?: IdentityVerification[];
  onSignInGoogle: () => void;
  onRequestPhoneOtp: (phone: string) => Promise<{
    deliveryMode: 'SMS_GATEWAY' | 'PREVIEW_SMS';
    normalizedPhone: string;
    maskedPhone: string;
    expiresInSeconds: number;
    previewOtpCode?: string;
  }>;
  onConfirmPhoneOtp: (phone: string, code: string) => Promise<{
    verifiedPhone: string;
    e164Phone: string;
    verifiedAtLabel: string;
  }>;
  onSubmitIdentityDossier: (input: SubmitIdentityDraftInput) => Promise<void>;
  onAdminReviewDossier?: (
    targetUid: string,
    decision: 'VERIFIED' | 'REJECTED',
    rejectionReason?: string
  ) => Promise<void>;
}

const DOCUMENT_TYPE_OPTIONS: Array<{
  value: IdentityDocumentType;
  labelFr: string;
  labelEn: string;
  labelAr: string;
  requiresBack: boolean;
}> = [
  { value: 'CNI_GABON', labelFr: 'Carte Nationale d’Identité (CNI / NIP)', labelEn: 'National ID Card (CNI)', labelAr: 'بطاقة الهوية الوطنية (CNI)', requiresBack: true },
  { value: 'PASSEPORT', labelFr: 'Passeport biométrique', labelEn: 'Biometric Passport', labelAr: 'جواز سفر بيومتري', requiresBack: false },
  { value: 'PERMIS_CONDUIRE', labelFr: 'Permis de conduire', labelEn: 'Driver’s License', labelAr: 'رخصة القيادة', requiresBack: true },
  { value: 'CARTE_SEJOUR', labelFr: 'Carte de séjour / Résident', labelEn: 'Residence Card', labelAr: 'بطاقة إقامة', requiresBack: true },
  { value: 'BADGE_ANPN', labelFr: 'Carte professionnelle / Guide ANPN', labelEn: 'Professional / ANPN Guide Card', labelAr: 'بطاقة مهنية / مرشد ANPN', requiresBack: true },
];

export const ProfileVerificationModal: React.FC<ProfileVerificationModalProps> = ({
  isOpen,
  onClose,
  user,
  authUser,
  myDossier,
  allDossiers = [],
  onSignInGoogle,
  onRequestPhoneOtp,
  onConfirmPhoneOtp,
  onSubmitIdentityDossier,
  onAdminReviewDossier,
}) => {
  const { tr } = useLanguage();
  const isAdmin = authUser?.email === 'stephaneakagah@gmail.com';

  const [activeTab, setActiveTab] = useState<'my_kyc' | 'admin_queue'>('my_kyc');

  // Phone OTP state
  const [phoneInput, setPhoneInput] = useState(user.phone || '+241 ');
  const [otpRequestedPhone, setOtpRequestedPhone] = useState<string | null>(null);
  const [previewSmsCode, setPreviewSmsCode] = useState<string | null>(null);
  const [otpCodeInput, setOtpCodeInput] = useState('');
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isConfirmingOtp, setIsConfirmingOtp] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [phoneSuccessMsg, setPhoneSuccessMsg] = useState<string | null>(null);
  const [showChangePhoneForm, setShowChangePhoneForm] = useState(false);

  // Identity Document form state
  const [documentType, setDocumentType] = useState<IdentityDocumentType>(
    myDossier?.documentType || 'CNI_GABON'
  );
  const [documentNumber, setDocumentNumber] = useState(myDossier?.documentNumber || '');
  const [fullNameOnId, setFullNameOnId] = useState(myDossier?.fullNameOnId || user.name || '');
  const [birthDate, setBirthDate] = useState(myDossier?.birthDate || '');
  const [nationality, setNationality] = useState(myDossier?.nationality || 'Gabonaise');
  const [frontBlob, setFrontBlob] = useState<Blob | null>(null);
  const [backBlob, setBackBlob] = useState<Blob | null>(null);
  const [selfieBlob, setSelfieBlob] = useState<Blob | null>(null);
  const [uploadStage, setUploadStage] = useState<{ label: string; pct: number } | null>(null);
  const [isSubmittingKyc, setIsSubmittingKyc] = useState(false);
  const [kycError, setKycError] = useState<string | null>(null);
  const [kycSuccess, setKycSuccess] = useState<string | null>(null);

  // Admin review state
  const [adminFilter, setAdminFilter] = useState<'ALL' | 'PENDING_REVIEW' | 'VERIFIED' | 'REJECTED'>('PENDING_REVIEW');
  const [rejectReasonByUid, setRejectReasonByUid] = useState<Record<string, string>>({});
  const [reviewingUid, setReviewingUid] = useState<string | null>(null);
  const [zoomedDocPhoto, setZoomedDocPhoto] = useState<{ title: string; url: string } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setPhoneInput(myDossier?.phoneNumber || user.phone || '+241 ');
    if (myDossier) {
      setDocumentType(myDossier.documentType);
      setDocumentNumber(myDossier.documentNumber);
      setFullNameOnId(myDossier.fullNameOnId);
      setBirthDate(myDossier.birthDate);
      setNationality(myDossier.nationality);
    } else {
      setFullNameOnId((prev) => prev || user.name || '');
    }
    setPhoneError(null);
    setKycError(null);
    setKycSuccess(null);
  }, [isOpen, myDossier, user.name, user.phone]);

  if (!isOpen) return null;

  const currentStatus =
    user.verificationStatus ||
    (myDossier?.status === 'VERIFIED'
      ? 'VERIFIED'
      : myDossier?.status === 'PENDING_REVIEW'
      ? 'PENDING_REVIEW'
      : myDossier?.status === 'REJECTED'
      ? 'REJECTED'
      : user.phoneVerified
      ? 'PHONE_VERIFIED'
      : 'UNVERIFIED');

  const isPhoneConfirmed = Boolean(user.phoneVerified || myDossier?.phoneVerified);
  const selectedDocConfig =
    DOCUMENT_TYPE_OPTIONS.find((opt) => opt.value === documentType) || DOCUMENT_TYPE_OPTIONS[0];

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneError(null);
    setPhoneSuccessMsg(null);
    setIsSendingOtp(true);
    try {
      const res = await onRequestPhoneOtp(phoneInput);
      setOtpRequestedPhone(res.normalizedPhone);
      setPreviewSmsCode(res.previewOtpCode || null);
      setOtpCodeInput('');
      setPhoneSuccessMsg(
        res.previewOtpCode
          ? tr(
              `Code SMS généré pour ${res.maskedPhone}.`,
              `Code sent for ${res.maskedPhone}.`,
              `تم إنشاء رمز SMS للرقم ${res.maskedPhone}.`
            )
          : tr(
              `SMS envoyé au ${res.maskedPhone}.`,
              `SMS sent to ${res.maskedPhone}.`,
              `تم إرسال رسالة SMS إلى ${res.maskedPhone}.`
            )
      );
    } catch (err) {
      setPhoneError(
        err instanceof Error
          ? err.message
          : tr(
              'Erreur lors de l’envoi du code SMS.',
              'Failed to send SMS verification code.',
              'تعذر إرسال رمز التحقق عبر SMS.'
            )
      );
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleConfirmOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneError(null);
    setIsConfirmingOtp(true);
    try {
      const targetPhone = otpRequestedPhone || phoneInput;
      const res = await onConfirmPhoneOtp(targetPhone, otpCodeInput);
      setPhoneInput(res.verifiedPhone);
      setOtpRequestedPhone(null);
      setPreviewSmsCode(null);
      setOtpCodeInput('');
      setShowChangePhoneForm(false);
      setPhoneSuccessMsg(
        tr(
          `Numéro confirmé (${res.verifiedPhone})`,
          `Phone confirmed (${res.verifiedPhone})`,
          `تم تأكيد الرقم (${res.verifiedPhone})`
        )
      );
    } catch (err) {
      setPhoneError(
        err instanceof Error
          ? err.message
          : tr('Code SMS invalide.', 'Invalid SMS code.', 'رمز SMS غير صالح.')
      );
    } finally {
      setIsConfirmingOtp(false);
    }
  };

  const handleSubmitKyc = async (e: React.FormEvent) => {
    e.preventDefault();
    setKycError(null);
    setKycSuccess(null);

    if (!isPhoneConfirmed) {
      setKycError(
        tr(
          'Veuillez d’abord confirmer votre numéro de téléphone par code SMS à l’étape 1.',
          'Please confirm your phone number via SMS before submitting your ID.',
          'يرجى تأكيد رقم هاتفك عبر SMS في الخطوة 1 أولاً.'
        )
      );
      return;
    }

    const hasExistingFront = Boolean(myDossier?.frontPhotoUrl);
    const hasExistingSelfie = Boolean(myDossier?.selfiePhotoUrl);

    if (!frontBlob && !hasExistingFront) {
      setKycError(
        tr(
          'Veuillez prendre ou importer une photo lisible du recto de votre pièce d’identité.',
          'Please capture or attach a photo of the front of your ID document.',
          'يرجى التقاط أو رفع صورة واضحة للوجه الأمامي لوثيقة الهوية.'
        )
      );
      return;
    }

    if (!selfieBlob && !hasExistingSelfie) {
      setKycError(
        tr(
          'Veuillez prendre un selfie de confirmation (visage visible avec ou près de votre pièce).',
          'Please take a confirmation selfie to verify your identity.',
          'يرجى التقاط صورة سيلفي للتأكيد مع وضوح الوجه.'
        )
      );
      return;
    }

    setIsSubmittingKyc(true);
    try {
      await onSubmitIdentityDossier({
        documentType,
        documentNumber: documentNumber.trim(),
        fullNameOnId: fullNameOnId.trim(),
        birthDate: birthDate.trim(),
        nationality: nationality.trim(),
        phoneNumber: phoneInput.trim(),
        frontBlob,
        backBlob,
        selfieBlob,
        onUploadProgress: (label, pct) => setUploadStage({ label, pct }),
      });
      setFrontBlob(null);
      setBackBlob(null);
      setSelfieBlob(null);
      setUploadStage(null);
      setKycSuccess(
        tr(
          'Dossier d’identité transmis pour vérification.',
          'Identity dossier submitted for verification.',
          'تم إرسال ملف الهوية للمراجعة والتوثيق.'
        )
      );
    } catch (err) {
      setKycError(
        err instanceof Error
          ? err.message
          : tr(
              'Impossible d’enregistrer votre dossier.',
              'Unable to save your verification dossier.',
              'تعذر حفظ ملف التحقق الخاص بك.'
            )
      );
    } finally {
      setIsSubmittingKyc(false);
      setUploadStage(null);
    }
  };

  const handleAdminAction = async (
    targetUid: string,
    decision: 'VERIFIED' | 'REJECTED'
  ) => {
    if (!onAdminReviewDossier) return;
    setReviewingUid(targetUid);
    try {
      await onAdminReviewDossier(targetUid, decision, rejectReasonByUid[targetUid]);
    } finally {
      setReviewingUid(null);
    }
  };

  const pendingCount = allDossiers.filter((d) => d.status === 'PENDING_REVIEW').length;
  const filteredAdminDossiers = allDossiers.filter((d) =>
    adminFilter === 'ALL' ? true : d.status === adminFilter
  );

  const statusHeading = (() => {
    if (currentStatus === 'VERIFIED') {
      return {
        color: 'text-emerald-400',
        bg: 'bg-emerald-500/10 border-emerald-500/30',
        title: tr('Identité vérifiée', 'Verified identity', 'الهوية موثقة'),
        desc: tr(
          'Votre numéro de téléphone et votre pièce d’identité sont confirmés.',
          'Your phone number and official ID have been confirmed.',
          'تم تأكيد رقم هاتفك ووثيقة هويتك الرسمية.'
        ),
      };
    }
    if (currentStatus === 'PENDING_REVIEW') {
      return {
        color: 'text-amber-400',
        bg: 'bg-amber-500/10 border-amber-500/30',
        title: tr('Dossier en cours d’examen', 'Verification in review', 'الملف قيد المراجعة'),
        desc: tr(
          'Vos documents ont été transmis et sont en attente de validation par la modération MANGOREMA.',
          'Your ID documents were received and are being reviewed by our team.',
          'تم استلام مستنداتك وهي قيد المراجعة من قبل فريق MANGOREMA.'
        ),
      };
    }
    if (currentStatus === 'REJECTED') {
      return {
        color: 'text-rose-400',
        bg: 'bg-rose-500/10 border-rose-500/30',
        title: tr('Dossier à corriger (refusé)', 'Action required — Dossier rejected', 'مطلوب تعديل — الملف مرفوض'),
        desc:
          myDossier?.rejectionReason ||
          tr(
            'Merci de vérifier la netteté des photos et de soumettre à nouveau.',
            'Please check document clarity and resubmit.',
            'يرجى التأكد من وضوح الصور وإعادة الإرسال.'
          ),
      };
    }
    if (currentStatus === 'PHONE_VERIFIED') {
      return {
        color: 'text-sky-400',
        bg: 'bg-sky-500/10 border-sky-500/30',
        title: tr(
          'Téléphone confirmé · Pièce d’identité requise',
          'Phone verified — ID required',
          'تم تأكيد الهاتف · وثيقة الهوية مطلوبة'
        ),
        desc: tr(
          'Complétez l’étape 2 avec votre pièce d’identité et un selfie pour valider votre profil.',
          'Complete step 2 with your ID card/passport and selfie to earn the verified status.',
          'أكمل الخطوة 2 بإرفاق بطاقة الهوية أو الجواز وصورة سيلفي لتوثيق حسابك.'
        ),
      };
    }
    return {
      color: 'text-slate-300',
      bg: 'bg-slate-900/70 border-white/10',
      title: tr('Profil non encore vérifié', 'Profile not verified yet', 'الملف غير موثق بعد'),
      desc: tr(
        'Confirmez votre numéro de téléphone et votre pièce d’identité pour sécuriser vos sorties et échanges.',
        'Verify your phone number and ID document to strengthen trust on trails & bookings.',
        'وثّق رقم هاتفك وبطاقة هويتك لتعزيز الثقة والأمان في الرحلات والحجوزات.'
      ),
    };
  })();

  return (
    <div className="fixed inset-0 z-[1300] flex items-end sm:items-center justify-center bg-slate-950/80 backdrop-blur-md p-0 sm:p-4">
      <div className="w-full sm:max-w-2xl bg-slate-950 border border-white/10 rounded-t-[26px] sm:rounded-[26px] shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden text-white">
        {/* Sticky Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-white/10 bg-slate-950/95 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black tracking-tight truncate">
                {tr('Validation du profil & Identité', 'Identity & Phone Verification', 'توثيق الملف والهوية')}
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                {tr(
                  'Téléphone SMS · Carte d’identité / Passeport · Selfie',
                  'Phone SMS OTP · ID Card / Passport · Selfie',
                  'رمز SMS للهاتف · الهوية / جواز السفر · سيلفي'
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={tr('Fermer', 'Close', 'إغلاق')}
            className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-slate-300 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Optional Admin Tabs */}
        {isAdmin && (
          <div className="flex items-center gap-2 px-4 sm:px-6 py-2.5 border-b border-white/10 bg-slate-900/60 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('my_kyc')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                activeTab === 'my_kyc'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {tr('Ma vérification', 'My Verification', 'توثيقي')}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('admin_queue')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 ${
                activeTab === 'admin_queue'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <span>{tr('File modération KYC', 'Admin KYC Queue', 'طابور مراجعة الهوية')}</span>
              {pendingCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-slate-950/20 text-[10px] font-black">
                  {pendingCount}
                </span>
              )}
            </button>
          </div>
        )}

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5 pb-8">
          {!authUser ? (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-center space-y-3">
              <UserCheck className="w-9 h-9 text-emerald-400 mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-black text-white">
                  {tr('Connexion Google requise', 'Google sign-in required', 'يلزم تسجيل الدخول عبر Google')}
                </p>
                <p className="text-xs text-slate-300 max-w-md mx-auto">
                  {tr(
                    'Connectez-vous avec Google pour lier votre numéro confirmé et vos justificatifs d’identité de manière sécurisée et chiffrée.',
                    'Sign in with your Google account so your phone confirmation and ID verification remain safely bound to your account.',
                    'سجّل الدخول بحساب Google لربط رقم هاتفك المؤكد ومستندات هويتك بأمان تام.'
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={onSignInGoogle}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider min-h-[44px]"
              >
                <LogIn className="w-4 h-4" />
                <span>{tr('Se connecter avec Google', 'Sign in with Google', 'تسجيل الدخول عبر Google')}</span>
              </button>
            </div>
          ) : activeTab === 'admin_queue' && isAdmin ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {(['PENDING_REVIEW', 'VERIFIED', 'REJECTED', 'ALL'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setAdminFilter(st)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors ${
                      adminFilter === st
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    {st === 'PENDING_REVIEW'
                      ? `${tr('En attente', 'Pending', 'قيد الانتظار')} (${allDossiers.filter((d) => d.status === 'PENDING_REVIEW').length})`
                      : st === 'VERIFIED'
                      ? `${tr('Validés', 'Verified', 'موثّق')} (${allDossiers.filter((d) => d.status === 'VERIFIED').length})`
                      : st === 'REJECTED'
                      ? `${tr('Refusés', 'Rejected', 'مرفوض')} (${allDossiers.filter((d) => d.status === 'REJECTED').length})`
                      : `${tr('Tous', 'All', 'الكل')} (${allDossiers.length})`}
                  </button>
                ))}
              </div>

              {filteredAdminDossiers.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-6 text-center text-xs text-slate-400">
                  {tr('Aucun dossier dans cette catégorie pour le moment.', 'No dossiers in this category yet.', 'لا توجد ملفات في هذه الفئة حاليًا.')}
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredAdminDossiers.map((dossier) => {
                    const frontUrl = sanitizeImageUrl(dossier.frontPhotoUrl);
                    const backUrl = sanitizeImageUrl(dossier.backPhotoUrl);
                    const selfieUrl = sanitizeImageUrl(dossier.selfiePhotoUrl);
                    const docOpt = DOCUMENT_TYPE_OPTIONS.find((o) => o.value === dossier.documentType);
                    const docLabel = docOpt
                      ? tr(docOpt.labelFr, docOpt.labelEn, docOpt.labelAr)
                      : dossier.documentType;
                    const busy = reviewingUid === dossier.userId;

                    return (
                      <div
                        key={dossier.userId}
                        className="rounded-2xl border border-white/10 bg-slate-900/70 p-4 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-black text-white truncate">
                              {dossier.fullNameOnId || dossier.applicantName}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {dossier.applicantEmail || dossier.userId} · {dossier.submittedAtLabel}
                            </p>
                          </div>
                          <span
                            className={`text-[11px] font-black shrink-0 ${
                              dossier.status === 'VERIFIED'
                                ? 'text-emerald-400'
                                : dossier.status === 'REJECTED'
                                ? 'text-rose-400'
                                : 'text-amber-400'
                            }`}
                          >
                            {dossier.status === 'VERIFIED'
                              ? tr('Validé', 'Verified', 'مقبول')
                              : dossier.status === 'REJECTED'
                              ? tr('Refusé', 'Rejected', 'مرفوض')
                              : tr('En attente', 'Pending', 'قيد الانتظار')}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-300 bg-slate-950/60 rounded-xl p-3 border border-white/5">
                          <div>
                            <span className="text-slate-500">{tr('Pièce :', 'Document:', 'الوثيقة:')} </span>
                            <span className="font-semibold text-white">{docLabel}</span>
                          </div>
                          <div>
                            <span className="text-slate-500">{tr('N° :', 'No.:', 'الرقم:')} </span>
                            <span className="font-mono font-bold text-white">{dossier.documentNumber}</span>
                          </div>
                          <div>
                            <span className="text-slate-500">{tr('Né(e) le :', 'Born:', 'الميلاد:')} </span>
                            <span>{dossier.birthDate} · {dossier.nationality}</span>
                          </div>
                          <div>
                            <span className="text-slate-500">{tr('Tél :', 'Phone:', 'الهاتف:')} </span>
                            <span className="font-semibold">{dossier.phoneNumber}</span>{' '}
                            {dossier.phoneVerified && (
                              <span className="text-emerald-400 font-bold">· SMS OK</span>
                            )}
                          </div>
                        </div>

                        {/* Photo Thumbnails */}
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { title: tr('Recto pièce', 'ID Front', 'الوجه الأمامي'), url: frontUrl },
                            { title: tr('Verso pièce', 'ID Back', 'الوجه الخلفي'), url: backUrl },
                            { title: tr('Selfie confirmation', 'Confirmation Selfie', 'سيلفي التأكيد'), url: selfieUrl },
                          ].map((img) => (
                            <div key={img.title} className="space-y-1">
                              <p className="text-[10px] font-bold text-slate-400 truncate">{img.title}</p>
                              {img.url ? (
                                <button
                                  type="button"
                                  onClick={() => setZoomedDocPhoto({ title: img.title, url: img.url! })}
                                  className="relative w-full aspect-[4/3] rounded-xl overflow-hidden border border-white/10 bg-slate-950 group"
                                >
                                  <img
                                    src={img.url}
                                    alt={img.title}
                                    className="w-full h-full object-cover"
                                  />
                                  <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                    <Eye className="w-4 h-4 text-white" />
                                  </span>
                                </button>
                              ) : (
                                <div className="w-full aspect-[4/3] rounded-xl border border-dashed border-white/10 bg-slate-950/50 flex items-center justify-center text-[10px] text-slate-500">
                                  {tr('Non fourni', 'Not provided', 'غير مرفق')}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>

                        {dossier.rejectionReason && dossier.status === 'REJECTED' && (
                          <p className="text-[11px] text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3 py-2">
                            {tr('Motif :', 'Reason:', 'السبب:')} {dossier.rejectionReason}
                          </p>
                        )}

                        <div className="space-y-2 pt-1">
                          <input
                            type="text"
                            value={rejectReasonByUid[dossier.userId] ?? ''}
                            onChange={(e) =>
                              setRejectReasonByUid((prev) => ({
                                ...prev,
                                [dossier.userId]: e.target.value,
                              }))
                            }
                            placeholder={tr(
                              'Motif si refus (ex: document flou, numéro coupé...)',
                              'Rejection reason (e.g. blurry document, cropped ID number...)',
                              'سبب الرفض إن وجد (مثال: صورة غير واضحة...)'
                            )}
                            className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleAdminAction(dossier.userId, 'VERIFIED')}
                              className="flex-1 min-h-[42px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                            >
                              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                              <span>{tr('Valider l’identité', 'Approve ID', 'اعتماد الهوية')}</span>
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleAdminAction(dossier.userId, 'REJECTED')}
                              className="flex-1 min-h-[42px] rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 font-black text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                            >
                              <XCircle className="w-4 h-4" />
                              <span>{tr('Refuser', 'Reject', 'رفض')}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Current Verification Status Summary */}
              <div className={`rounded-2xl border p-4 flex items-start gap-3 ${statusHeading.bg}`}>
                {currentStatus === 'VERIFIED' ? (
                  <CheckCircle2 className={`w-5 h-5 shrink-0 mt-0.5 ${statusHeading.color}`} />
                ) : currentStatus === 'PENDING_REVIEW' ? (
                  <Clock className={`w-5 h-5 shrink-0 mt-0.5 ${statusHeading.color}`} />
                ) : currentStatus === 'REJECTED' ? (
                  <AlertCircle className={`w-5 h-5 shrink-0 mt-0.5 ${statusHeading.color}`} />
                ) : (
                  <ShieldCheck className={`w-5 h-5 shrink-0 mt-0.5 ${statusHeading.color}`} />
                )}
                <div className="min-w-0 space-y-0.5">
                  <p className={`text-sm font-black ${statusHeading.color}`}>{statusHeading.title}</p>
                  <p className="text-xs text-slate-300 leading-relaxed">{statusHeading.desc}</p>
                  {myDossier?.reviewedAtLabel && currentStatus === 'VERIFIED' && (
                    <p className="text-[11px] text-emerald-300/80 pt-0.5">
                      {tr('Validé le', 'Verified on', 'تم الاعتماد في')} {myDossier.reviewedAtLabel}
                    </p>
                  )}
                </div>
              </div>

              {/* STEP 1: PHONE NUMBER SMS OTP VERIFICATION */}
              <section className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
                      <Smartphone className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-white">
                        {tr('1. Confirmation du numéro de téléphone', '1. Phone number confirmation', '1. تأكيد رقم الهاتف')}
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        {tr('Vérification par code SMS à 6 chiffres', '6-digit SMS security check', 'التحقق عبر رمز SMS من 6 أرقام')}
                      </p>
                    </div>
                  </div>
                  {isPhoneConfirmed && !showChangePhoneForm && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-black text-emerald-400 shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{tr('Confirmé', 'Confirmed', 'مؤكد')}</span>
                    </span>
                  )}
                </div>

                {isPhoneConfirmed && !showChangePhoneForm ? (
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3.5 py-2.5">
                    <div className="min-w-0">
                      <p className="text-xs font-black text-emerald-300 truncate">
                        {user.phone || myDossier?.phoneNumber}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {myDossier?.phoneVerifiedAtLabel
                          ? `${tr('Confirmé', 'Confirmed', 'مؤكد')} · ${myDossier.phoneVerifiedAtLabel}`
                          : tr('Numéro vérifié par SMS', 'Verified via SMS OTP', 'تم التحقق عبر SMS')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowChangePhoneForm(true);
                        setPhoneSuccessMsg(null);
                      }}
                      className="text-xs font-bold text-slate-300 hover:text-white underline shrink-0"
                    >
                      {tr('Modifier', 'Change', 'تعديل')}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <form onSubmit={handleRequestOtp} className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="tel"
                        value={phoneInput}
                        onChange={(e) => setPhoneInput(e.target.value)}
                        placeholder="+241 74 12 34 56"
                        required
                        className="flex-1 min-h-[44px] bg-slate-950 border border-white/15 rounded-xl px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                      />
                      <button
                        type="submit"
                        disabled={isSendingOtp}
                        className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 shrink-0"
                      >
                        {isSendingOtp ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Send className="w-4 h-4" />
                        )}
                        <span>
                          {otpRequestedPhone
                            ? tr('Renvoyer SMS', 'Resend SMS', 'إعادة إرسال SMS')
                            : tr('Recevoir code SMS', 'Send SMS code', 'إرسال رمز SMS')}
                        </span>
                      </button>
                    </form>

                    {previewSmsCode && (
                      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-amber-300">
                            {tr('SMS reçu (aperçu test)', 'SMS Preview', 'معاينة رسالة SMS')}
                          </p>
                          <p className="text-xs text-slate-200">
                            {tr('Code MANGOREMA :', 'MANGOREMA Code:', 'رمز MANGOREMA:')}{' '}
                            <span className="font-mono font-black text-amber-300 tracking-widest">
                              {previewSmsCode}
                            </span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setOtpCodeInput(previewSmsCode)}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-[11px] font-black shrink-0"
                        >
                          {tr('Remplir', 'Fill', 'ملء')}
                        </button>
                      </div>
                    )}

                    {otpRequestedPhone && (
                      <form onSubmit={handleConfirmOtp} className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={otpCodeInput}
                          onChange={(e) => setOtpCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          placeholder={tr('Code à 6 chiffres', '6-digit code', 'رمز من 6 أرقام')}
                          required
                          className="flex-1 min-h-[44px] bg-slate-950 border border-white/15 rounded-xl px-3.5 py-2 text-sm font-mono tracking-widest text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                        />
                        <button
                          type="submit"
                          disabled={isConfirmingOtp || otpCodeInput.length !== 6}
                          className="min-h-[44px] px-4 py-2 rounded-xl bg-white text-slate-950 hover:bg-slate-200 font-black text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 shrink-0"
                        >
                          {isConfirmingOtp ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          )}
                          <span>{tr('Valider le code', 'Verify code', 'تأكيد الرمز')}</span>
                        </button>
                      </form>
                    )}

                    {showChangePhoneForm && (
                      <button
                        type="button"
                        onClick={() => setShowChangePhoneForm(false)}
                        className="text-[11px] text-slate-400 hover:text-white"
                      >
                        {tr('Annuler la modification', 'Cancel phone change', 'إلغاء التعديل')}
                      </button>
                    )}
                  </div>
                )}

                {phoneSuccessMsg && (
                  <p className="text-xs text-emerald-400 font-semibold">{phoneSuccessMsg}</p>
                )}
                {phoneError && (
                  <p className="text-xs text-rose-400 font-semibold">{phoneError}</p>
                )}
              </section>

              {/* STEP 2: IDENTITY DOCUMENT & SELFIE */}
              <section className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 space-y-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
                    <CreditCard className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white">
                      {tr('2. Pièce d’identité & Selfie', '2. Identity document & selfie', '2. وثيقة الهوية والسيلفي')}
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      {tr(
                        'Dossier confidentiel visible uniquement par vous et la modération',
                        'Private dossier visible only to you & verification moderation',
                        'ملف سري لا يطلع عليه إلا أنت وفريق المراجعة'
                      )}
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSubmitKyc} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        {tr('Type de pièce d’identité', 'Document type', 'نوع الوثيقة')}
                      </label>
                      <select
                        value={documentType}
                        onChange={(e) => setDocumentType(e.target.value as IdentityDocumentType)}
                        className="w-full min-h-[44px] bg-slate-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                      >
                        {DOCUMENT_TYPE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {tr(opt.labelFr, opt.labelEn, opt.labelAr)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        {tr('Nom complet (sur la pièce)', 'Full legal name (on ID)', 'الاسم الكامل (كما في الوثيقة)')}
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={120}
                        value={fullNameOnId}
                        onChange={(e) => setFullNameOnId(e.target.value)}
                        placeholder="Ex: Moussavou Jean-Paul"
                        className="w-full min-h-[44px] bg-slate-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        {tr('Numéro de la pièce', 'Document number', 'رقم الوثيقة')}
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={64}
                        value={documentNumber}
                        onChange={(e) => setDocumentNumber(e.target.value)}
                        placeholder="Ex: GA-CNI-948201"
                        className="w-full min-h-[44px] bg-slate-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        {tr('Date de naissance', 'Date of birth', 'تاريخ الميلاد')}
                      </label>
                      <input
                        type="date"
                        required
                        value={birthDate}
                        onChange={(e) => setBirthDate(e.target.value)}
                        className="w-full min-h-[44px] bg-slate-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        {tr('Nationalité', 'Nationality', 'الجنسية')}
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={nationality}
                        onChange={(e) => setNationality(e.target.value)}
                        placeholder={tr('Ex: Gabonaise', 'E.g. Gabonese', 'مثال: غابونية')}
                        className="w-full min-h-[44px] bg-slate-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  {/* Document Photos */}
                  <div className="space-y-3">
                    <MediaCaptureBox
                      compact
                      label={tr('Recto de la pièce d’identité (obligatoire)', 'Front of ID document (required)', 'الوجه الأمامي للوثيقة (إلزامي)')}
                      helperText={
                        myDossier?.frontPhotoUrl
                          ? tr(
                              'Un recto est déjà enregistré. Prenez une nouvelle photo uniquement pour le remplacer.',
                              'Front photo already on file. Capture a new one only to replace it.',
                              'تم حفظ صورة الوجه الأمامي مسبقًا. التقط صورة جديدة فقط للاستبدال.'
                            )
                          : tr(
                              'Cadrez bien les 4 coins sans reflet.',
                              'Frame all 4 corners clearly without glare.',
                              'صوّر الزوايا الأربع بوضوح دون انعكاس ضوئي.'
                            )
                      }
                      selectedBlob={frontBlob}
                      onBlobChange={setFrontBlob}
                      uploadProgress={uploadStage?.label === 'front' ? uploadStage.pct : null}
                      disabled={isSubmittingKyc}
                    />

                    {selectedDocConfig.requiresBack && (
                      <MediaCaptureBox
                        compact
                        label={tr('Verso de la pièce d’identité', 'Back of ID document', 'الوجه الخلفي للوثيقة')}
                        helperText={
                          myDossier?.backPhotoUrl
                            ? tr('Un verso est déjà enregistré.', 'Back photo already on file.', 'تم حفظ الوجه الخلفي مسبقًا.')
                            : tr(
                                'Recommandé pour CNI, permis de conduire et carte de séjour.',
                                'Recommended for national ID, driver’s license, and residence card.',
                                'موصى به لبطاقة الهوية ورخصة القيادة وبطاقة الإقامة.'
                              )
                        }
                        selectedBlob={backBlob}
                        onBlobChange={setBackBlob}
                        uploadProgress={uploadStage?.label === 'back' ? uploadStage.pct : null}
                        disabled={isSubmittingKyc}
                      />
                    )}

                    <MediaCaptureBox
                      compact
                      label={tr('Selfie de confirmation (obligatoire)', 'Confirmation selfie (required)', 'صورة سيلفي للتأكيد (إلزامية)')}
                      helperText={
                        myDossier?.selfiePhotoUrl
                          ? tr('Un selfie est déjà enregistré.', 'Selfie already on file.', 'تم حفظ صورة السيلفي مسبقًا.')
                          : tr(
                              'Prenez un selfie visage découvert (avec votre pièce à côté si possible).',
                              'Take a clear face selfie (holding your ID nearby if possible).',
                              'التقط سيلفي بوجه واضح (مع إظهار الوثيقة بجانبك إن أمكن).'
                            )
                      }
                      selectedBlob={selfieBlob}
                      onBlobChange={setSelfieBlob}
                      uploadProgress={uploadStage?.label === 'selfie' ? uploadStage.pct : null}
                      disabled={isSubmittingKyc}
                    />
                  </div>

                  {kycError && (
                    <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300 font-semibold">
                      {kycError}
                    </div>
                  )}

                  {kycSuccess && (
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300 font-semibold">
                      {kycSuccess}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmittingKyc || currentStatus === 'VERIFIED'}
                    className="w-full min-h-[48px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isSubmittingKyc ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>
                          {uploadStage
                            ? `${tr('Téléversement', 'Uploading', 'جاري الرفع')} (${uploadStage.pct}%)...`
                            : tr('Enregistrement du dossier...', 'Saving dossier...', 'جاري حفظ الملف...')}
                        </span>
                      </>
                    ) : currentStatus === 'VERIFIED' ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{tr('Identité déjà validée', 'Identity already verified', 'الهوية موثقة بالفعل')}</span>
                      </>
                    ) : myDossier ? (
                      <>
                        <Camera className="w-4 h-4" />
                        <span>{tr('Mettre à jour mon dossier', 'Update & resubmit dossier', 'تحديث وإعادة إرسال الملف')}</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        <span>{tr('Soumettre pour vérification', 'Submit for verification', 'إرسال للتوثيق')}</span>
                      </>
                    )}
                  </button>
                </form>
              </section>
            </>
          )}
        </div>
      </div>

      {/* Photo Lightbox for Admin Review */}
      {zoomedDocPhoto && (
        <div
          className="fixed inset-0 z-[1400] bg-black/90 flex flex-col items-center justify-center p-4"
          onClick={() => setZoomedDocPhoto(null)}
        >
          <div className="flex items-center justify-between w-full max-w-2xl mb-3 text-white">
            <p className="text-sm font-black">{zoomedDocPhoto.title}</p>
            <button
              type="button"
              onClick={() => setZoomedDocPhoto(null)}
              className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <img
            src={zoomedDocPhoto.url}
            alt={zoomedDocPhoto.title}
            className="max-w-full max-h-[80vh] rounded-2xl object-contain border border-white/15"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};
