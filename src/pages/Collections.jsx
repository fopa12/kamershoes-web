// frontend/src/pages/Collections.jsx
// Page « Collections » : une carte par catégorie, avec un collage de 3 photos, le titre et le nombre d'articles
// (même principe que les « Tableaux » de Pinterest).
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API_URL } from '../config';
import { useLanguage } from '../context/LanguageContext';
import { optimizeImage } from '../utils/images';

const COLLECTIONS = [
  { id: 'chaussures', labelKey: 'catalog.cat.chaussures' },
  { id: 'babouches', labelKey: 'catalog.cat.babouches' },
  { id: 'sacs', labelKey: 'catalog.cat.sacs' },
];

// Une case du collage : photo, ou fond neutre s'il n'y a pas assez d'articles
function Cell({ product, className }) {
  return (
    <div className={`overflow-hidden bg-stone-200 dark:bg-stone-800 ${className}`}>
      {product && (
        <img
          src={optimizeImage(product.image_url, 500)}
          alt=""
          loading="lazy"
          draggable={false}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
      )}
    </div>
  );
}

export default function Collections() {
  const { t } = useLanguage();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const response = await fetch(`${API_URL}/products/`, { signal: controller.signal });
        if (!response.ok) throw new Error('fail');
        const data = await response.json();
        setProducts(Array.isArray(data) ? data : []);
      } catch (err) {
        if (err.name !== 'AbortError') setError(t('catalog.loadError'));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [t]);

  const groups = COLLECTIONS.map((collection) => {
    const items = products.filter((p) => p.category === collection.id);
    return { ...collection, items, withPhoto: items.filter((p) => p.image_url) };
  }).filter((group) => group.items.length > 0);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 md:py-10">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-stone-100 md:text-3xl">{t('collections.title')}</h1>

      {error && <p className="text-sm text-red-600">⚠️ {error}</p>}
      {loading && <p className="animate-pulse text-sm text-zinc-400">{t('grid.loading')}…</p>}
      {!loading && !error && groups.length === 0 && <p className="text-sm text-zinc-500">{t('grid.empty')}</p>}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map((group) => (
          <Link key={group.id} to={`/catalog?category=${group.id}`} className="group block">
            {/* Collage : grande photo à gauche, deux petites à droite */}
            <div className="grid aspect-[3/2] grid-cols-[2fr_1fr] grid-rows-2 gap-px overflow-hidden rounded-2xl bg-white dark:bg-stone-950">
              <Cell product={group.withPhoto[0]} className="row-span-2" />
              <Cell product={group.withPhoto[1]} className="" />
              <Cell product={group.withPhoto[2]} className="" />
            </div>
            <h2 className="mt-2 text-base font-semibold text-zinc-900 dark:text-stone-100">{t(group.labelKey)}</h2>
            <p className="text-xs text-zinc-500 dark:text-stone-400">
              {t(group.items.length === 1 ? 'collections.one' : 'collections.many', { n: group.items.length })}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}