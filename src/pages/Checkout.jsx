// frontend/src/pages/Checkout.jsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { useCart } from '../context/CartContext';
import { API_URL } from '../config';
import { useLanguage } from '../context/LanguageContext';
import { translateApiError } from '../utils/apiErrors';
import { useAuth } from '../context/AuthContext';

// 🔑 Clé PUBLIQUE Stripe (pk_test_... ou pk_live_...), définie dans frontend/.env :
//    VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
// Ne jamais mettre la clé secrète (sk_...) dans le frontend : tout visiteur peut la lire.
const STRIPE_PUBLISHABLE_KEY = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
const stripePromise = STRIPE_PUBLISHABLE_KEY ? loadStripe(STRIPE_PUBLISHABLE_KEY) : null;

// Le champ « detail » de l'API est un texte, sauf pour les erreurs de validation (liste)
const readError = (data, fallback) => (data && typeof data.detail === 'string' ? data.detail : fallback);

// ---------------------------------------------------------------------------
// Formulaire de carte : les chiffres de la carte vont directement à Stripe (iframe sécurisée)
// ---------------------------------------------------------------------------
function PaymentForm({ total, onPaid }) {
  const { t } = useLanguage();
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setSubmitting(true);
    setMessage('');

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: `${window.location.origin}/checkout` },
      redirect: 'if_required', // pas de redirection pour les cartes (la 3D Secure s'affiche dans une fenêtre)
    });

    if (error) {
      setMessage(error.message || t('co.payFailed'));
      setSubmitting(false);
      return;
    }

    if (paymentIntent && paymentIntent.status === 'succeeded') {
      await onPaid(paymentIntent.id);
      return;
    }

    if (paymentIntent && paymentIntent.status === 'processing') {
      setMessage(t('co.processing'));
    } else {
      setMessage(t('co.notConfirmed'));
    }
    setSubmitting(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement />
      {message && <div className="text-xs text-red-600">⚠️ {message}</div>}
      <button
        type="submit"
        disabled={!stripe || !elements || submitting}
        className="w-full bg-zinc-950 text-white font-medium py-4 rounded-xl disabled:opacity-50"
      >
        {submitting ? t('co.paying') : t('co.pay', { amount: total.toFixed(2) })}
      </button>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Après l'achat en invité : proposer de créer un compte et de lier la commande
// ---------------------------------------------------------------------------
function CreateAccountOffer({ email, fullName, paymentIntentId }) {
  const { t, lang } = useLanguage();
  const { login: signIn } = useAuth();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const login = async () => {
    const form = new URLSearchParams();
    form.append('username', email);
    form.append('password', password);
    const response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    });
    if (!response.ok) return null;
    return response.json();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      // 1. création du compte (si le courriel existe déjà, on tente simplement la connexion)
      await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, full_name: fullName }),
      });
      // 2. connexion
      const session = await login();
      if (!session) throw new Error('login');
      await signIn(session.access_token, session.token_type);
      // 3. la commande rejoint le compte
      const claim = await fetch(`${API_URL}/payments/claim-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ payment_intent_id: paymentIntentId }),
      });
      if (!claim.ok) {
        const data = await claim.json().catch(() => ({}));
        throw new Error(translateApiError(readError(data, 'claim'), lang));
      }
      setDone(true);
    } catch (err) {
      setError(err.message && err.message !== 'login' && err.message !== 'claim' ? err.message : t('co.acct.error'));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-800 space-y-3">
        <p>{t('co.acct.done')}</p>
        <Link to="/profile" className="inline-block underline font-medium">{t('co.acct.track')}</Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-zinc-200 bg-white p-5 text-left space-y-3">
      <h3 className="font-medium">{t('co.acct.title')}</h3>
      <p className="text-xs text-zinc-500">{t('co.acct.text', { email })}</p>
      <input
        type="password"
        required
        minLength={8}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder={t('co.acct.password')}
        autoComplete="new-password"
        className="w-full border rounded-lg px-4 py-3 text-sm"
      />
      {error && <div className="text-xs text-red-600">⚠️ {error}</div>}
      <button type="submit" disabled={busy} className="w-full bg-zinc-950 text-white font-medium py-3 rounded-xl disabled:opacity-50">
        {busy ? t('co.acct.creating') : t('co.acct.create')}
      </button>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Page de paiement
// ---------------------------------------------------------------------------
// 🇨🇦 Les 13 provinces et territoires (les taxes de chacun sont calculées par le serveur)
const PROVINCES = ['AB', 'BC', 'PE', 'MB', 'NB', 'NS', 'ON', 'QC', 'SK', 'NL', 'NT', 'NU', 'YT'];

// La première lettre du code postal indique la province (X est partagé entre les T.N.-O. et le Nunavut)
const POSTAL_PREFIX = {
  A: ['NL'], B: ['NS'], C: ['PE'], E: ['NB'], G: ['QC'], H: ['QC'], J: ['QC'],
  K: ['ON'], L: ['ON'], M: ['ON'], N: ['ON'], P: ['ON'], R: ['MB'], S: ['SK'],
  T: ['AB'], V: ['BC'], X: ['NT', 'NU'], Y: ['YT'],
};
const provincesForPostal = (code) => POSTAL_PREFIX[(code || '').trim().charAt(0).toUpperCase()] || null;

export default function Checkout() {
  const { cartItems, clearCart } = useCart();
  const { t, lang, pick } = useLanguage();
  const { user } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [province, setProvince] = useState('ON');
  const [postalCode, setPostalCode] = useState('');
  const [taxSummary, setTaxSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [clientSecret, setClientSecret] = useState(null);
  const [success, setSuccess] = useState(null);

  const lockedAddress = Boolean(clientSecret); // l'adresse (donc les taxes) est figée une fois le paiement préparé

  useEffect(() => {
    if (cartItems.length === 0) return;
    const fetchTaxes = async () => {
      try {
        const response = await fetch(`${API_URL}/payments/quote`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            province_code: province,
            items: cartItems.map((item) => ({ product_id: item.product_id, variant_id: item.variant_id, quantity: item.quantity })),
          }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(readError(data, t('co.taxError')));
        setTaxSummary(data);
      } catch (err) {
        setError(translateApiError(err.message, lang));
      }
    };
    fetchTaxes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [province, cartItems, lang]);

  // Étape 1 : l'API valide le panier, calcule le total et prépare le paiement Stripe
  const handleCreateIntent = async (e) => {
    e.preventDefault();
    if (!taxSummary) return;
    const cleanPostalCode = postalCode.replace(/\s+/g, '').toUpperCase();
    if (cleanPostalCode.length !== 6) {
      setError(t('co.postalError'));
      return;
    }
    const expected = provincesForPostal(cleanPostalCode);
    if (expected && !expected.includes(province)) {
      setError(t('co.postalProvince'));
      return;
    }
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/payments/create-payment-intent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
        body: JSON.stringify({
          province_code: province,
          fullName,
          email,
          address,
          city,
          postalCode: cleanPostalCode,
          lang,
          items: cartItems.map((item) => ({ product_id: item.product_id, variant_id: item.variant_id, quantity: item.quantity })),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(readError(data, t('co.prepError')));
      setClientSecret(data.client_secret);
    } catch (err) {
      setError(translateApiError(err.message, lang));
    } finally {
      setLoading(false);
    }
  };

  // Étape 3 : la carte est débitée ; on demande à l'API de vérifier auprès de Stripe et de valider la commande
  const handlePaid = async (paymentIntentId) => {
    try {
      const response = await fetch(`${API_URL}/payments/confirm-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payment_intent_id: paymentIntentId }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 409) {
        // Article épuisé (remboursé) ou paiement en cours de vérification
        setError(translateApiError(readError(data, t('co.verifyError')), lang));
        setClientSecret(null);
        return;
      }
      setSuccess({ orderId: response.ok ? data.order_id : null, paymentIntentId, guest: !user });
    } catch {
      // Le paiement a réussi : le webhook finalisera la commande même si cet appel échoue
      setSuccess({ orderId: null, paymentIntentId, guest: !user });
    }
    clearCart();
  };

  // ----- Affichage -----
  if (success) {
    return (
      <div className="max-w-xl mx-auto py-16 px-6 text-center space-y-4 font-sans">
        <h2 className="text-2xl font-medium">{t('co.confirmed')}</h2>
        {success.orderId ? (
          <p>
            {t('co.orderPrep', { ref: '\u0000' }).split('\u0000')[0]}
            <b>ATK-00{success.orderId}</b>
            {t('co.orderPrep', { ref: '\u0000' }).split('\u0000')[1]}
          </p>
        ) : (
          <p>{t('co.orderValidating')}</p>
        )}
        <p className="text-sm text-zinc-500">{t('co.invoiceSent', { email })}</p>
        <a href="/" className="inline-block bg-zinc-950 text-white font-medium px-8 py-3 rounded-xl">
          {t('co.backHome')}
        </a>
        {success.guest && success.orderId && (
          <CreateAccountOffer email={email} fullName={fullName} paymentIntentId={success.paymentIntentId} />
        )}
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="max-w-xl mx-auto py-16 px-6 text-center font-sans">
        <p className="text-zinc-500">{t('co.cartEmpty')}</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 max-w-6xl mx-auto py-6 md:py-12 px-4 sm:px-6 font-sans">
      <div className="bg-white p-8 rounded-2xl border shadow-sm space-y-6">
        <form onSubmit={handleCreateIntent} className="space-y-6">
          <h3 className="text-xl font-medium border-b pb-3">{t('co.addressTitle')}</h3>
          <input type="text" required disabled={lockedAddress} value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full border rounded-lg px-4 py-3 text-sm" placeholder={t('co.fullName')} />
          <input type="email" required disabled={lockedAddress} value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border rounded-lg px-4 py-3 text-sm" placeholder={t('co.email')} />
          <input type="text" required disabled={lockedAddress} value={address} onChange={(e) => setAddress(e.target.value)} className="w-full border rounded-lg px-4 py-3 text-sm" placeholder={t('co.address')} />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <input type="text" required disabled={lockedAddress} value={city} onChange={(e) => setCity(e.target.value)} className="w-full border rounded-lg px-2 py-3 text-sm" placeholder={t('co.city')} />
            <select disabled={lockedAddress} value={province} onChange={(e) => setProvince(e.target.value)} className="w-full border rounded-lg px-2 py-3 text-sm">
              {[...PROVINCES]
                .sort((a, b) => t(`prov.${a}`).localeCompare(t(`prov.${b}`), lang))
                .map((code) => (
                  <option key={code} value={code}>{t(`prov.${code}`)}</option>
                ))}
            </select>
            <input type="text" required disabled={lockedAddress} maxLength="7" value={postalCode} onChange={(e) => {
              const value = e.target.value;
              setPostalCode(value);
              // Choisit la province correspondant au code postal (les taxes se mettent à jour)
              const expected = provincesForPostal(value);
              if (expected && !expected.includes(province)) setProvince(expected[0]);
            }} className="w-full border rounded-lg px-2 py-3 text-sm uppercase" placeholder="H3B 1A7" />
          </div>
          {!lockedAddress && (
            <>
              {error && <div className="text-xs text-red-600">⚠️ {error}</div>}
              <button type="submit" disabled={loading || !taxSummary} className="w-full bg-zinc-950 text-white font-medium py-4 rounded-xl disabled:opacity-50">
                {loading ? t('co.preparing') : t('co.continue')}
              </button>
            </>
          )}
        </form>

        {lockedAddress && (
          <div className="pt-6 border-t space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-zinc-500">{t('co.secure')}</h3>
              <button type="button" onClick={() => setClientSecret(null)} className="text-xs underline text-zinc-500">
                {t('co.editAddress')}
              </button>
            </div>
            {!stripePromise ? (
              <div className="text-xs text-red-600">
                {t('co.noStripeKey')}
              </div>
            ) : (
              <Elements
                key={clientSecret}
                stripe={stripePromise}
                options={{ clientSecret, locale: lang, appearance: { theme: 'stripe' } }}
              >
                <PaymentForm total={taxSummary ? taxSummary.total_with_tax || 0 : 0} onPaid={handlePaid} />
              </Elements>
            )}
          </div>
        )}
      </div>

      <div className="bg-white p-8 rounded-2xl border shadow-sm h-fit space-y-4">
        <h3 className="text-lg font-medium border-b pb-2">{t('co.receipt')}</h3>
        {cartItems.map((item) => (
          <div key={item.variant_id || item.id} className="flex justify-between items-center text-sm py-1">
            <span>
              {pick(item, 'name')} (x{item.quantity})
            </span>
            <span className="font-medium">{(item.price_cad * item.quantity).toFixed(2)} $</span>
          </div>
        ))}
        {taxSummary && (
          <div className="pt-4 border-t space-y-2 text-xs text-zinc-400 uppercase tracking-wider">
            <div className="flex justify-between">
              <span>{t('co.subtotal')}</span>
              <span className="font-mono text-zinc-800">{(taxSummary.items_subtotal || 0).toFixed(2)} $</span>
            </div>
            <div className="flex justify-between">
              <span>{t('co.shipping')}</span>
              <span className="font-mono text-zinc-800">{(taxSummary.shipping || 0).toFixed(2)} $</span>
            </div>
            <div className="flex justify-between text-red-600 font-medium">
              <span>{t('co.taxes', { province })}</span>
              <span className="font-mono">{(taxSummary.tax_amount || 0).toFixed(2)} $</span>
            </div>
            <p className="normal-case tracking-normal text-[11px] leading-snug text-zinc-400">
              {t('co.flatNote')}
            </p>
            <div className="flex justify-between text-sm text-zinc-950 font-bold pt-2 border-t border-dashed">
              <span>{t('co.total')}</span>
              <span className="font-mono text-base text-red-600">{(taxSummary.total_with_tax || 0).toFixed(2)} $</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}