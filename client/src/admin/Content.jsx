import { useEffect, useMemo, useState } from 'react';
import { adminApi } from '../api.js';
import ImageInput from './ImageInput.jsx';
import { formatDate } from '../components/ui.jsx';
import Icon from '../components/icons.jsx';

const PRODUCT_TYPES = [
  { value: 'parcelles', label: 'Parcelles viabilisées' },
  { value: 'maisons-residences', label: 'Maisons & Résidences' },
  { value: 'plateaux-residentiels', label: 'Plateaux résidentiels' },
  { value: 'plateaux-bureaux', label: 'Plateaux de bureaux' },
];
const PROJECT_TYPES = [
  { value: 'realises', label: 'Réalisation' },
  { value: 'en-cours', label: 'Projet en cours' },
  { value: 'a-venir', label: 'Projet à venir' },
  { value: 'reserves', label: 'Réserve foncière' },
];
const OFFER_TYPES = [
  { value: 'appels-offres', label: "Appel d'offres" },
  { value: 'stage', label: 'Offre de stage' },
  { value: 'plan-passation', label: 'Plan de passation de marché' },
  { value: 'cahier-charge', label: 'Cahier de charges' },
];
const GALLERY_CATEGORIES = ['Chantiers', 'Cérémonies', 'Activités', 'Autres'];

