// frontend/src/context/CategoriesContext.jsx
// Liste des catégories, gérée depuis le tableau de bord (table « categories » côté serveur).
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { API_URL } from '../config';
import { useLanguage } from './LanguageContext';

// Secours si le serveur ne répond pas : les 3 catégories d'origine
const DEFAULTS = [
  { id: 0, slug: 'chaussures', name_fr: 'Mocassins', name_en: 'Moccasins', size_type: 'shoe', position: 1 },
  { id: 0, slug: 'babouches', name_fr: 'Babouches', name_en: 'Babouches', size_type: 'shoe', position: 2 },
  { id: 0, slug: 'sacs', name_fr: 'Sacs de luxe', name_en: 'Luxury bags', size_type: 'color', position: 3 },
];

const CategoriesContext = createContext(null);

export function CategoriesProvider({ children }) {
  const { lang } = useLanguage();
  const [categories, setCategories] = useState(DEFAULTS);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/categories/`);
      if (!response.ok) return;
      const data = await response.json();
      if (Array.isArray(data) && data.length > 0) setCategories(data);
    } catch {
      /* on garde la liste actuelle */
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(() => {
    const getCategory = (slug) => categories.find((c) => c.slug === slug) || null;
    const categoryName = (slug) => {
      const c = getCategory(slug);
      if (!c) return '';
      return lang === 'en' ? c.name_en || c.name_fr : c.name_fr;
    };
    const sizeTypeOf = (slug) => {
      const c = getCategory(slug);
      if (c) return c.size_type;
      return slug === 'sacs' ? 'color' : 'shoe';
    };
    return { categories, getCategory, categoryName, sizeTypeOf, refresh };
  }, [categories, lang, refresh]);

  return <CategoriesContext.Provider value={value}>{children}</CategoriesContext.Provider>;
}

export function useCategories() {
  const ctx = useContext(CategoriesContext);
  if (!ctx) throw new Error('useCategories doit être utilisé dans un CategoriesProvider');
  return ctx;
}
