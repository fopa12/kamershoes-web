// frontend/src/components/CategoryTiles.jsx
// Tuiles de catégories : photo en fond, voile sombre, titre blanc centré (style « idées » de Pinterest).
// La photo de chaque tuile est celle du premier article de la catégorie.
import React from 'react';
import { Link } from 'react-router-dom';
import { useCategories } from '../context/CategoriesContext';
import { optimizeImage } from '../utils/images';

export default function CategoryTiles({ products = [] }) {
  const { categories, categoryName } = useCategories();
  const tiles = categories.filter((c) => products.some((p) => p.category === c.slug));
  if (tiles.length === 0) return null;

  return (
    <div className="mx-auto grid w-full max-w-5xl grid-cols-2 gap-3 px-4 sm:grid-cols-3 sm:gap-4 sm:px-6">
      {tiles.map((tile) => {
        const sample = products.find((p) => p.category === tile.slug && p.image_url);
        return (
          <Link
            key={tile.slug}
            to={`/catalog?category=${tile.slug}`}
            className="group relative flex h-28 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-stone-700 to-stone-900 sm:h-44"
          >
            {sample && (
              <img
                src={optimizeImage(sample.image_url, 700)}
                alt=""
                loading="lazy"
                draggable={false}
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            )}
            <span className="absolute inset-0 bg-black/45 transition-colors group-hover:bg-black/55" />
            <span className="relative px-3 text-center text-base font-bold text-white drop-shadow sm:text-lg">
              {categoryName(tile.slug)}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
