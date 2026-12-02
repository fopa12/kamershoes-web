// frontend/src/components/QuickView.jsx
import React, { useEffect, useState } from 'react';
import { HeartIcon, ShareIcon, CloseIcon } from './Icons';
import { PLACEHOLDER_IMAGE, optimizeImage } from '../utils/images';
import { SIZE_TABLE, formatSize } from '../utils/sizes';
import { useLanguage } from '../context/LanguageContext';

const CATEGORY_KEYS = { chaussures: 'catalog.cat.chaussures', babouches: 'catalog.cat.babouches', sacs: 'catalog.cat.sacs' };

const variantLabel = (variant, category, t) => {
  const parts = [];
  if (variant.size !== null && variant.size !== undefined && variant.size !== '') {
    // Chaussures et babouches : on affiche la pointure européenne ET son équivalent US/CA
    parts.push(category === 'sacs' ? t('qv.bagSize', { size: variant.size }) : formatSize(variant.size));
  }
  if (variant.color) parts.push(variant.color);
  return parts.join(' · ') || t('qv.oneSize');
};

/**
 * Aperçu rapide d'un article : grande photo, choix de la taille ou de la couleur, ajout au panier.
 * Sur téléphone, il s'ouvre comme un panneau depuis le bas de l'écran.
 */
