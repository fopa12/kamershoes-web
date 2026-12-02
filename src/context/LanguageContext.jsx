// frontend/src/context/LanguageContext.jsx
// Langue du site : détectée automatiquement d'après le navigateur du visiteur (français ou anglais),
// modifiable avec le bouton FR | EN, et mémorisée sur l'appareil.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { translations } from '../i18n/translations';

const STORAGE_KEY = 'atelier_lang';
export const SUPPORTED_LANGUAGES = ['fr', 'en'];

function detectLanguage() {
  // 1. Choix déjà fait par le visiteur
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (SUPPORTED_LANGUAGES.includes(saved)) return saved;
  } catch {
    /* stockage indisponible : on continue */
  }
  // 2. Première langue du navigateur que nous proposons (ex : fr-CA -> fr, en-US -> en)
  if (typeof navigator !== 'undefined') {
    const preferred = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language];
    for (const code of preferred) {
      const short = String(code || '').toLowerCase().slice(0, 2);
      if (SUPPORTED_LANGUAGES.includes(short)) return short;
    }
  }
  // 3. Par défaut : français (obligatoire au Québec)
  return 'fr';
}

const LanguageContext = createContext({
  lang: 'fr',
  locale: 'fr-CA',
  setLang: () => {},
  t: (key) => key,
  pick: (item, field) => (item ? item[field] : ''),
});

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(detectLanguage);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next) => {
    if (!SUPPORTED_LANGUAGES.includes(next)) return;
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignoré */
    }
  }, []);

  const value = useMemo(() => {
    // Traduit une clé ; {nom} dans le texte est remplacé par la valeur fournie
    const t = (key, vars) => {
      const text = (translations[lang] && translations[lang][key]) ?? translations.fr[key] ?? key;
      if (!vars) return text;
      return String(text).replace(/\{(\w+)\}/g, (_, name) => (vars[name] !== undefined ? vars[name] : `{${name}}`));
    };
    // Champ d'un article dans la langue choisie : name_en, description_en... sinon le français
    const pick = (item, field) => {
      if (!item) return '';
      if (lang === 'en') {
        const english = item[`${field}_en`];
        if (english && String(english).trim()) return english;
      }
      return item[field];
    };
    return { lang, locale: lang === 'en' ? 'en-CA' : 'fr-CA', setLang, t, pick };
  }, [lang, setLang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}