import { useEffect, useMemo, useState } from 'react';
import { adminApi } from '../api.js';
import ImageInput from './ImageInput.jsx';
import {
  PAYMENT_CATEGORY_ICONS, PAYMENT_CATEGORY_LABELS, PAYMENT_PROVIDER_LABELS, PAYMENT_STATUSES,
  PAYMENT_STATUS_CLASS, formatDate, formatMoney, paymentMethodBrand,
} from '../components/ui.jsx';
import Icon from '../components/icons.jsx';

const EMPTY_SETTINGS = {
  depositLabel: 'Frais de souscription',
  depositAmount: 50000,
  currency: 'XOF',
  currencyLabel: 'F CFA',
  depositNote: '',
  confirmationMessage: '',
  methodsLayout: 'grid',
  methodsColumns: 2,
  paymentTimeoutMinutes: 10,
  stripe: { secretKey: '', webhookSecret: '' },
  paypal: { clientId: '', clientSecret: '', mode: 'sandbox', eurRate: 655.957 },
  telegram: { botToken: '', chatId: '' },
};

const EMPTY_METHOD = {
  name: '',
  code: '',
  category: 'mobile_money',
  provider: 'manual',
  description: '',
  instructions: '',
  account_label: '',
  account_number: '',
  payment_link: '',
  logo_url: '',
  brand_color: '',
  icon: '',
  enabled: true,
  sort: 10,
};

const SUBSCRIPTION_PRODUCTS = [
  'Parcelle',
  'Plateau résidentiel',
  'Plateau de bureau',
  'Villa (Résidences DAFRA)',
];

const PARCEL_TYPE_ICON_LABELS = {
  home: 'Maison',
  building: 'Immeuble / commerce',
};

const PAYMENT_ICON_OPTIONS = [
  { value: '', label: 'Icône par défaut (selon la catégorie)' },
  { value: 'credit-card', label: 'Carte bancaire' },
  { value: 'wallet', label: 'Portefeuille' },
  { value: 'smartphone', label: 'Smartphone' },
  { value: 'landmark', label: 'Banque' },
  { value: 'banknote', label: 'Billet' },
  { value: 'external-link', label: 'Lien externe' },
  { value: 'shield-check', label: 'Sécurité' },
  { value: 'lock', label: 'Cadenas' },
];

const EMPTY_PARCEL_TYPE = {
  product: 'Parcelle',
  code: '',
  name: '',
  description: '',
  price: 0,
  image_url: '',
  icon: 'home',
  enabled: true,
  sort: 10,
};

function normalizeSettings(value) {
  const v = value && typeof value === 'object' ? value : {};
  return {
    ...EMPTY_SETTINGS,
    ...v,
    stripe: { ...EMPTY_SETTINGS.stripe, ...(v.stripe || {}) },
    paypal: { ...EMPTY_SETTINGS.paypal, ...(v.paypal || {}) },
    telegram: { ...EMPTY_SETTINGS.telegram, ...(v.telegram || {}) },
  };
}

function methodReady(method, settings) {
  if (method.provider === 'stripe') return true;
  if (method.provider === 'paypal') return Boolean(settings.paypal?.clientId && settings.paypal?.clientSecret);
  if (method.provider === 'link') return /^https?:\/\//i.test(method.payment_link || '');
  return true;
}

function payerName(data = {}) {
  return `${data.firstName || ''} ${data.lastName || ''}`.trim();
}

function paymentSummary(p) {
  const d = p.request_data || {};
  return [payerName(d), d.productType, d.parcelType, d.site].filter(Boolean).join(' — ') || '—';
}

function paymentAmount(p) {
  return formatMoney(p.amount, p.currency === 'XOF' ? 'F CFA' : p.currency);
}

