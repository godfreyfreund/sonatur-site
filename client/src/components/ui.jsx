import { useEffect } from 'react';
import { Link } from 'react-router-dom';

export function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} — SONATUR` : 'SONATUR — Bâtir dans un cadre sécurisé';
  }, [title]);
}

export function PageHero({ eyebrow, title, subtitle, crumbs = [] }) {
  return (
    <section className="page-hero">
      <div className="container">
        <div className="breadcrumb">
          <Link to="/">Accueil</Link>
          {crumbs.map((c) => (
            <span key={c.label}>
              {' / '}
              {c.to ? <Link to={c.to}>{c.label}</Link> : c.label}
            </span>
          ))}
        </div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
    </section>
  );
}

export function Loading({ label = 'Chargement…' }) {
  return (
    <div className="loading">
      <div className="spinner" />
      {label}
    </div>
  );
}

export function ErrorBox({ message }) {
  return <div className="error-box">Une erreur est survenue : {message}</div>;
}

export function EmptyState({ title, children }) {
  return (
    <div className="empty-state">
      <strong>{title}</strong>
      {children}
    </div>
  );
}

export function Prose({ paragraphs = [] }) {
  return (
    <div className="prose">
      {paragraphs.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  );
}

export function formatDate(value, withTime = false) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}

export const PRODUCT_LABELS = {
  parcelles: 'Parcelles viabilisées',
  'maisons-residences': 'Maisons & Résidences',
  'plateaux-residentiels': 'Plateaux résidentiels',
  'plateaux-bureaux': 'Plateaux de bureaux',
};

export const PROJECT_LABELS = {
  realises: 'Réalisations',
  'en-cours': 'Projets en cours',
  'a-venir': 'Projets à venir',
  reserves: 'Réserves foncières',
};

export const OFFER_LABELS = {
  'appels-offres': "Appels d'offres",
  stage: 'Offres de stage',
  'plan-passation': 'Plan de passation de marché',
  'cahier-charge': 'Cahiers de charges',
};

export const PAYMENT_STATUSES = ['En attente', 'À confirmer', 'Payé', 'Échoué', 'Remboursé', 'Annulé'];

export const PAYMENT_STATUS_CLASS = {
  'En attente': 'blue',
  'À confirmer': 'gold',
  'Payé': 'green',
  'Échoué': 'red',
  'Remboursé': 'grey',
  'Annulé': 'grey',
};

export const PAYMENT_CATEGORY_LABELS = {
  card: 'Carte bancaire',
  paypal: 'PayPal',
  mobile_money: 'Mobile Money',
  transfer: 'Virement bancaire',
  cash: 'Espèces',
  other: 'Autre',
};

export const PAYMENT_CATEGORY_ICONS = {
  card: 'credit-card',
  paypal: 'wallet',
  mobile_money: 'smartphone',
  transfer: 'landmark',
  cash: 'banknote',
  other: 'wallet',
};

// Couleur de marque affichée pour chaque moyen de paiement (classe CSS brand-…).
export function paymentMethodBrand(method = {}) {
  const key = `${method.code || ''} ${method.name || ''}`.toLowerCase();
  if (/orange/.test(key)) return 'orange';
  if (/moov/.test(key)) return 'moov';
  if (/paypal/.test(key)) return 'paypal';
  if (/carte|visa|mastercard|stripe/.test(key)) return 'card';
  if (/virement|banque|bank/.test(key)) return 'transfer';
  if (/espece|espèces|agence|cash/.test(key)) return 'cash';
  return method.category || 'other';
}

export const PAYMENT_PROVIDER_LABELS = {
  manual: 'Validation manuelle par l’admin',
  link: 'Lien de paiement externe',
  stripe: 'Stripe Checkout (carte en ligne)',
  paypal: 'PayPal Checkout (en ligne)',
};

export function formatMoney(value, currencyLabel = 'F CFA') {
  return `${Number(value || 0).toLocaleString('fr-FR')} ${currencyLabel}`;
}

export const REQUEST_TYPE_LABELS = {
  contact: 'Contact',
  souscription: 'Souscription',
  titre: 'Suivi de titre',
  solde: 'Demande de solde',
  identification: 'Identification de parcelle',
  attestation: 'Attestation provisoire',
  reclamation: 'Réclamation',
};
