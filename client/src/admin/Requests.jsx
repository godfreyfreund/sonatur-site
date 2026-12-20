import { useEffect, useMemo, useState } from 'react';
import { adminApi } from '../api.js';
import { PAYMENT_STATUS_CLASS, REQUEST_TYPE_LABELS, formatDate, formatMoney } from '../components/ui.jsx';
import Icon from '../components/icons.jsx';

const DATA_LABELS = {
  name: 'Nom et prénom(s)',
  lastName: 'Nom',
  firstName: 'Prénom(s)',
  email: 'Adresse e-mail',
  phone: 'Téléphone',
  subject: 'Sujet',
  message: 'Message',
  nature: 'Nature de la réclamation',
  identityNumber: "N° pièce d'identité",
  identityType: "Type de pièce d'identité",
  capacity: 'En qualité de',
  dossierNumber: 'N° de dossier saisi',
  site: 'Site',
  section: 'Section',
  lot: 'Lot',
  parcelNumber: 'N° de parcelle',
  description: 'Description',
  productType: 'Produit souhaité',
  parcelType: 'Type de parcelle',
  attachment_url: 'Pièce jointe',
  receipt_url: 'Quittance de solde',
  mode: 'Moyen de vérification',
  found: 'Dossier trouvé',
  dossier_number: 'Dossier concerné',
  site_name: 'Nom du site',
};

const STATUSES = ['Nouvelle', 'En cours', 'Traitée', 'Rejetée'];
const STATUS_CLASS = { Nouvelle: 'gold', 'En cours': 'blue', Traitée: 'green', Rejetée: 'red' };
const TYPES = Object.keys(REQUEST_TYPE_LABELS);

function statusBadge(status) {
  return <span className={`badge ${STATUS_CLASS[status] || 'grey'}`}>{status}</span>;
}

function summary(req) {
  const d = req.data || {};
  const parts = [];
  if (d.name) parts.push(d.name);
  if (d.firstName || d.lastName) parts.push(`${d.firstName || ''} ${d.lastName || ''}`.trim());
  if (d.productType) parts.push(d.productType);
  if (d.parcelType) parts.push(d.parcelType);
  if (d.dossier_number) parts.push(`Dossier ${d.dossier_number}`);
  if (d.subject) parts.push(d.subject);
  if (d.nature) parts.push(d.nature);
  return parts.join(' — ') || '—';
}

