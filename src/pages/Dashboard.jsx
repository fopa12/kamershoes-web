// frontend/src/pages/Dashboard.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_URL } from '../config';
import { useCategories } from '../context/CategoriesContext';
import MediaManager from '../components/MediaManager';

// 🚚 LIGNE LOGISTIQUE (définie hors du tableau de bord pour ne pas perdre la saisie à chaque mise à jour)
function OrderShippingRow({ order, token, onRefresh }) {
  const [trackingNumber, setTrackingNumber] = useState('');

  const handleShipSubmit = async (e) => {
    e.preventDefault();
    if (!trackingNumber.trim()) return alert("Veuillez saisir un numéro de suivi Postes Canada.");

    let clientEmail = order.email;

    if (!clientEmail && order.shipping_address) {
      const segments = order.shipping_address.split(',');
      const extracted = segments.find(s => s.includes('@'));
      if (extracted) clientEmail = extracted.trim();
    }

    if (!clientEmail) {
      clientEmail = "fopsimella@gmail.com";
    }

    try {
      const response = await fetch(`${API_URL}/payments/admin/orders/${order.id}/ship`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          tracking_number: trackingNumber,
          email: clientEmail // Envoi dynamique à l'adresse de l'acheteur réel
        })
      });

      if (!response.ok) throw new Error("Échec du traitement de l'ordre d'expédition.");
      alert(`✈️ Colis ATK-00${order.id} validé ! Le numéro Postes Canada a été envoyé à : ${clientEmail}`);
      onRefresh();
    } catch (err) {
      alert(`⚠️ Erreur d'expédition : ${err.message}`);
    }
  };

  // Supprime cette commande (utile pour nettoyer les commandes de test)
  const handleDelete = async () => {
    const label = `ATK-00${order.id}`;
    if (!window.confirm(`Supprimer définitivement la commande ${label} ?\nCette action est irréversible.`)) return;
    try {
      const response = await fetch(`${API_URL}/payments/admin/orders/${order.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(typeof data.detail === 'string' ? data.detail : 'Suppression impossible.');
      }
      onRefresh();
    } catch (err) {
      alert(`⚠️ ${err.message}`);
    }
  };

  const statusText = String(order.status || '').toUpperCase();
  const isShipped = statusText === 'SHIPPED' || statusText.includes('EXP');
  const isUnpaid = statusText === 'PENDING' || statusText.includes('ATTENTE');

  return (
    <div className="py-4 space-y-2 text-xs hover:bg-stone-50/40 px-2 rounded-xl transition-colors">
      <div className="flex justify-between items-center gap-2">
        <h4 className="font-semibold text-zinc-800">Facture #ATK-00{order.id}</h4>
        <div className="flex items-center gap-2">
          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase ${isShipped ? 'bg-emerald-50 text-emerald-700' : isUnpaid ? 'bg-zinc-100 text-zinc-500' : 'bg-red-50 text-red-700 animate-pulse'}`}>
            {isShipped ? 'Expédié' : isUnpaid ? 'Non payé' : 'À Préparer'}
          </span>
          <button type="button" onClick={handleDelete} title="Supprimer cette commande" aria-label={`Supprimer la commande ATK-00${order.id}`} className="rounded-md px-1.5 py-0.5 text-sm text-zinc-400 hover:bg-red-50 hover:text-red-600 cursor-pointer">
            🗑️
          </button>
        </div>
      </div>
      <p className="text-[10px] text-zinc-400 font-light truncate">{order.shipping_address}</p>
      <p className="font-mono text-zinc-900 font-bold">{(order.total_amount || 0).toFixed(2)} $ CAD</p>

      {isUnpaid ? null : !isShipped ? (
        <form onSubmit={handleShipSubmit} className="flex gap-2 pt-1">
          <input 
            type="text" 
            required
            placeholder="Code Postes Canada" 
            value={trackingNumber}
            onChange={(e) => setTrackingNumber(e.target.value)}
            className="w-full bg-stone-50 border border-zinc-200 rounded-md px-2 py-1.5 text-[10px] focus:outline-none focus:border-red-600/30"
          />
          <button type="submit" className="bg-zinc-950 hover:bg-red-600 text-white px-3 rounded-md text-[10px] uppercase font-bold tracking-wider transition-colors cursor-pointer">OK</button>
        </form>
      ) : (
        <p className="text-[10px] font-mono text-zinc-500 bg-stone-50 p-2 rounded border border-zinc-100">
          📦 Suivi : <span className="text-red-600 font-semibold">{order.tracking_number}</span>
        </p>
      )}
    </div>
  );
}

// Nombre maximal de photos par article (la première est la photo principale)
const MAX_PHOTOS = 6;

// 📏 TAILLES & STOCKS D'UN ARTICLE : modifier le stock, changer une pointure/couleur, ajouter ou retirer une taille.
// Chaque ligne s'enregistre toute seule avec son bouton « OK » (indépendamment du reste de la fiche).
const noEnter = (e) => {
  if (e.key === 'Enter') e.preventDefault(); // évite d'envoyer la fiche entière par erreur
};

