import { useEffect, useState } from 'react';
import { adminApi } from '../api.js';
import ImageInput from './ImageInput.jsx';
import Icon from '../components/icons.jsx';

const SUBSCRIPTION_PRODUCTS = ['Parcelle', 'Plateau résidentiel', 'Plateau de bureau', 'Villa (Résidences DAFRA)'];
const PARCEL_TYPE_ICON_LABELS = { home: 'Maison', building: 'Immeuble', briefcase: 'Bureau', 'map-pin': 'Parcelle', layers: 'Plateau', grid: 'Grille', star: 'Étoile' };
const EMPTY_PARCEL_TYPE = { product: 'Parcelle', code: '', name: '', description: '', price: 0, image_url: '', icon: 'home', enabled: true, sort: 10 };
const PRODUCT_TYPE_MAP = { 'Parcelle': 'parcelles', 'Villa (Résidences DAFRA)': 'maisons-residences', 'Plateau résidentiel': 'plateaux-residentiels', 'Plateau de bureau': 'plateaux-bureaux' };

export default function ParcelTypesManager({ onGoToProducts }) {
  const [parcelTypes, setParcelTypes] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [parcelModal, setParcelModal] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [types, prods] = await Promise.all([
        adminApi('/parcel-types'),
        adminApi('/products'),
      ]);
      setParcelTypes(types || []);
      setProducts(prods || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function openNewParcel() {
    const maxSort = parcelTypes.reduce((m, t) => Math.max(m, Number(t.sort) || 0), 0);
    setParcelModal({ isNew: true, data: { ...EMPTY_PARCEL_TYPE, sort: maxSort + 1 } });
  }

  function openEditParcel(type) {
    setParcelModal({
      isNew: false,
      data: {
        ...EMPTY_PARCEL_TYPE,
        ...type,
        description: type.description || '',
        image_url: type.image_url || '',
        icon: PARCEL_TYPE_ICON_LABELS[type.icon] ? type.icon : 'home',
        sort: Number(type.sort) || 0,
        enabled: Boolean(type.enabled),
      },
    });
  }

  function updateParcel(field, value) {
    setParcelModal((m) => ({ ...m, data: { ...m.data, [field]: value } }));
  }

  async function saveParcel(e) {
    e.preventDefault();
    const data = parcelModal.data;
    if (!data.name.trim()) { setError('Le nom est obligatoire.'); return; }
    setSaving(true);
    setError('');
    const payload = {
      product: data.product,
      name: data.name.trim(),
      description: data.description,
      price: Number(data.price) || 0,
      image_url: data.image_url || '',
      icon: data.icon,
      enabled: Boolean(data.enabled),
      sort: Number(data.sort) || 0,
    };
    if (parcelModal.isNew && data.code.trim()) payload.code = data.code.trim();
    try {
      if (parcelModal.isNew) {
        await adminApi('/parcel-types', { method: 'POST', body: payload });
      } else {
        await adminApi(`/parcel-types/${data.id}`, { method: 'PUT', body: payload });
      }
      setParcelModal(null);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleParcel(type) {
    try {
      await adminApi(`/parcel-types/${type.id}`, { method: 'PUT', body: { enabled: !type.enabled } });
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function deleteParcel(type) {
    if (!window.confirm(`Supprimer "${type.name}" ?`)) return;
    try {
      await adminApi(`/parcel-types/${type.id}`, { method: 'DELETE' });
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  function productsForType(type) {
    const pt = PRODUCT_TYPE_MAP[type.product];
    if (!pt) return [];
    return products.filter((p) => p.type === pt);
  }

  if (loading) return <div className="panel"><p>Chargement…</p></div>;

  return (
    <div>
      {error && <div className="alert error">{error}</div>}

      <div className="panel">
        <div className="panel-head">
          <div>
            <h2>Types de parcelles</h2>
            <p>Types proposés au client lors de la souscription. Chaque type peut avoir une image illustrative et un prix.</p>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={openNewParcel}>
            <Icon name="home" size={16} /> Ajouter un type
          </button>
        </div>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr><th>Image</th><th>Ordre</th><th>Type de parcelle</th><th>Produit</th><th>Prix</th><th>État</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {parcelTypes.map((t) => (
                <tr key={t.id}>
                  <td>
                    {t.image_url ? (
                      <img src={t.image_url} alt={t.name} style={{ width: 48, height: 36, objectFit: 'cover', borderRadius: 6 }} />
                    ) : (
                      <span className="parcel-type-ico"><Icon name={t.icon || 'home'} size={18} /></span>
                    )}
                  </td>
                  <td>{t.sort}</td>
                  <td>
                    <div className="cell-strong">{t.name}</div>
                    {t.description && <div className="cell-sub">{t.description}</div>}
                  </td>
                  <td>{t.product}</td>
                  <td>{Number(t.price || 0).toLocaleString('fr-FR')} F CFA</td>
                  <td><span className={`badge ${t.enabled ? 'green' : 'grey'}`}>{t.enabled ? 'Activé' : 'Désactivé'}</span></td>
                  <td className="actions">
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => openEditParcel(t)}>Modifier</button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => toggleParcel(t)}>{t.enabled ? 'Désactiver' : 'Activer'}</button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => deleteParcel(t)}>Supprimer</button>
                  </td>
                </tr>
              ))}
              {parcelTypes.length === 0 && (
                <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--muted)', padding: 26 }}>Aucun type de parcelle. Ajoutez-en un.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {parcelTypes.map((t) => {
        const ps = productsForType(t);
        const pt = PRODUCT_TYPE_MAP[t.product];
        if (!pt) return null;
        return (
          <div key={t.id} className="panel" style={{ marginTop: 16 }}>
            <div className="panel-head">
              <div>
                <h2>Produits — {t.name}</h2>
                <p>Parcelles/plateaux associés à ce type ({ps.length}). Gérez les images et détails dans l'onglet Produits.</p>
              </div>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => onGoToProducts && onGoToProducts(pt)}>
                <Icon name="plus" size={16} /> Gérer les produits
              </button>
            </div>
            {ps.length === 0 ? (
              <p style={{ color: 'var(--muted)', padding: '12px 0' }}>Aucun produit pour ce type. Cliquez sur "Gérer les produits" pour en ajouter avec images.</p>
            ) : (
              <div className="table-wrap">
                <table className="data">
                  <thead>
                    <tr><th>Image</th><th>Titre</th><th>Localisation</th><th>Prix</th><th>Statut</th></tr>
                  </thead>
                  <tbody>
                    {ps.map((p) => (
                      <tr key={p.id}>
                        <td>
                          {p.image_url ? (
                            <img src={p.image_url} alt={p.title} style={{ width: 48, height: 36, objectFit: 'cover', borderRadius: 6 }} />
                          ) : (
                            <span style={{ color: 'var(--muted)' }}>—</span>
                          )}
                        </td>
                        <td className="cell-strong">{p.title}</td>
                        <td>{p.location}</td>
                        <td>{p.price || '—'}</td>
                        <td><span className={`badge ${p.published ? 'green' : 'grey'}`}>{p.published ? 'En ligne' : 'Hors ligne'}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })}

      {parcelModal && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setParcelModal(null); }}>
          <div className="modal" role="dialog" aria-modal="true">
            <div className="modal-head">
              <div>
                <h2>{parcelModal.isNew ? 'Ajouter un type de parcelle' : 'Modifier le type de parcelle'}</h2>
                <span className="cell-sub">Les modifications s'appliquent immédiatement sur le site public.</span>
              </div>
              <button type="button" className="modal-close" onClick={() => setParcelModal(null)} aria-label="Fermer"><Icon name="x" size={20} /></button>
            </div>
            <form onSubmit={saveParcel}>
              {error && <div className="alert error">{error}</div>}
              <div className="form-grid">
                <div className="field">
                  <label>Produit <span className="req">*</span></label>
                  <select value={parcelModal.data.product} onChange={(e) => updateParcel('product', e.target.value)}>
                    {SUBSCRIPTION_PRODUCTS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Ordre d'affichage</label>
                  <input type="number" step="1" value={parcelModal.data.sort} onChange={(e) => updateParcel('sort', e.target.value)} />
                </div>
                <div className="field full">
                  <label>Nom affiché <span className="req">*</span></label>
                  <input type="text" value={parcelModal.data.name} onChange={(e) => updateParcel('name', e.target.value)} required placeholder="Ex. Parcelle à usage d'habitation" />
                </div>
                {parcelModal.isNew && (
                  <div className="field full">
                    <label>Code technique (facultatif)</label>
                    <input type="text" value={parcelModal.data.code} onChange={(e) => updateParcel('code', e.target.value)} placeholder="Généré automatiquement si vide" />
                  </div>
                )}
                <div className="field full">
                  <label>Description affichée au client</label>
                  <textarea rows={3} value={parcelModal.data.description} onChange={(e) => updateParcel('description', e.target.value)} placeholder="Ex. Parcelle viabilisée destinée à la construction d'un logement." />
                </div>
                <div className="field full">
                  <label>Image du type de parcelle</label>
                  <ImageInput value={parcelModal.data.image_url} onChange={(v) => updateParcel('image_url', v)} hint="Image illustrative du type de parcelle (JPG, PNG, WebP)." />
                </div>
                <div className="field">
                  <label>Frais de souscription pour ce type (F CFA)</label>
                  <input type="number" step="1" min="0" value={parcelModal.data.price} onChange={(e) => updateParcel('price', e.target.value)} />
                  <div className="hint">Montant réglé par le client lors de la souscription pour ce type.</div>
                </div>
                <div className="field">
                  <label>Icône</label>
                  <select value={parcelModal.data.icon} onChange={(e) => updateParcel('icon', e.target.value)}>
                    {Object.entries(PARCEL_TYPE_ICON_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label className="pay-check">
                    <input type="checkbox" checked={parcelModal.data.enabled} onChange={(e) => updateParcel('enabled', e.target.checked)} />
                    Afficher ce type sur le site public
                  </label>
                </div>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Enregistrement…' : parcelModal.isNew ? 'Ajouter le type' : 'Enregistrer les modifications'}
                </button>
                <button type="button" className="btn btn-outline" onClick={() => setParcelModal(null)} disabled={saving}>Annuler</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}