export const RESOURCES = {
  posts: {
    title: 'Actualités',
    description: 'Publiez, modifiez ou retirez les articles d’actualité du site.',
    endpoint: '/posts',
    singular: 'actualité',
    columns: [
      { key: 'title', label: 'Titre', strong: true },
      { key: 'category', label: 'Catégorie', badge: true },
      { key: 'published_at', label: 'Publication', format: 'date' },
      { key: 'published', label: 'Statut', format: 'published' },
    ],
    fields: [
      { name: 'title', label: 'Titre', type: 'text', required: true, full: true },
      { name: 'slug', label: 'Identifiant URL (facultatif)', type: 'text', hint: 'Laissez vide pour générer automatiquement à partir du titre.' },
      { name: 'category', label: 'Catégorie', type: 'text', default: 'Actualités' },
      { name: 'excerpt', label: 'Chapeau / résumé', type: 'textarea', full: true, rows: 2 },
      { name: 'content', label: 'Contenu', type: 'textarea', required: true, full: true, rows: 14, hint: 'Séparez les paragraphes par une ligne vide.' },
      { name: 'image_url', label: 'Image à la une', type: 'image', full: true },
      { name: 'published_at', label: 'Date de publication', type: 'datetime' },
      { name: 'published', label: 'Publié sur le site', type: 'checkbox', default: true },
    ],
  },
  products: {
    title: 'Produits',
    description: 'Parcelles viabilisées, maisons & résidences, plateaux résidentiels et plateaux de bureaux.',
    endpoint: '/products',
    singular: 'produit',
    columns: [
      { key: 'title', label: 'Titre', strong: true },
      { key: 'type', label: 'Type', options: PRODUCT_TYPES, badge: true },
      { key: 'location', label: 'Localisation' },
      { key: 'status', label: 'Statut' },
      { key: 'published', label: 'En ligne', format: 'published' },
    ],
    fields: [
      { name: 'type', label: 'Type de produit', type: 'select', options: PRODUCT_TYPES, required: true, default: 'parcelles' },
      { name: 'title', label: 'Titre', type: 'text', required: true },
      { name: 'slug', label: 'Identifiant URL (facultatif)', type: 'text' },
      { name: 'location', label: 'Localisation', type: 'text' },
      { name: 'site_id', label: 'Site associé', type: 'sites' },
      { name: 'status', label: 'Statut', type: 'text', default: 'Disponible' },
      { name: 'price', label: 'Prix (texte libre, ex. : 5 000 000 F CFA)', type: 'text', hint: 'Laissez vide pour afficher « nous consulter ».' },
      { name: 'surface', label: 'Superficie', type: 'text' },
      { name: 'description', label: 'Description', type: 'textarea', full: true, rows: 4 },
      { name: 'features', label: 'Points forts (séparés par des virgules)', type: 'text', full: true },
      { name: 'image_url', label: 'Image', type: 'image', full: true },
      { name: 'sort', label: 'Ordre d’affichage', type: 'number', default: 0 },
      { name: 'published', label: 'En ligne', type: 'checkbox', default: true },
    ],
  },
  projects: {
    title: 'Projets',
    description: 'Réalisations, projets en cours, projets à venir et réserves foncières.',
    endpoint: '/projects',
    singular: 'projet',
    columns: [
      { key: 'title', label: 'Titre', strong: true },
      { key: 'type', label: 'Rubrique', options: PROJECT_TYPES, badge: true },
      { key: 'location', label: 'Lieu' },
      { key: 'sort', label: 'Ordre' },
      { key: 'published', label: 'En ligne', format: 'published' },
    ],
    fields: [
      { name: 'type', label: 'Rubrique', type: 'select', options: PROJECT_TYPES, required: true, default: 'realises' },
      { name: 'title', label: 'Titre', type: 'text', required: true },
      { name: 'slug', label: 'Identifiant URL (facultatif)', type: 'text' },
      { name: 'location', label: 'Lieu', type: 'text' },
      { name: 'category', label: 'Zone (ex. : Ouagadougou, Province)', type: 'text' },
      { name: 'sort', label: 'Ordre d’affichage', type: 'number', default: 0 },
      { name: 'description', label: 'Description', type: 'textarea', full: true, rows: 4 },
      { name: 'image_url', label: 'Image', type: 'image', full: true },
      { name: 'published', label: 'En ligne', type: 'checkbox', default: true },
    ],
  },
  gallery: {
    title: 'Galerie',
    description: 'Gérez les photos de la galerie et leurs catégories.',
    endpoint: '/gallery',
    singular: 'photo',
    columns: [
      { key: 'title', label: 'Titre', strong: true },
      { key: 'category', label: 'Catégorie', badge: true },
      { key: 'sort', label: 'Ordre' },
      { key: 'image_url', label: 'Aperçu', format: 'thumb' },
    ],
    fields: [
      { name: 'title', label: 'Titre', type: 'text', required: true, full: true },
      { name: 'category', label: 'Catégorie', type: 'text', required: true, list: GALLERY_CATEGORIES, default: 'Autres', hint: 'Catégories existantes : Chantiers, Cérémonies, Activités, Autres.' },
      { name: 'sort', label: 'Ordre d’affichage', type: 'number', default: 0 },
      { name: 'image_url', label: 'Image', type: 'image', required: true, full: true },
    ],
  },
  offers: {
    title: 'Offres',
    description: 'Appels d’offres, offres de stage, plans de passation et cahiers de charges.',
    endpoint: '/offers',
    singular: 'offre',
    columns: [
      { key: 'title', label: 'Titre', strong: true },
      { key: 'type', label: 'Type', options: OFFER_TYPES, badge: true },
      { key: 'reference', label: 'Référence' },
      { key: 'deadline', label: 'Date limite', format: 'date' },
      { key: 'status', label: 'Statut', format: 'offerStatus' },
    ],
    fields: [
      { name: 'type', label: 'Type', type: 'select', options: OFFER_TYPES, required: true, default: 'appels-offres' },
      { name: 'title', label: 'Titre', type: 'text', required: true, full: true },
      { name: 'reference', label: 'Référence', type: 'text' },
      { name: 'department', label: 'Département (stages)', type: 'text' },
      { name: 'contract_type', label: 'Type de contrat (stages)', type: 'text' },
      { name: 'deadline', label: 'Date limite', type: 'date' },
      { name: 'status', label: 'Statut', type: 'select', options: [{ value: 'Actif', label: 'Actif' }, { value: 'Cloture', label: 'Clôturé' }], default: 'Actif' },
      { name: 'published_at', label: 'Date de publication', type: 'datetime' },
      { name: 'description', label: 'Description', type: 'textarea', full: true, rows: 4 },
      { name: 'file_url', label: 'Document (PDF)', type: 'image', accept: 'application/pdf,.pdf', full: true, hint: 'Document à télécharger par les visiteurs.' },
      { name: 'published', label: 'En ligne', type: 'checkbox', default: true },
    ],
  },
  pages: {
    title: 'Pages institutionnelles',
    description: 'Modifiez le contenu des pages Présentation, Mot du DG, Qualité et RSE.',
    endpoint: '/pages',
    singular: 'page',
    columns: [
      { key: 'title', label: 'Titre', strong: true },
      { key: 'slug', label: 'Page' },
      { key: 'updated_at', label: 'Mise à jour', format: 'date' },
    ],
    fields: [
      { name: 'title', label: 'Titre', type: 'text', required: true, full: true },
      { name: 'subtitle', label: 'Sous-titre', type: 'text', full: true },
      { name: 'intro', label: 'Introduction', type: 'textarea', full: true, rows: 3 },
      { name: 'body', label: 'Contenu (un paragraphe par ligne)', type: 'textarea', full: true, rows: 16 },
      { name: 'image_url', label: 'Image', type: 'image', full: true },
      { name: 'pdf_url', label: 'Document PDF (facultatif)', type: 'image', accept: 'application/pdf,.pdf', full: true },
    ],
  },
  sites: {
    title: 'Sites',
    description: 'Liste des sites proposés dans les formulaires et le catalogue.',
    endpoint: '/sites',
    singular: 'site',
    columns: [
      { key: 'sort', label: 'Ordre' },
      { key: 'code', label: 'Code', strong: true },
      { key: 'name', label: 'Nom du site' },
    ],
    fields: [
      { name: 'code', label: 'Code', type: 'text', required: true, hint: 'Ex. : A, AA, BA, D1, G, SLM…' },
      { name: 'name', label: 'Nom du site', type: 'text', required: true },
      { name: 'sort', label: 'Ordre d’affichage', type: 'number', default: 0 },
    ],
  },
  dossiers: {
    title: 'Dossiers clients',
    description: 'Dossiers de référence consultés par le suivi des titres et la demande de solde.',
    endpoint: '/dossiers',
    singular: 'dossier',
    columns: [
      { key: 'dossier_number', label: 'N° dossier', strong: true },
      { key: 'holder_name', label: 'Titulaire' },
      { key: 'site_code', label: 'Site' },
      { key: 'title_status', label: 'Statut du titre' },
      { key: 'balance', label: 'Solde (F CFA)', format: 'number' },
    ],
    fields: [
      { name: 'dossier_number', label: 'Numéro de dossier', type: 'text', required: true },
      { name: 'holder_name', label: 'Titulaire', type: 'text', required: true },
      { name: 'identity_number', label: 'N° pièce d’identité', type: 'text' },
      { name: 'site_code', label: 'Site', type: 'sites' },
      { name: 'section', label: 'Section', type: 'text' },
      { name: 'lot', label: 'Lot', type: 'text' },
      { name: 'parcel_number', label: 'N° de parcelle', type: 'text' },
      { name: 'balance', label: 'Solde restant (F CFA)', type: 'number', default: 0 },
      { name: 'title_status', label: 'Statut du titre', type: 'text', default: 'En cours de traitement', full: true },
      { name: 'title_steps', label: 'Étapes du dossier (JSON)', type: 'json', full: true, rows: 6, hint: 'Tableau JSON : [{"label":"Souscription","done":true,"date":"2024-01-10"}]' },
    ],
  },
};

