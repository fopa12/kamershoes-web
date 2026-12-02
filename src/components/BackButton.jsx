// frontend/src/components/BackButton.jsx
// Flèche « retour » affichée en haut de toutes les pages sauf l'accueil.
// Elle revient à la page précédente du site ; si le visiteur est arrivé directement sur cette page, elle mène à l'accueil.
import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

export default function BackButton() {
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();

  if (location.pathname === '/') return null;

  // « default » = première page vue dans cet onglet : il n'y a rien à reculer dans le site
  const canGoBack = location.key !== 'default';
  const goBack = () => (canGoBack ? navigate(-1) : navigate('/'));

  return (
    <div className="mx-auto w-full max-w-[1600px] px-3 pt-3 sm:px-6">
      <button
        type="button"
        onClick={goBack}
        aria-label={t('nav.back')}
        title={t('nav.back')}
        className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-800 transition-colors hover:bg-stone-200/70 dark:text-stone-200 dark:hover:bg-stone-800"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M19 12H5" />
          <path d="m12 19-7-7 7-7" />
        </svg>
      </button>
    </div>
  );
}