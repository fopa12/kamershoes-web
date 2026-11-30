// frontend/src/context/FavoritesContext.jsx
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'atelier_favorites';

const FavoritesContext = createContext({
  favoriteIds: [],
  count: 0,
  isFavorite: () => false,
  toggleFavorite: () => {},
});

// Les favoris sont enregistrés dans le navigateur de l'appareil (pas encore liés au compte du client)
export function FavoritesProvider({ children }) {
  const [favoriteIds, setFavoriteIds] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(favoriteIds));
    } catch {
      // stockage indisponible (navigation privée) : les favoris restent valables jusqu'à la fermeture de la page
    }
  }, [favoriteIds]);

  const toggleFavorite = useCallback((productId) => {
    setFavoriteIds((previous) =>
      previous.includes(productId) ? previous.filter((id) => id !== productId) : [...previous, productId]
    );
  }, []);

  const value = useMemo(
    () => ({
      favoriteIds,
      count: favoriteIds.length,
      isFavorite: (productId) => favoriteIds.includes(productId),
      toggleFavorite,
    }),
    [favoriteIds, toggleFavorite]
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites() {
  return useContext(FavoritesContext);
}