export default function QuickView({ product, onClose, onAddToCart, isFavorite, onToggleFavorite, onShare }) {
  const { t, pick } = useLanguage();
  const name = pick(product, 'name');
  const description = pick(product, 'description');
  const material = pick(product, 'material');
  const origin = pick(product, 'origin');
  const variants = product.variants || [];
  const firstAvailable = variants.find((variant) => variant.stock > 0) || variants[0] || null;
  const [selectedId, setSelectedId] = useState(firstAvailable ? firstAvailable.id : null);
  const selected = variants.find((variant) => variant.id === selectedId) || null;
  const soldOut = !variants.some((variant) => variant.stock > 0);
  const price = Number(product.price_cad || 0).toFixed(2);

  // Galerie : photo principale + photos supplémentaires
  const images = [product.image_url, ...(Array.isArray(product.gallery) ? product.gallery : [])].filter(Boolean);
  const [photoIndex, setPhotoIndex] = useState(0);
  const currentImage = images[Math.min(photoIndex, images.length - 1)] || product.image_url;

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
      aria-label={name}
    >
      <div className="sheet-enter relative max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-white shadow-2xl dark:bg-stone-900 md:grid md:max-w-4xl md:grid-cols-2 md:rounded-3xl">
        <button
          type="button"
          onClick={onClose}
          aria-label={t('qv.close')}
          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-zinc-800 shadow hover:bg-white"
        >
          <CloseIcon size={18} />
        </button>

        <div className="flex flex-col bg-stone-100 dark:bg-stone-800">
          <div className="relative aspect-[4/3] md:aspect-auto md:min-h-[480px] md:flex-1">
            <img
              src={optimizeImage(currentImage, 1000)}
              alt={name}
              className="absolute inset-0 h-full w-full object-cover"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = PLACEHOLDER_IMAGE;
              }}
            />
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto p-2 [scrollbar-width:none]">
              {images.map((url, index) => (
                <button
                  key={`${url}-${index}`}
                  type="button"
                  onClick={() => setPhotoIndex(index)}
                  aria-label={t('qv.photo', { n: index + 1 })}
                  aria-current={index === photoIndex}
                  className={`relative h-16 w-14 shrink-0 overflow-hidden rounded-lg border-2 ${index === photoIndex ? 'border-zinc-950 dark:border-stone-100' : 'border-transparent opacity-70'}`}
                >
                  <img src={optimizeImage(url, 150)} alt="" className="h-full w-full object-cover" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-5 p-5 md:p-8">
          <div>
            {CATEGORY_KEYS[product.category] && (
              <span className="text-[10px] font-bold uppercase tracking-wider text-red-700 dark:text-red-400">
                {t(CATEGORY_KEYS[product.category])}
              </span>
            )}
            <h2 className="mt-1 font-serif text-2xl italic text-zinc-950 dark:text-stone-100">{name}</h2>
            <p className="mt-1 font-mono text-lg text-zinc-800 dark:text-stone-200">{price} $ CAD</p>
          </div>

          {description && (
            <p className="whitespace-pre-line text-sm leading-relaxed text-zinc-600 dark:text-stone-400">{description}</p>
          )}

          {(material || origin) && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs">
              {material && (<><dt className="font-semibold text-zinc-500 dark:text-stone-400">{t('qv.material')}</dt><dd className="text-zinc-800 dark:text-stone-200">{material}</dd></>)}
              {origin && (<><dt className="font-semibold text-zinc-500 dark:text-stone-400">{t('qv.origin')}</dt><dd className="text-zinc-800 dark:text-stone-200">{origin}</dd></>)}
            </dl>
          )}

          {variants.length > 0 && (
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-stone-400">
                {t('qv.sizeColor')}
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
                      {variantLabel(variant, product.category, t)}
                    </button>
                  );
                })}
              </div>
              {product.category !== 'sacs' && variants.some((variant) => variant.size) && (
                <details className="mt-3 text-xs text-zinc-600 dark:text-stone-400">
                  <summary className="cursor-pointer font-medium underline underline-offset-2">{t('qv.sizeGuide')}</summary>
                  <div className="mt-2 overflow-x-auto">
                    <table className="w-full max-w-xs text-center">
                      <thead>
                        <tr className="text-[10px] uppercase tracking-wider text-zinc-400">
                          <th className="py-1 font-semibold">EU</th>
                          <th className="py-1 font-semibold">US / CA</th>
                        </tr>
                      </thead>
                      <tbody>
                        {SIZE_TABLE.filter((row) => row.eu >= 39 && row.eu <= 46).map((row) => (
                          <tr key={row.eu} className="border-t border-zinc-100 dark:border-stone-800">
                            <td className="py-1">{row.eu}</td>
                            <td className="py-1">{row.us}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <p className="mt-2 text-[10px] text-zinc-400">{t('qv.sizeNote')}</p>
                  </div>
                </details>
              )}
              {selected && (
                <p className={`mt-2 text-xs ${selected.stock > 0 && selected.stock <= 5 ? 'text-red-600' : 'text-zinc-400'}`}>
                  {selected.stock <= 0
                    ? t('qv.soldOutOption')
                    : selected.stock <= 5
                      ? t('qv.onlyLeft', { n: selected.stock })
                      : t('qv.inStock')}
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
              {soldOut ? t('card.soldOut') : t('qv.addToCart')}
            </button>
            {!soldOut && (
              <button
                type="button"
                disabled={!canBuy}
                onClick={() => onAddToCart(product, selected, true)}
                className="w-full rounded-full border border-zinc-300 py-3.5 text-xs font-bold uppercase tracking-wider text-zinc-800 transition-colors hover:border-zinc-950 disabled:opacity-40 dark:border-stone-700 dark:text-stone-200"
              >
                {t('qv.buyNow')}
              </button>
            )}
            {/* Badges de réassurance : uniquement des faits */}
            <ul className="mt-2 flex flex-wrap justify-center gap-x-5 gap-y-1 text-[11px] text-zinc-500 dark:text-stone-400">
              <li>{t('qv.leather')}</li>
              <li>{t('qv.handmade')}</li>
            </ul>
            <div className="mt-1 flex items-center justify-center gap-6 text-xs text-zinc-500 dark:text-stone-400">
              <button
                type="button"
                onClick={() => onToggleFavorite(product)}
                className={`flex items-center gap-1.5 hover:text-red-600 ${isFavorite ? 'text-red-600' : ''}`}
              >
                <HeartIcon filled={isFavorite} size={16} /> {isFavorite ? t('qv.inFav') : t('card.addFav')}
              </button>
              <button type="button" onClick={() => onShare(product)} className="flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-white">
                <ShareIcon size={16} /> {t('qv.share')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}