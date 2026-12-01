// frontend/src/utils/sizes.js
// Correspondance pointures européennes (EU) -> nord-américaines (US/CA, pointures d'homme).
// Les équivalences sont approximatives : chaque fabricant a ses propres tailles.

export const SIZE_TABLE = [38, 39, 40, 41, 42, 43, 44, 45, 46, 47].map((eu) => ({ eu, us: eu - 33 }));

export function euToUs(eu) {
  const n = Number(eu);
  if (!Number.isFinite(n)) return null;
  const row = SIZE_TABLE.find((r) => r.eu === n);
  return row ? row.us : null;
}

// « 42 EU · 9 US/CA » si l'équivalent est connu, sinon « T42 »
export function formatSize(eu) {
  if (eu === null || eu === undefined || eu === '') return '';
  const us = euToUs(eu);
  return us === null ? `T${eu}` : `${eu} EU · ${us} US/CA`;
}