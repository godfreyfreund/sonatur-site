import { Router } from 'express';
import multer from 'multer';
import { query } from '../db.js';
import { asyncHandler, HttpError } from '../http.js';
import { str, optional, email, phone, oneOf } from '../validate.js';
import { createRequest, findDossier, publicDossier } from '../requests.js';
import { SUBSCRIPTION_PRODUCTS, listParcelTypes, findParcelType } from '../parcel-types.js';
import { PRODUCT_TYPES, listCatalog, getCatalogType } from '../catalog.js';
import { saveBuffer } from '../media.js';
import { cloudinaryEnabled } from '../config.js';
import {
  getPublicPaymentOptions, createSubscriptionPayment, startPaymentCheckout, getPublicPayment,
  confirmOnlinePayment, declareManualPayment, publicPayment, getPaymentSettings, computeDepositAmount, formatAmount,
  payWithTestCard, siteBaseUrl,
} from '../payments.js';

export const publicRouter = Router();

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });
const imageOrPdf = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

publicRouter.get('/health', asyncHandler(async (_req, res) => {
  await query('SELECT 1');
  res.json({ ok: true, database: 'ok', cloudinary: cloudinaryEnabled() ? 'configured' : 'local' });
}));

publicRouter.get('/settings', asyncHandler(async (_req, res) => {
  const { rows } = await query("SELECT key, value FROM settings WHERE key <> 'payments'");
  const data = {};
  for (const row of rows) data[row.key] = row.value;
  res.json(data);
}));

publicRouter.get('/sites', asyncHandler(async (_req, res) => {
  const { rows } = await query('SELECT id, code, name FROM sites ORDER BY sort, name');
  res.json(rows);
}));

publicRouter.get('/pages/:slug', asyncHandler(async (req, res) => {
  const { rows } = await query('SELECT * FROM pages WHERE slug = $1', [req.params.slug]);
  if (!rows[0]) throw new HttpError(404, 'Page introuvable.');
  res.json(rows[0]);
}));

publicRouter.get('/products', asyncHandler(async (req, res) => {
  const type = optional(req.query.type, 'Type', { max: 40 });
  const allowed = PRODUCT_TYPES;
  const params = [];
  let where = 'WHERE p.published = TRUE';
  if (type) {
    if (!allowed.includes(type)) throw new HttpError(400, 'Type de produit inconnu.');
    params.push(type);
    where += ` AND p.type = $${params.length}`;
  }
  const { rows } = await query(
    `SELECT p.*, s.code AS site_code, s.name AS site_name FROM products p
     LEFT JOIN sites s ON s.id = p.site_id ${where} ORDER BY p.sort, p.id`,
    params,
  );
  res.json(rows);
}));

publicRouter.get('/catalog', asyncHandler(async (_req, res) => {
  res.json({ types: await listCatalog() });
}));

publicRouter.get('/catalog/:type', asyncHandler(async (req, res) => {
  const data = await getCatalogType(req.params.type);
  if (!data) throw new HttpError(404, 'Type de produit introuvable.');
  res.json(data);
}));

publicRouter.get('/projects', asyncHandler(async (req, res) => {
  const type = oneOf(req.query.type, 'Type', ['realises', 'en-cours', 'a-venir', 'reserves']);
  const { rows } = await query(
    'SELECT * FROM projects WHERE published = TRUE AND type = $1 ORDER BY sort, id',
    [type],
  );
  res.json(rows);
}));

publicRouter.get('/posts', asyncHandler(async (req, res) => {
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 6, 1), 24);
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const offset = (page - 1) * limit;
  const [{ rows: items }, { rows: count }] = await Promise.all([
    query(
      `SELECT id, slug, title, excerpt, image_url, category, published_at FROM posts
       WHERE published = TRUE ORDER BY published_at DESC, id DESC LIMIT $1 OFFSET $2`,
      [limit, offset],
    ),
    query('SELECT COUNT(*)::int AS total FROM posts WHERE published = TRUE'),
  ]);
  const total = count[0].total;
  res.json({ items, total, page, pages: Math.max(Math.ceil(total / limit), 1), limit });
}));

