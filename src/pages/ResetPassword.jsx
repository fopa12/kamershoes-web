// frontend/src/pages/ResetPassword.jsx
import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { API_URL } from '../config';
import { useLanguage } from '../context/LanguageContext';
import { translateApiError } from '../utils/apiErrors';

export default function ResetPassword() {
  const { t, lang } = useLanguage();
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirm) {
      setError(t('pw.mismatch'));
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${API_URL}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : t('auth.generic'));
      setDone(true);
    } catch (err) {
      setError(err instanceof TypeError ? t('auth.network') : translateApiError(err.message, lang));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center justify-center p-4 font-sans">
      <div className="w-full space-y-5 rounded-xl border border-zinc-100 bg-white p-8 shadow-xl">
        <h2 className="text-2xl font-medium tracking-tight text-zinc-900">{t('pw.resetTitle')}</h2>
        {!token ? (
          <p className="rounded-md border border-red-100 bg-red-50 p-4 text-sm text-red-600">{t('pw.badLink')}</p>
        ) : done ? (
          <>
            <p className="rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{t('pw.done')}</p>
            <Link to="/auth" className="block w-full rounded-md bg-amber-600 py-3 text-center font-medium text-white hover:bg-amber-700">
              {t('auth.login')}
            </Link>
          </>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('pw.new')}
              autoComplete="new-password"
              className="w-full rounded-md border border-zinc-200 bg-slate-50 px-4 py-3 text-sm focus:border-amber-600 focus:outline-none"
            />
            <input
              type="password"
              required
              minLength={8}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder={t('pw.confirm')}
              autoComplete="new-password"
              className="w-full rounded-md border border-zinc-200 bg-slate-50 px-4 py-3 text-sm focus:border-amber-600 focus:outline-none"
            />
            <p className="text-xs text-zinc-400">{t('auth.min8')}</p>
            {error && (
              <div className="rounded-md border border-red-100 bg-red-50 p-3 text-xs text-red-600">
                ⚠️ {error}{' '}
                <Link to="/forgot-password" className="underline">{t('pw.newLink')}</Link>
              </div>
            )}
            <button type="submit" disabled={loading} className="w-full rounded-md bg-amber-600 py-3 font-medium text-white hover:bg-amber-700 disabled:bg-zinc-400">
              {loading ? t('auth.loading') : t('pw.save')}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}