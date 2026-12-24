import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { enTranslations, TranslationDictionary } from '../i18n/translations';
import { Language } from '../types';

interface LanguageContextValue {
  language: Language;
  isRtl: boolean;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: TranslationDictionary;
  formatPrice: (pkr: number) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

const STORAGE_KEY = 'ln_language';
let cachedUrTranslations: TranslationDictionary | null = null;

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === 'ur' ? 'ur' : 'en';
    } catch {
      return 'en';
    }
  });
  const [urDict, setUrDict] = useState<TranslationDictionary | null>(() => cachedUrTranslations);

  useEffect(() => {
    const dir = language === 'ur' ? 'rtl' : 'ltr';
    document.documentElement.setAttribute('dir', dir);
    document.documentElement.setAttribute('lang', language);

    let cancelled = false;
    if (language === 'ur') {
      if (!document.getElementById('noore-urdu-font')) {
        const link = document.createElement('link');
        link.id = 'noore-urdu-font';
        link.rel = 'stylesheet';
        link.href =
          'https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;600;700&display=swap';
        document.head.appendChild(link);
      }
      if (!cachedUrTranslations) {
        import('../i18n/translations.ur')
          .then((mod) => {
            cachedUrTranslations = mod.urTranslations;
            if (!cancelled) {
              setUrDict(mod.urTranslations);
            }
          })
          .catch(() => {
            cachedUrTranslations = null;
          });
      }
    }

    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // ignore storage failure
    }

    return () => {
      cancelled = true;
    };
  }, [language]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => (prev === 'en' ? 'ur' : 'en'));
  }, []);

  const formatPrice = useCallback((pkr: number) => {
    return `Rs. ${Math.round(pkr).toLocaleString('en-US')}`;
  }, []);

  const t = language === 'ur' && urDict ? urDict : enTranslations;

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      isRtl: language === 'ur',
      setLanguage,
      toggleLanguage,
      t,
      formatPrice,
    }),
    [formatPrice, language, setLanguage, t, toggleLanguage]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
};