publicRouter.get('/posts/:slug', asyncHandler(async (req, res) => {
  const { rows } = await query('SELECT * FROM posts WHERE slug = $1 AND published = TRUE', [req.params.slug]);
  if (!rows[0]) throw new HttpError(404, 'Actualite introuvable.');
  res.json(rows[0]);
}));

publicRouter.get('/gallery', asyncHandler(async (_req, res) => {
  const { rows } = await query('SELECT id, title, category, image_url FROM gallery_items ORDER BY sort, id');
  res.json(rows);
}));

publicRouter.get('/offers', asyncHandler(async (req, res) => {
  const type = oneOf(req.query.type, 'Type', ['appels-offres', 'stage', 'plan-passation', 'cahier-charge']);
  const { rows } = await query(
    'SELECT * FROM offers WHERE published = TRUE AND type = $1 ORDER BY published_at DESC, id DESC',
    [type],
  );
  res.json(rows);
}));

// --- Formulaires de service en ligne ---

publicRouter.post('/contact', asyncHandler(async (req, res) => {
  const data = {
    name: str(req.body.name, 'Nom et prénom(s)', { min: 2, max: 120 }),
    email: email(req.body.email, 'Adresse e-mail'),
    phone: phone(req.body.phone, 'Numéro de téléphone'),
    subject: str(req.body.subject, 'Sujet', { min: 2, max: 150 }),
    message: str(req.body.message, 'Message', { min: 10, max: 4000 }),
  };
  const created = await createRequest('contact', 'MSG', data);
  res.status(201).json({ reference: created.reference, message: 'Votre message a bien été envoyé. Nous vous répondrons dans les meilleurs délais.' });
}));

function validateLookup(body) {
  const mode = oneOf(body.mode, 'Moyen de vérification', ['dossier', 'parcelle']);
  if (mode === 'dossier') {
    return { mode, dossierNumber: str(body.dossierNumber, 'Numéro de dossier', { min: 4, max: 40 }) };
  }
  return {
    mode,
    identityNumber: str(body.identityNumber, "Numéro de pièce d'identité", { min: 4, max: 40 }),
    site: str(body.site, 'Site', { min: 1, max: 20 }),
    section: str(body.section, 'Section', { min: 1, max: 20 }),
    lot: str(body.lot, 'Lot', { min: 1, max: 20 }),
    parcelNumber: str(body.parcelNumber, 'Numéro de la parcelle', { min: 1, max: 30 }),
  };
}

publicRouter.post('/services/title-tracking', asyncHandler(async (req, res) => {
  const lookup = validateLookup(req.body);
  const dossier = await findDossier(lookup);
  const data = { ...lookup, found: Boolean(dossier), dossier_number: dossier?.dossier_number || null };
  if (dossier) {
    const created = await createRequest('titre', 'TRK', data, 'Traitée');
    return res.json({ found: true, reference: created.reference, dossier: publicDossier(dossier) });
  }
  const created = await createRequest('titre', 'TRK', data, 'Nouvelle');
  return res.json({
    found: false,
    reference: created.reference,
    message: "Aucun dossier ne correspond aux informations fournies. Votre demande a été transmise à nos services pour vérification.",
  });
}));

publicRouter.post('/services/balance-request', asyncHandler(async (req, res) => {
  const lookup = validateLookup(req.body);
  const dossier = await findDossier(lookup);
  const data = { ...lookup, found: Boolean(dossier), dossier_number: dossier?.dossier_number || null };
  if (dossier) {
    await createRequest('solde', 'SOL', data, 'Traitée');
    return res.json({ found: true, dossier: publicDossier(dossier, { withBalance: true }) });
  }
  const created = await createRequest('solde', 'SOL', data, 'Nouvelle');
  return res.json({
    found: false,
    reference: created.reference,
    message: "Aucun dossier ne correspond aux informations fournies. Votre demande de solde a été transmise à nos services.",
  });
}));

