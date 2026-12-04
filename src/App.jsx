// frontend/src/App.jsx
import React, { useEffect, useState } from 'react';
import { Routes, Route, NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import { useCart } from './context/CartContext';
import { useFavorites } from './context/FavoritesContext';
import { useLanguage } from './context/LanguageContext';
import { useAuth } from './context/AuthContext';
import LanguageSwitch from './components/LanguageSwitch';
import Footer from './components/Footer';
import Collections from './pages/Collections';
import Atelier from './pages/Atelier';
import BackButton from './components/BackButton';
import CartDrawer from './components/CartDrawer';
import { HeartIcon, BagIcon, HomeIcon, GridIcon, UserIcon, MenuIcon, CloseIcon } from './components/Icons';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import Favorites from './pages/Favorites';
import Checkout from './pages/Checkout';
import Profile from './pages/Profile';
import Dashboard from './pages/Dashboard';
import Auth from './pages/Auth';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';

const LINKS = [
  { to: '/', labelKey: 'nav.home' },
  { to: '/catalog', labelKey: 'nav.shop' },
  { to: '/collections', labelKey: 'nav.collections' },
  { to: '/atelier', labelKey: 'nav.atelier' },
  { to: '/favorites', labelKey: 'nav.favorites' },
  { to: '/auth', labelKey: 'nav.account' },
  { to: '/profile', labelKey: 'nav.tracking' },
  { to: '/admin-dashboard', labelKey: 'nav.admin' },
];

function Badge({ n }) {
  if (!n) return null;
  return (
    <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
      {n}
    </span>
  );
}

function Navbar({ onCartOpen, isDark, onToggleDark }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { getItemsCount } = useCart();
  const { count } = useFavorites();
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { user, logout } = useAuth();
  const firstName = user ? String(user.full_name || user.email).trim().split(/\s+/)[0] : '';
  const visibleLinks = LINKS.filter(
    (link) => !(link.to === '/auth' && user) && !(link.to === '/admin-dashboard' && !(user && user.role === 'admin')),
  );
  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  // Le menu se referme à chaque changement de page
  useEffect(() => setMenuOpen(false), [location.pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-100 bg-white/90 backdrop-blur dark:border-stone-800 dark:bg-stone-950/90">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-3 px-3 sm:px-6 md:h-16">
        <Link to="/" className="font-serif text-lg italic text-zinc-950 dark:text-stone-100 md:text-xl">
          kamershoes <span className="text-red-600">Canada</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {visibleLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                  isActive ? 'bg-zinc-950 text-white dark:bg-stone-100 dark:text-stone-950' : 'text-zinc-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-900'
                }`
              }
            >
              {t(link.labelKey)}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          {user && (
            <div className="mr-2 hidden items-center gap-1 md:flex">
              <Link to="/profile" title={user.email} className="rounded-full px-3 py-2 text-sm font-medium text-zinc-800 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-stone-900">
                👤 {t('nav.hello', { name: firstName })}
              </Link>
              <button type="button" onClick={handleLogout} className="rounded-full px-3 py-2 text-xs font-medium text-zinc-500 hover:bg-stone-100 hover:text-red-600 dark:text-stone-400 dark:hover:bg-stone-900">
                {t('nav.logout')}
              </button>
            </div>
          )}
          {!user && (
            <Link to="/auth" className="mr-2 hidden items-center gap-1.5 rounded-full bg-zinc-950 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-600 dark:bg-stone-100 dark:text-stone-950 dark:hover:bg-white md:inline-flex">
              👤 {t('auth.login')}
            </Link>
          )}
          <LanguageSwitch className="mr-1 hidden md:inline-flex" />
          <button type="button" onClick={onToggleDark} aria-label={t('nav.theme')} className="flex h-10 w-10 items-center justify-center rounded-full text-lg hover:bg-stone-100 dark:hover:bg-stone-900">
            {isDark ? '☀️' : '🌙'}
          </button>
          <Link to="/favorites" aria-label={t('nav.favoritesShort')} className="relative hidden h-10 w-10 items-center justify-center rounded-full text-zinc-800 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-stone-900 md:flex">
            <HeartIcon size={20} />
            <Badge n={count} />
          </Link>
          <button type="button" onClick={onCartOpen} aria-label={t('nav.cart')} className="relative flex h-10 w-10 items-center justify-center rounded-full text-zinc-800 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-stone-900">
            <BagIcon size={20} />
            <Badge n={getItemsCount()} />
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
            aria-expanded={menuOpen}
            className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-800 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-stone-900 md:hidden"
          >
            {menuOpen ? <CloseIcon size={22} /> : <MenuIcon size={22} />}
          </button>
        </div>
      </div>

      {/* Menu déroulant (téléphone) */}
      {menuOpen && (
        <nav className="border-t border-zinc-100 bg-white px-3 py-2 shadow-lg dark:border-stone-800 dark:bg-stone-950 md:hidden">
          {visibleLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `block rounded-xl px-4 py-3.5 text-base font-medium ${isActive ? 'bg-stone-100 text-red-600 dark:bg-stone-900' : 'text-zinc-800 dark:text-stone-200'}`
              }
            >
              {t(link.labelKey)}
            </NavLink>
          ))}
          {user && (
            <div className="mt-1 flex items-center justify-between rounded-xl bg-stone-100 px-4 py-3 text-sm dark:bg-stone-900">
              <span className="font-medium text-zinc-800 dark:text-stone-200">👤 {t('nav.hello', { name: user.full_name || user.email })}</span>
              <button type="button" onClick={handleLogout} className="text-xs font-semibold text-red-600 underline">
                {t('nav.logout')}
              </button>
            </div>
          )}
          {!user && (
            <Link to="/auth" onClick={() => setMenuOpen(false)} className="mt-1 flex items-center justify-center gap-2 rounded-xl bg-zinc-950 px-4 py-3 text-sm font-medium text-white dark:bg-stone-100 dark:text-stone-950">
              👤 {t('auth.login')}
            </Link>
          )}
          <div className="px-4 py-3">
            <LanguageSwitch />
          </div>
        </nav>
      )}
    </header>
  );
}

// Barre fixe en bas de l'écran (téléphone seulement)
function BottomNav({ onCartOpen }) {
  const { t } = useLanguage();
  const { user } = useAuth();
  const { getItemsCount } = useCart();
  const { count } = useFavorites();
  const item = 'relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-medium';
  const cls = ({ isActive }) => `${item} ${isActive ? 'text-red-600' : 'text-zinc-500 dark:text-stone-400'}`;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-zinc-100 bg-white pb-[env(safe-area-inset-bottom)] dark:border-stone-800 dark:bg-stone-950 md:hidden">
      <NavLink to="/" end className={cls}><HomeIcon size={22} />{t('nav.home')}</NavLink>
      <NavLink to="/catalog" className={cls}><GridIcon size={22} />{t('nav.shop')}</NavLink>
      <NavLink to="/favorites" className={cls}>
        <span className="relative"><HeartIcon size={22} /><Badge n={count} /></span>{t('nav.favoritesShort')}
      </NavLink>
      <button type="button" onClick={onCartOpen} className={`${item} text-zinc-500 dark:text-stone-400`}>
        <span className="relative"><BagIcon size={22} /><Badge n={getItemsCount()} /></span>{t('nav.cart')}
      </button>
      <NavLink to={user ? '/profile' : '/auth'} className={cls}><UserIcon size={22} />{user ? String(user.full_name || user.email).trim().split(/\s+/)[0] : t('nav.accountShort')}</NavLink>
    </nav>
  );
}

export default function App() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('theme', darkMode ? 'dark' : 'light');
    } catch {
      /* ignoré */
    }
  }, [darkMode]);

  const openCart = () => setIsCartOpen(true);

  const handleProceedToCheckout = () => {
    setIsCartOpen(false);
    navigate('/checkout');
  };

  return (
    <>
      <div className="min-h-screen overflow-x-hidden bg-[var(--bg)] pb-16 text-zinc-900 dark:bg-stone-950 dark:text-stone-100 md:pb-0">
        <Navbar onCartOpen={openCart} isDark={darkMode} onToggleDark={() => setDarkMode((d) => !d)} />
        <main>
          <BackButton />
          <Routes>
            <Route path="/" element={<Home onCartOpen={openCart} />} />
            <Route path="/catalog" element={<Catalog onCartOpen={openCart} />} />
            <Route path="/collections" element={<Collections />} />
            <Route path="/atelier" element={<Atelier />} />
            <Route path="/favorites" element={<Favorites onCartOpen={openCart} />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/admin-dashboard" element={<Dashboard />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
          </Routes>
        </main>
        <Footer />
        <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} onProceedToCheckout={handleProceedToCheckout} />
        <BottomNav onCartOpen={openCart} />
      </div>
    </>
  );
}