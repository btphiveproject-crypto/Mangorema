import React, { createContext, useContext, useEffect, useState } from 'react';
import { AppLanguage } from '../types';
import { TRANSLATIONS, TranslationDictionary } from '../i18n/translations';

const LANGUAGE_STORAGE_KEY = 'mangorema_lang';

const DOCUMENT_META_BY_LANG: Record<
  AppLanguage,
  { title: string; description: string }
> = {
  fr: {
    title: 'MANGOREMA — Super-App Outdoor Gabon',
    description:
      'Super-App écotourisme et plein air au Gabon : expéditions, cartographie sentiers et risques, navettes Libreville et paiement Airtel / Moov Money.',
  },
  en: {
    title: 'MANGOREMA — Gabon Outdoor Super-App',
    description:
      'Ecotourism & outdoor Super-App in Gabon: guided expeditions, trail & safety maps, Libreville shuttles, gear marketplace and Mobile Money checkout.',
  },
  ar: {
    title: 'MANGOREMA — تطبيق السياحة البيئية والطبيعة في الغابون',
    description:
      'تطبيق السياحة البيئية والمغامرات في الغابون: رحلات منظمة، خرائط المسارات والسلامة، حافلات ليبرفيل، متجر المعدات والدفع عبر Mobile Money.',
  },
};

export function pickLang<T>(lang: AppLanguage, fr: T, en: T, ar: T): T {
  if (lang === 'en') return en;
  if (lang === 'ar') return ar;
  return fr;
}

export function getLocaleForLang(lang: AppLanguage): string {
  if (lang === 'en') return 'en-US';
  if (lang === 'ar') return 'ar-EG';
  return 'fr-FR';
}

export function getStoredLanguage(): AppLanguage {
  try {
    const stored = typeof localStorage !== 'undefined' ? localStorage.getItem(LANGUAGE_STORAGE_KEY) : null;
    if (stored === 'fr' || stored === 'en' || stored === 'ar') {
      return stored;
    }
    const navLang = (typeof navigator !== 'undefined' ? navigator.language || '' : '').toLowerCase();
    if (navLang.startsWith('en')) return 'en';
    if (navLang.startsWith('ar')) return 'ar';
  } catch {
    // Ignore storage access errors
  }
  return 'fr';
}

function getInitialLanguage(): AppLanguage {
  return getStoredLanguage();
}

interface LanguageContextValue {
  lang: AppLanguage;
  setLang: (next: AppLanguage) => void;
  isRTL: boolean;
  locale: string;
  tr: <T = string>(fr: T, en: T, ar: T) => T;
  t: TranslationDictionary;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'fr',
  setLang: () => {},
  isRTL: false,
  locale: 'fr-FR',
  tr: (fr) => fr,
  t: TRANSLATIONS.fr,
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<AppLanguage>(() => getInitialLanguage());

  useEffect(() => {
    const dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    const meta = DOCUMENT_META_BY_LANG[lang] || DOCUMENT_META_BY_LANG.fr;
    document.title = meta.title;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.setAttribute('content', meta.description);
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', meta.title);
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', meta.description);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // Ignore storage access errors
    }
  }, [lang]);

  const setLang = (next: AppLanguage) => {
    setLangState(next);
  };

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        isRTL: lang === 'ar',
        locale: getLocaleForLang(lang),
        tr: (fr, en, ar) => pickLang(lang, fr, en, ar),
        t: TRANSLATIONS[lang],
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
