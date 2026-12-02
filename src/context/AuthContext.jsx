// frontend/src/context/AuthContext.jsx
// Personne connectée : son nom s'affiche dans la barre du site, et « Se déconnecter » efface la session.
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { API_URL } from '../config';

const AuthContext = createContext({ user: null, login: async () => null, logout: () => {} });

const readToken = () => {
  try {
    return localStorage.getItem('token');
  } catch {
    return null;
  }
};

const clearSession = () => {
  try {
    localStorage.removeItem('token');
    localStorage.removeItem('token_type');
  } catch {
    /* ignoré */
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  // Demande au serveur qui est connecté (nom, rôle) d'après le jeton enregistré
  const loadUser = useCallback(async () => {
    const token = readToken();
    if (!token) {
      setUser(null);
      return null;
    }
    try {
      const response = await fetch(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
      if (response.status === 401) {
        clearSession(); // session expirée ou compte désactivé
        setUser(null);
        return null;
      }
      if (!response.ok) return null; // problème passager du serveur : on garde l'état actuel
      const data = await response.json();
      setUser(data);
      return data;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = useCallback(
    async (accessToken, tokenType) => {
      try {
        localStorage.setItem('token', accessToken);
        localStorage.setItem('token_type', tokenType || 'bearer');
      } catch {
        /* ignoré */
      }
      return loadUser();
    },
    [loadUser],
  );

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}