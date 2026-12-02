// frontend/src/components/LanguageSwitch.jsx
import React from 'react';
import { useLanguage } from '../context/LanguageContext';

// Bouton FR | EN : la langue active est mise en évidence
export default function LanguageSwitch({ className = '', tone = 'light' }) {
  const dark = tone === 'dark';
  const { lang, setLang, t } = useLanguage();
  return (
    <div role="group" aria-label={t('lang.label')} className={`inline-flex overflow-hidden rounded-full border text-xs font-semibold ${dark ? 'border-stone-600' : 'border-zinc-200 dark:border-stone-700'} ${className}`}>
      {['fr', 'en'].map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          lang={code}
          className={`px-3 py-1.5 uppercase transition-colors ${
            dark
              ? lang === code
                ? 'bg-white text-zinc-950'
                : 'text-stone-300 hover:bg-stone-800'
              : lang === code
                ? 'bg-zinc-950 text-white dark:bg-stone-100 dark:text-stone-950'
                : 'text-zinc-500 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-900'
          }`}
        >
          {code}
        </button>
      ))}
    </div>
  );
}