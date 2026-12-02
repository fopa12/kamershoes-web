// frontend/src/components/ProductGrid.jsx
import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useFavorites } from '../context/FavoritesContext';
import { shareProduct } from '../utils/share';
import { useLanguage } from '../context/LanguageContext';
import ProductCard from './ProductCard';
import QuickView from './QuickView';

// Grille uniforme : 2 colonnes sur téléphone, jusqu'à 5 sur grand écran
export const GRID_CLASSES = 'grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5';

// Cartes grises animées affichées pendant le chargement
export function ProductGridSkeleton({ count = 10 }) {
  const { t } = useLanguage();
  return (
    <div className={GRID_CLASSES} aria-busy="true" aria-label={t('grid.loading')}>
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="animate-pulse">
          <div className="aspect-[4/5] rounded-2xl bg-stone-200 dark:bg-stone-800" />
          <div className="mt-3 h-3 w-3/4 rounded bg-stone-200 dark:bg-stone-800" />
          <div className="mt-2 h-3 w-1/3 rounded bg-stone-200 dark:bg-stone-800" />
        </div>
      ))}
    </div>
  );
}

/**
 * Grille de produits avec favoris, ajout rapide, aperçu rapide et partage.
 * Utilisée par la boutique et par la page des favoris.
 */
export default function ProductGrid({ products, onCartOpen, emptyMessage }) {
  const { t } = useLanguage();
  const { addToCart } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const navigate = useNavigate();
  const [quickView, setQuickView] = useState(null);
  const [notice, setNotice] = useState('');

  // Le petit message en bas de l'écran disparaît seul
  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(''), 2200);
    return () => clearTimeout(timer);
  }, [notice]);

  const closeQuickView = useCallback(() => setQuickView(null), []);

  const addVariant = (product, variant, goToCheckout) => {
    addToCart(product, variant.id, variant.size, variant.color, 1);
    setQuickView(null);
    if (goToCheckout) navigate('/checkout');
    else if (onCartOpen) onCartOpen();
  };

  // Une seule option disponible : ajout direct. Plusieurs tailles : le client choisit dans l'aperçu.
  const handleQuickAdd = (product) => {
    const available = (product.variants || []).filter((variant) => variant.stock > 0);
    if (available.length === 1) addVariant(product, available[0], false);
    else setQuickView(product);
  };

  const handleToggleFavorite = (product) => {
    const wasFavorite = isFavorite(product.id);
    toggleFavorite(product.id);
    setNotice(wasFavorite ? t('grid.removedFav') : t('grid.addedFav'));
  };

  const handleShare = async (product) => {
    const result = await shareProduct(product);
    if (result === 'copied') setNotice(t('grid.linkCopied'));
  };

  if (products.length === 0) {
    return (
      <div className="py-20 text-center text-sm text-zinc-500 dark:text-stone-400">
        {emptyMessage || t('grid.empty')}
      </div>
    );
  }

  return (
    <>
      <div className={GRID_CLASSES}>
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            isFavorite={isFavorite(product.id)}
            onOpen={setQuickView}
            onQuickAdd={handleQuickAdd}
            onToggleFavorite={handleToggleFavorite}
            onShare={handleShare}
          />
        ))}
      </div>

      {quickView && (
        <QuickView
          product={quickView}
          onClose={closeQuickView}
          onAddToCart={addVariant}
          isFavorite={isFavorite(quickView.id)}
          onToggleFavorite={handleToggleFavorite}
          onShare={handleShare}
        />
      )}

      {notice && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 z-[70] -translate-x-1/2 rounded-full bg-zinc-950 px-4 py-2 text-xs text-white shadow-lg md:bottom-8"
        >
          {notice}
        </div>
      )}
    </>
  );
}