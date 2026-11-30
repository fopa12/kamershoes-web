// frontend/src/utils/images.js

// Image grise intégrée, utilisée si une photo ne se charge pas (évite une boucle d'erreurs)
export const PLACEHOLDER_IMAGE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' width='400' height='500'><rect width='100%' height='100%' fill='#f5f5f4'/></svg>"
  );

// Photos hébergées sur Cloudinary : on demande une version plus légère (format moderne, qualité automatique,
// largeur limitée). Les autres adresses d'images sont renvoyées telles quelles.
export function optimizeImage(url, width = 600) {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) return url;
  if (/\/upload\/[^/]*(f_auto|q_auto|w_\d+)/.test(url)) return url; // déjà transformée
  return url.replace('/image/upload/', `/image/upload/f_auto,q_auto,w_${width},c_limit/`);
}