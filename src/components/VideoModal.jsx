// frontend/src/components/VideoModal.jsx
// Lecteur vidéo en fenêtre (la vidéo ne se charge qu'à l'ouverture) + pastille ▶ pour les vignettes.
import React, { useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { videoPoster, videoSrc } from '../utils/media';

export function PlayBadge() {
  return (
    <span className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-zinc-950 shadow-lg ring-1 ring-black/10 transition-transform duration-300 group-hover:scale-110">
      <svg viewBox="0 0 24 24" className="ml-0.5 h-6 w-6" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
    </span>
  );
}

// Fenêtre de lecture : la vidéo ne se charge qu'à l'ouverture (économise la bande passante)
export default function VideoModal({ url, title, poster, onClose }) {
  const { t } = useLanguage();
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-3" onClick={onClose} role="dialog" aria-modal="true">
      <div className="relative w-full max-w-3xl" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={onClose} aria-label={t('atelier.close')} className="absolute -top-10 right-0 text-3xl leading-none text-white cursor-pointer">×</button>
        <video src={videoSrc(url)} poster={poster || videoPoster(url)} controls autoPlay playsInline preload="metadata" className="max-h-[80vh] w-full rounded-xl bg-black" />
        {title && <p className="mt-2 text-center text-sm text-white/90">{title}</p>}
      </div>
    </div>
  );
}