export default function RequestsManager({ focusType, onChanged }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [type, setType] = useState(focusType || 'all');
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [editStatus, setEditStatus] = useState('Nouvelle');
  const [editResponse, setEditResponse] = useState('');
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    setError('');
    try {
      setRows(await adminApi('/requests'));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (focusType) setType(focusType);
  }, [focusType]);

  const counts = useMemo(() => {
    const c = { all: rows.length };
    TYPES.forEach((t) => { c[t] = rows.filter((r) => r.type === t).length; });
    return c;
  }, [rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (type !== 'all' && r.type !== type) return false;
      if (status !== 'all' && r.status !== status) return false;
      if (!q) return true;
      return r.reference.toLowerCase().includes(q) || JSON.stringify(r.data || {}).toLowerCase().includes(q);
    });
  }, [rows, type, status, search]);

  function open(req) {
    setSelected(req);
    setEditStatus(req.status);
    setEditResponse(req.response || '');
    setNotice('');
  }

  async function save() {
    if (!selected) return;
    setSaving(true);
    setError('');
    try {
      const updated = await adminApi(`/requests/${selected.id}`, { method: 'PUT', body: { status: editStatus, response: editResponse } });
      setRows((list) => list.map((r) => (r.id === updated.id ? updated : r)));
      setSelected(updated);
      setNotice('Demande mise à jour.');
      if (onChanged) onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(req) {
    if (!window.confirm(`Supprimer définitivement la demande ${req.reference} ?`)) return;
    try {
      await adminApi(`/requests/${req.id}`, { method: 'DELETE' });
      setRows((list) => list.filter((r) => r.id !== req.id));
      setSelected(null);
      if (onChanged) onChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="panel">
      <div className="panel-head">
        <div>
          <h2>Demandes reçues</h2>
          <p>Messages de contact, souscriptions, suivi de titres, soldes, identifications, attestations et réclamations.</p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={load}>Rafraîchir</button>
      </div>
      {error && <div className="alert error">{error}</div>}
      <div className="admin-tabs">
        <button type="button" className={`admin-tab${type === 'all' ? ' active' : ''}`} onClick={() => setType('all')}>Toutes ({counts.all})</button>
        {TYPES.map((t) => (
          <button key={t} type="button" className={`admin-tab${type === t ? ' active' : ''}`} onClick={() => setType(t)}>
            {REQUEST_TYPE_LABELS[t]} ({counts[t] || 0})
          </button>
        ))}
      </div>
      <div className="toolbar">
        <input type="search" placeholder="Rechercher par référence ou contenu…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">Tous les statuts</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <span className="cell-sub">{filtered.length} demande(s)</span>
      </div>
      {loading ? <div className="loading"><div className="spinner" />Chargement…</div> : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr><th>Référence</th><th>Type</th><th>Demandeur / objet</th><th>Reçue le</th><th>Statut</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--muted)', padding: 26 }}>Aucune demande pour ces filtres.</td></tr>
              )}
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td className="cell-strong">{r.reference}</td>
                  <td><span className="badge grey">{REQUEST_TYPE_LABELS[r.type] || r.type}</span></td>
                  <td>{summary(r)}</td>
                  <td>{formatDate(r.created_at, true)}</td>
                  <td>{statusBadge(r.status)}</td>
                  <td className="actions"><button type="button" className="btn btn-outline btn-sm" onClick={() => open(r)}>Ouvrir</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setSelected(null); }}>
          <div className="modal" role="dialog" aria-modal="true">
            <div className="modal-head">
              <div>
                <h2>{selected.reference}</h2>
                <span className="cell-sub">{REQUEST_TYPE_LABELS[selected.type] || selected.type} — reçue le {formatDate(selected.created_at, true)}</span>
              </div>
              <button type="button" className="modal-close" onClick={() => setSelected(null)} aria-label="Fermer"><Icon name="x" size={20} /></button>
            </div>
            {notice && <div className="alert success">{notice}</div>}
            {selected.payment && (
              <div className="request-payment-box">
                <h3 style={{ fontSize: '1rem' }}>Paiement de la souscription</h3>
                <dl className="detail-list">
                  <div><dt>Référence</dt><dd>{selected.payment.reference}</dd></div>
                  <div><dt>Statut</dt><dd><span className={`badge ${PAYMENT_STATUS_CLASS[selected.payment.status] || 'grey'}`}>{selected.payment.status}</span></dd></div>
                  <div><dt>Montant</dt><dd>{formatMoney(selected.payment.amount, selected.payment.currency === 'XOF' ? 'F CFA' : selected.payment.currency)}</dd></div>
                  <div><dt>Moyen de paiement</dt><dd>{selected.payment.method_name}</dd></div>
                  {selected.payment.payer_reference && <div><dt>Référence déclarée</dt><dd>{selected.payment.payer_reference}</dd></div>}
                  {selected.payment.paid_at && <div><dt>Payé le</dt><dd>{formatDate(selected.payment.paid_at, true)}</dd></div>}
                  {selected.payment.proof_url && (
                    <div><dt>Preuve de paiement</dt><dd><a href={selected.payment.proof_url} target="_blank" rel="noreferrer">Ouvrir la preuve <Icon name="external-link" size={14} /></a></dd></div>
                  )}
                  {selected.payment.admin_note && <div className="full"><dt>Note interne</dt><dd>{selected.payment.admin_note}</dd></div>}
                </dl>
                <p className="cell-sub" style={{ marginTop: -6 }}>Le détail et le traitement du paiement sont disponibles dans la rubrique « Paiements ».</p>
              </div>
            )}
            <h3 style={{ fontSize: '1rem' }}>Contenu de la demande</h3>
            <dl className="detail-list">
              {Object.entries(selected.data || {}).filter(([k, v]) => v !== null && v !== '' && v !== undefined && !(k === 'found' && v === false)).map(([k, v]) => {
                const label = DATA_LABELS[k] || k;
                const isFile = /_url$/.test(k);
                return (
                  <div key={k} className={['message', 'description', 'receipt_url', 'attachment_url'].includes(k) ? 'full' : ''}>
                    <dt>{label}</dt>
                    <dd>
                      {isFile ? <a href={v} target="_blank" rel="noreferrer">Ouvrir le fichier <Icon name="external-link" size={14} /></a>
                        : k === 'found' ? (v ? 'Oui' : 'Non')
                          : String(v)}
                    </dd>
                  </div>
                );
              })}
            </dl>
            <div style={{ borderTop: '1px solid var(--line)', paddingTop: 18 }}>
              <h3 style={{ fontSize: '1rem' }}>Traitement</h3>
              <div className="field" style={{ marginBottom: 14 }}>
                <label>Statut de la demande</label>
                <select value={editStatus} onChange={(e) => setEditStatus(e.target.value)}>
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Réponse / note interne</label>
                <textarea rows={4} value={editResponse} onChange={(e) => setEditResponse(e.target.value)} placeholder="Réponse apportée au demandeur…" />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-primary" onClick={save} disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer le traitement'}</button>
                <button type="button" className="btn btn-danger" onClick={() => remove(selected)}>Supprimer</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
