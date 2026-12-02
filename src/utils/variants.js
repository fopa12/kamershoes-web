// frontend/src/utils/variants.js
// Texte d'une déclinaison selon le type de taille de la catégorie : shoe | waist | color | none
import { formatSize } from './sizes';

const has = (v) => v !== null && v !== undefined && v !== '';

export function variantLabel(variant, sizeType, t) {
  if (sizeType === 'shoe') return has(variant.size) ? formatSize(variant.size) : t('qv.oneSize');
  if (sizeType === 'waist') return has(variant.size) ? `${variant.size} cm` : t('qv.oneSize');
  if (sizeType === 'color') return variant.color || t('qv.oneSize');
  return t('qv.oneSize');
}

// Ligne affichée dans le panier : « Pointure : … », « Tour de taille : … », « Couleur : … »
export function cartVariantLine(item, sizeType, t) {
  if (sizeType === 'shoe' && has(item.size)) return `${t('cart.size')}: ${formatSize(item.size)}`;
  if (sizeType === 'waist' && has(item.size)) return `${t('cart.waist')}: ${item.size} cm`;
  if (sizeType === 'color' && item.color) return `${t('cart.color')}: ${item.color}`;
  return t('qv.oneSize');
}