function toInput(field, record, sites) {
  const v = record ? record[field.name] : undefined;
  if (field.type === 'checkbox') return v === undefined ? Boolean(field.default) : Boolean(v);
  if (record) {
    if (v === null || v === undefined) return '';
    if (field.type === 'datetime') return new Date(v).toISOString().slice(0, 16);
    if (field.type === 'date') return new Date(v).toISOString().slice(0, 10);
    if (field.type === 'json') return JSON.stringify(v, null, 2);
    if (field.name === 'site_id') return siteIdOf(record, sites);
    if (field.type === 'sites') return record.site_code || '';
    if (Array.isArray(v)) return v.join(', ');
    return String(v);
  }
  if (field.type === 'json') return field.default !== undefined ? JSON.stringify(field.default, null, 2) : '[]';
  if (field.default !== undefined) return String(field.default);
  return field.type === 'checkbox' ? false : field.type === 'sites' ? '' : '';
}

function siteIdOf(record, sites) {
  if (!record) return '';
  if (record.site_id) return String(record.site_id);
  if (record.site_code) {
    const s = (sites || []).find((x) => x.code === record.site_code);
    return s ? String(s.id) : '';
  }
  return '';
}

function toPayload(fields, values, sites) {
  const payload = {};
  for (const f of fields) {
    const raw = values[f.name];
    if (f.type === 'checkbox') payload[f.name] = Boolean(raw);
    else if (f.type === 'number') payload[f.name] = raw === '' || raw === null || raw === undefined ? null : Number(raw);
    else if (f.type === 'datetime' || f.type === 'date') payload[f.name] = raw ? new Date(raw).toISOString() : '';
    else if (f.type === 'json') {
      try { payload[f.name] = raw ? JSON.parse(raw) : []; } catch { throw new Error(`Le champ « ${f.label} » contient un JSON invalide.`); }
    } else if (f.type === 'sites') {
      payload[f.name] = raw === '' || raw === null || raw === undefined ? null : raw;
    } else payload[f.name] = raw ?? '';
  }
  return payload;
}