function applicantFields(body) {
  return {
    lastName: str(body.lastName, 'Nom', { min: 2, max: 80 }),
    firstName: str(body.firstName, 'Prénom(s)', { min: 2, max: 80 }),
    identityNumber: str(body.identityNumber, 'Numéro CNIB', { min: 4, max: 40 }),
    phone: phone(body.phone, 'Téléphone'),
    email: email(body.email, 'Adresse e-mail'),
    capacity: oneOf(body.capacity, 'En qualité de', ['Propriétaire', 'Autre']),
    dossierNumber: optional(body.dossierNumber, 'Numéro de dossier', { max: 40 }),
    site: str(body.site, 'Site', { min: 1, max: 20 }),
    parcelNumber: str(body.parcelNumber, 'Parcelle', { min: 1, max: 30 }),
    lot: str(body.lot, 'Lot', { min: 1, max: 20 }),
    section: str(body.section, 'Section', { min: 1, max: 20 }),
  };
}

publicRouter.post('/services/identification', asyncHandler(async (req, res) => {
  const data = applicantFields(req.body);
  const created = await createRequest('identification', 'IDP', data);
  res.status(201).json({ reference: created.reference, message: "Votre demande d'identification de parcelle a bien été envoyée. Conservez votre référence pour le suivi." });
}));

publicRouter.post('/services/attestation', upload.single('receipt'), asyncHandler(async (req, res) => {
  const data = applicantFields(req.body);
  const file = req.file;
  if (!file) throw new HttpError(400, 'La quittance de solde au format PDF est obligatoire.');
  if (file.mimetype !== 'application/pdf' && !/\.pdf$/i.test(file.originalname || '')) {
    throw new HttpError(400, 'La quittance de solde doit être un fichier PDF.');
  }
  data.receipt_url = await saveBuffer(file.buffer, file.originalname || 'quittance.pdf', { resourceType: 'raw', subdir: 'documents' });
  const created = await createRequest('attestation', 'ATP', data);
  res.status(201).json({ reference: created.reference, message: "Votre demande d'attestation provisoire a bien été envoyée. Conservez votre référence pour le suivi." });
}));

publicRouter.post('/services/reclamation', upload.single('attachment'), asyncHandler(async (req, res) => {
  const file = req.file;
  const data = {
    lastName: str(req.body.lastName, 'Nom', { min: 2, max: 80 }),
    firstName: str(req.body.firstName, 'Prénom(s)', { min: 2, max: 80 }),
    identityNumber: str(req.body.identityNumber, 'N° NIP ou CNIB/Passeport', { min: 4, max: 40 }),
    nature: str(req.body.nature, 'Nature de la réclamation', { min: 2, max: 120 }),
    phone: phone(req.body.phone, 'Téléphone'),
    email: email(req.body.email, 'Adresse e-mail'),
    site: str(req.body.site, 'Site', { min: 1, max: 20 }),
    section: str(req.body.section, 'Section', { min: 1, max: 20 }),
    lot: str(req.body.lot, 'Lot', { min: 1, max: 20 }),
    parcelNumber: str(req.body.parcelNumber, 'Numéro de la parcelle', { min: 1, max: 30 }),
    description: str(req.body.description, 'Description', { min: 10, max: 4000 }),
  };
  if (file) {
    if (!imageOrPdf.includes(file.mimetype) && !/\.(jpe?g|png|webp|pdf)$/i.test(file.originalname || '')) {
      throw new HttpError(400, 'La pièce jointe doit être une image (JPG, PNG, WebP) ou un PDF.');
    }
    data.attachment_url = await saveBuffer(file.buffer, file.originalname || 'piece-jointe', {
      resourceType: file.mimetype === 'application/pdf' ? 'raw' : 'image',
      subdir: 'documents',
    });
  }
  const created = await createRequest('reclamation', 'REC', data);
  res.status(201).json({ reference: created.reference, message: "Votre réclamation a bien été envoyée. Nous nous engageons à la traiter dans les meilleurs délais." });
}));

