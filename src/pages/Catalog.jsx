// frontend/src/pages/Catalog.jsx
import React, { useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { API_URL } from '../config';
import ProductGrid, { ProductGridSkeleton } from '../components/ProductGrid';
import { SearchIcon } from '../components/Icons';
import { useLanguage } from '../context/LanguageContext';

const CATEGORIES = [
  { id: 'all', labelKey: 'catalog.cat.all' },
  { id: 'chaussures', labelKey: 'catalog.cat.chaussures' },
  { id: 'babouches', labelKey: 'catalog.cat.babouches' },
  { id: 'sacs', labelKey: 'catalog.cat.sacs' },
];

export default function Catalog({ onCartOpen }) {
  const { t } = useLanguage();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const initialSearch = searchParams.get('q') || (location.state && location.state.initialSearch) || '';

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // Une tuile de l'accueil ouvre la boutique sur sa catégorie : /catalog?category=sacs
  const requestedCategory = searchParams.get('category');
  const [activeCategory, setActiveCategory] = useState(
    CATEGORIES.some((c) => c.id === requestedCategory) ? requestedCategory : 'all',
  );
  const [search, setSearch] = useState(initialSearch);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        if (activeCategory !== 'all') params.set('category', activeCategory);
        if (search.trim()) params.set('search', search.trim());
        const response = await fetch(`${API_URL}/products/?${params.toString()}`, { signal: controller.signal });
        if (!response.ok) throw new Error(t('catalog.loadFailed'));
        const data = await response.json();
        setProducts(Array.isArray(data) ? data : []);
      } catch (err) {
        if (err.name !== 'AbortError') setError(t('catalog.loadError'));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [activeCategory, search, t]);

  return (
    <div className="mx-auto w-full max-w-[1600px] px-3 py-5 sm:px-6 md:py-8">
      <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-md">
          <SearchIcon size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('catalog.searchPlaceholder')}
            className="w-full rounded-full border border-zinc-200 bg-stone-100 py-3 pl-11 pr-4 text-base outline-none transition-colors focus:border-red-500 focus:bg-white dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 md:text-sm"
          />
        </div>

        <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 sm:mx-0 sm:px-0 [scrollbar-width:none]">
          {CATEGORIES.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => setActiveCategory(category.id)}
              aria-pressed={activeCategory === category.id}
              className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-medium transition-colors ${
                activeCategory === category.id
                  ? 'bg-zinc-950 text-white dark:bg-stone-100 dark:text-stone-950'
                  : 'bg-stone-100 text-zinc-700 hover:bg-stone-200 dark:bg-stone-900 dark:text-stone-300'
              }`}
            >
              {t(category.labelKey)}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600">⚠️ {error}</div>
      )}

      {loading ? <ProductGridSkeleton /> : <ProductGrid products={products} onCartOpen={onCartOpen} />}
    </div>
  );
}