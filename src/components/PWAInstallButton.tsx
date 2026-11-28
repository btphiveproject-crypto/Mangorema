import React, { useState } from 'react';
import { Download, Share, X, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useLanguage } from '../contexts/LanguageContext';

interface PWAInstallButtonProps {
  compact?: boolean;
  label?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  label,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const { tr } = useLanguage();
  const resolvedLabel = label || tr('Installer', 'Install', 'تثبيت');

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        title={tr(
          'Installer l’application MANGOREMA hors-ligne',
          'Install MANGOREMA app for offline use',
          'تثبيت تطبيق MANGOREMA للعمل دون إنترنت'
        )}
        className={`h-9 ${
          compact ? 'px-2.5' : 'px-3'
        } rounded-xl copper-gradient text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-sm hover:brightness-110 transition active:scale-95 whitespace-nowrap shrink-0`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{resolvedLabel}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          title={tr(
            'Installer MANGOREMA sur iPhone / iPad',
            'Install MANGOREMA on iPhone / iPad',
            'تثبيت MANGOREMA على iPhone / iPad'
          )}
          className="h-9 px-2.5 rounded-xl bg-stone-100 dark:bg-white/5 hover:bg-stone-200 dark:hover:bg-white/10 border border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
        >
          <Smartphone className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <span className="hidden sm:inline">{tr('App iOS', 'iOS App', 'تطبيق iOS')}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#121614] border border-stone-200 dark:border-white/10 p-5 shadow-2xl space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif-display font-bold text-base text-slate-900 dark:text-white">
                  {tr('Installer MANGOREMA sur iOS', 'Install MANGOREMA on iOS', 'تثبيت MANGOREMA على iOS')}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label={tr('Fermer', 'Close', 'إغلاق')}
                  className="w-8 h-8 rounded-full bg-stone-100 dark:bg-white/5 text-slate-500 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {tr(
                  'Emportez vos billets QR et cartes des parcs nationaux hors réseau dans le navigateur Safari :',
                  'Keep your QR passes and national park maps available offline in Safari:',
                  'احتفظ بتذاكر QR وخرائط المحميات الوطنية للعمل دون إنترنت عبر متصفح Safari:'
                )}
              </p>
              <ol className="text-xs text-slate-700 dark:text-slate-200 space-y-2 bg-stone-50 dark:bg-slate-950/70 border border-stone-200 dark:border-white/10 rounded-2xl p-3">
                <li className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-400 font-bold text-[11px] flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span>
                    {tr('Appuyez sur', 'Tap', 'اضغط على')}{' '}
                    <Share className="w-3.5 h-3.5 inline text-amber-600 mx-0.5" />{' '}
                    <strong>{tr('Partager', 'Share', 'مشاركة')}</strong>{' '}
                    {tr('en bas de Safari.', 'at the bottom of Safari.', 'في أسفل Safari.')}
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-400 font-bold text-[11px] flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span>
                    {tr('Faites défiler et touchez', 'Scroll down and tap', 'مرر لأسفل واختر')}{' '}
                    <strong>{tr('Sur l’écran d’accueil', 'Add to Home Screen', 'إضافة إلى الشاشة الرئيسية')}</strong>.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[42px] py-2 copper-gradient text-slate-950 font-black rounded-xl text-xs"
              >
                {tr('Compris', 'Got it', 'فهمت')}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
