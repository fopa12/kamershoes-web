// frontend/src/pages/Atelier.jsx
// « L'Atelier » : vidéos de fabrication + témoignages clients, gérés depuis le tableau de bord.
import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API_URL } from '../config';
import { useLanguage } from '../context/LanguageContext';
import { optimizeImage } from '../utils/images';
import { videoPoster, videoSrc } from '../utils/media';

const PAGE_SIZE = 12;

function PlayBadge() {
  return (
    <span className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-lg text-white backdrop-blur-sm transition-transform group-hover:scale-110">
      ▶
    </span>
  );
}

// Fenêtre de lecture : la vidéo ne se charge qu'à l'ouverture (économise la bande passante)
function VideoModal({ url, title, onClose }) {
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
        <video src={videoSrc(url)} poster={videoPoster(url)} controls autoPlay playsInline preload="metadata" className="max-h-[80vh] w-full rounded-xl bg-black" />
        {title && <p className="mt-2 text-center text-sm text-white/90">{title}</p>}
      </div>
    </div>
  );
}

export default function Atelier() {
  const { t, pick } = useLanguage();
  const [videos, setVideos] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [shown, setShown] = useState(PAGE_SIZE);
  const [playing, setPlaying] = useState(null);
  const closeModal = useCallback(() => setPlaying(null), []);

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const [v, s] = await Promise.all([
          fetch(`${API_URL}/media/videos`, { signal: controller.signal }),
          fetch(`${API_URL}/media/testimonials`, { signal: controller.signal }),
        ]);
        if (v.ok) setVideos(await v.json());
        if (s.ok) setTestimonials(await s.json());
      } catch {
        /* page vide plutôt qu'une erreur : les sections n'apparaissent pas */
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, []);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 md:py-10">
      <header className="mb-8 text-center">
        <h1 className="font-serif text-3xl italic text-zinc-900 dark:text-stone-100 md:text-4xl">{t('atelier.title')}</h1>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-zinc-500 dark:text-stone-400">{t('atelier.subtitle')}</p>
      </header>

      {loading && <p className="animate-pulse text-center text-sm text-zinc-400">{t('grid.loading')}…</p>}

      {videos.length > 0 && (
        <section className="mb-12">
          <h2 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-stone-100">{t('atelier.videos')}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
            {videos.slice(0, shown).map((video) => (
              <button key={video.id} type="button" onClick={() => setPlaying({ url: video.video_url, title: pick(video, 'title') })} className="group text-left cursor-pointer">
                <span className="relative block aspect-video overflow-hidden rounded-xl bg-stone-200 dark:bg-stone-800">
                  <img src={videoPoster(video.video_url)} alt="" loading="lazy" draggable={false} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                  <span className="absolute inset-0 bg-black/20" />
                  <PlayBadge />
                </span>
                <span className="mt-1.5 line-clamp-2 block text-xs font-medium text-zinc-800 dark:text-stone-200">{pick(video, 'title')}</span>
              </button>
            ))}
          </div>
          {shown < videos.length && (
            <div className="mt-6 text-center">
              <button type="button" onClick={() => setShown((n) => n + PAGE_SIZE)} className="rounded-full border border-zinc-300 px-6 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-700 hover:border-zinc-900 dark:border-stone-600 dark:text-stone-300 cursor-pointer">
                {t('atelier.more')}
              </button>
            </div>
          )}
        </section>
      )}

      {testimonials.length > 0 && (
        <section className="mb-12">
          <h2 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-stone-100">{t('atelier.testimonials')}</h2>
          <div className="columns-1 gap-4 sm:columns-2 lg:columns-3 [&>*]:mb-4">
            {testimonials.map((item) => {
              const text = pick(item, 'text');
              const cover = item.photo_url ? optimizeImage(item.photo_url, 600) : videoPoster(item.video_url);
              return (
                <article key={item.id} className="break-inside-avoid overflow-hidden rounded-2xl border border-zinc-100 bg-white dark:border-stone-800 dark:bg-stone-900">
                  {cover && (
                    item.video_url ? (
                      <button type="button" onClick={() => setPlaying({ url: item.video_url, title: item.author })} className="group relative block w-full cursor-pointer" aria-label={t('atelier.play')}>
                        <img src={cover} alt="" loading="lazy" draggable={false} className="w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                        <PlayBadge />
                      </button>
                    ) : (
                      <img src={cover} alt="" loading="lazy" draggable={false} className="w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                    )
                  )}
                  <div className="p-4">
                    {text && <p className="text-sm italic leading-relaxed text-zinc-700 dark:text-stone-300">« {text} »</p>}
                    <p className="mt-2 text-xs font-semibold text-zinc-900 dark:text-stone-100">
                      {item.author}{item.city ? <span className="font-normal text-zinc-500 dark:text-stone-400"> · {item.city}</span> : null}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {!loading && videos.length === 0 && testimonials.length === 0 && (
        <p className="text-center text-sm text-zinc-500">{t('atelier.empty')}</p>
      )}

      <div className="text-center">
        <Link to="/catalog" className="inline-block rounded-full bg-zinc-950 px-8 py-3 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-red-600">
          {t('atelier.cta')}
        </Link>
      </div>

      {playing && <VideoModal url={playing.url} title={playing.title} onClose={closeModal} />}
    </div>
  );
}