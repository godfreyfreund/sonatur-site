import { query } from './db.js';

// Produits proposés à la souscription en ligne.
export const SUBSCRIPTION_PRODUCTS = [
  'Parcelle',
  'Plateau résidentiel',
  'Plateau de bureau',
  'Villa (Résidences DAFRA)',
];

// Icônes SVG disponibles pour les cartes de sélection (voir client/src/components/icons.jsx).
export const PARCEL_TYPE_ICONS = ['home', 'building'];

// Types par défaut, insérés au premier seed. Modifiables ensuite dans l'admin.
export const DEFAULT_PARCEL_TYPES = [
  {
    product: 'Parcelle',
    code: 'habitation',
    name: "Parcelle à usage d'habitation",
    description: "Parcelle viabilisée destinée à la construction d'un logement : maison, villa ou immeuble d'habitation.",
    price: 20000,
    icon: 'home',
    enabled: true,
    sort: 1,
  },
  {
    product: 'Parcelle',
    code: 'commerce',
    name: "Parcelle à usage de commerce",
    description: 'Parcelle viabilisée située sur voie bitumée, destinée aux commerces, aux bureaux et aux activités de service.',
    price: 30000,
    icon: 'building',
    enabled: true,
    sort: 2,
  },
  {
    product: 'Plateau résidentiel',
    code: 'plateau-residentiel',
    name: 'Plateau résidentiel',
    description: 'Plateau moderne et fonctionnel dans un quartier bien équipé, pour un cadre de vie agréable et sécurisé.',
    price: 25000,
    icon: 'building',
    enabled: true,
    sort: 1,
  },
  {
    product: 'Plateau de bureau',
    code: 'plateau-bureau',
    name: 'Plateau de bureau',
    description: 'Espace de travail stratégiquement implanté, doté d’infrastructures de qualité pour développer vos activités.',
    price: 30000,
    icon: 'building',
    enabled: true,
    sort: 1,
  },
  {
    product: 'Villa (Résidences DAFRA)',
    code: 'villa-dafra',
    name: 'Villa F4 extensible R+1 — Résidences DAFRA',
    description: 'Villa F4 extensible en R+1 à Bindougousso (Bobo-Dioulasso), avec un paiement échelonné sur 24 mois.',
    price: 50000,
    icon: 'home',
    enabled: true,
    sort: 1,
  },
];

export function publicParcelType(row) {
  return {
    code: row.code,
    product: row.product,
    name: row.name,
    description: row.description || '',
    price: Number(row.price || 0),
    image_url: row.image_url || '',
    icon: PARCEL_TYPE_ICONS.includes(row.icon) ? row.icon : 'home',
    sort: Number(row.sort || 0),
  };
}

export async function listParcelTypes(product, { enabledOnly = false } = {}) {
  const where = enabledOnly ? 'product = $1 AND enabled = TRUE' : 'product = $1';
  const { rows } = await query(`SELECT * FROM parcel_types WHERE ${where} ORDER BY sort, id`, [product]);
  return rows.map(publicParcelType);
}

export async function findParcelType(product, code, { enabledOnly = true } = {}) {
  const where = enabledOnly ? 'product = $1 AND code = $2 AND enabled = TRUE' : 'product = $1 AND code = $2';
  const { rows } = await query(`SELECT * FROM parcel_types WHERE ${where} LIMIT 1`, [product, String(code || '').trim()]);
  return rows[0] || null;
}