function VariantsEditor({ product, token, onChanged }) {
  const { sizeTypeOf } = useCategories();
  const sizeType = sizeTypeOf(product.category);
  const isColor = sizeType === 'color';
  const isWaist = sizeType === 'waist';
  const isNone = sizeType === 'none';
  const [minSize, maxSize] = isWaist ? [50, 200] : [20, 60];
  const toRows = (variants) =>
    (variants || []).map((v) => ({
      id: v.id,
      size: v.size ?? '',
      color: v.color ?? '',
      stock: String(v.stock ?? 0),
      orig: `${v.size ?? ''}|${v.color ?? ''}|${v.stock ?? 0}`,
    }));
  const [rows, setRows] = useState(() => toRows(product.variants));
  const [fresh, setFresh] = useState({ size: '', color: '', stock: '1' });
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const call = async (url, method, body) => {
    const response = await fetch(`${API_URL}${url}`, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Action impossible.');
    return data;
  };

  // Vérifie une ligne et prépare ce qu'on envoie au serveur
  const buildPayload = (row) => {
    const stock = Number(row.stock);
    if (row.stock === '' || !Number.isInteger(stock) || stock < 0) throw new Error('Le stock doit être un nombre entier (0 ou plus).');
    if (isNone) return { stock };
    if (isColor) {
      if (!String(row.color).trim()) throw new Error('Indiquez la couleur.');
      return { color: String(row.color).trim(), stock };
    }
    const size = Number(row.size);
    if (row.size === '' || !Number.isInteger(size) || size < minSize || size > maxSize) {
      throw new Error(isWaist ? `Indiquez un tour de taille entre ${minSize} et ${maxSize} cm.` : `Indiquez une pointure entre ${minSize} et ${maxSize}.`);
    }
    return { size, stock };
  };

  const setRow = (id, field, value) => setRows((list) => list.map((row) => (row.id === id ? { ...row, [field]: value } : row)));

  const saveRow = async (row) => {
    setMsg({ type: '', text: '' });
    try {
      const payload = buildPayload(row);
      setBusy(row.id);
      const updated = await call(`/products/variants/${row.id}`, 'PATCH', payload);
      setRows(toRows(updated.variants));
      setMsg({ type: 'ok', text: 'Enregistré ✓' });
      onChanged();
    } catch (err) {
      setMsg({ type: 'err', text: err.message });
    } finally {
      setBusy(null);
    }
  };

  const removeRow = async (row) => {
    const name = isNone ? 'cette ligne' : isColor ? row.color : isWaist ? `le tour de taille ${row.size} cm` : `la pointure ${row.size}`;
    if (!window.confirm(`Retirer ${name} de cet article ?`)) return;
    setMsg({ type: '', text: '' });
    setBusy(row.id);
    try {
      await call(`/products/variants/${row.id}`, 'DELETE');
      setRows((list) => list.filter((item) => item.id !== row.id));
      setMsg({ type: 'ok', text: 'Retirée ✓' });
      onChanged();
    } catch (err) {
      setMsg({ type: 'err', text: err.message });
    } finally {
      setBusy(null);
    }
  };

  const addRow = async () => {
    setMsg({ type: '', text: '' });
    try {
      const payload = buildPayload(fresh);
      setBusy('new');
      const updated = await call(`/products/${product.id}/variants`, 'POST', payload);
      setRows(toRows(updated.variants));
      setFresh({ size: '', color: '', stock: '1' });
      setMsg({ type: 'ok', text: 'Ajoutée ✓' });
      onChanged();
    } catch (err) {
      setMsg({ type: 'err', text: err.message });
    } finally {
      setBusy(null);
    }
  };

  const input = 'w-full min-w-0 rounded-md border border-zinc-200 bg-white px-2 py-1.5 text-xs focus:border-red-600/30 focus:outline-none';
  const keyLabel = isColor ? 'Couleur' : isWaist ? 'Tour de taille (cm)' : isNone ? 'Modèle' : 'Pointure (EU)';

  return (
    <div className="rounded-lg border border-zinc-200 p-3">
      <p className="mb-2 text-[10px] font-bold uppercase text-zinc-400">{isColor ? 'Couleurs & stocks' : isWaist ? 'Tailles (cm) & stocks' : isNone ? 'Stock' : 'Pointures & stocks'}</p>
      {msg.text && (
        <p className={`mb-2 text-[11px] ${msg.type === 'ok' ? 'text-emerald-700' : 'text-red-600'}`}>{msg.type === 'err' ? '⚠️ ' : ''}{msg.text}</p>
      )}
      <div className="space-y-2">
        <div className="grid grid-cols-[minmax(0,1fr)_5rem_auto] gap-2 text-[9px] font-bold uppercase text-zinc-400">
          <span>{keyLabel}</span><span>Stock</span><span className="w-[4.5rem]" />
        </div>
        {rows.length === 0 && <p className="text-[11px] text-zinc-400">Aucune ligne pour l'instant : ajoutez-en une ci-dessous.</p>}
        {rows.map((row) => {
          const dirty = `${row.size}|${row.color}|${row.stock}` !== row.orig;
          return (
            <div key={row.id} className="grid grid-cols-[minmax(0,1fr)_5rem_auto] items-center gap-2">
              {isNone ? (
                <span className="text-xs text-zinc-500">Taille unique</span>
              ) : isColor ? (
                <input type="text" value={row.color} onKeyDown={noEnter} onChange={(e) => setRow(row.id, 'color', e.target.value)} className={input} />
              ) : (
                <input type="number" min={minSize} max={maxSize} value={row.size} onKeyDown={noEnter} onChange={(e) => setRow(row.id, 'size', e.target.value)} className={input} />
              )}
              <input type="number" min="0" value={row.stock} onKeyDown={noEnter} onChange={(e) => setRow(row.id, 'stock', e.target.value)} className={input} />
              <div className="flex w-[4.5rem] gap-1">
                <button type="button" disabled={!dirty || busy === row.id} onClick={() => saveRow(row)} className="flex-1 rounded-md bg-zinc-950 py-1.5 text-[10px] font-bold uppercase text-white hover:bg-red-600 disabled:opacity-30 cursor-pointer">OK</button>
                <button type="button" disabled={busy === row.id} onClick={() => removeRow(row)} aria-label="Retirer" className="rounded-md px-1.5 text-sm text-zinc-400 hover:bg-red-50 hover:text-red-600 cursor-pointer">🗑️</button>
              </div>
            </div>
          );
        })}
        <div className="grid grid-cols-[minmax(0,1fr)_5rem_auto] items-center gap-2 border-t border-dashed border-zinc-200 pt-2">
          {isNone ? (
            <span className="text-xs text-zinc-400">—</span>
          ) : isColor ? (
            <input type="text" placeholder="Nouvelle couleur" value={fresh.color} onKeyDown={noEnter} onChange={(e) => setFresh({ ...fresh, color: e.target.value })} className={input} />
          ) : (
            <input type="number" min={minSize} max={maxSize} placeholder={isWaist ? 'Nouveau tour de taille' : 'Nouvelle pointure'} value={fresh.size} onKeyDown={noEnter} onChange={(e) => setFresh({ ...fresh, size: e.target.value })} className={input} />
          )}
          <input type="number" min="0" value={fresh.stock} onKeyDown={noEnter} onChange={(e) => setFresh({ ...fresh, stock: e.target.value })} className={input} />
          <button type="button" disabled={busy === 'new'} onClick={addRow} className="w-[4.5rem] rounded-md border border-zinc-300 py-1.5 text-[10px] font-bold uppercase text-zinc-700 hover:border-zinc-950 cursor-pointer">+ Ajouter</button>
        </div>
      </div>
    </div>
  );
}

// ✏️ FENÊTRE DE MODIFICATION D'UN ARTICLE (nom, prix, description, matière, origine, photos)
function EditProductModal({ product, token, onClose, onSaved, onVariantsChanged }) {
  const [name, setName] = useState(product.name || '');
  const [description, setDescription] = useState(product.description || '');
  const [priceCad, setPriceCad] = useState(String(product.price_cad ?? ''));
  const [material, setMaterial] = useState(product.material || '');
  const [origin, setOrigin] = useState(product.origin || '');
  const [nameEn, setNameEn] = useState(product.name_en || '');
  const [descriptionEn, setDescriptionEn] = useState(product.description_en || '');
  const [materialEn, setMaterialEn] = useState(product.material_en || '');
  const [originEn, setOriginEn] = useState(product.origin_en || '');
  const [photos, setPhotos] = useState(
    [product.image_url, ...(Array.isArray(product.gallery) ? product.gallery : [])].filter(Boolean)
  );
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Échap ferme la fenêtre ; la page derrière ne défile plus
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape' && !saving) onClose();
    };
    document.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose, saving]);

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    const room = MAX_PHOTOS - photos.length;
    if (room <= 0) {
      setError(`Maximum ${MAX_PHOTOS} photos par article.`);
      return;
    }
    setUploading(true);
    setError('');
    const uploaded = [];
    try {
      for (const file of files.slice(0, room)) {
        const formData = new FormData();
        formData.append('file', file);
        const response = await fetch(`${API_URL}/uploads/image`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` },
          body: formData
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.detail || "Échec de l'envoi de l'image.");
        uploaded.push(data.image_url);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      if (uploaded.length > 0) setPhotos((previous) => [...previous, ...uploaded]);
      setUploading(false);
    }
  };

  const removePhoto = (index) => setPhotos((previous) => previous.filter((_, i) => i !== index));
  const makeMain = (index) => setPhotos((previous) => [previous[index], ...previous.filter((_, i) => i !== index)]);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    const price = parseFloat(priceCad);
    if (!name.trim()) return setError('Le nom ne peut pas être vide.');
    if (!Number.isFinite(price) || price <= 0) return setError('Le prix doit être supérieur à zéro.');
    if (photos.length === 0) return setError('Gardez au moins une photo (la photo principale).');

    setSaving(true);
    try {
      const response = await fetch(`${API_URL}/products/${product.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          price_cad: price,
          image_url: photos[0],
          gallery: photos.slice(1),
          material: material.trim(),
          origin: origin.trim(),
          name_en: nameEn.trim(),
          description_en: descriptionEn.trim(),
          material_en: materialEn.trim(),
          origin_en: originEn.trim(),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(typeof data.detail === 'string' ? data.detail : 'Échec de la modification.');
      }
      onSaved();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  const field = 'w-full bg-stone-50/50 border border-zinc-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-red-600/30';
  const label = 'block text-[10px] font-bold text-zinc-400 uppercase mb-1';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`Modifier ${product.name}`}
    >
      <form
        onSubmit={handleSave}
        className="max-h-[92dvh] w-full max-w-lg space-y-4 overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6"
      >
        <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-900">✏️ Modifier la confection</h3>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Fermer" className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-500 hover:bg-stone-100">✕</button>
        </div>

        {error && <div className="rounded-lg border border-red-100 bg-red-50 p-3 text-xs text-red-600">⚠️ {error}</div>}

        <div>
          <label className={label}>Nom du modèle</label>
          <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className={field} />
        </div>
        <div>
          <label className={label}>Description</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} className={`${field} h-20`} />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className={label}>Prix (CAD)</label>
            <input type="number" step="0.01" min="0.01" required value={priceCad} onChange={(e) => setPriceCad(e.target.value)} className={field} />
          </div>
          <div>
            <label className={label}>Matière</label>
            <input type="text" value={material} onChange={(e) => setMaterial(e.target.value)} className={field} placeholder="Cuir pleine fleur" />
          </div>
          <div>
            <label className={label}>Origine</label>
            <input type="text" value={origin} onChange={(e) => setOrigin(e.target.value)} className={field} placeholder="Douala, Cameroun" />
          </div>
        </div>

        <details className="rounded-lg border border-zinc-200 p-3" open={Boolean(nameEn || descriptionEn || materialEn || originEn)}>
          <summary className="cursor-pointer text-xs font-semibold text-zinc-600">🇬🇧 Version anglaise (facultatif — sinon le français est affiché)</summary>
          <div className="mt-3 space-y-3">
            <div>
              <label className={label}>Name</label>
              <input type="text" value={nameEn} onChange={(e) => setNameEn(e.target.value)} className={field} placeholder="Black croc moccasin" />
            </div>
            <div>
              <label className={label}>Description</label>
              <textarea value={descriptionEn} onChange={(e) => setDescriptionEn(e.target.value)} className={`${field} h-20`} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={label}>Material</label>
                <input type="text" value={materialEn} onChange={(e) => setMaterialEn(e.target.value)} className={field} placeholder="Full-grain leather" />
              </div>
              <div>
                <label className={label}>Origin</label>
                <input type="text" value={originEn} onChange={(e) => setOriginEn(e.target.value)} className={field} placeholder="Douala, Cameroon" />
              </div>
            </div>
          </div>
        </details>

        <VariantsEditor product={product} token={token} onChanged={onVariantsChanged} />

        <div>
          <label className={label}>Photos ({photos.length}/{MAX_PHOTOS})</label>
          <input type="file" accept="image/*" multiple disabled={uploading || saving || photos.length >= MAX_PHOTOS} onChange={handleUpload} className="w-full text-[10px] text-zinc-400" />
          {uploading && <p className="mt-1 animate-pulse text-[10px] text-zinc-400">Envoi en cours…</p>}
          <div className="mt-2 grid grid-cols-3 gap-2">
            {photos.map((url, index) => (
              <div key={url} className="relative aspect-[4/5] overflow-hidden rounded-lg border border-zinc-200 bg-stone-50">
                <img src={url} alt="" className="h-full w-full object-cover" />
                {index === 0 ? (
                  <span className="absolute left-1 top-1 rounded bg-zinc-950 px-1.5 py-0.5 text-[8px] font-bold uppercase text-white">Principale</span>
                ) : (
                  <button type="button" onClick={() => makeMain(index)} className="absolute left-1 top-1 rounded bg-white/90 px-1.5 py-0.5 text-[8px] font-bold uppercase text-zinc-800">★ Principale</button>
                )}
                <button type="button" onClick={() => removePhoto(index)} aria-label="Retirer la photo" className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-white/90 text-xs text-red-600">✕</button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-2 pt-1">
          <button type="button" onClick={onClose} disabled={saving} className="flex-1 rounded-xl border border-zinc-200 py-3 text-xs font-bold uppercase tracking-wider text-zinc-600">Annuler</button>
          <button type="submit" disabled={saving || uploading} className="flex-1 rounded-xl bg-zinc-950 py-3 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-red-600 disabled:opacity-50">
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      </form>
    </div>
  );
}

// 🗂️ GESTION DES CATÉGORIES : créer, renommer, supprimer un type d'article sans toucher au code
const SIZE_TYPE_LABELS = {
  shoe: 'Pointure (chaussures)',
  waist: 'Tour de taille en cm (ceintures)',
  color: 'Couleur (sacs, portefeuilles…)',
  none: 'Modèle unique (stock seulement)',
};

function CategoryRow({ category, token, onChanged }) {
  const [nameFr, setNameFr] = useState(category.name_fr);
  const [nameEn, setNameEn] = useState(category.name_en || '');
  const [sizeType, setSizeType] = useState(category.size_type);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const dirty = nameFr !== category.name_fr || nameEn !== (category.name_en || '') || sizeType !== category.size_type;

  const call = async (method, body) => {
    const response = await fetch(`${API_URL}/categories/${category.id}`, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Action impossible.');
  };

  const save = async () => {
    setBusy(true); setMsg('');
    try {
      await call('PATCH', { name_fr: nameFr, name_en: nameEn, size_type: sizeType });
      setMsg('Enregistré ✓');
      onChanged();
    } catch (err) { setMsg(`⚠️ ${err.message}`); } finally { setBusy(false); }
  };

  const remove = async () => {
    if (!window.confirm(`Supprimer la catégorie « ${category.name_fr} » ?`)) return;
    setBusy(true); setMsg('');
    try {
      await call('DELETE');
      onChanged();
    } catch (err) { setMsg(`⚠️ ${err.message}`); } finally { setBusy(false); }
  };

  const field = 'w-full min-w-0 rounded-md border border-zinc-200 bg-white px-2 py-1.5 text-xs focus:border-red-600/30 focus:outline-none';
  return (
    <div className="space-y-1.5 rounded-lg border border-zinc-200 p-2">
      <div className="grid grid-cols-2 gap-2">
        <input value={nameFr} onChange={(e) => setNameFr(e.target.value)} className={field} placeholder="Nom (français)" />
        <input value={nameEn} onChange={(e) => setNameEn(e.target.value)} className={field} placeholder="Name (English)" />
      </div>
      <div className="flex items-center gap-2">
        <select value={sizeType} onChange={(e) => setSizeType(e.target.value)} className={`${field} flex-1`}>
          {Object.entries(SIZE_TYPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <button type="button" disabled={!dirty || busy} onClick={save} className="rounded-md bg-zinc-950 px-3 py-1.5 text-[10px] font-bold uppercase text-white hover:bg-red-600 disabled:opacity-30 cursor-pointer">OK</button>
        <button type="button" disabled={busy} onClick={remove} aria-label="Supprimer la catégorie" className="rounded-md px-1.5 text-sm text-zinc-400 hover:bg-red-50 hover:text-red-600 cursor-pointer">🗑️</button>
      </div>
      {msg && <p className={`text-[11px] ${msg.startsWith('⚠️') ? 'text-red-600' : 'text-emerald-700'}`}>{msg}</p>}
    </div>
  );
}

function CategoriesManager({ token }) {
  const { categories, refresh } = useCategories();
  const [nameFr, setNameFr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [sizeType, setSizeType] = useState('color');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const create = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg('');
    try {
      const response = await fetch(`${API_URL}/categories/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name_fr: nameFr, name_en: nameEn, size_type: sizeType }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Création impossible.');
      setNameFr(''); setNameEn('');
      setMsg('Catégorie créée ✓ Elle est déjà disponible dans la liste « Catégorie » ci-dessous.');
      refresh();
    } catch (err) { setMsg(`⚠️ ${err.message}`); } finally { setBusy(false); }
  };

  const field = 'w-full min-w-0 rounded-md border border-zinc-200 bg-white px-2 py-1.5 text-xs focus:border-red-600/30 focus:outline-none';
  return (
    <details className="mb-4 rounded-xl border border-zinc-200 bg-stone-50/50 p-3">
      <summary className="cursor-pointer text-[11px] font-bold uppercase tracking-wider text-zinc-700">🗂️ Gérer les catégories ({categories.length})</summary>
      <div className="mt-3 space-y-2">
        {categories.filter((c) => c.id).map((c) => (
          <CategoryRow key={`${c.id}-${c.name_fr}-${c.name_en}-${c.size_type}`} category={c} token={token} onChanged={refresh} />
        ))}
        <form onSubmit={create} className="space-y-1.5 border-t border-dashed border-zinc-300 pt-3">
          <p className="text-[10px] font-bold uppercase text-zinc-400">Nouvelle catégorie</p>
          <div className="grid grid-cols-2 gap-2">
            <input required minLength={2} value={nameFr} onChange={(e) => setNameFr(e.target.value)} className={field} placeholder="Nom (ex : Casquettes)" />
            <input value={nameEn} onChange={(e) => setNameEn(e.target.value)} className={field} placeholder="Name (ex: Caps)" />
          </div>
          <select value={sizeType} onChange={(e) => setSizeType(e.target.value)} className={field}>
            {Object.entries(SIZE_TYPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <button type="submit" disabled={busy} className="w-full rounded-md border border-zinc-300 py-1.5 text-[10px] font-bold uppercase text-zinc-700 hover:border-zinc-950 cursor-pointer">+ Créer la catégorie</button>
        </form>
        {msg && <p className={`text-[11px] ${msg.startsWith('⚠️') ? 'text-red-600' : 'text-emerald-700'}`}>{msg}</p>}
      </div>
    </details>
  );
}

export default function Dashboard() {
  const { categories, sizeTypeOf, categoryName } = useCategories();
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]); // 🧾 État réactif pour stocker le registre logistique
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // États pour le formulaire de création de produit
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [priceCad, setPriceCad] = useState('');
  const [category, setCategory] = useState('chaussures');
  const [photos, setPhotos] = useState([]); // adresses des photos envoyées ; la première = photo principale
  const [material, setMaterial] = useState('');
  const [origin, setOrigin] = useState('Fait main à Douala, Cameroun');
  const [nameEn, setNameEn] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [materialEn, setMaterialEn] = useState('');
  const [originEn, setOriginEn] = useState('Handmade in Douala, Cameroon');
  const [uploading, setUploading] = useState(false);
  const [variants, setVariants] = useState([{ size: 42, color: '', stock: 5 }]);
  const sizeType = sizeTypeOf(category);
  const blankVariant = (type) => ({ size: type === 'shoe' ? 42 : type === 'waist' ? 90 : '', color: '', stock: 5 });
  // Changer de catégorie remet les lignes de taille à zéro (les types de taille diffèrent)
  const handleCategoryChange = (slug) => {
    setCategory(slug);
    setVariants([blankVariant(sizeTypeOf(slug))]);
  };

  const [editing, setEditing] = useState(null); // article en cours de modification
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  useEffect(() => {
    if (!token) {
      alert("🚫 Accès refusé. Veuillez vous connecter avec votre compte Admin.");
      navigate('/auth');
      return;
    }
    fetchAdminData();
  }, [token]);

  // Extraction simultanée des stocks d'articles et du carnet logistique Postes Canada depuis PostgreSQL
  const fetchAdminData = async () => {
    try {
      setLoading(true);
      setError('');
      
      // A) Lecture des produits du catalogue public
      const prodResponse = await fetch(`${API_URL}/products/`);
      if (!prodResponse.ok) throw new Error("Erreur de chargement de l'inventaire.");
      const prodData = await prodResponse.json();
      setProducts(prodData);

      // B) Lecture de l'historique des factures de commandes
      const orderResponse = await fetch(`${API_URL}/payments/admin/orders`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (orderResponse.ok) {
        const orderData = await orderResponse.json();
        setOrders(orderData);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // 🗑️ ACTION INDÉPENDANTE 1 : Retirer un article de la boutique (Sans détruire l'historique des ventes)
  const handleDeleteProduct = async (productId) => {
    if (!window.confirm("🗑️ Êtes-vous sûr de vouloir supprimer définitivement ce modèle du catalogue canadien ?")) return;
    try {
      const response = await fetch(`${API_URL}/products/${productId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error("Échec de la suppression.");
      alert("✓ Modèle retiré de la vitrine avec succès.");
      fetchAdminData(); 
    } catch (err) {
      alert(`⚠️ Erreur : ${err.message}`);
    }
  };

  // 💥 ACTION INDÉPENDANTE 2 : Purge totale des tables (Uniquement pour la maintenance à zéro)
  const handlePurgeAllHistory = async () => {
    if (!window.confirm("⚠️ ATTENTION ACTION CRITIQUE : Voulez-vous supprimer l'INTÉGRALITÉ du catalogue et remettre l'Atelier a zéro ?")) return;
    try {
      const response = await fetch(`${API_URL}/products/purge/all-history?confirm=PURGE-TOUT`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error("Échec de la purge globale.");
      alert("💥 Tout l'inventaire a été balayé. Base de données à zéro.");
      fetchAdminData();
    } catch (err) {
      alert(`⚠️ Erreur : ${err.message}`);
    }
  };
  // Synchronisation Cloud Storage : envoi d'une ou plusieurs photos sur Cloudinary
  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = ''; // permet de choisir de nouveau le même fichier
    if (files.length === 0) return;

    const room = MAX_PHOTOS - photos.length;
    if (room <= 0) {
      alert(`Maximum ${MAX_PHOTOS} photos par article.`);
      return;
    }

    setUploading(true);
    const uploaded = [];
    try {
      for (const file of files.slice(0, room)) {
        const formData = new FormData();
        formData.append('file', file);
        const response = await fetch(`${API_URL}/uploads/image`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` },
          body: formData
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.detail || "Échec de l'envoi de l'image.");
        uploaded.push(data.image_url);
      }
      if (files.length > room) alert(`Seules ${room} photo(s) ont été ajoutées (maximum ${MAX_PHOTOS}).`);
    } catch (err) {
      alert(`⚠️ Erreur image : ${err.message}`);
    } finally {
      if (uploaded.length > 0) setPhotos((previous) => [...previous, ...uploaded]);
      setUploading(false);
    }
  };

  const removePhoto = (index) => setPhotos((previous) => previous.filter((_, i) => i !== index));
  const makeMainPhoto = (index) =>
    setPhotos((previous) => [previous[index], ...previous.filter((_, i) => i !== index)]);

  const handleAddVariant = () => {
    setVariants([...variants, blankVariant(sizeType)]);
  };

  // Retire une ligne ajoutée par erreur (il en reste toujours au moins une)
  const handleRemoveVariant = (index) => {
    setVariants((list) => (list.length > 1 ? list.filter((_, i) => i !== index) : list));
  };

  const handleVariantChange = (index, field, value) => {
    const newVariants = [...variants];
    newVariants[index][field] = value;
    setVariants(newVariants);
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const formattedVariants = variants.map(v => ({
      size: sizeType === 'shoe' || sizeType === 'waist' ? parseInt(v.size) : null,
      color: sizeType === 'color' ? v.color : null,
      stock: parseInt(v.stock)
    }));

    try {
      const response = await fetch(`${API_URL}/products/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({
          name,
          description,
          price_cad: parseFloat(priceCad),
          image_url: photos[0] || 'https://unsplash.com',
          gallery: photos.slice(1),
          material: material.trim(),
          origin: origin.trim(),
          name_en: nameEn.trim(),
          description_en: descriptionEn.trim(),
          material_en: materialEn.trim(),
          origin_en: originEn.trim(),
          category,
          is_active: true,
          variants: formattedVariants
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Erreur de création de l'article.");

      alert('🎉 Nouvelle confection ajoutée au catalogue canadien !');
      setName(''); setDescription(''); setPriceCad(''); setPhotos([]); setMaterial('');
      setNameEn(''); setDescriptionEn(''); setMaterialEn('');
      setVariants([{ size: 42, color: '', stock: 5 }]);
      fetchAdminData(); 
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="max-w-[92rem] mx-auto px-3 sm:px-6 py-6 md:py-12 font-sans grid grid-cols-1 xl:grid-cols-4 gap-8">
      
      {/* 🛠️ PANNEAU A : LE FORMULAIRE DE CRÉATION (À gauche) */}
      <div className="xl:col-span-1 bg-white p-4 sm:p-6 rounded-2xl border border-zinc-100 shadow-sm h-fit">
        <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-900 border-b border-zinc-100 pb-3 mb-4">⚒️ Ajouter une confection</h3>
        <CategoriesManager token={token} />
        <form onSubmit={handleProductSubmit} className="space-y-4">
          <div>
            <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1">Nom du modèle</label>
            <input type="text" required value={name} onChange={e => setName(e.target.value)} className="w-full bg-stone-50/50 border border-zinc-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-red-600/30" placeholder="Mocassin Croco Noir" />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1">Description</label>
            <textarea required value={description} onChange={e => setDescription(e.target.value)} className="w-full bg-stone-50/50 border border-zinc-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-red-600/30 h-16" placeholder="Détails du cuir et finitions..." />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1">Prix (CAD)</label>
              <input type="number" step="0.01" required value={priceCad} onChange={e => setPriceCad(e.target.value)} className="w-full bg-stone-50/50 border border-zinc-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-red-600/30" placeholder="240.00" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1">Catégorie</label>
              <select value={category} onChange={e => handleCategoryChange(e.target.value)} className="w-full bg-stone-50/50 border border-zinc-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-red-600/30">
                {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name_fr}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2">
            <div>
              <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1">Matière</label>
              <input type="text" value={material} onChange={e => setMaterial(e.target.value)} className="w-full bg-stone-50/50 border border-zinc-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-red-600/30" placeholder="100 % cuir véritable pleine fleur" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1">Origine</label>
              <input type="text" value={origin} onChange={e => setOrigin(e.target.value)} className="w-full bg-stone-50/50 border border-zinc-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-red-600/30" placeholder="Fait main à Douala, Cameroun" />
            </div>
          </div>
          <details className="rounded-lg border border-zinc-200 p-2">
            <summary className="cursor-pointer text-[11px] font-semibold text-zinc-600">🇬🇧 Version anglaise (facultatif)</summary>
            <div className="mt-2 space-y-2">
              <input type="text" value={nameEn} onChange={e => setNameEn(e.target.value)} className="w-full bg-stone-50/50 border border-zinc-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-red-600/30" placeholder="Name — Black croc moccasin" />
              <textarea value={descriptionEn} onChange={e => setDescriptionEn(e.target.value)} className="w-full bg-stone-50/50 border border-zinc-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-red-600/30 h-16" placeholder="Description in English…" />
              <input type="text" value={materialEn} onChange={e => setMaterialEn(e.target.value)} className="w-full bg-stone-50/50 border border-zinc-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-red-600/30" placeholder="Material — Full-grain leather" />
              <input type="text" value={originEn} onChange={e => setOriginEn(e.target.value)} className="w-full bg-stone-50/50 border border-zinc-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-red-600/30" placeholder="Origin — Handmade in Douala, Cameroon" />
            </div>
          </details>
          <div>
            <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1">Photos de la pièce ({photos.length}/{MAX_PHOTOS})</label>
            <input type="file" accept="image/*" multiple disabled={uploading || photos.length >= MAX_PHOTOS} onChange={handleImageUpload} className="w-full text-[10px] text-zinc-400" />
            {uploading && <p className="mt-1 text-[10px] text-zinc-400 animate-pulse">Envoi en cours…</p>}
            {photos.length > 0 && (
              <div className="mt-2 grid grid-cols-3 gap-2">
                {photos.map((url, index) => (
                  <div key={url} className="relative aspect-[4/5] overflow-hidden rounded-lg border border-zinc-200 bg-stone-50">
                    <img src={url} alt="" className="h-full w-full object-cover" />
                    {index === 0 ? (
                      <span className="absolute left-1 top-1 rounded bg-zinc-950 px-1.5 py-0.5 text-[8px] font-bold uppercase text-white">Principale</span>
                    ) : (
                      <button type="button" onClick={() => makeMainPhoto(index)} className="absolute left-1 top-1 rounded bg-white/90 px-1.5 py-0.5 text-[8px] font-bold uppercase text-zinc-800">★ Principale</button>
                    )}
                    <button type="button" onClick={() => removePhoto(index)} aria-label="Retirer la photo" className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-white/90 text-xs text-red-600">✕</button>
                  </div>
                ))}
              </div>
            )}
            <p className="mt-1 text-[10px] text-zinc-400">Conseil : 4 photos sur fond clair (face, côté, dessous, détail du cuir).</p>
          </div>
          <div className="pt-2">
            <div className="flex justify-between items-center mb-1">
              <label className="text-[10px] font-bold uppercase text-zinc-400">Variantes & Stocks</label>
              <button type="button" onClick={handleAddVariant} className="text-[10px] text-red-600 font-bold hover:underline">+ Nouvelle variante</button>
            </div>
            <div className="space-y-1.5 max-h-48 overflow-y-auto overflow-x-hidden pr-1">
              {variants.map((v, index) => (
                <div key={index} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2 bg-stone-50/50 p-2 rounded-xl border border-zinc-100">
                  {sizeType === 'none' ? (
                    <span className="px-1 text-[11px] text-zinc-500">Taille unique</span>
                  ) : (
                    <input type={sizeType === 'color' ? 'text' : 'number'} required value={sizeType === 'color' ? v.color : v.size} onChange={e => handleVariantChange(index, sizeType === 'color' ? 'color' : 'size', e.target.value)} className="w-full min-w-0 bg-white border border-zinc-200 rounded-md px-2 py-1 text-[11px]" placeholder={sizeType === 'color' ? 'Noir' : sizeType === 'waist' ? '90 (cm)' : '42'} />
                  )}
                  <input type="number" required value={v.stock} onChange={e => handleVariantChange(index, 'stock', e.target.value)} className="w-full min-w-0 bg-white border border-zinc-200 rounded-md px-2 py-1 text-[11px]" placeholder="5" />
                  <button type="button" onClick={() => handleRemoveVariant(index)} disabled={variants.length <= 1} aria-label="Retirer cette ligne" title={variants.length <= 1 ? 'Il faut au moins une ligne' : 'Retirer cette ligne'} className="rounded-md px-1.5 py-1 text-sm text-zinc-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-zinc-400 cursor-pointer">🗑️</button>
                </div>
              ))}
            </div>
          </div>
          <button type="submit" disabled={uploading} className="w-full bg-zinc-950 hover:bg-red-600 text-white font-medium py-3 rounded-xl text-xs uppercase tracking-wider transition-all duration-300 shadow-sm cursor-pointer mt-2">Enregistrer la pièce</button>
        </form>
      </div>

      {/* 📦 PANNEAU B : LE CATALOGUE CENTRAL DES CRÉATIONS (Au centre) */}
      <div className="xl:col-span-2 bg-white p-4 sm:p-6 rounded-2xl border border-zinc-100 shadow-sm h-fit">
        <div className="border-b border-zinc-100 pb-3 mb-4 flex flex-wrap gap-2 justify-between items-center">
          <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-900">📦 Catalogue des Souliers & Sacs</h3>
          <button onClick={handlePurgeAllHistory} className="text-[9px] bg-red-50 hover:bg-red-600 text-red-600 hover:text-white border border-red-100 px-2.5 py-1 rounded-md uppercase tracking-wider font-bold transition-all duration-300">💥 Purger Tout</button>
        </div>
        
        {loading ? (
          <div className="text-center py-12 text-xs tracking-widest text-zinc-400 uppercase animate-pulse">Extraction de l'inventaire...</div>
        ) : (
          <div className="divide-y divide-zinc-100 max-h-[65vh] overflow-y-auto pr-2">
            {products.map(product => (
              <div key={product.id} className="py-3 flex flex-wrap sm:flex-nowrap items-center gap-y-2 text-xs hover:bg-stone-50/40 px-2 rounded-xl transition-colors">
                <div className="h-12 w-12 shrink-0 bg-zinc-50 border rounded-lg overflow-hidden flex items-center justify-center p-1"><img src={product.image_url} alt="" className="max-h-full max-w-full object-contain" /></div>
                <div className="flex-1 min-w-0 pl-3"><h4 className="font-medium text-zinc-800 truncate">{product.name}</h4><span className="text-[9px] uppercase tracking-wider text-zinc-400">{categoryName(product.category) || product.category}</span></div>
                
                <div className="order-last sm:order-none w-full sm:w-36 space-y-0.5 text-right sm:pr-4">
                  {product.variants && product.variants.map(v => (
                    <div key={v.id} className="flex justify-between text-[10px] bg-stone-50/50 px-1.5 py-0.5 rounded border border-zinc-100/50">
                      <span className="text-zinc-400">{(() => { const st = sizeTypeOf(product.category); return st === 'color' ? v.color : st === 'waist' ? `${v.size} cm` : st === 'none' ? 'Unique' : `T:${v.size}`; })()}</span>
                      <span className={v.stock <= 0 ? "text-red-500 font-bold" : "text-emerald-700 font-medium"}>{v.stock} u</span>
                    </div>
                  ))}
                </div>

                <span className="font-semibold text-zinc-900 pr-2 sm:pr-4">{product.price_cad.toFixed(2)} $</span>
                <button onClick={() => setEditing(product)} className="text-zinc-400 hover:text-zinc-900 p-2 text-lg sm:text-sm cursor-pointer" aria-label="Modifier">✏️</button>
                <button onClick={() => handleDeleteProduct(product.id)} className="text-zinc-400 hover:text-red-600 p-2 text-lg sm:text-sm cursor-pointer" aria-label="Supprimer">🗑️</button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 🚚 PANNEAU C : LE REGISTRE DES EXPÉDITIONS POSTES CANADA (À droite) */}
      <div className="order-first xl:order-none xl:col-span-1 bg-white p-4 sm:p-6 rounded-2xl border border-zinc-100 shadow-sm h-fit">
        <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-900 border-b border-zinc-100 pb-3 mb-4">🚚 Expéditions & Postes Canada</h3>
        <div className="divide-y divide-zinc-100 max-h-[65vh] overflow-y-auto pr-2">
          {orders.map(order => (
            <OrderShippingRow key={order.id} order={order} token={token} onRefresh={fetchAdminData} />
          ))}
          {orders.length === 0 && (
            <div className="text-center py-12 text-zinc-400 font-light text-[10px] uppercase tracking-widest">
              Aucun colis en attente de traitement.
            </div>
          )}
        </div>
      </div>


      <MediaManager token={token} />

      {editing && (
        <EditProductModal
          product={editing}
          token={token}
          onClose={() => setEditing(null)}
          onVariantsChanged={fetchAdminData}
          onSaved={() => {
            setEditing(null);
            fetchAdminData();
          }}
        />
      )}
    </div>
  );
}