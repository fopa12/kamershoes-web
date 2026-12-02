// frontend/src/components/ShareMenu.jsx
// Bouton « Partager le profil » : fenêtre avec copier le lien, WhatsApp, Facebook, X et courriel.
import React, { useEffect, useRef, useState } from 'react';
import { FaFacebookF, FaWhatsapp, FaLink, FaEnvelope } from 'react-icons/fa';
import { FaXTwitter } from 'react-icons/fa6';
import { useLanguage } from '../context/LanguageContext';

export default function ShareMenu() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const boxRef = useRef(null);

  // Ferme en cliquant ailleurs ou avec Échap
  useEffect(() => {
    if (!open) return undefined;
    const onClick = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const url = window.location.origin;
  const text = t('share.text');
  const enc = encodeURIComponent;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt(t('share.copy'), url); // secours si le presse-papiers est bloqué
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Sur téléphone, on ouvre d'abord le menu de partage natif ; sinon la fenêtre ci-dessous
  const handleOpen = async () => {
    if (navigator.share && window.matchMedia('(max-width: 640px)').matches) {
      try {
        await navigator.share({ title: 'kamershoes Canada', text, url });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    setOpen((v) => !v);
  };

  const options = [
    { key: 'whatsapp', label: 'WhatsApp', href: `https://wa.me/?text=${enc(`${text} ${url}`)}`, icon: <FaWhatsapp size={22} />, color: 'bg-[#25D366] text-white' },
    { key: 'facebook', label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`, icon: <FaFacebookF size={20} />, color: 'bg-[#1877F2] text-white' },
    { key: 'x', label: 'X', href: `https://twitter.com/intent/tweet?text=${enc(text)}&url=${enc(url)}`, icon: <FaXTwitter size={20} />, color: 'bg-black text-white' },
    { key: 'mail', label: t('share.email'), href: `mailto:?subject=${enc('kamershoes Canada')}&body=${enc(`${text} ${url}`)}`, icon: <FaEnvelope size={20} />, color: 'bg-stone-300 text-zinc-800' },
  ];

  const circle = 'flex h-12 w-12 items-center justify-center rounded-full';

  return (
    <div className="relative" ref={boxRef}>
      <button
        type="button"
        onClick={handleOpen}
        aria-expanded={open}
        className="rounded-2xl bg-zinc-900 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-zinc-700 dark:bg-stone-100 dark:text-stone-950 dark:hover:bg-white"
      >
        {t('share.profile')}
      </button>

      {open && (
        <div role="dialog" aria-label={t('share.title')} className="absolute right-0 top-full z-30 mt-2 w-72 rounded-2xl border border-zinc-100 bg-white p-4 shadow-xl dark:border-stone-800 dark:bg-stone-900">
          <p className="mb-3 text-center text-sm font-semibold text-zinc-900 dark:text-stone-100">{t('share.title')}</p>
          <div className="grid grid-cols-5 gap-1 text-center text-[10px] text-zinc-600 dark:text-stone-300">
            <button type="button" onClick={copyLink} className="flex flex-col items-center gap-1.5">
              <span className={`${circle} bg-stone-200 text-zinc-800 dark:bg-stone-700 dark:text-stone-100`}><FaLink size={18} /></span>
              <span>{copied ? t('share.copied') : t('share.copy')}</span>
            </button>
            {options.map((o) => (
              <a key={o.key} href={o.href} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)} className="flex flex-col items-center gap-1.5">
                <span className={`${circle} ${o.color}`}>{o.icon}</span>
                <span>{o.label}</span>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}