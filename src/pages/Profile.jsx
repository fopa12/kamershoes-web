import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_URL } from '../config';
import { useLanguage } from '../context/LanguageContext';
import { translateApiError } from '../utils/apiErrors';

export default function Profile() {
  const { t, lang, locale } = useLanguage();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  useEffect(() => {
    if (!token) {
      navigate('/auth');
      return;
    }
    
    const fetchOrderHistory = async () => {
      try {
        const response = await fetch(`${API_URL}/orders/history`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!response.ok) throw new Error(t('profile.fetchError'));
        const data = await response.json();
        setOrders(data);
      } catch (err) {
        setError(translateApiError(err.message, lang));
      } finally {
        setLoading(false);
      }
    };

    fetchOrderHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, lang]);

  // L'API peut renvoyer le code technique (PAID, SHIPPED...) ou un texte français : on gère les deux
  const normalizeStatus = (status) => {
    const s = String(status || '').toUpperCase();
    if (s.includes('DELIVERED') || s.includes('LIVR')) return 'delivered';
    if (s.includes('SHIPPED') || s.includes('EXP')) return 'shipped';
    if (s.includes('PAID') || s.includes('PAY')) return 'paid';
    if (s.includes('CANCEL') || s.includes('ANNUL')) return 'cancelled';
    return 'pending';
  };
  const STATUS_COLORS = {
    delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    shipped: 'bg-blue-50 text-blue-700 border-blue-200',
    paid: 'bg-amber-50 text-amber-700 border-amber-200',
    cancelled: 'bg-red-50 text-red-700 border-red-200',
    pending: 'bg-zinc-50 text-zinc-600 border-zinc-200',
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 md:py-12 font-sans">
      <div className="mb-8">
        <h2 className="text-2xl font-light tracking-tight text-zinc-900">{t('profile.title')}</h2>
        <p className="text-xs text-zinc-500 font-light mt-1">{t('profile.subtitle')}</p>
      </div>

      {loading && <p className="text-zinc-400 text-sm animate-pulse">{t('profile.loading')}</p>}
      {error && <div className="p-4 bg-red-50 text-red-600 text-sm rounded-md">⚠️ {error}</div>}

      {!loading && !error && orders.length === 0 && (
        <div className="text-center py-16 bg-white rounded-xl border border-zinc-100 p-8 shadow-sm">
          <p className="text-sm text-zinc-500 font-light">{t('profile.none')}</p>
        </div>
      )}

      <div className="space-y-6">
        {orders.map((order) => {
          const st = normalizeStatus(order.status);
          return (
          <div key={order.id} className="bg-white rounded-xl border border-zinc-100 shadow-sm overflow-hidden">
            {/* Top Bar de la Commande */}
            <div className="bg-zinc-50 px-4 sm:px-6 py-4 border-b border-zinc-100 flex flex-wrap justify-between items-center gap-3">
              <div className="flex flex-wrap gap-x-6 gap-y-3 text-xs text-zinc-500 font-light">
                <div><span className="block uppercase tracking-wider text-[10px] font-bold text-zinc-400">{t('profile.date')}</span> {new Date(order.created_at).toLocaleDateString(locale)}</div>
                <div><span className="block uppercase tracking-wider text-[10px] font-bold text-zinc-400">{t('profile.total')}</span> <strong className="text-zinc-900 font-medium">{Number(order.total_amount || 0).toFixed(2)} $</strong></div>
                <div><span className="block uppercase tracking-wider text-[10px] font-bold text-zinc-400">{t('profile.tracking')}</span> <span className="font-mono text-zinc-900">{order.tracking_number || t('profile.trackingPending')}</span></div>
              </div>
              <span className={`text-xs px-3 py-1 rounded-full border ${STATUS_COLORS[st]}`}>
                {t(`status.${st}`)}
              </span>
            </div>

            {/* Corps du suivi de commande */}
            <div className="p-4 sm:p-6">
              <p className="text-xs text-zinc-400 font-light mb-4">📍 {t('profile.destination')} <span className="text-zinc-700 font-normal">{order.shipping_address} ({order.province_code})</span></p>
              
              {/* Infographie simplifiée de livraison */}
              <div className="relative flex justify-between items-center max-w-md mx-auto py-4">
                <div className="absolute h-0.5 bg-zinc-200 left-0 right-0 top-1/2 -translate-y-1/2 z-0" />
                <div className={`w-3 h-3 rounded-full z-10 ${st !== 'pending' && st !== 'cancelled' ? 'bg-amber-600' : 'bg-zinc-300'}`} title={t('profile.step.prep')} />
                <div className={`w-3 h-3 rounded-full z-10 ${st === 'shipped' || st === 'delivered' ? 'bg-blue-600' : 'bg-zinc-300'}`} title={t('profile.step.transit')} />
                <div className={`w-3 h-3 rounded-full z-10 ${st === 'delivered' ? 'bg-emerald-600' : 'bg-zinc-300'}`} title={t('profile.step.delivered')} />
              </div>
            </div>
          </div>
          );
        })}
      </div>
    </div>
  );
}