function renderCell(col, row) {
  const value = row[col.key];
  if (col.format === 'date') return formatDate(value);
  if (col.format === 'published') return <span className={`badge ${value ? 'green' : 'grey'}`}>{value ? 'Publié' : 'Brouillon'}</span>;
  if (col.format === 'offerStatus') return <span className={`badge ${value === 'Actif' ? 'green' : 'grey'}`}>{value === 'Actif' ? 'Actif' : 'Clôturé'}</span>;
  if (col.format === 'thumb') return value ? <img src={value} alt="" style={{ width: 54, height: 38, objectFit: 'cover', borderRadius: 6 }} /> : '—';
  if (col.format === 'number') return Number(value || 0).toLocaleString('fr-FR');
  if (col.badge) {
    const label = col.options?.find((o) => o.value === value)?.label || value;
    return label ? <span className="badge blue">{label}</span> : '—';
  }
  if (col.strong) return <span className="cell-strong">{value || '—'}</span>;
  return value === null || value === undefined || value === '' ? '—' : String(value);
}

export default function ContentManager({ resourceKey, productTypeFilter, onClearFilter }) {
  const res = RESOURCES[resourceKey];
  const [rows, setRows] = useState([]);
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null); // { record, values }
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi(res.endpoint);
      setRows(data);
      if (res.fields.some((f) => f.type === 'sites')) {
        setSites(await adminApi('/sites'));
      } else {
        setSites([]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [resourceKey, productTypeFilter]);

  const filtered = useMemo(() => {
    let result = rows;
    if (productTypeFilter && resourceKey === 'products') {
      result = result.filter((r) => r.type === productTypeFilter);
    }
    const q = search.trim().toLowerCase();
    if (q) {
      result = result.filter((r) => res.columns.some((c) => String(r[c.key] ?? '').toLowerCase().includes(q)) || String(r.title || r.dossier_number || '').toLowerCase().includes(q));
    }
    return result;
  }, [rows, search, res.columns, productTypeFilter, resourceKey]);

  function openCreate() {
    const values = {};
    for (const f of res.fields) values[f.name] = toInput(f, null, sites);
    if (productTypeFilter && resourceKey === 'products') {
      values.type = productTypeFilter;
    }
    setFormError('');
    setEditing({ record: null, values });
  }

  function openEdit(record) {
    const values = {};
    for (const f of res.fields) values[f.name] = toInput(f, record, sites);
    setFormError('');
    setEditing({ record, values });
  }

  function setValue(name, value) {
    setEditing((e) => ({ ...e, values: { ...e.values, [name]: value } }));
  }

  async function save(e) {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const payload = toPayload(res.fields, editing.values, sites);
      if (editing.record) {
        await adminApi(`${res.endpoint}/${editing.record.id}`, { method: 'PUT', body: payload });
        setNotice(`${res.singular[0].toUpperCase()}${res.singular.slice(1)} mis à jour.`);
      } else {
        await adminApi(res.endpoint, { method: 'POST', body: payload });
        setNotice(`${res.singular[0].toUpperCase()}${res.singular.slice(1)} ajouté.`);
      }
      setEditing(null);
      await load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(record) {
    const label = record.title || record.dossier_number || `#${record.id}`;
    if (!window.confirm(`Supprimer définitivement « ${label} » ?`)) return;
    try {
      await adminApi(`${res.endpoint}/${record.id}`, { method: 'DELETE' });
      setNotice('Élément supprimé.');
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="panel">
        <div className="panel-head">
          <div>
            <h2>{res.title}</h2>
            <p>{res.description}</p>
          </div>
          {resourceKey !== 'pages' && (
            <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>+ Ajouter un{res.singular.startsWith('a') || res.singular.startsWith('o') ? '' : 'e'} {res.singular}</button>
          )}
        </div>
        {notice && <div className="alert success" style={{ marginBottom: 14 }}>{notice}</div>}
        {error && <div className="alert error" style={{ marginBottom: 14 }}>{error}</div>}
        <div className="toolbar">
          <input type="search" placeholder="Rechercher…" value={search} onChange={(e) => setSearch(e.target.value)} />
          {productTypeFilter && resourceKey === 'products' && (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => onClearFilter && onClearFilter()}>Effacer le filtre</button>
          )}
          <span className="cell-sub">{filtered.length} élément(s)</span>
          <button type="button" className="btn btn-outline btn-sm" onClick={load}>Rafraîchir</button>
        </div>
        {loading ? <div className="loading"><div className="spinner" />Chargement…</div> : (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  {res.columns.map((c) => <th key={c.key}>{c.label}</th>)}
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && (
                  <tr><td colSpan={res.columns.length + 1} style={{ textAlign: 'center', color: 'var(--muted)', padding: 26 }}>Aucun élément.</td></tr>
                )}
                {filtered.map((row) => (
                  <tr key={row.id}>
                    {res.columns.map((c) => <td key={c.key}>{renderCell(c, row)}</td>)}
                    <td className="actions">
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => openEdit(row)}>Modifier</button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(row)}>Supprimer</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setEditing(null); }}>
          <div className="modal" role="dialog" aria-modal="true">
            <div className="modal-head">
              <div>
                <h2>{editing.record ? 'Modifier' : 'Ajouter'} — {res.singular}</h2>
                <span className="cell-sub">{editing.record ? (editing.record.title || editing.record.dossier_number || `#${editing.record.id}`) : 'Nouvel élément'}</span>
              </div>
              <button type="button" className="modal-close" onClick={() => setEditing(null)} aria-label="Fermer"><Icon name="x" size={20} /></button>
            </div>
            {formError && <div className="alert error">{formError}</div>}
            <form onSubmit={save}>
              <div className="form-grid">
                {res.fields.map((f) => (
                  <div key={f.name} className={`field${f.full || f.type === 'textarea' || f.type === 'image' || f.type === 'json' ? ' full' : ''}`}>
                    <label>{f.label}{f.required && <span className="req">*</span>}</label>
                    {f.type === 'textarea' && (
                      <textarea rows={f.rows || 4} value={editing.values[f.name]} onChange={(e) => setValue(f.name, e.target.value)} required={f.required} />
                    )}
                    {f.type === 'text' && (
                      <input type="text" value={editing.values[f.name]} onChange={(e) => setValue(f.name, e.target.value)} required={f.required} list={f.list ? `${f.name}-list` : undefined} />
                    )}
                    {f.type === 'text' && f.list && (
                      <datalist id={`${f.name}-list`}>{f.list.map((o) => <option key={o} value={o} />)}</datalist>
                    )}
                    {f.type === 'number' && (
                      <input type="number" step="any" value={editing.values[f.name]} onChange={(e) => setValue(f.name, e.target.value)} />
                    )}
                    {f.type === 'datetime' && (
                      <input type="datetime-local" value={editing.values[f.name]} onChange={(e) => setValue(f.name, e.target.value)} />
                    )}
                    {f.type === 'date' && (
                      <input type="date" value={editing.values[f.name]} onChange={(e) => setValue(f.name, e.target.value)} />
                    )}
                    {f.type === 'select' && (
                      <select value={editing.values[f.name]} onChange={(e) => setValue(f.name, e.target.value)} required={f.required}>
                        {!f.required && <option value="">—</option>}
                        {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    )}
                    {f.type === 'checkbox' && (
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 500, cursor: 'pointer' }}>
                        <input type="checkbox" checked={Boolean(editing.values[f.name])} onChange={(e) => setValue(f.name, e.target.checked)} style={{ width: 18, height: 18, accentColor: 'var(--green)' }} />
                        Oui
                      </label>
                    )}
                    {f.type === 'image' && (
                      <ImageInput value={editing.values[f.name]} onChange={(v) => setValue(f.name, v)} accept={f.accept || 'image/jpeg,image/png,image/webp,image/gif'} hint={f.hint} />
                    )}
                    {f.type === 'json' && (
                      <textarea rows={f.rows || 6} style={{ fontFamily: 'Consolas, monospace', fontSize: '0.84rem' }} value={editing.values[f.name]} onChange={(e) => setValue(f.name, e.target.value)} />
                    )}
                    {f.type === 'sites' && f.name !== 'site_id' && (
                      <select value={editing.values[f.name]} onChange={(e) => setValue(f.name, e.target.value)}>
                        <option value="">— Aucun —</option>
                        {sites.map((s) => <option key={s.id} value={resourceKey === 'dossiers' ? s.code : String(s.id)}>{s.name}</option>)}
                      </select>
                    )}
                    {f.name === 'site_id' && (
                      <select value={editing.values[f.name]} onChange={(e) => setValue(f.name, e.target.value)}>
                        <option value="">— Aucun —</option>
                        {sites.map((s) => <option key={s.id} value={String(s.id)}>{s.name}</option>)}
                      </select>
                    )}
                    {f.hint && f.type !== 'image' && <div className="hint">{f.hint}</div>}
                  </div>
                ))}
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</button>
                <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>Annuler</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
