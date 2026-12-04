// frontend/src/components/MediaManager.jsx
// Tableau de bord : ajouter / supprimer les vidéos de l'atelier et les témoignages (sans toucher au code).
import React, { useCallback, useEffect, useState } from 'react';
import { API_URL } from '../config';
import { videoCover } from '../utils/media';
import { optimizeImage } from '../utils/images';

const MAX_VIDEO_MB = 100; // limite de l'offre gratuite Cloudinary

// Envoi direct navigateur -> Cloudinary (la vidéo ne passe pas par le serveur), avec barre de progression
async function uploadVideo(file, token, onProgress) {
  if (!file.type.startsWith('video/')) throw new Error('Choisissez un fichier vidéo.');
  if (file.size > MAX_VIDEO_MB * 1024 * 1024) throw new Error(`Vidéo trop lourde (${MAX_VIDEO_MB} Mo maximum). Compressez-la avant l'envoi.`);
  const sigResponse = await fetch(`${API_URL}/uploads/video-signature`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
  const sig = await sigResponse.json().catch(() => ({}));
  if (!sigResponse.ok) throw new Error(typeof sig.detail === 'string' ? sig.detail : "Envoi impossible pour l'instant.");
  const form = new FormData();
  form.append('file', file);
  ['api_key', 'timestamp', 'signature', 'folder', 'public_id'].forEach((key) => form.append(key, sig[key]));
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${sig.cloud_name}/video/upload`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && data.secure_url) resolve(data.secure_url);
        else reject(new Error(data?.error?.message || "L'envoi de la vidéo a échoué."));
      } catch {
        reject(new Error("L'envoi de la vidéo a échoué."));
      }
    };
    xhr.onerror = () => reject(new Error('Connexion perdue pendant l\'envoi. Réessayez.'));
    xhr.send(form);
  });
}

async function uploadPhoto(file, token) {
  const form = new FormData();
  form.append('file', file);
  const response = await fetch(`${API_URL}/uploads/image`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : "Échec de l'envoi de la photo.");
  return data.image_url;
}

const field = 'w-full min-w-0 rounded-md border border-zinc-200 bg-white px-2 py-1.5 text-xs focus:border-red-600/30 focus:outline-none';

export default function MediaManager({ token }) {
  const [videos, setVideos] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [msg, setMsg] = useState('');

  // formulaire vidéo
  const [vTitle, setVTitle] = useState('');
  const [vTitleEn, setVTitleEn] = useState('');
  const [vFile, setVFile] = useState(null);
  const [vCover, setVCover] = useState(null);
  const [vProgress, setVProgress] = useState(null);

  // formulaire témoignage
  const [tAuthor, setTAuthor] = useState('');
  const [tCity, setTCity] = useState('');
  const [tText, setTText] = useState('');
  const [tTextEn, setTTextEn] = useState('');
  const [tPhoto, setTPhoto] = useState(null);
  const [tVideo, setTVideo] = useState(null);
  const [tProgress, setTProgress] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [v, s] = await Promise.all([fetch(`${API_URL}/media/videos`), fetch(`${API_URL}/media/testimonials`)]);
      if (v.ok) setVideos(await v.json());
      if (s.ok) setTestimonials(await s.json());
    } catch { /* silencieux */ }
  }, []);
  useEffect(() => { load(); }, [load]);

  const send = async (path, body) => {
    const response = await fetch(`${API_URL}/media/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Action impossible.');
  };

  const remove = async (path, label) => {
    if (!window.confirm(`Supprimer « ${label} » ?`)) return;
    setMsg('');
    try {
      const response = await fetch(`${API_URL}/media/${path}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
      if (!response.ok) throw new Error('Suppression impossible.');
      load();
    } catch (err) { setMsg(`⚠️ ${err.message}`); }
  };

  const addVideo = async (e) => {
    e.preventDefault();
    if (!vFile) return setMsg('⚠️ Choisissez une vidéo.');
    setBusy(true); setMsg(''); setVProgress(0);
    try {
      const poster_url = vCover ? await uploadPhoto(vCover, token) : null;
      const url = await uploadVideo(vFile, token, setVProgress);
      await send('videos', { title_fr: vTitle, title_en: vTitleEn, video_url: url, poster_url });
      setVTitle(''); setVTitleEn(''); setVFile(null); setVCover(null); e.target.reset();
      setMsg('Vidéo ajoutée ✓');
      load();
    } catch (err) { setMsg(`⚠️ ${err.message}`); } finally { setBusy(false); setVProgress(null); }
  };

  const addTestimonial = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg(''); setTProgress(null);
    try {
      const photo_url = tPhoto ? await uploadPhoto(tPhoto, token) : null;
      let video_url = null;
      if (tVideo) { setTProgress(0); video_url = await uploadVideo(tVideo, token, setTProgress); }
      await send('testimonials', { author: tAuthor, city: tCity, text_fr: tText, text_en: tTextEn, photo_url, video_url });
      setTAuthor(''); setTCity(''); setTText(''); setTTextEn(''); setTPhoto(null); setTVideo(null); e.target.reset();
      setMsg('Témoignage ajouté ✓');
      load();
    } catch (err) { setMsg(`⚠️ ${err.message}`); } finally { setBusy(false); setTProgress(null); }
  };

  const bar = (p) => p !== null && (
    <div className="h-1.5 w-full overflow-hidden rounded bg-zinc-200"><div className="h-full bg-red-600 transition-all" style={{ width: `${p}%` }} /></div>
  );

  return (
    <div className="xl:col-span-4 rounded-2xl border border-zinc-100 bg-white p-4 shadow-sm sm:p-6">
      <h3 className="mb-4 border-b border-zinc-100 pb-3 text-sm font-bold uppercase tracking-wider text-zinc-900">🎬 L'Atelier : vidéos & témoignages</h3>
      {msg && <p className={`mb-3 text-xs ${msg.startsWith('⚠️') ? 'text-red-600' : 'text-emerald-700'}`}>{msg}</p>}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* VIDÉOS */}
        <div>
          <form onSubmit={addVideo} className="space-y-2 rounded-xl border border-zinc-200 bg-stone-50/50 p-3">
            <p className="text-[10px] font-bold uppercase text-zinc-400">Nouvelle vidéo de fabrication</p>
            <input required minLength={2} value={vTitle} onChange={(e) => setVTitle(e.target.value)} className={field} placeholder="Titre (ex : Couture main d'un mocassin)" />
            <input value={vTitleEn} onChange={(e) => setVTitleEn(e.target.value)} className={field} placeholder="Title (English, optional)" />
            <input type="file" accept="video/*" required onChange={(e) => setVFile(e.target.files?.[0] || null)} className="w-full text-[10px] text-zinc-500" />
            <label className="block text-[10px] text-zinc-500">Image de couverture (facultatif, recommandé : une belle photo du modèle)
              <input type="file" accept="image/*" onChange={(e) => setVCover(e.target.files?.[0] || null)} className="mt-0.5 w-full text-[10px]" />
            </label>
            <p className="text-[10px] text-zinc-400">Maximum {MAX_VIDEO_MB} Mo par vidéo. Gardez la page ouverte pendant l'envoi.</p>
            {bar(vProgress)}
            <button type="submit" disabled={busy} className="w-full rounded-md bg-zinc-950 py-2 text-[10px] font-bold uppercase text-white hover:bg-red-600 disabled:opacity-50 cursor-pointer">
              {vProgress !== null ? `Envoi… ${vProgress} %` : 'Ajouter la vidéo'}
            </button>
          </form>
          <p className="mb-1 mt-4 text-[10px] font-bold uppercase text-zinc-400">Vidéos en ligne ({videos.length})</p>
          <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
            {videos.map((v) => (
              <div key={v.id} className="flex items-center gap-2 rounded-lg border border-zinc-100 p-1.5 text-xs">
                <img src={videoCover(v, optimizeImage)} alt="" className="h-10 w-16 shrink-0 rounded bg-zinc-100 object-cover" loading="lazy" />
                <span className="min-w-0 flex-1 truncate">{v.title_fr}</span>
                <button type="button" onClick={() => remove(`videos/${v.id}`, v.title_fr)} aria-label="Supprimer" className="rounded-md px-1.5 text-sm text-zinc-400 hover:bg-red-50 hover:text-red-600 cursor-pointer">🗑️</button>
              </div>
            ))}
            {videos.length === 0 && <p className="text-[11px] text-zinc-400">Aucune vidéo pour l'instant.</p>}
          </div>
        </div>

        {/* TÉMOIGNAGES */}
        <div>
          <form onSubmit={addTestimonial} className="space-y-2 rounded-xl border border-zinc-200 bg-stone-50/50 p-3">
            <p className="text-[10px] font-bold uppercase text-zinc-400">Nouveau témoignage client</p>
            <div className="grid grid-cols-2 gap-2">
              <input required minLength={2} value={tAuthor} onChange={(e) => setTAuthor(e.target.value)} className={field} placeholder="Prénom du client" />
              <input value={tCity} onChange={(e) => setTCity(e.target.value)} className={field} placeholder="Ville (facultatif)" />
            </div>
            <textarea rows={2} maxLength={600} value={tText} onChange={(e) => setTText(e.target.value)} className={field} placeholder="Son commentaire (français)" />
            <textarea rows={2} maxLength={600} value={tTextEn} onChange={(e) => setTTextEn(e.target.value)} className={field} placeholder="Comment (English, optional)" />
            <label className="block text-[10px] text-zinc-500">Photo (facultatif)
              <input type="file" accept="image/*" onChange={(e) => setTPhoto(e.target.files?.[0] || null)} className="mt-0.5 w-full text-[10px]" />
            </label>
            <label className="block text-[10px] text-zinc-500">Vidéo (facultatif)
              <input type="file" accept="video/*" onChange={(e) => setTVideo(e.target.files?.[0] || null)} className="mt-0.5 w-full text-[10px]" />
            </label>
            <p className="text-[10px] text-zinc-400">Publiez uniquement avec l'accord du client. Photo : 4 Mo max.</p>
            {bar(tProgress)}
            <button type="submit" disabled={busy} className="w-full rounded-md bg-zinc-950 py-2 text-[10px] font-bold uppercase text-white hover:bg-red-600 disabled:opacity-50 cursor-pointer">
              {tProgress !== null ? `Envoi… ${tProgress} %` : 'Ajouter le témoignage'}
            </button>
          </form>
          <p className="mb-1 mt-4 text-[10px] font-bold uppercase text-zinc-400">Témoignages en ligne ({testimonials.length})</p>
          <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
            {testimonials.map((s) => (
              <div key={s.id} className="flex items-center gap-2 rounded-lg border border-zinc-100 p-1.5 text-xs">
                <span className="min-w-0 flex-1 truncate">{s.author}{s.city ? ` · ${s.city}` : ''} {s.video_url ? '🎥' : ''}{s.photo_url ? '📷' : ''}</span>
                <button type="button" onClick={() => remove(`testimonials/${s.id}`, s.author)} aria-label="Supprimer" className="rounded-md px-1.5 text-sm text-zinc-400 hover:bg-red-50 hover:text-red-600 cursor-pointer">🗑️</button>
              </div>
            ))}
            {testimonials.length === 0 && <p className="text-[11px] text-zinc-400">Aucun témoignage pour l'instant.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}