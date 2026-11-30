// frontend/src/components/QuickView.jsx
import React, { useEffect, useState } from 'react';
import { HeartIcon, ShareIcon, CloseIcon } from './Icons';
import { PLACEHOLDER_IMAGE, optimizeImage } from '../utils/images';

const CATEGORY_LABELS = { chaussures: 'Mocassins', babouches: 'Babouches', sacs: 'Sacs de luxe' };

const variantLabel = (variant) => {
  const parts = [];
  if (variant.size !== null && variant.size !== undefined && variant.size !== '') parts.push(`T${variant.size}`);
  if (variant.color) parts.push(variant.color);
  return parts.join(' · ') || 'Taille unique';
};

/**
 * Aperçu rapide d'un article : grande photo, choix de la taille ou de la couleur, ajout au panier.
 * Sur téléphone, il s'ouvre comme un panneau depuis le bas de l'écran.
 */
export default function QuickView({ product, onClose, onAddToCart, isFavorite, onToggleFavorite, onShare }) {
  const variants = product.variants || [];
  const firstAvailable = variants.find((variant) => variant.stock > 0) || variants[0] || null;
  const [selectedId, setSelectedId] = useState(firstAvailable ? firstAvailable.id : null);
  const selected = variants.find((variant) => variant.id === selectedId) || null;
  const soldOut = !variants.some((variant) => variant.stock > 0);
  const price = Number(product.price_cad || 0).toFixed(2);

  // Échap ferme la fenêtre ; la page derrière ne défile plus pendant l'aperçu
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const canBuy = Boolean(selected) && selected.stock > 0;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 md:items-center"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div className="sheet-enter relative max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-white shadow-2xl dark:bg-stone-900 md:grid md:max-w-4xl md:grid-cols-2 md:rounded-3xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-zinc-800 shadow hover:bg-white"
        >
          <CloseIcon size={18} />
        </button>

        <div className="relative aspect-[4/3] bg-stone-100 dark:bg-stone-800 md:aspect-auto md:min-h-[520px]">
          <img
            src={optimizeImage(product.image_url, 1000)}
            alt={product.name}
            className="absolute inset-0 h-full w-full object-cover"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = PLACEHOLDER_IMAGE;
            }}
          />
        </div>

        <div className="flex flex-col gap-5 p-5 md:p-8">
          <div>
            {CATEGORY_LABELS[product.category] && (
              <span className="text-[10px] font-bold uppercase tracking-wider text-red-700 dark:text-red-400">
                {CATEGORY_LABELS[product.category]}
              </span>
            )}
            <h2 className="mt-1 font-serif text-2xl italic text-zinc-950 dark:text-stone-100">{product.name}</h2>
            <p className="mt-1 font-mono text-lg text-zinc-800 dark:text-stone-200">{price} $ CAD</p>
          </div>

          {product.description && (
            <p className="whitespace-pre-line text-sm leading-relaxed text-zinc-600 dark:text-stone-400">{product.description}</p>
          )}

          {variants.length > 0 && (
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-stone-400">
                Taille / couleur
              </p>
              <div className="flex flex-wrap gap-2">
                {variants.map((variant) => {
                  const out = variant.stock <= 0;
                  const active = variant.id === selectedId;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      disabled={out}
                      onClick={() => setSelectedId(variant.id)}
                      aria-pressed={active}
                      className={`rounded-full border px-4 py-2 text-xs font-medium transition-colors ${
                        active
                          ? 'border-zinc-950 bg-zinc-950 text-white dark:border-stone-100 dark:bg-stone-100 dark:text-stone-950'
                          : 'border-zinc-200 text-zinc-700 hover:border-zinc-400 dark:border-stone-700 dark:text-stone-300'
                      } ${out ? 'cursor-not-allowed line-through opacity-40' : ''}`}
                    >
                      {variantLabel(variant)}
                    </button>
                  );
                })}
              </div>
              {selected && (
                <p className={`mt-2 text-xs ${selected.stock > 0 && selected.stock <= 5 ? 'text-red-600' : 'text-zinc-400'}`}>
                  {selected.stock <= 0
                    ? 'Épuisé dans cette option'
                    : selected.stock <= 5
                      ? `Plus que ${selected.stock} en stock`
                      : 'En stock'}
                </p>
              )}
            </div>
          )}

          <div className="mt-auto flex flex-col gap-2">
            <button
              type="button"
              disabled={!canBuy}
              onClick={() => onAddToCart(product, selected, false)}
              className="w-full rounded-full bg-zinc-950 py-3.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-red-600 disabled:bg-zinc-200 disabled:text-zinc-400 dark:bg-stone-100 dark:text-stone-950 dark:hover:bg-red-500 dark:hover:text-white dark:disabled:bg-stone-800"
            >
              {soldOut ? 'Épuisé' : 'Ajouter au panier'}
            </button>
            {!soldOut && (
              <button
                type="button"
                disabled={!canBuy}
                onClick={() => onAddToCart(product, selected, true)}
                className="w-full rounded-full border border-zinc-300 py-3.5 text-xs font-bold uppercase tracking-wider text-zinc-800 transition-colors hover:border-zinc-950 disabled:opacity-40 dark:border-stone-700 dark:text-stone-200"
              >
                Commander maintenant
              </button>
            )}
            <div className="mt-1 flex items-center justify-center gap-6 text-xs text-zinc-500 dark:text-stone-400">
              <button
                type="button"
                onClick={() => onToggleFavorite(product)}
                className={`flex items-center gap-1.5 hover:text-red-600 ${isFavorite ? 'text-red-600' : ''}`}
              >
                <HeartIcon filled={isFavorite} size={16} /> {isFavorite ? 'Dans mes favoris' : 'Ajouter aux favoris'}
              </button>
              <button type="button" onClick={() => onShare(product)} className="flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-white">
                <ShareIcon size={16} /> Partager
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}