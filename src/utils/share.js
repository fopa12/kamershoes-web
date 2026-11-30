// frontend/src/utils/share.js
// Partage d'un article : menu de partage du téléphone si disponible, sinon copie du lien, sinon WhatsApp.
export async function shareProduct(product) {
  const url = `${window.location.origin}/catalog?q=${encodeURIComponent(product.name)}`;
  const text = `${product.name} - kamershoes Canada`;

  if (navigator.share) {
    try {
      await navigator.share({ title: product.name, text, url });
      return 'shared';
    } catch {
      return null; // partage annulé par l'utilisateur
    }
  }

  try {
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch {
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, '_blank', 'noopener');
    return 'whatsapp';
  }
}