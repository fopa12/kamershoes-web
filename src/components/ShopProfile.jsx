// frontend/src/components/ShopProfile.jsx
// Bandeau « profil » de la boutique : pastille, nom, nombre d'abonnés, bouton S'abonner et bouton Partager.
import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_URL } from '../config';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import ShareMenu from './ShareMenu';

const readToken = () => {
  try {
    return localStorage.getItem('token');
  } catch {
    return null;
  }
};

export default function ShopProfile() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [state, setState] = useState({ count: null, following: false });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const token = readToken();
      const response = await fetch(`${API_URL}/shop/followers`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (response.ok) setState(await response.json());
    } catch {
      /* le compteur reste simplement masqué */
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, user]);

  const toggleFollow = async () => {
    if (!user) {
      navigate('/auth'); // il faut un compte pour s'abonner
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(`${API_URL}/shop/follow`, {
        method: state.following ? 'DELETE' : 'POST',
        headers: { Authorization: `Bearer ${readToken()}` },
      });
      if (response.ok) setState(await response.json());
    } catch {
      /* ignoré : l'état reste inchangé */
    } finally {
      setBusy(false);
    }
  };

  const countLabel =
    state.count === null ? '' : t(state.count === 1 || state.count === 0 ? 'shop.follower.one' : 'shop.follower.many', { n: state.count });

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-6 sm:px-6">
      <div className="flex items-center gap-3">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xl font-bold text-zinc-900" aria-hidden="true">K</div>
        <div>
          <p className="text-lg font-semibold leading-tight text-zinc-900 dark:text-stone-100">kamershoes Canada 🍁</p>
          {countLabel && <p className="text-sm text-zinc-500 dark:text-stone-400">{countLabel}</p>}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggleFollow}
          disabled={busy}
          className={`rounded-2xl px-5 py-3 text-sm font-semibold transition-colors disabled:opacity-60 ${
            state.following
              ? 'bg-stone-200 text-zinc-900 hover:bg-stone-300 dark:bg-stone-800 dark:text-stone-100'
              : 'bg-red-600 text-white hover:bg-red-700'
          }`}
        >
          {state.following ? t('shop.following') : t('shop.follow')}
        </button>
        <ShareMenu />
      </div>
    </section>
  );
}