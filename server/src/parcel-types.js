// Types de parcelles proposés à l'étape de sélection, par produit.
// Libellés alignés sur l'offre officielle SONATUR : parcelles à usage
// d'habitation et parcelles à usage de commerce.
export const PARCEL_TYPES_BY_PRODUCT = {
  Parcelle: [
    {
      code: 'habitation',
      name: "Parcelle à usage d'habitation",
      description: "Parcelle viabilisée destinée à la construction d'un logement : maison, villa ou immeuble d'habitation.",
    },
    {
      code: 'commerce',
      name: "Parcelle à usage de commerce",
      description: 'Parcelle viabilisée située sur voie bitumée, destinée aux commerces, aux bureaux et aux activités de service.',
    },
  ],
  'Plateau résidentiel': [
    {
      code: 'plateau-residentiel',
      name: 'Plateau résidentiel',
      description: 'Plateau moderne et fonctionnel dans un quartier bien équipé, pour un cadre de vie agréable et sécurisé.',
    },
  ],
  'Plateau de bureau': [
    {
      code: 'plateau-bureau',
      name: 'Plateau de bureau',
      description: 'Espace de travail stratégiquement implanté, doté d’infrastructures de qualité pour développer vos activités.',
    },
  ],
  'Villa (Résidences DAFRA)': [
    {
      code: 'villa-dafra',
      name: 'Villa F4 extensible R+1 — Résidences DAFRA',
      description: 'Villa F4 extensible en R+1 à Bindougousso (Bobo-Dioulasso), avec un paiement échelonné sur 24 mois.',
    },
  ],
};

export function parcelTypesForProduct(productType) {
  return PARCEL_TYPES_BY_PRODUCT[productType] || PARCEL_TYPES_BY_PRODUCT.Parcelle;
}

export function findParcelType(productType, code) {
  const value = String(code || '').trim();
  return parcelTypesForProduct(productType).find((type) => type.code === value) || null;
}
