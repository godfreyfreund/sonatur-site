import { query } from './db.js';
import { listParcelTypes } from './parcel-types.js';

// Types de produits du catalogue public. Chaque entree relie un type de la table
// products au produit de souscription (table parcel_types) qui porte ses frais.
export const PRODUCT_TYPES = ['parcelles', 'maisons-residences', 'plateaux-residentiels', 'plateaux-bureaux'];

export const CATALOG_TYPES = [
  {
    type: 'parcelles',
    product: 'Parcelle',
    label: 'Parcelles viabilisées',
    description: 'Parcelles viabilisées d’habitation et de commerce sur les sites SONATUR.',
  },
  {
    type: 'maisons-residences',
    product: 'Villa (Résidences DAFRA)',
    label: 'Maisons & Résidences',
    description: 'Villas et maisons neuves proposées par la SONATUR, dont les Résidences DAFRA à Bindougousso (Bobo-Dioulasso).',
  },
  {
    type: 'plateaux-residentiels',
    product: 'Plateau résidentiel',
    label: 'Plateaux résidentiels',
    description: 'Plateaux résidentiels modernes et fonctionnels dans des quartiers bien équipés.',
  },
  {
    type: 'plateaux-bureaux',
    product: 'Plateau de bureau',
    label: 'Plateaux de bureaux',
    description: 'Espaces de travail stratégiquement implantés pour développer vos activités.',
  },
];

export function findCatalogType(type) {
  return CATALOG_TYPES.find((entry) => entry.type === type) || null;
}

function summarize(entry, fees, count) {
  const prices = fees.map((fee) => Number(fee.price || 0)).filter((price) => price > 0);
  return {
    ...entry,
    product_count: count,
    subscription_types: fees,
    subscription_price_min: prices.length ? Math.min(...prices) : 0,
    image_url: fees.find((fee) => fee.image_url)?.image_url || '',
  };
}

export async function listCatalog() {
  const [{ rows: countRows }, ...feesByType] = await Promise.all([
    query('SELECT type, COUNT(*)::int AS total FROM products WHERE published = TRUE GROUP BY type'),
    ...CATALOG_TYPES.map((entry) => listParcelTypes(entry.product, { enabledOnly: true })),
  ]);
  const counts = Object.fromEntries(countRows.map((row) => [row.type, row.total]));
  return CATALOG_TYPES.map((entry, index) => summarize(entry, feesByType[index], counts[entry.type] || 0));
}

export async function getCatalogType(type) {
  const entry = findCatalogType(type);
  if (!entry) return null;
  const [{ rows: products }, fees] = await Promise.all([
    query(
      `SELECT p.*, s.code AS site_code, s.name AS site_name FROM products p
       LEFT JOIN sites s ON s.id = p.site_id
       WHERE p.published = TRUE AND p.type = $1 ORDER BY p.sort, p.id`,
      [type],
    ),
    listParcelTypes(entry.product, { enabledOnly: true }),
  ]);
  return { ...summarize(entry, fees, products.length), products };
}
