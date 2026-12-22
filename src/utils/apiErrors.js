// frontend/src/utils/apiErrors.js
// Les messages d'erreur du serveur sont rédigés en français. En anglais, on affiche leur traduction
// lorsqu'elle est connue ; sinon le message d'origine est conservé.
const EN = {
  'Le panier est vide': 'Your cart is empty.',
  'La province est requise.': 'Province is required.',
  'Nom, adresse et ville sont requis.': 'Name, address and city are required.',
  'Un des champs de livraison est trop long.': 'One of the delivery fields is too long.',
  'Le code postal canadien doit comporter 6 caractères (ex : H3B1A7).': 'The Canadian postal code must have 6 characters (e.g. H3B1A7).',
  'Adresse courriel invalide.': 'Invalid email address.',
  'Le code postal ne correspond pas à la province choisie.': 'The postal code does not match the selected province.',
  'Article invalide dans le panier': 'Invalid item in the cart.',
  'Quantité invalide': 'Invalid quantity.',
  'Produit introuvable': 'Product not found.',
  'Variante introuvable': 'Item option not found.',
  'Province non prise en charge.': 'This province is not supported.',
  'Montant de commande trop faible': 'Order amount is too low.',
  'Le service de paiement est momentanément indisponible.': 'The payment service is temporarily unavailable.',
  'Service temporairement indisponible. Réessayez dans un instant.': 'Service temporarily unavailable. Please try again in a moment.',
  "Paiement indisponible : Stripe n'est pas configuré.": 'Payments are unavailable right now.',
  "Un article n'est malheureusement plus disponible. Votre paiement a été remboursé.": 'Unfortunately an item is no longer available. Your payment has been refunded.',
  'Votre paiement est reçu et en cours de vérification. Nous vous contacterons par courriel.': 'Your payment has been received and is being verified. We will contact you by email.',
  "Le paiement n'a pas abouti.": 'The payment did not go through.',
  'Paiement introuvable.': 'Payment not found.',
  'Email ou mot de passe incorrect': 'Incorrect email or password.',
  'Cet email est déjà enregistré.': 'This email is already registered.',
  'Ce compte utilisateur a été désactivé.': 'This user account has been disabled.',
  'Session expirée ou invalide. Veuillez vous reconnecter.': 'Your session has expired. Please sign in again.',
  'Le mot de passe est trop long (72 octets maximum).': 'The password is too long (72 bytes maximum).',
  'Lien invalide ou expiré. Demandez un nouveau lien.': 'Invalid or expired link. Please request a new one.',
};

export function translateApiError(message, lang) {
  if (lang !== 'en' || typeof message !== 'string') return message;
  if (EN[message]) return EN[message];
  const stock = message.match(/^Stock insuffisant pour (.+)$/);
  if (stock) return `Not enough stock for ${stock[1]}.`;
  const password = message.match(/^Le mot de passe doit contenir au moins (\d+) caractères\.$/);
  if (password) return `The password must be at least ${password[1]} characters long.`;
  return message;
}