// Valeurs par defaut du module de paiement.
// Elles sont utilisees au premier seed et comme repli si un reglage manque en base.

export const PAYMENT_MASK = '••••••••';

export const DEFAULT_PAYMENT_SETTINGS = {
  depositLabel: 'Frais de souscription',
  depositAmount: 50000,
  currency: 'XOF',
  currencyLabel: 'F CFA',
  depositNote:
    "Montant à régler pour valider votre demande de souscription. Le solde est payable selon l'échéancier validé avec votre conseiller.",
  confirmationMessage:
    'Votre paiement a bien été reçu. Votre dossier est en cours de traitement : un conseiller vous contactera pour la suite de la procédure.',
  methodsLayout: 'grid',
  methodsColumns: 2,
  paymentTimeoutMinutes: 10,
  stripe: {
    secretKey: '',
    webhookSecret: '',
  },
  telegram: {
    botToken: '',
    chatId: '',
  },
  paypal: {
    clientId: '',
    clientSecret: '',
    mode: 'sandbox',
    eurRate: 655.957,
  },
};

export const DEFAULT_PAYMENT_METHODS = [
  {
    code: 'carte-bancaire',
    name: 'Carte bancaire',
    category: 'card',
    provider: 'stripe',
    description: 'Visa, Mastercard — paiement sécurisé en ligne.',
    instructions:
      "Vous serez redirigé vers la page de paiement sécurisée Stripe pour régler par carte bancaire. Aucune donnée de carte n'est enregistrée sur notre site.",
    account_label: '',
    account_number: '',
    payment_link: '',
    enabled: true,
    sort: 1,
  },
  {
    code: 'paypal',
    name: 'PayPal',
    category: 'paypal',
    provider: 'paypal',
    description: 'Paiement avec votre compte PayPal.',
    instructions:
      "Vous serez redirigé vers PayPal pour valider votre paiement en euros (EUR). Le montant en francs CFA est converti au taux défini par nos services.",
    account_label: '',
    account_number: '',
    payment_link: '',
    enabled: true,
    sort: 2,
  },
  {
    code: 'orange-money',
    name: 'Orange Money',
    category: 'mobile_money',
    provider: 'manual',
    description: 'Paiement mobile avec Orange Money.',
    instructions:
      "1. Ouvrez votre application Orange Money ou composez le #144#.\n2. Choisissez « Paiement marchand » et envoyez le montant indiqué au numéro marchand ci-dessous.\n3. Indiquez la référence de paiement dans le motif de l'opération.\n4. Renseignez ensuite la référence de transaction reçue par SMS, puis validez.\nVotre paiement sera vérifié par nos services avant validation définitive.",
    account_label: 'Numéro marchand Orange Money',
    account_number: '+226 70 70 27 40',
    payment_link: '',
    enabled: true,
    sort: 3,
  },
  {
    code: 'moov-money',
    name: 'Moov Money',
    category: 'mobile_money',
    provider: 'manual',
    description: 'Paiement mobile avec Moov Money.',
    instructions:
      "1. Ouvrez votre application Moov Money ou composez le *555#.\n2. Choisissez « Paiement marchand » et envoyez le montant indiqué au numéro marchand ci-dessous.\n3. Indiquez la référence de paiement dans le motif de l'opération.\n4. Renseignez ensuite la référence de transaction reçue par SMS, puis validez.\nVotre paiement sera vérifié par nos services avant validation définitive.",
    account_label: 'Numéro marchand Moov Money',
    account_number: '+226 70 67 00 97',
    payment_link: '',
    enabled: true,
    sort: 4,
  },
  {
    code: 'virement-bancaire',
    name: 'Virement bancaire',
    category: 'transfer',
    provider: 'manual',
    description: 'Virement sur un compte bancaire de la SONATUR.',
    instructions:
      "Effectuez votre versement sur l'un des comptes SONATUR ci-dessous, ou au guichet de la banque, en indiquant la référence de paiement dans le libellé de l'opération.\nConservez le reçu ou la référence de l'opération, puis renseignez-la ci-après. Vous pouvez joindre une copie du reçu (image ou PDF).",
    account_label: 'Comptes bancaires SONATUR',
    account_number: 'Coris Bank International · BCB · Atlantique Banque · Ecobank',
    payment_link: '',
    enabled: true,
    sort: 5,
  },
  {
    code: 'especes-agence',
    name: 'Espèces en agence',
    category: 'cash',
    provider: 'manual',
    description: 'Règlement au guichet de la SONATUR.',
    instructions:
      "Présentez-vous à l'agence SONATUR avec votre référence de paiement et le montant indiqué. Le règlement donne lieu à un reçu numéroté.\nRenseignez ensuite le numéro du reçu dans le champ ci-dessous.",
    account_label: 'Agence',
    account_number: 'Siège SONATUR — Av. Kwame Nkrumah, Koulouba, Ouagadougou',
    payment_link: '',
    enabled: true,
    sort: 6,
  },
];
