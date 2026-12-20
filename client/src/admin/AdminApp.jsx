import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi, api, getToken, setToken } from '../api.js';
import { REQUEST_TYPE_LABELS, formatDate, formatMoney, useTitle } from '../components/ui.jsx';
import Icon from '../components/icons.jsx';
import ContentManager from './Content.jsx';
import RequestsManager from './Requests.jsx';
import PaymentsManager from './Payments.jsx';
import ParcelTypesManager from './ParcelTypes.jsx';
import SettingsManager from './Settings.jsx';

const NAV = [
  { key: 'dashboard', label: 'Tableau de bord', icon: 'dashboard' },
  { key: 'requests', label: 'Demandes', icon: 'send' },
  { key: 'payments', label: 'Paiements', icon: 'credit-card' },
  { key: 'parcel-types', label: 'Types de parcelles', icon: 'home' },
  { key: 'posts', label: 'Actualités', icon: 'newspaper' },
  { key: 'products', label: 'Produits', icon: 'building' },
  { key: 'projects', label: 'Projets', icon: 'hard-hat' },
  { key: 'gallery', label: 'Galerie', icon: 'image' },
  { key: 'offers', label: 'Offres', icon: 'megaphone' },
  { key: 'pages', label: 'Pages', icon: 'file-text' },
  { key: 'sites', label: 'Sites', icon: 'map-pin' },
  { key: 'dossiers', label: 'Dossiers clients', icon: 'folder' },
  { key: 'settings', label: 'Paramètres', icon: 'settings' }, 
];

const TITLES = {
  dashboard: 'Tableau de bord',
  requests: 'Demandes reçues',
  payments: 'Paiements et moyens de paiement',
  'parcel-types': 'Types de parcelles et produits',
  posts: 'Actualités',
  products: 'Produits',
  projects: 'Projets',
  gallery: 'Galerie',
  offers: 'Offres',
  pages: 'Pages institutionnelles',
  sites: 'Sites',
  dossiers: 'Dossiers clients',
  settings: 'Paramètres du site',
};

function Login({ onLogin }) {
  const [email, setEmail] = useState('admin@sonatur.bf');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const data = await api('/api/admin/login', { method: 'POST', body: { email, password } });
      setToken(data.token);
      onLogin(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-login">
      <form className="admin-login-card" onSubmit={submit}>
        <div className="brand">
          <img src="/uploads/seed/logo-sonatur.png" alt="Logo SONATUR" />
          <span className="brand-text"><strong>SONATUR</strong><span>Espace d’administration</span></span>
        </div>
        <h1>Connexion administrateur</h1>
        <p>Saisissez vos identifiants pour gérer le contenu et les demandes du site.</p>
        {error && <div className="alert error">{error}</div>}
        <div className="field" style={{ marginBottom: 14 }}>
          <label>Adresse e-mail</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
        </div>
        <div className="field" style={{ marginBottom: 18 }}>
          <label>Mot de passe</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
        </div>
        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Connexion…' : 'Se connecter'}</button>
        <div className="login-hint">
          Le compte par défaut est défini dans <code>server/.env</code> (ADMIN_EMAIL et ADMIN_PASSWORD). Pensez à le modifier après la première connexion.
        </div>
        <div style={{ textAlign: 'center', marginTop: 14, fontSize: '0.86rem' }}>
          <Link to="/"><Icon name="arrow-left" size={15} /> Retour au site</Link>
        </div>
      </form>
    </div>
  );
}

function Dashboard({ onNavigate }) {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi('/stats').then(setStats).catch((err) => setError(err.message));
  }, []);

  if (error) return <div className="alert error">{error}</div>;
  if (!stats) return <div className="loading"><div className="spinner" />Chargement…</div>;
  const c = stats.counts;

  return (
    <>
      <div className="stat-grid">
        <div className="stat-card"><span>Demandes nouvelles</span><strong>{c.requests_new}</strong><small>sur {c.requests} demandes reçues</small></div>
        <div className="stat-card"><span>Actualités</span><strong>{c.posts}</strong><small>articles publiés</small></div>
        <div className="stat-card"><span>Produits</span><strong>{c.products}</strong><small>offres en ligne</small></div>
        <div className="stat-card"><span>Projets</span><strong>{c.projects}</strong><small>réalisations et projets</small></div>
        <div className="stat-card"><span>Photos</span><strong>{c.gallery}</strong><small>dans la galerie</small></div>
        <div className="stat-card"><span>Offres</span><strong>{c.offers}</strong><small>appels d’offres et stages</small></div>
        <div className="stat-card"><span>Paiements à vérifier</span><strong>{c.payments_pending || 0}</strong><small>en attente ou à confirmer</small></div>
        <div className="stat-card"><span>Paiements encaissés</span><strong>{c.payments_paid || 0}</strong><small>{formatMoney(c.payments_total || 0)} encaissés</small></div>
        <div className="stat-card"><span>Dossiers clients</span><strong>{c.dossiers}</strong><small>consultables en ligne</small></div>
        <div className="stat-card"><span>Demandes traitées</span><strong>{c.requests - c.requests_new}</strong><small>hors statut « Nouvelle »</small></div>
      </div>
      <div className="panel">
        <div className="panel-head">
          <div><h2>Dernières demandes</h2><p>Les 8 demandes les plus récentes toutes catégories confondues.</p></div>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigate('requests')}>Voir toutes les demandes</button>
        </div>
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Référence</th><th>Type</th><th>Reçue le</th><th>Statut</th></tr></thead>
            <tbody>
              {stats.recent.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center', color: 'var(--muted)', padding: 24 }}>Aucune demande reçue pour le moment.</td></tr>}
              {stats.recent.map((r) => (
                <tr key={r.id}>
                  <td className="cell-strong">{r.reference}</td>
                  <td><span className="badge grey">{REQUEST_TYPE_LABELS[r.type] || r.type}</span></td>
                  <td>{formatDate(r.created_at, true)}</td>
                  <td><span className={`badge ${r.status === 'Nouvelle' ? 'gold' : r.status === 'Traitée' ? 'green' : r.status === 'Rejetée' ? 'red' : 'blue'}`}>{r.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="panel">
        <div className="panel-head"><div><h2>Raccourcis</h2><p>Accès rapide aux actions courantes.</p></div></div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate('posts')}>+ Rédiger une actualité</button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigate('products')}>Gérer les produits</button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigate('gallery')}>Ajouter une photo</button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigate('offers')}>Publier une offre</button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigate('settings')}>Modifier les paramètres</button>
        </div>
      </div>
    </>
  );
}

