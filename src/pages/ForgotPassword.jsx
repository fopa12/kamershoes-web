// frontend/src/pages/ForgotPassword.jsx
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { API_URL } from '../config';
import { useLanguage } from '../context/LanguageContext';

export default function ForgotPassword() {
  const { t, lang } = useLanguage();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${API_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, lang }),
      });
      if (response.status === 429) {
        setError(t('pw.tooMany'));
        return;
      }
      if (!response.ok) throw new Error('fail');
      setSent(true);
    } catch {
      setError(t('auth.network'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center justify-center p-4 font-sans">
      <div className="w-full space-y-5 rounded-xl border border-zinc-100 bg-white p-8 shadow-xl">
        <h2 className="text-2xl font-medium tracking-tight text-zinc-900">{t('pw.forgotTitle')}</h2>
        {sent ? (
          <p className="rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{t('pw.sent')}</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-sm font-light text-zinc-500">{t('pw.forgotText')}</p>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('auth.emailPh')}
              className="w-full rounded-md border border-zinc-200 bg-slate-50 px-4 py-3 text-sm focus:border-amber-600 focus:outline-none"
            />
            {error && <div className="rounded-md border border-red-100 bg-red-50 p-3 text-xs text-red-600">⚠️ {error}</div>}
            <button type="submit" disabled={loading} className="w-full rounded-md bg-amber-600 py-3 font-medium text-white hover:bg-amber-700 disabled:bg-zinc-400">
              {loading ? t('auth.loading') : t('pw.sendLink')}
            </button>
          </form>
        )}
        <Link to="/auth" className="block text-center text-sm text-zinc-600 underline underline-offset-4 hover:text-amber-700">
          {t('pw.backToLogin')}
        </Link>
      </div>
    </div>
  );
}