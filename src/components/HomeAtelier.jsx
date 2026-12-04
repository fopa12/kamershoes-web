// frontend/src/components/HomeAtelier.jsx
// Extrait de l'Atelier pour l'accueil : 3 dernières vidéos + 3 derniers témoignages (masqué s'il n'y en a pas).
import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API_URL } from '../config';
import { useLanguage } from '../context/LanguageContext';
import { optimizeImage } from '../utils/images';
import { videoCover, videoPoster } from '../utils/media';
import VideoModal, { PlayBadge } from './VideoModal';

export default function HomeAtelier() {
  const { t, pick } = useLanguage();
  const [videos, setVideos] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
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
        if (v.ok) setVideos((await v.json()).slice(0, 3));
        if (s.ok) setTestimonials((await s.json()).slice(0, 3));
      } catch {
        /* rien à afficher */
      }
    })();
    return () => controller.abort();
  }, []);

  if (videos.length === 0 && testimonials.length === 0) return null;

  return (
    <section className="mx-auto w-full max-w-5xl border-t border-zinc-200/40 px-4 py-10 dark:border-stone-900 sm:px-6 md:py-16">
      <div className="mb-8 text-center">
        <h3 className="text-sm font-medium uppercase tracking-[0.2em] text-zinc-400 dark:text-stone-500">{t('atelier.title')}</h3>
        <div className="mx-auto mt-3 h-[1px] w-6 bg-red-600" />
      </div>

      {videos.length > 0 && (
        <div className="flex flex-wrap justify-center gap-4">
          {videos.map((video) => (
            <button key={video.id} type="button" onClick={() => setPlaying({ url: video.video_url, title: pick(video, 'title'), poster: video.poster_url ? optimizeImage(video.poster_url, 900) : '' })} className="group w-full text-left cursor-pointer sm:w-[calc(33.333%-0.7rem)]">
              <span className="relative block aspect-video overflow-hidden rounded-xl bg-stone-200 shadow-sm dark:bg-stone-800">
                <img src={videoCover(video, optimizeImage)} alt="" loading="lazy" draggable={false} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                <span className="absolute inset-0 bg-black/20" />
                <PlayBadge />
              </span>
              <span className="mt-1.5 line-clamp-1 block text-xs font-medium text-zinc-800 dark:text-stone-200">{pick(video, 'title')}</span>
            </button>
          ))}
        </div>
      )}

      {testimonials.length > 0 && (
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          {testimonials.map((item) => {
            const text = pick(item, 'text');
            const cover = item.photo_url ? optimizeImage(item.photo_url, 400) : videoPoster(item.video_url);
            return (
              <article key={item.id} className="w-full overflow-hidden rounded-2xl border border-zinc-100 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900 sm:w-[calc(33.333%-0.7rem)]">
                {cover && (
                  <div className="relative max-h-80 overflow-hidden bg-stone-100 dark:bg-stone-800">
                    <img src={cover} alt="" loading="lazy" draggable={false} className="max-h-80 w-full object-cover object-top" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                    {item.video_url && (
                      <button type="button" onClick={() => setPlaying({ url: item.video_url, title: item.author })} className="group absolute inset-0 cursor-pointer" aria-label={t('atelier.play')}>
                        <PlayBadge />
                      </button>
                    )}
                  </div>
                )}
                <div className="p-4">
                  {text && <p className="line-clamp-4 text-sm italic leading-relaxed text-zinc-700 dark:text-stone-300">« {text} »</p>}
                  <p className="mt-2 text-xs font-semibold text-zinc-900 dark:text-stone-100">
                    {item.author}{item.city ? <span className="font-normal text-zinc-500 dark:text-stone-400"> · {item.city}</span> : null}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="mt-8 text-center">
        <Link to="/atelier" className="inline-block rounded-full border border-zinc-300 px-6 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-700 hover:border-zinc-900 dark:border-stone-600 dark:text-stone-300">
          {t('atelier.seeAll')}
        </Link>
      </div>

      {playing && <VideoModal url={playing.url} title={playing.title} poster={playing.poster} onClose={closeModal} />}
    </section>
  );
}