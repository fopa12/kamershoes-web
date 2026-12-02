// frontend/src/components/ProductCard.jsx
import React from 'react';
import { HeartIcon, ShareIcon } from './Icons';
import { PLACEHOLDER_IMAGE, optimizeImage } from '../utils/images';
import { useLanguage } from '../context/LanguageContext';

// Toutes les photos sont recadrées dans un cadre de MÊME format (4/5), quelle que soit leur taille d'origine.
// Pour montrer la pièce en entier (avec des marges) au lieu de la recadrer, remplacez par 'object-contain'.
const IMAGE_FIT = 'object-cover';

export default function ProductCard({ product, isFavorite, onOpen, onQuickAdd, onToggleFavorite, onShare }) {
  const { t, pick } = useLanguage();
  const name = pick(product, 'name');
  const price = Number(product.price_cad || 0).toFixed(2);
  const soldOut = !(product.variants || []).some((variant) => variant.stock > 0);

  return (
    <article className="group/card">
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-stone-100 dark:bg-stone-900">
        <img
          src={optimizeImage(product.image_url, 600)}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          className={`absolute inset-0 h-full w-full ${IMAGE_FIT} transition-transform duration-500 group-hover/card:scale-105`}
          onError={(e) => {
            e.currentTarget.onerror = null; // une seule tentative : évite une boucle d'erreurs
            e.currentTarget.src = PLACEHOLDER_IMAGE;
          }}
        />

        {/* Deuxième photo qui apparaît au survol (ordinateur) */}
        {Array.isArray(product.gallery) && product.gallery[0] && (
          <img
            src={optimizeImage(product.gallery[0], 600)}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
            className={`pointer-events-none absolute inset-0 hidden h-full w-full ${IMAGE_FIT} opacity-0 transition-opacity duration-500 group-hover/card:opacity-100 md:block`}
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        )}

        {/* Toute la photo est cliquable : ouvre l'aperçu rapide */}
        <button
          type="button"
          onClick={() => onOpen(product)}
          aria-label={t('card.view', { name })}
          className="absolute inset-0 z-[1] cursor-zoom-in rounded-2xl"
        />

        <div className="pointer-events-none absolute inset-0 bg-black/0 transition-colors duration-300 group-hover/card:bg-black/10" />

        {soldOut && (
          <span className="absolute left-2 top-2 z-[2] rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-zinc-700">
            {t('card.soldOut')}
          </span>
        )}

        <button
          type="button"
          onClick={() => onToggleFavorite(product)}
          aria-label={isFavorite ? t('card.removeFav') : t('card.addFav')}
          aria-pressed={isFavorite}
          className={`absolute right-2 top-2 z-[2] flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow transition-all hover:scale-110 ${
            isFavorite ? 'text-red-600' : 'text-zinc-700 md:opacity-0 md:group-hover/card:opacity-100 focus-visible:opacity-100'
          }`}
        >
          <HeartIcon filled={isFavorite} size={18} />
        </button>

        {/* Actions visibles au survol sur ordinateur (sur téléphone : on touche la photo) */}
        <div className="absolute inset-x-2 bottom-2 z-[2] hidden gap-2 opacity-0 transition-opacity duration-200 focus-within:opacity-100 group-hover/card:opacity-100 md:flex">
          <button
            type="button"
            onClick={() => onQuickAdd(product)}
            disabled={soldOut}
            className="flex-1 rounded-full bg-white/95 py-2 text-xs font-semibold text-zinc-900 shadow transition-colors hover:bg-red-600 hover:text-white disabled:opacity-60 disabled:hover:bg-white/95 disabled:hover:text-zinc-900"
          >
            {soldOut ? t('card.soldOut') : t('card.quickAdd')}
          </button>
          <button
            type="button"
            onClick={() => onShare(product)}
            aria-label={t('card.share', { name })}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-zinc-800 shadow transition-colors hover:bg-zinc-950 hover:text-white"
          >
            <ShareIcon size={15} />
          </button>
        </div>
      </div>

      <div className="mt-2.5 px-1">
        <h3 className="truncate text-sm font-medium text-zinc-900 dark:text-stone-100">{name}</h3>
        <p className="mt-0.5 font-mono text-xs text-zinc-500 dark:text-stone-400">{price} $ CAD</p>
      </div>
    </article>
  );
}