export default function PaymentsManager() {
  const [tab, setTab] = useState('records');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [payments, setPayments] = useState([]);
  const [methods, setMethods] = useState([]);
  const [paySettings, setPaySettings] = useState(normalizeSettings(null));
  const [savingSettings, setSavingSettings] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [editStatus, setEditStatus] = useState('En attente');
  const [editNote, setEditNote] = useState('');
  const [savingPayment, setSavingPayment] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [modalError, setModalError] = useState('');
  const [modalNotice, setModalNotice] = useState('');
  const [methodModal, setMethodModal] = useState(null);
  const [methodError, setMethodError] = useState('');
  const [savingMethod, setSavingMethod] = useState(false);
  const [parcelTypes, setParcelTypes] = useState([]);
  const [parcelModal, setParcelModal] = useState(null);
  const [parcelError, setParcelError] = useState('');
  const [savingParcel, setSavingParcel] = useState(false);

  async function loadAll() {
    setLoading(true);
    setError('');
    try {
      const [pays, meths, types, settingsRows] = await Promise.all([
        adminApi('/payments'),
        adminApi('/payment-methods'),
        adminApi('/parcel-types'),
        adminApi('/settings'),
      ]);
      setPayments(pays || []);
      setMethods(meths || []);
      setParcelTypes(types || []);
      const row = (settingsRows || []).find((r) => r.key === 'payments');
      setPaySettings(normalizeSettings(row?.value));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadAll(); }, []);

  async function refreshPayments() {
    try {
      setPayments(await adminApi('/payments'));
    } catch (err) {
      setError(err.message);
    }
  }

  async function refreshMethods() {
    try {
      setMethods(await adminApi('/payment-methods'));
    } catch (err) {
      setError(err.message);
    }
  }

  async function refreshParcelTypes() {
    try {
      setParcelTypes(await adminApi('/parcel-types'));
    } catch (err) {
      setError(err.message);
    }
  }

  const counts = useMemo(() => {
    const c = { all: payments.length };
    PAYMENT_STATUSES.forEach((s) => { c[s] = payments.filter((p) => p.status === s).length; });
    return c;
  }, [payments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      const haystack = `${p.reference} ${p.request_reference || ''} ${p.method_name || ''} ${p.payer_reference || ''} ${JSON.stringify(p.request_data || {})}`;
      return haystack.toLowerCase().includes(q);
    });
  }, [payments, statusFilter, search]);

  function updateSetting(section, field, value) {
    setPaySettings((s) => (
      section
        ? { ...s, [section]: { ...s[section], [field]: value } }
        : { ...s, [field]: value }
    ));
  }

  async function saveSettings() {
    setSavingSettings(true);
    setError('');
    setNotice('');
    try {
      const row = await adminApi('/settings/payments', { method: 'PUT', body: { value: paySettings } });
      setPaySettings(normalizeSettings(row.value));
      setNotice('Paramètres de paiement enregistrés.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingSettings(false);
    }
  }

  function openPayment(p) {
    setSelected(p);
    setEditStatus(p.status);
    setEditNote(p.admin_note || '');
    setModalError('');
    setModalNotice('');
  }

  async function savePayment() {
    if (!selected) return;
    setSavingPayment(true);
    setModalError('');
    setModalNotice('');
    try {
      const updated = await adminApi(`/payments/${selected.id}`, {
        method: 'PUT',
        body: { status: editStatus, adminNote: editNote },
      });
      setSelected(updated);
      setPayments((list) => list.map((p) => (p.id === updated.id ? updated : p)));
      setModalNotice(
        updated.status === 'Payé'
          ? 'Paiement marqué comme payé. La demande passe en cours de traitement.'
          : 'Paiement mis à jour.',
      );
    } catch (err) {
      setModalError(err.message);
    } finally {
      setSavingPayment(false);
    }
  }

  async function syncPayment() {
    if (!selected) return;
    setSyncing(true);
    setModalError('');
    setModalNotice('');
    try {
      const updated = await adminApi(`/payments/${selected.id}/sync`, { method: 'POST' });
      setSelected(updated);
      setEditStatus(updated.status);
      setPayments((list) => list.map((p) => (p.id === updated.id ? updated : p)));
      setModalNotice(updated.status === 'Payé' ? 'Paiement vérifié et encaissé auprès du fournisseur.' : 'Paiement mis à jour.');
    } catch (err) {
      setModalError(err.message);
    } finally {
      setSyncing(false);
    }
  }

  function openNewMethod() {
    const maxSort = methods.reduce((max, m) => Math.max(max, Number(m.sort) || 0), 0);
    setMethodError('');
    setMethodModal({ isNew: true, data: { ...EMPTY_METHOD, sort: maxSort + 1 } });
  }

  function openEditMethod(method) {
    setMethodError('');
    setMethodModal({
      isNew: false,
      data: {
        ...EMPTY_METHOD,
        ...method,
        description: method.description || '',
        instructions: method.instructions || '',
        account_label: method.account_label || '',
        account_number: method.account_number || '',
        payment_link: method.payment_link || '',
        sort: Number(method.sort) || 0,
        enabled: Boolean(method.enabled),
      },
    });
  }

  function updateMethod(field, value) {
    setMethodModal((m) => ({ ...m, data: { ...m.data, [field]: value } }));
  }

  async function saveMethod(e) {
    e.preventDefault();
    if (!methodModal) return;
    const data = methodModal.data;
    if (!data.name.trim()) {
      setMethodError('Le nom du moyen de paiement est obligatoire.');
      return;
    }
    if (data.provider === 'link' && !/^https?:\/\//i.test(data.payment_link || '')) {
      setMethodError('Pour un lien de paiement externe, indiquez une URL complète commençant par http:// ou https://.');
      return;
    }
    setSavingMethod(true);
    setMethodError('');
    const payload = {
      name: data.name.trim(),
      category: data.category,
      provider: data.provider,
      description: data.description,
      instructions: data.instructions,
      account_label: data.account_label,
      account_number: data.account_number,
      payment_link: data.payment_link,
      logo_url: data.logo_url || '',
      brand_color: data.brand_color || '',
      icon: data.icon || '',
      enabled: Boolean(data.enabled),
      sort: Number(data.sort) || 0,
    };
    if (methodModal.isNew) payload.code = data.code.trim();
    try {
      if (methodModal.isNew) {
        await adminApi('/payment-methods', { method: 'POST', body: payload });
      } else {
        await adminApi(`/payment-methods/${data.id}`, { method: 'PUT', body: payload });
      }
      setMethodModal(null);
      setNotice(methodModal.isNew ? 'Moyen de paiement ajouté.' : 'Moyen de paiement mis à jour.');
      await refreshMethods();
    } catch (err) {
      setMethodError(err.message);
    } finally {
      setSavingMethod(false);
    }
  }

  async function toggleMethod(method) {
    setError('');
    setNotice('');
    try {
      await adminApi(`/payment-methods/${method.id}`, { method: 'PUT', body: { enabled: !method.enabled } });
      await refreshMethods();
      setNotice(`Moyen « ${method.name} » ${method.enabled ? 'désactivé' : 'activé'}.`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteMethod(method) {
    if (!window.confirm(`Supprimer définitivement le moyen de paiement « ${method.name} » ? Les paiements déjà enregistrés sont conservés.`)) return;
    setError('');
    setNotice('');
    try {
      await adminApi(`/payment-methods/${method.id}`, { method: 'DELETE' });
      await refreshMethods();
      setNotice('Moyen de paiement supprimé.');
    } catch (err) {
      setError(err.message);
    }
  }

  function openNewParcelType() {
    const maxSort = parcelTypes.reduce((max, t) => Math.max(max, Number(t.sort) || 0), 0);
    setParcelError('');
    setParcelModal({ isNew: true, data: { ...EMPTY_PARCEL_TYPE, sort: maxSort + 1 } });
  }

  function openEditParcelType(type) {
    setParcelError('');
    setParcelModal({
      isNew: false,
      data: {
        ...EMPTY_PARCEL_TYPE,
        ...type,
        description: type.description || '',
        icon: PARCEL_TYPE_ICON_LABELS[type.icon] ? type.icon : 'home',
        sort: Number(type.sort) || 0,
        enabled: Boolean(type.enabled),
      },
    });
  }

  function updateParcelType(field, value) {
    setParcelModal((m) => ({ ...m, data: { ...m.data, [field]: value } }));
  }

  async function saveParcelType(e) {
    e.preventDefault();
    if (!parcelModal) return;
    const data = parcelModal.data;
    if (!data.name.trim()) {
      setParcelError('Le nom du type de parcelle est obligatoire.');
      return;
    }
    setSavingParcel(true);
    setParcelError('');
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
      setNotice(parcelModal.isNew ? 'Type de parcelle ajouté.' : 'Type de parcelle mis à jour.');
      await refreshParcelTypes();
    } catch (err) {
      setParcelError(err.message);
    } finally {
      setSavingParcel(false);
    }
  }

  async function toggleParcelType(type) {
    setError('');
    setNotice('');
    try {
      await adminApi(`/parcel-types/${type.id}`, { method: 'PUT', body: { enabled: !type.enabled } });
      await refreshParcelTypes();
      setNotice(`Type « ${type.name} » ${type.enabled ? 'désactivé' : 'activé'}.`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteParcelType(type) {
    if (!window.confirm(`Supprimer définitivement le type « ${type.name} » ? Les demandes déjà enregistrées conservent le type choisi.`)) return;
    setError('');
    setNotice('');
    try {
      await adminApi(`/parcel-types/${type.id}`, { method: 'DELETE' });
      await refreshParcelTypes();
      setNotice('Type de parcelle supprimé.');
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <div className="loading"><div className="spinner" />Chargement des paiements…</div>;

  const webhookUrl = `${window.location.origin}/api/payments/webhook/stripe`;
  const settings = paySettings;

  return (
    <div>
      {notice && <div className="alert success">{notice}</div>}
      {error && <div className="alert error">{error}</div>}

      <div className="admin-tabs">
        <button type="button" className={`admin-tab${tab === 'records' ? ' active' : ''}`} onClick={() => { setTab('records'); setNotice(''); setError(''); }}>
          Paiements reçus ({payments.length})
        </button>
        <button type="button" className={`admin-tab${tab === 'config' ? ' active' : ''}`} onClick={() => { setTab('config'); setNotice(''); setError(''); }}>
          Moyens &amp; paramètres ({methods.length})
        </button>
      </div>

      {tab === 'records' && (
        <div className="panel">
          <div className="panel-head">
            <div>
              <h2>Paiements des souscriptions</h2>
              <p>Suivez les paiements en ligne et validez les règlements Mobile Money, virement et espèces.</p>
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={refreshPayments}>Rafraîchir</button>
          </div>
          <div className="admin-tabs">
            <button type="button" className={`admin-tab${statusFilter === 'all' ? ' active' : ''}`} onClick={() => setStatusFilter('all')}>Tous ({counts.all})</button>
            {PAYMENT_STATUSES.map((s) => (
              <button key={s} type="button" className={`admin-tab${statusFilter === s ? ' active' : ''}`} onClick={() => setStatusFilter(s)}>
                {s} ({counts[s] || 0})
              </button>
            ))}
          </div>
          <div className="toolbar">
            <input type="search" placeholder="Rechercher par référence, demandeur, moyen…" value={search} onChange={(e) => setSearch(e.target.value)} />
            <span className="cell-sub">{filtered.length} paiement(s)</span>
          </div>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr><th>Référence</th><th>Demandeur / objet</th><th>Montant</th><th>Moyen</th><th>Reçu le</th><th>Statut</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {filtered.length === 0 && (
                  <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--muted)', padding: 26 }}>Aucun paiement pour ces filtres.</td></tr>
                )}
                {filtered.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="cell-strong">{p.reference}</div>
                      <div className="cell-sub">Demande {p.request_reference}</div>
                    </td>
                    <td>{paymentSummary(p)}</td>
                    <td className="cell-strong">{paymentAmount(p)}</td>
                    <td>
                      {p.method_name}
                      <div className="cell-sub">{PAYMENT_PROVIDER_LABELS[p.provider] || p.provider}</div>
                    </td>
                    <td>{formatDate(p.created_at, true)}</td>
                    <td><span className={`badge ${PAYMENT_STATUS_CLASS[p.status] || 'grey'}`}>{p.status}</span></td>
                    <td className="actions"><button type="button" className="btn btn-outline btn-sm" onClick={() => openPayment(p)}>Ouvrir</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'config' && (
        <>
          <div className="panel">
            <div className="panel-head">
              <div>
                <h2>Paramètres de paiement</h2>
                <p>Montant demandé, message de confirmation et clés des fournisseurs en ligne. Les clés secrètes sont masquées après enregistrement.</p>
              </div>
              <button type="button" className="btn btn-primary btn-sm" onClick={saveSettings} disabled={savingSettings}>
                {savingSettings ? 'Enregistrement…' : 'Enregistrer les paramètres'}
              </button>
            </div>

            <h3 className="pay-settings-title">Affichage des moyens de paiement</h3>
            <p className="pay-settings-help">
              Mise en page des moyens de paiement sur le site public.
            </p>
            <div className="form-grid">
              <div className="field">
                <label>Mise en page</label>
                <select value={settings.methodsLayout} onChange={(e) => updateSetting(null, 'methodsLayout', e.target.value)}>
                  <option value="grid">Grille (icônes côte à côte)</option>
                  <option value="list">Liste (un par ligne)</option>
                </select>
              </div>
              <div className="field">
                <label>Nombre de colonnes</label>
                <select value={settings.methodsColumns} onChange={(e) => updateSetting(null, 'methodsColumns', e.target.value)}>
                  <option value="1">1 colonne</option>
                  <option value="2">2 colonnes</option>
                  <option value="3">3 colonnes</option>
                </select>
              </div>
            </div>
            <div className="pay-settings-sep" />

            <h3 className="pay-settings-title">Montant demandé à la souscription</h3>
            <div className="form-grid">
              <div className="field">
                <label>Libellé du montant</label>
                <input type="text" value={settings.depositLabel} onChange={(e) => updateSetting(null, 'depositLabel', e.target.value)} placeholder="Frais de souscription" />
              </div>
              <div className="field">
                <label>Montant à régler</label>
                <input type="number" min="1" step="1" value={settings.depositAmount} onChange={(e) => updateSetting(null, 'depositAmount', e.target.value)} />
              </div>
              <div className="field">
                <label>Devise (code ISO, ex. XOF)</label>
                <input type="text" maxLength={3} value={settings.currency} onChange={(e) => updateSetting(null, 'currency', e.target.value.toUpperCase())} />
              </div>
              <div className="field">
                <label>Libellé affiché de la devise</label>
                <input type="text" value={settings.currencyLabel} onChange={(e) => updateSetting(null, 'currencyLabel', e.target.value)} placeholder="F CFA" />
              </div>
              <div className="field full">
                <label>Note affichée sous le montant</label>
                <textarea rows={2} value={settings.depositNote} onChange={(e) => updateSetting(null, 'depositNote', e.target.value)} />
              </div>
              <div className="field full">
                <label>Message affiché sur le reçu après paiement</label>
                <textarea rows={2} value={settings.confirmationMessage} onChange={(e) => updateSetting(null, 'confirmationMessage', e.target.value)} />
              </div>
              <div className="field">
                <label>Délai de paiement (chronomètre)</label>
                <select value={settings.paymentTimeoutMinutes} onChange={(e) => updateSetting(null, 'paymentTimeoutMinutes', Number(e.target.value))}>
                  {[1, 2, 3, 5, 10, 15, 20, 30, 45, 60].map((m) => (
                    <option key={m} value={m}>{m} minute{m > 1 ? 's' : ''}</option>
                  ))}
                </select>
                <div className="hint">Durée du compte à rebours affiché au client après le clic sur « Payer ». À la fin, la référence expire et le client peut relancer le paiement.</div>
              </div>
            </div>

            <div className="pay-settings-sep" />

            <h3 className="pay-settings-title">Carte bancaire — Stripe Checkout</h3>
            <p className="pay-settings-help">
              Renseignez la clé secrète Stripe pour activer le moyen « Carte bancaire ».
              Le moyen reste visible côté client mais désactivé tant que la clé n’est pas renseignée.
            </p>
            <div className="form-grid">
              <div className="field">
                <label>Clé secrète Stripe</label>
                <input
                  type="password"
                  autoComplete="off"
                  value={settings.stripe.secretKey}
                  onChange={(e) => updateSetting('stripe', 'secretKey', e.target.value)}
                  placeholder="sk_test_… ou sk_live_…"
                />
                <div className="hint">Laissez la valeur masquée pour conserver la clé déjà enregistrée.</div>
              </div>
              <div className="field">
                <label>Secret de signature du webhook (facultatif)</label>
                <input
                  type="password"
                  autoComplete="off"
                  value={settings.stripe.webhookSecret}
                  onChange={(e) => updateSetting('stripe', 'webhookSecret', e.target.value)}
                  placeholder="whsec_…"
                />
                <div className="hint">URL du webhook à déclarer dans Stripe : <code>{webhookUrl}</code> (événement <code>checkout.session.completed</code>).</div>
              </div>
            </div>

            <div className="pay-settings-sep" />

            <h3 className="pay-settings-title">PayPal — Orders v2</h3>
            <p className="pay-settings-help">
              Renseignez le Client ID et le Secret d’une application REST PayPal (sandbox pour les tests, live pour la production).
              PayPal n’acceptant pas le franc CFA, le montant est débité en euros au taux de conversion défini ci-dessous.
            </p>
            <div className="form-grid">
              <div className="field">
                <label>Client ID PayPal</label>
                <input type="text" autoComplete="off" value={settings.paypal.clientId} onChange={(e) => updateSetting('paypal', 'clientId', e.target.value)} />
              </div>
              <div className="field">
                <label>Secret PayPal</label>
                <input
                  type="password"
                  autoComplete="off"
                  value={settings.paypal.clientSecret}
                  onChange={(e) => updateSetting('paypal', 'clientSecret', e.target.value)}
                  placeholder="Secret de l’application REST"
                />
                <div className="hint">Laissez la valeur masquée pour conserver le secret déjà enregistré.</div>
              </div>
              <div className="field">
                <label>Environnement PayPal</label>
                <select value={settings.paypal.mode} onChange={(e) => updateSetting('paypal', 'mode', e.target.value)}>
                  <option value="sandbox">Sandbox (tests)</option>
                  <option value="live">Live (production)</option>
                </select>
              </div>
              <div className="field">
                <label>Taux de conversion : 1 EUR = … F CFA</label>
                <input type="number" min="0.01" step="0.001" value={settings.paypal.eurRate} onChange={(e) => updateSetting('paypal', 'eurRate', e.target.value)} />
                <div className="hint">Taux de parité fixe par défaut : 655,957.</div>
              </div>
            </div>

            <div className="pay-settings-sep" />

            <h3 className="pay-settings-title">Notifications des preuves — Telegram</h3>
            <p className="pay-settings-help">
              À chaque preuve de paiement envoyée par un client, un message « Bonjour, je viens de souscrire à … »
              accompagne la preuve sur Telegram. Créez un bot avec @BotFather, ajoutez-le à votre conversation ou groupe,
              puis renseignez le jeton du bot et l’identifiant du chat.
            </p>
            <div className="form-grid">
              <div className="field">
                <label>Jeton du bot Telegram</label>
                <input
                  type="password"
                  autoComplete="off"
                  value={settings.telegram.botToken}
                  onChange={(e) => updateSetting('telegram', 'botToken', e.target.value)}
                  placeholder="123456789:AAE…"
                />
                <div className="hint">Laissez la valeur masquée pour conserver le jeton déjà enregistré.</div>
              </div>
              <div className="field">
                <label>Identifiant du chat (chat_id)</label>
                <input
                  type="text"
                  autoComplete="off"
                  value={settings.telegram.chatId}
                  onChange={(e) => updateSetting('telegram', 'chatId', e.target.value)}
                  placeholder="Ex. 123456789 ou -1001234567890"
                />
                <div className="hint">Pour un groupe, commencez par « - ». Écrivez au bot puis utilisez l’API getUpdates pour trouver votre chat_id.</div>
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <div>
                <h2>Moyens de paiement</h2>
                <p>Activez, désactivez, modifiez les instructions et ajoutez vos propres moyens (Orange Money, Moov Money, virement, espèces, lien externe…).</p>
              </div>
              <button type="button" className="btn btn-primary btn-sm" onClick={openNewMethod}>
                <Icon name="credit-card" size={16} /> Ajouter un moyen
              </button>
            </div>
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr><th>Ordre</th><th>Moyen de paiement</th><th>Catégorie</th><th>Traitement</th><th>État</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {methods.map((m) => {
                    const ready = methodReady(m, settings);
                    return (
                      <tr key={m.id}>
                        <td>{m.sort}</td>
                        <td>
                          <div className="pay-method-admin">
                            {m.logo_url ? (
                            <img src={m.logo_url} alt={m.name} className="pay-method-logo" />
                          ) : (
                            <span className={`pay-method-ico brand-${paymentMethodBrand(m)}`} style={m.brand_color ? { background: m.brand_color + '1a', color: m.brand_color } : undefined}><Icon name={m.icon || PAYMENT_CATEGORY_ICONS[m.category] || 'wallet'} size={18} /></span>
                          )}
                            <div>
                              <div className="cell-strong">{m.name}</div>
                              {m.description && <div className="cell-sub">{m.description}</div>}
                            </div>
                          </div>
                        </td>
                        <td>{PAYMENT_CATEGORY_LABELS[m.category] || m.category}</td>
                        <td>
                          {PAYMENT_PROVIDER_LABELS[m.provider] || m.provider}
                          {m.provider === 'manual' && m.account_number && <div className="cell-sub">{m.account_number}</div>}
                          {m.provider === 'link' && m.payment_link && <div className="cell-sub">{m.payment_link}</div>}
                        </td>
                        <td>
                          <span className={`badge ${m.enabled ? 'green' : 'grey'}`}>{m.enabled ? 'Activé' : 'Désactivé'}</span>
                          {m.enabled && (
                            <div style={{ marginTop: 4 }}>
                              <span className={`badge ${ready ? 'blue' : 'gold'}`}>{ready ? 'Prêt' : 'Configuration requise'}</span>
                            </div>
                          )}
                        </td>
                        <td className="actions">
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => openEditMethod(m)}>Modifier</button>
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => toggleMethod(m)}>{m.enabled ? 'Désactiver' : 'Activer'}</button>
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => deleteMethod(m)}>Supprimer</button>
                        </td>
                      </tr>
                    );
                  })}
                  {methods.length === 0 && (
                    <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--muted)', padding: 26 }}>Aucun moyen de paiement. Ajoutez-en un.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </>
      )}

      {selected && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setSelected(null); }}>
          <div className="modal" role="dialog" aria-modal="true">
            <div className="modal-head">
              <div>
                <h2>{selected.reference}</h2>
                <span className="cell-sub">
                  {selected.method_name} — demande {selected.request_reference}
                </span>
              </div>
              <button type="button" className="modal-close" onClick={() => setSelected(null)} aria-label="Fermer"><Icon name="x" size={20} /></button>
            </div>
            {modalNotice && <div className="alert success">{modalNotice}</div>}
            {modalError && <div className="alert error">{modalError}</div>}
            <div className="pay-summary-strip">
              <div><span>Montant</span><strong>{paymentAmount(selected)}</strong></div>
              <div><span>Statut</span><strong><span className={`badge ${PAYMENT_STATUS_CLASS[selected.status] || 'grey'}`}>{selected.status}</span></strong></div>
              <div><span>Reçu le</span><strong>{formatDate(selected.created_at, true)}</strong></div>
              {selected.paid_at && <div><span>Payé le</span><strong>{formatDate(selected.paid_at, true)}</strong></div>}
            </div>
            <h3 style={{ fontSize: '1rem' }}>Détails du paiement</h3>
            <dl className="detail-list">
              <div><dt>Référence du paiement</dt><dd>{selected.reference}</dd></div>
              <div><dt>Référence de la demande</dt><dd>{selected.request_reference}</dd></div>
              <div><dt>Demandeur</dt><dd>{payerName(selected.request_data)}</dd></div>
              <div><dt>Statut de la demande</dt><dd>{selected.request_status}</dd></div>
              <div><dt>Produit</dt><dd>{selected.request_data?.productType || '—'}</dd></div>
              <div><dt>Type de parcelle</dt><dd>{selected.request_data?.parcelType || '—'}</dd></div>
              {selected.request_data?.parcelTitle && (
                <div><dt>Parcelle choisie</dt><dd>{selected.request_data.parcelTitle}</dd></div>
              )}
              <div><dt>Site</dt><dd>{selected.request_data?.site || '—'}</dd></div>
              <div><dt>Adresse e-mail</dt><dd>{selected.request_data?.email || '—'}</dd></div>
              <div><dt>Téléphone</dt><dd>{selected.request_data?.phone || '—'}</dd></div>
              <div><dt>Moyen de paiement</dt><dd>{selected.method_name} ({PAYMENT_PROVIDER_LABELS[selected.provider] || selected.provider})</dd></div>
              <div><dt>Référence du fournisseur</dt><dd>{selected.provider_ref || '—'}</dd></div>
              <div><dt>Reference déclarée par le client</dt><dd>{selected.payer_reference || '—'}</dd></div>
              <div><dt>Téléphone du payeur</dt><dd>{selected.payer_phone || '—'}</dd></div>
              {selected.details?.charged_amount && (
                <div>
                  <dt>Montant débité</dt>
                  <dd>{Number(selected.details.charged_amount).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} {selected.details.charged_currency || 'EUR'}</dd>
                </div>
              )}
              {selected.details?.test_mode && (
                <div><dt>Mode</dt><dd><span className="badge gold">Paiement de test</span></dd></div>
              )}
              {selected.details?.card && (
                <>
                  <div><dt>Marque de carte</dt><dd>{selected.details.card.brand || '—'}</dd></div>
                  <div><dt>Carte (4 derniers chiffres)</dt><dd>•••• •••• •••• {selected.details.card.last4 || '••••'}</dd></div>
                  <div><dt>Expiration</dt><dd>{String(selected.details.card.exp_month || '').padStart(2, '0')}/{selected.details.card.exp_year || '—'}</dd></div>
                  <div><dt>Titulaire de la carte</dt><dd>{selected.details.card.holder || '—'}</dd></div>
                </>
              )}
              {selected.proof_url && (
                <div className="full">
                  <dt>Preuve de paiement</dt>
                  <dd><a href={selected.proof_url} target="_blank" rel="noreferrer">Ouvrir la preuve <Icon name="external-link" size={14} /></a></dd>
                </div>
              )}
              {selected.admin_note && (
                <div className="full">
                  <dt>Note interne</dt>
                  <dd>{selected.admin_note}</dd>
                </div>
              )}
            </dl>

            <div style={{ borderTop: '1px solid var(--line)', paddingTop: 18 }}>
              <h3 style={{ fontSize: '1rem' }}>Traitement du paiement</h3>
              {['stripe', 'paypal'].includes(selected.provider) && selected.status !== 'Payé' && (
                <div className="alert info" style={{ marginBottom: 14 }}>
                  Vous pouvez vérifier le paiement directement auprès du fournisseur avant de le marquer comme payé.
                  <div style={{ marginTop: 10 }}>
                    <button type="button" className="btn btn-outline btn-sm" onClick={syncPayment} disabled={syncing || !selected.provider_ref}>
                      <Icon name="refresh" size={15} /> {syncing ? 'Vérification…' : 'Vérifier auprès du fournisseur'}
                    </button>
                  </div>
                </div>
              )}
              <div className="field" style={{ marginBottom: 14 }}>
                <label>Statut du paiement</label>
                <select value={editStatus} onChange={(e) => setEditStatus(e.target.value)}>
                  {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Note interne / référence de caisse</label>
                <textarea rows={3} value={editNote} onChange={(e) => setEditNote(e.target.value)} placeholder="Référence du reçu, observations…" />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-primary" onClick={savePayment} disabled={savingPayment}>
                  {savingPayment ? 'Enregistrement…' : 'Enregistrer le traitement'}
                </button>
                {editStatus !== 'Payé' && (
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => { setEditStatus('Payé'); }}
                    disabled={savingPayment}
                  >
                    <Icon name="check" size={15} /> Choisir « Payé »
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {parcelModal && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setParcelModal(null); }}>
          <div className="modal" role="dialog" aria-modal="true">
            <div className="modal-head">
              <div>
                <h2>{parcelModal.isNew ? 'Ajouter un type de parcelle' : 'Modifier le type de parcelle'}</h2>
                <span className="cell-sub">Les modifications s’appliquent immédiatement sur le site public.</span>
              </div>
              <button type="button" className="modal-close" onClick={() => setParcelModal(null)} aria-label="Fermer"><Icon name="x" size={20} /></button>
            </div>
            <form onSubmit={saveParcelType}>
              {parcelError && <div className="alert error">{parcelError}</div>}
              <div className="form-grid">
                <div className="field">
                  <label>Produit <span className="req">*</span></label>
                  <select value={parcelModal.data.product} onChange={(e) => updateParcelType('product', e.target.value)}>
                    {SUBSCRIPTION_PRODUCTS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Ordre d’affichage</label>
                  <input type="number" step="1" value={parcelModal.data.sort} onChange={(e) => updateParcelType('sort', e.target.value)} />
                </div>
                <div className="field full">
                  <label>Nom affiché <span className="req">*</span></label>
                  <input type="text" value={parcelModal.data.name} onChange={(e) => updateParcelType('name', e.target.value)} required placeholder="Ex. Parcelle à usage d'habitation" />
                </div>
                {parcelModal.isNew && (
                  <div className="field full">
                    <label>Code technique (facultatif)</label>
                    <input type="text" value={parcelModal.data.code} onChange={(e) => updateParcelType('code', e.target.value)} placeholder="Généré automatiquement si vide" />
                  </div>
                )}
                <div className="field full">
                  <label>Description affichée au client</label>
                  <textarea rows={3} value={parcelModal.data.description} onChange={(e) => updateParcelType('description', e.target.value)} placeholder="Ex. Parcelle viabilisée destinée à la construction d'un logement." />
                </div>
                <div className="field full">
                  <label>Image du type de parcelle</label>
                  <ImageInput value={parcelModal.data.image_url} onChange={(value) => updateParcelType('image_url', value)} hint="Image illustrative du type de parcelle (JPG, PNG, WebP)." />
                </div>
                <div className="field">
                  <label>Frais de souscription pour ce type (F CFA)</label>
                  <input type="number" step="1" min="0" value={parcelModal.data.price} onChange={(e) => updateParcelType('price', e.target.value)} />
                  <div className="hint">Montant réglé par le client lors de la souscription pour ce type. Laissez 0 pour utiliser le montant par défaut des paramètres.</div>
                </div>
                <div className="field">
                  <label>Icône</label>
                  <select value={parcelModal.data.icon} onChange={(e) => updateParcelType('icon', e.target.value)}>
                    {Object.entries(PARCEL_TYPE_ICON_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label className="pay-check">
                    <input type="checkbox" checked={parcelModal.data.enabled} onChange={(e) => updateParcelType('enabled', e.target.checked)} />
                    Afficher ce type sur le site public
                  </label>
                </div>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary" disabled={savingParcel}>
                  {savingParcel ? 'Enregistrement…' : parcelModal.isNew ? 'Ajouter le type' : 'Enregistrer les modifications'}
                </button>
                <button type="button" className="btn btn-outline" onClick={() => setParcelModal(null)} disabled={savingParcel}>Annuler</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {methodModal && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setMethodModal(null); }}>
          <div className="modal" role="dialog" aria-modal="true">
            <div className="modal-head">
              <div>
                <h2>{methodModal.isNew ? 'Ajouter un moyen de paiement' : 'Modifier le moyen de paiement'}</h2>
                <span className="cell-sub">Les modifications s’appliquent immédiatement sur le site public.</span>
              </div>
              <button type="button" className="modal-close" onClick={() => setMethodModal(null)} aria-label="Fermer"><Icon name="x" size={20} /></button>
            </div>
            <form onSubmit={saveMethod}>
              {methodError && <div className="alert error">{methodError}</div>}
              <div className="form-grid">
                <div className="field">
                  <label>Nom affiché <span className="req">*</span></label>
                  <input type="text" value={methodModal.data.name} onChange={(e) => updateMethod('name', e.target.value)} required placeholder="Ex. Coris Money" />
                </div>
                <div className="field">
                  <label>Catégorie <span className="req">*</span></label>
                  <select value={methodModal.data.category} onChange={(e) => updateMethod('category', e.target.value)}>
                    {Object.entries(PAYMENT_CATEGORY_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Traitement <span className="req">*</span></label>
                  <select value={methodModal.data.provider} onChange={(e) => updateMethod('provider', e.target.value)}>
                    {Object.entries(PAYMENT_PROVIDER_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                  <div className="hint">
                    {methodModal.data.provider === 'manual' && 'Le client règle puis déclare sa référence ; vous validez le statut « Payé ».'}
                    {methodModal.data.provider === 'link' && 'Le client ouvre votre lien de paiement puis déclare sa référence ; vous validez le paiement.'}
                    {methodModal.data.provider === 'stripe' && 'Paiement carte automatique via les clés Stripe des paramètres.'}
                    {methodModal.data.provider === 'paypal' && 'Paiement PayPal automatique via les identifiants PayPal des paramètres.'}
                  </div>
                </div>
                <div className="field">
                  <label>Ordre d’affichage</label>
                  <input type="number" step="1" value={methodModal.data.sort} onChange={(e) => updateMethod('sort', e.target.value)} />
                </div>
                {methodModal.isNew && (
                  <div className="field">
                    <label>Code technique (facultatif)</label>
                    <input type="text" value={methodModal.data.code} onChange={(e) => updateMethod('code', e.target.value)} placeholder="Généré automatiquement si vide" />
                  </div>
                )}
                <div className="field full">
                  <label>Description courte (affichée au client)</label>
                  <input type="text" value={methodModal.data.description} onChange={(e) => updateMethod('description', e.target.value)} placeholder="Ex. Paiement mobile avec Orange Money." />
                </div>
                <div className="field full">
                  <label>Instructions de paiement</label>
                  <textarea rows={4} value={methodModal.data.instructions} onChange={(e) => updateMethod('instructions', e.target.value)} placeholder="Expliquez au client comment régler (étapes, application, etc.)." />
                </div>
                <div className="field">
                  <label>Libellé du compte / numéro</label>
                  <input type="text" value={methodModal.data.account_label} onChange={(e) => updateMethod('account_label', e.target.value)} placeholder="Ex. Numéro marchand Orange Money" />
                </div>
                <div className="field">
                  <label>Compte / numéro / coordonnées</label>
                  <input type="text" value={methodModal.data.account_number} onChange={(e) => updateMethod('account_number', e.target.value)} placeholder="Ex. +226 70 70 27 40" />
                </div>
                <div className="field full">
                  <label>Lien de paiement externe</label>
                  <input type="url" value={methodModal.data.payment_link} onChange={(e) => updateMethod('payment_link', e.target.value)} placeholder="https://…" />
                  <div className="hint">
                    Utilisé avec le traitement « Lien de paiement externe ». Variables disponibles : <code>{'{reference}'}</code>, <code>{'{amount}'}</code>, <code>{'{amount_eur}'}</code>.
                  </div>
                </div>
                <div className="field full">
                  <label>Logo du moyen de paiement</label>
                  <ImageInput value={methodModal.data.logo_url} onChange={(value) => updateMethod('logo_url', value)} hint="Logo affiché sur le site public (JPG, PNG, WebP). Laissez vide pour utiliser l’icône par défaut." />
                </div>
                <div className="field">
                  <label>Couleur de marque (hex)</label>
                  <input type="text" value={methodModal.data.brand_color} onChange={(e) => updateMethod('brand_color', e.target.value)} placeholder="Ex. #f26a00" />
                  <div className="hint">Couleur d’accent du moyen. Laissez vide pour la couleur automatique.</div>
                </div>
                <div className="field">
                  <label>Icône</label>
                  <select value={methodModal.data.icon} onChange={(e) => updateMethod('icon', e.target.value)}>
                    {PAYMENT_ICON_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>
                <div className="field full">
                  <label className="pay-check">
                    <input type="checkbox" checked={methodModal.data.enabled} onChange={(e) => updateMethod('enabled', e.target.checked)} />
                    Afficher ce moyen de paiement sur le site public
                  </label>
                </div>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary" disabled={savingMethod}>
                  {savingMethod ? 'Enregistrement…' : methodModal.isNew ? 'Ajouter le moyen' : 'Enregistrer les modifications'}
                </button>
                <button type="button" className="btn btn-outline" onClick={() => setMethodModal(null)} disabled={savingMethod}>Annuler</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