publicRouter.post('/services/subscription', asyncHandler(async (req, res) => {
  const data = {
    productType: oneOf(req.body.productType, 'Produit', SUBSCRIPTION_PRODUCTS),
    site: str(req.body.site, 'Site', { min: 1, max: 20 }),
    lastName: str(req.body.lastName, 'Nom', { min: 2, max: 80 }),
    firstName: str(req.body.firstName, 'Prénom(s)', { min: 2, max: 80 }),
    identityType: oneOf(req.body.identityType, "Type de pièce d'identité", ['CNIB', 'Passeport', 'NIF']),
    identityNumber: str(req.body.identityNumber, "Numéro de pièce d'identité", { min: 4, max: 40 }),
    phone: phone(req.body.phone, 'Téléphone'),
    email: email(req.body.email, 'Adresse e-mail'),
    message: optional(req.body.message, 'Message', { max: 1500 }),
  };
  const settings = await getPaymentSettings();
  const amount = computeDepositAmount(settings);
  const created = await createRequest('souscription', 'SOU', data);
  res.status(201).json({
    reference: created.reference,
    message: "Votre demande de souscription a bien été enregistrée. Choisissez le type de parcelle puis réglez les frais de souscription en ligne.",
    amount,
    amount_formatted: formatAmount(amount, settings),
    deposit_label: settings.depositLabel,
    currency: settings.currency,
    currency_label: settings.currencyLabel,
  });
}));

publicRouter.get('/services/subscription/parcel-types', asyncHandler(async (req, res) => {
  const product = optional(req.query.product, 'Produit', { max: 80 })
    || 'Parcelle';
  if (!SUBSCRIPTION_PRODUCTS.includes(product)) {
    throw new HttpError(400, 'Produit inconnu.');
  }
  res.json({ product, types: await listParcelTypes(product, { enabledOnly: true }) });
}));

// Enregistre le type de parcelle choisi avant le paiement.
publicRouter.post('/services/subscription/parcel-type', asyncHandler(async (req, res) => {
  const reference = str(req.body.reference, 'Référence de la demande', { min: 4, max: 40 });
  const parcelTypeCode = str(req.body.parcelType, 'Type de parcelle', { min: 2, max: 80 });
  const { rows } = await query(
    "SELECT id, data FROM requests WHERE upper(reference) = upper($1) AND type = 'souscription'",
    [reference],
  );
  const request = rows[0];
  if (!request) throw new HttpError(404, 'Demande de souscription introuvable.');
  const productType = request.data?.productType || 'Parcelle';
  const type = await findParcelType(productType, parcelTypeCode);
  if (!type) throw new HttpError(400, "Ce type de parcelle n'est pas proposé pour ce produit.");
  const data = {
    ...(request.data || {}),
    parcelType: type.name,
    parcelTypeCode: type.code,
    parcelPrice: Number(type.price || 0),
    parcelId: null,
    parcelTitle: '',
    productPrice: 0,
  };
  await query('UPDATE requests SET data = $1::jsonb, updated_at = now() WHERE id = $2', [JSON.stringify(data), request.id]);
  res.json({ reference, parcelType: type.name, parcelTypeCode: type.code, price: Number(type.price || 0) });
}));