export default function AdminApp() {
  const [auth, setAuth] = useState(getToken() ? 'checking' : 'out');
  const [user, setUser] = useState(null);
  const [section, setSection] = useState('dashboard');
  const [productTypeFilter, setProductTypeFilter] = useState('');
  const [stats, setStats] = useState(null);
  useTitle('Administration');

  const refreshStats = useCallback(() => {
    if (!getToken()) return;
    adminApi('/stats').then(setStats).catch(() => {});
  }, []);

  useEffect(() => {
    if (!getToken()) { setAuth('out'); return; }
    adminApi('/me')
      .then((data) => { setUser(data.user); setAuth('in'); })
      .catch(() => { setAuth('out'); });
  }, []);

  useEffect(() => {
    const onUnauthorized = () => { setAuth('out'); setUser(null); };
    window.addEventListener('sonatur:unauthorized', onUnauthorized);
    return () => window.removeEventListener('sonatur:unauthorized', onUnauthorized);
  }, []);

  useEffect(() => {
    if (auth === 'in') refreshStats();
  }, [auth, refreshStats]);

  function logout() {
    setToken('');
    setUser(null);
    setAuth('out');
  }

  if (auth === 'checking') {
    return <div className="admin-login"><div className="loading" style={{ background: 'transparent', border: 0, color: '#fff' }}><div className="spinner" />Vérification de la session…</div></div>;
  }
  if (auth === 'out') return <Login onLogin={(u) => { setUser(u); setAuth('in'); }} />;

  const newCount = stats?.counts?.requests_new || 0;
  const pendingPayments = stats?.counts?.payments_pending || 0;

  return (
    <div className="admin-shell">
      <aside className="admin-side">
        <div className="admin-side-brand">
          <img src="/uploads/seed/logo-sonatur.png" alt="Logo SONATUR" />
          <div><strong>SONATUR</strong><span>Administration</span></div>
        </div>
        <nav className="admin-nav">
          {NAV.map((n) => (
            <button key={n.key} type="button" className={section === n.key ? 'active' : ''} onClick={() => setSection(n.key)}>
              <span className="admin-nav-ico" aria-hidden="true"><Icon name={n.icon} size={18} /></span> {n.label}
              {n.key === 'requests' && newCount > 0 && <span className="nav-count">{newCount}</span>}
              {n.key === 'payments' && pendingPayments > 0 && <span className="nav-count">{pendingPayments}</span>}
            </button>
          ))}
        </nav>
        <div className="admin-side-foot">
          <Link to="/" target="_blank" rel="noreferrer"><Icon name="external-link" size={15} /> Voir le site public</Link>
          <button type="button" className="btn btn-ghost-light btn-sm btn-block" onClick={logout}>Se déconnecter</button>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-top">
          <h1>{TITLES[section]}{productTypeFilter && ` — Filtre : ${productTypeFilter}`}</h1>
          <div className="who">
            <span>{user?.name || 'Administrateur'} — {user?.email}</span>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setSection('settings')}>Paramètres</button>
          </div>
        </header>
        <div className="admin-content">
          {section === 'dashboard' && <Dashboard onNavigate={setSection} />}
          {section === 'requests' && <RequestsManager onChanged={refreshStats} />}
          {section === 'payments' && <PaymentsManager />}
          {section === 'parcel-types' && <ParcelTypesManager onGoToProducts={(type) => { setProductTypeFilter(type); setSection('products'); }} />}
          {section === 'settings' && <SettingsManager />}
          {['posts', 'products', 'projects', 'gallery', 'offers', 'pages', 'sites', 'dossiers'].includes(section) && (
            <ContentManager key={section + productTypeFilter} resourceKey={section} productTypeFilter={productTypeFilter} onClearFilter={() => setProductTypeFilter('')} />
          )}
        </div>
      </div>
    </div>
  );
}
