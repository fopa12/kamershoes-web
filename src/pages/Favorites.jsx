// frontend/src/pages/Favorites.jsx
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API_URL } from '../config';
import { useFavorites } from '../context/FavoritesContext';
import ProductGrid, { ProductGridSkeleton } from '../components/ProductGrid';
import { useLanguage } from '../context/LanguageContext';

export default function Favorites({ onCartOpen }) {
  const { t } = useLanguage();
  const { favoriteIds } = useFavorites();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch(`${API_URL}/products/`);
        const data = response.ok ? await response.json() : [];
        if (!cancelled) setProducts(Array.isArray(data) ? data : []);
      } catch {
        if (!cancelled) setProducts([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const favorites = products.filter((product) => favoriteIds.includes(product.id));

  return (
    <div className="mx-auto w-full max-w-[1600px] px-3 py-6 sm:px-6 md:py-10">
      <h1 className="mb-6 font-serif text-3xl italic text-zinc-950 dark:text-stone-100">{t('fav.title')}</h1>
      {loading ? (
        <ProductGridSkeleton count={5} />
      ) : favorites.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-sm text-zinc-500 dark:text-stone-400">{t('fav.empty')}</p>
          <Link to="/catalog" className="mt-5 inline-block rounded-full bg-zinc-950 px-6 py-3 text-xs font-bold uppercase tracking-wider text-white">
            {t('fav.discover')}
          </Link>
        </div>
      ) : (
        <ProductGrid products={favorites} onCartOpen={onCartOpen} />
      )}
    </div>
  );
}