// Enregistre la parcelle (produit) choisie apres le type, avant le paiement.
publicRouter.post('/services/subscription/parcel', asyncHandler(async (req, res) => {
  const reference = str(req.body.reference, 'Référence de la demande', { min: 4, max: 40 });
  const productId = Number(req.body.productId);
  if (!Number.isInteger(productId) || productId <= 0) throw new HttpError(400, 'Produit invalide.');
  const { rows: requestRows } = await query(
    "SELECT id, data FROM requests WHERE upper(reference) = upper($1) AND type = 'souscription'",
    [reference],
  );
  const request = requestRows[0];
  if (!request) throw new HttpError(404, 'Demande de souscription introuvable.');
  const { rows: productRows } = await query('SELECT * FROM products WHERE id = $1 AND published = TRUE', [productId]);
  const product = productRows[0];
  if (!product) throw new HttpError(404, 'Parcelle introuvable.');
  // Prix numerique : on tente de lire le champ price (texte libre) comme nombre.
  let productPrice = 0;
  const priceText = String(product.price || '').replace(/[^0-9.,]/g, '').replace(',', '.');
  if (priceText) {
    const n = Number(priceText);
    if (Number.isFinite(n) && n > 0) productPrice = n;
  }
  const data = {
    ...(request.data || {}),
    parcelId: product.id,
    parcelTitle: product.title,
    productPrice,
    // Le montant a regler reste le prix de souscription du type choisi.
    parcelPrice: Number(request.data?.parcelPrice || 0),
  };
  await query('UPDATE requests SET data = $1::jsonb, updated_at = now() WHERE id = $2', [JSON.stringify(data), request.id]);
  res.json({ reference, parcelId: product.id, parcelTitle: product.title, price: data.parcelPrice, productPrice });
}));

// ------------------------- Paiement de la souscription -------------------------

publicRouter.get('/payments/options', asyncHandler(async (_req, res) => {
  res.json(await getPublicPaymentOptions());
}));

publicRouter.post('/payments', asyncHandler(async (req, res) => {
  const requestReference = str(req.body.requestReference, 'Référence de la demande', { min: 4, max: 40 });
  const methodCode = str(req.body.methodCode, 'Moyen de paiement', { min: 1, max: 80 });
  const payment = await createSubscriptionPayment({ requestReference, methodCode });
  res.status(201).json(payment);
}));

publicRouter.get('/payments/:reference', asyncHandler(async (req, res) => {
  res.json(await getPublicPayment(req.params.reference));
}));

publicRouter.post('/payments/:reference/checkout', asyncHandler(async (req, res) => {
  res.json(await startPaymentCheckout(req.params.reference, req));
}));

publicRouter.post('/payments/:reference/confirm', asyncHandler(async (req, res) => {
  const result = await confirmOnlinePayment(req.params.reference);
  res.json(await publicPayment(result.payment));
}));

publicRouter.post('/payments/:reference/declare', upload.single('proof'), asyncHandler(async (req, res) => {
  const payerReference = str(req.body.payerReference, 'Référence de transaction ou de reçu', { min: 2, max: 120 });
  const payerPhone = phone(req.body.payerPhone, 'Téléphone', { required: false });
  let proofUrl = null;
  if (req.file) {
    const file = req.file;
    if (!imageOrPdf.includes(file.mimetype) && !/\.(jpe?g|png|webp|pdf)$/i.test(file.originalname || '')) {
      throw new HttpError(400, 'La preuve de paiement doit être une image (JPG, PNG, WebP) ou un PDF.');
    }
    proofUrl = await saveBuffer(file.buffer, file.originalname || 'preuve-paiement', {
      resourceType: file.mimetype === 'application/pdf' ? 'raw' : 'image',
      subdir: 'documents',
    });
  }
  const payment = await declareManualPayment(req.params.reference, { payerReference, payerPhone, proofUrl }, {
    baseUrl: siteBaseUrl(req),
  });
  res.json(payment);
}));

publicRouter.post('/payments/:reference/card-demo', upload.single('proof'), asyncHandler(async (req, res) => {
  let proofUrl = null;
  if (req.file) {
    const file = req.file;
    if (!imageOrPdf.includes(file.mimetype) && !/\.(jpe?g|png|webp|pdf)$/i.test(file.originalname || '')) {
      throw new HttpError(400, 'La preuve de paiement doit être une image (JPG, PNG, WebP) ou un PDF.');
    }
    proofUrl = await saveBuffer(file.buffer, file.originalname || 'preuve-paiement', {
      resourceType: file.mimetype === 'application/pdf' ? 'raw' : 'image',
      subdir: 'documents',
    });
  }
  res.json(await payWithTestCard(req.params.reference, req.body, { proofUrl }));
}));
