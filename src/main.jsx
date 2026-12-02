import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter as Router } from 'react-router-dom';
import App from './App.jsx';
import './index.css';
import { CartProvider } from './context/CartContext.jsx';
import { FavoritesProvider } from './context/FavoritesContext.jsx';
import { LanguageProvider } from './context/LanguageContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { CategoriesProvider } from './context/CategoriesContext.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <LanguageProvider>
      <CategoriesProvider>
      <AuthProvider>
        <CartProvider>
          <FavoritesProvider>
            <Router>
              <App />
            </Router>
          </FavoritesProvider>
        </CartProvider>
      </AuthProvider>
      </CategoriesProvider>
    </LanguageProvider>
  </React.StrictMode>,
);
