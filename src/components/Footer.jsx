// frontend/src/components/Footer.jsx
// Bas de page : sombre, compact, en colonnes (4 sur ordinateur, 2 sur téléphone).
import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import LanguageSwitch from './LanguageSwitch';

// Coordonnées publiques de la boutique (modifiez ici si elles changent)
const FACEBOOK_URL = 'https://www.facebook.com/share/1KgHQJ3Wdw/';
const WHATSAPP_URL = 'https://wa.me/237655576747';
const CONTACT_EMAIL = 'fopsimella@gmail.com';

const linkClass = 'block py-1 text-stone-400 transition-colors hover:text-white';
const headingClass = 'mb-2 text-[11px] font-semibold uppercase tracking-wider text-stone-200';

export default function Footer() {
  const { t } = useLanguage();
  const { user } = useAuth();

  return (
    <footer className="bg-stone-900 text-xs text-stone-400">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-8 px-6 py-10 md:grid-cols-5">
        <div className="col-span-2 space-y-3 md:col-span-1">
          <p className="text-base font-semibold tracking-tight text-white">kamershoes Canada 🍁</p>
          <p className="max-w-xs leading-relaxed">{t('footer.tagline')}</p>
          <LanguageSwitch tone="dark" />
        </div>

        <nav aria-label={t('foot.shop')}>
          <h4 className={headingClass}>{t('foot.shop')}</h4>
          <Link to="/catalog" className={linkClass}>{t('foot.allShop')}</Link>
          <Link to="/favorites" className={linkClass}>{t('nav.favorites')}</Link>
        </nav>

        <nav aria-label={t('foot.account')}>
          <h4 className={headingClass}>{t('foot.account')}</h4>
          {!user && <Link to="/auth" className={linkClass}>{t('nav.account')}</Link>}
          <Link to="/profile" className={linkClass}>{t('nav.tracking')}</Link>
          {!user && <Link to="/forgot-password" className={linkClass}>{t('pw.forgotLink')}</Link>}
        </nav>

        <div>
          <h4 className={headingClass}>{t('foot.contact')}</h4>
          <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>WhatsApp</a>
          <a href={FACEBOOK_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>Facebook</a>
          <a href={`mailto:${CONTACT_EMAIL}`} className={`${linkClass} break-all`}>{CONTACT_EMAIL}</a>
        </div>

        <div>
          <h4 className={headingClass}>{t('foot.atelier')}</h4>
          <p className="py-1">{t('foot.made')}</p>
          <p className="py-1">{t('foot.ship')}</p>
          <p className="py-1">{t('foot.secure')}</p>
        </div>
      </div>

      <div className="border-t border-stone-800 px-6 py-4 text-center text-[11px] text-stone-500">
        © {new Date().getFullYear()} kamershoes Canada — {t('foot.rights')}
      </div>
    </footer>
  );
}