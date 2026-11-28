/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ShieldAlert, RotateCcw } from 'lucide-react';
import { AppLanguage } from '../types';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

function getBoundaryLang(): AppLanguage {
  try {
    const stored = localStorage.getItem('mangorema_lang');
    if (stored === 'en' || stored === 'ar' || stored === 'fr') return stored;
  } catch {
    // ignore
  }
  return 'fr';
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const lang = getBoundaryLang();
    const fallbackMsg =
      lang === 'en'
        ? 'An unexpected error occurred.'
        : lang === 'ar'
        ? 'حدث خطأ غير متوقع.'
        : 'Une erreur inattendue est survenue.';
    return {
      hasError: true,
      errorMessage: error.message || fallbackMsg,
    };
  }

  render() {
    if (this.state.hasError) {
      const lang = getBoundaryLang();
      const title =
        lang === 'en'
          ? 'MANGOREMA Interruption'
          : lang === 'ar'
          ? 'توقف مؤقت في MANGOREMA'
          : 'Interruption MANGOREMA';
      const reloadLabel =
        lang === 'en'
          ? 'Reload application'
          : lang === 'ar'
          ? 'إعادة تحميل التطبيق'
          : "Recharger l'application";
      return (
        <div className="min-h-screen bg-[#f5f3ef] dark:bg-[#080B09] text-slate-900 dark:text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-red-400/50 dark:border-red-500/40 rounded-3xl p-6 space-y-4 text-center shadow-2xl">
            <div className="w-14 h-14 rounded-2xl bg-red-100 dark:bg-red-500/20 border border-red-400/50 dark:border-red-500/40 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <h2 className="font-serif-display text-xl font-bold text-slate-900 dark:text-white">
              {title}
            </h2>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed break-words">
              {this.state.errorMessage}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2.5 copper-gradient text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider inline-flex items-center gap-2 shadow-lg"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{reloadLabel}</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
