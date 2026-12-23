import { Router } from 'express';
import multer from 'multer';
import { query } from '../db.js';
import { asyncHandler, HttpError } from '../http.js';
import { hashPassword, requireAdmin, signToken, verifyPassword } from '../auth.js';
import { str, optional, email, oneOf, boolean, int, ensureSlug, slugify } from '../validate.js';
import { saveBuffer } from '../media.js';
import { publicDossier } from '../requests.js';
import {
  maskPaymentSettings, sanitizePaymentSettings, listAdminPayments, getAdminPayment, updateAdminPayment,
  syncAdminPayment, PAYMENT_STATUSES, PAYMENT_CATEGORIES, PAYMENT_PROVIDERS,
} from '../payments.js';
import { SUBSCRIPTION_PRODUCTS, PARCEL_TYPE_ICONS } from '../parcel-types.js';
import { PRODUCT_TYPES } from '../catalog.js';

export const adminRouter = Router();

// ------------------------- Authentification -------------------------

adminRouter.post('/login', asyncHandler(async (req, res) => {
  const loginEmail = email(req.body.email, 'Adresse e-mail', { required: true }).toLowerCase();
  const password = str(req.body.password, 'Mot de passe', { required: true, max: 200 });
  const { rows } = await query('SELECT * FROM admin_users WHERE lower(email) = $1', [loginEmail]);
  const user = rows[0];
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    throw new HttpError(401, 'Adresse e-mail ou mot de passe incorrect.');
  }
  res.json({ token: signToken(user), user: { id: user.id, email: user.email, name: user.name } });
}));

adminRouter.use(requireAdmin);

adminRouter.get('/me', (req, res) => res.json({ user: req.admin }));

adminRouter.post('/account/password', asyncHandler(async (req, res) => {
  const current = str(req.body.currentPassword, 'Mot de passe actuel', { required: true, max: 200 });
  const next = str(req.body.newPassword, 'Nouveau mot de passe', { required: true, min: 8, max: 200 });
  const { rows } = await query('SELECT * FROM admin_users WHERE id = $1', [req.admin.id]);
  if (!rows[0] || !(await verifyPassword(current, rows[0].password_hash))) {
    throw new HttpError(400, 'Le mot de passe actuel est incorrect.');
  }
  await query('UPDATE admin_users SET password_hash = $1 WHERE id = $2', [await hashPassword(next), req.admin.id]);
  res.json({ message: 'Mot de passe mis à jour.' });
}));

// ------------------------- Statistiques -------------------------

adminRouter.get('/stats', asyncHandler(async (_req, res) => {
  const [{ rows: counts }, { rows: recent }, { rows: byType }] = await Promise.all([
    query(`SELECT
      (SELECT COUNT(*)::int FROM posts) AS posts,
      (SELECT COUNT(*)::int FROM products) AS products,
      (SELECT COUNT(*)::int FROM projects) AS projects,
      (SELECT COUNT(*)::int FROM gallery_items) AS gallery,
      (SELECT COUNT(*)::int FROM offers) AS offers,
      (SELECT COUNT(*)::int FROM dossiers) AS dossiers,
      (SELECT COUNT(*)::int FROM requests) AS requests,
      (SELECT COUNT(*)::int FROM requests WHERE status = 'Nouvelle') AS requests_new,
      (SELECT COUNT(*)::int FROM payments WHERE status IN ('En attente', 'À confirmer')) AS payments_pending,
      (SELECT COUNT(*)::int FROM payments WHERE status = 'Payé') AS payments_paid,
      (SELECT COALESCE(SUM(amount), 0)::float FROM payments WHERE status = 'Payé') AS payments_total`),
    query('SELECT id, reference, type, status, created_at, data FROM requests ORDER BY created_at DESC LIMIT 8'),
    query('SELECT type, COUNT(*)::int AS total FROM requests GROUP BY type ORDER BY total DESC'),
  ]);
  res.json({ counts: counts[0], recent, byType });
}));

// ------------------------- Parametres -------------------------

const SETTING_KEYS = ['site', 'home', 'contact', 'socials', 'hero', 'stats', 'payments'];

adminRouter.get('/settings', asyncHandler(async (_req, res) => {
  const { rows } = await query('SELECT key, value, updated_at FROM settings ORDER BY key');
  res.json(rows.map((row) => (
    row.key === 'payments' ? { ...row, value: maskPaymentSettings(row.value) } : row
  )));
}));

adminRouter.put('/settings/:key', asyncHandler(async (req, res) => {
  const key = oneOf(req.params.key, 'Clé', SETTING_KEYS);
  let value = req.body.value;
  if (key === 'payments') {
    const { rows: existingRows } = await query("SELECT value FROM settings WHERE key = 'payments'");
    value = sanitizePaymentSettings(value, existingRows[0]?.value);
  } else if (value === null || typeof value !== 'object') {
    throw new HttpError(400, 'La valeur doit être un objet JSON.');
  }
  const { rows } = await query(
    `INSERT INTO settings (key, value, updated_at) VALUES ($1, $2::jsonb, now())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now() RETURNING key, value, updated_at`,
    [key, JSON.stringify(value)],
  );
  const row = rows[0];
  res.json(key === 'payments' ? { ...row, value: maskPaymentSettings(row.value) } : row);
}));

// ------------------------- CRUD generique -------------------------

function convertField(name, spec, raw, body) {
  const label = spec.label || name;
  switch (spec.type) {
    case 'string': {
      const required = Boolean(spec.required);
      const value = spec.allowed
        ? oneOf(raw, label, spec.allowed, { required })
        : str(raw, label, { required, min: spec.min ?? 0, max: spec.max ?? 255 });
      if (!value && spec.nullOnEmpty) return null;
      return value;
    }
    case 'text':
      return str(raw, label, { required: Boolean(spec.required), min: spec.min ?? 0, max: spec.max ?? 20000 });
    case 'url':
      return optional(raw, label, { max: 500 });
    case 'bool':
      return boolean(raw, spec.default ?? false);
    case 'int': {
      if (raw === '' || raw === null || raw === undefined) return null;
      const n = int(raw, NaN);
      if (!Number.isFinite(n)) throw new HttpError(400, `Le champ « ${label} » doit être un nombre entier.`);
      return n;
    }
    case 'num': {
      if (raw === '' || raw === null || raw === undefined) return spec.required ? 0 : null;
      const n = Number(raw);
      if (!Number.isFinite(n)) throw new HttpError(400, `Le champ « ${label} » doit être un nombre.`);
      return n;
    }
    case 'date': {
      const v = optional(raw, label, { max: 40 });
      if (!v) return spec.defaultNow ? new Date().toISOString() : null;
      const d = new Date(v);
      if (Number.isNaN(d.getTime())) throw new HttpError(400, `Le champ « ${label} » n'est pas une date valide.`);
      return d.toISOString();
    }
    case 'lines': {
      const arr = Array.isArray(raw) ? raw : String(raw ?? '').split(/\r?\n/);
      const lines = arr.map((x) => String(x).trim()).filter(Boolean);
      if (typeof raw === 'string' && raw.length > 30000) throw new HttpError(400, `Le champ « ${label} » est trop long.`);
      if (lines.some((l) => l.length > 3000)) throw new HttpError(400, `Chaque paragraphe de « ${label} » ne doit pas dépasser 3000 caractères.`);
      return JSON.stringify(lines);
    }
    case 'list': {
      const arr = Array.isArray(raw) ? raw : String(raw ?? '').split(',');
      return JSON.stringify(arr.map((x) => String(x).trim()).filter(Boolean).slice(0, 30));
    }
    case 'json': {
      let v = raw;
      if (typeof raw === 'string') {
        try { v = raw.trim() ? JSON.parse(raw) : spec.default ?? []; } catch { throw new HttpError(400, `Le champ « ${label} » contient un JSON invalide.`); }
      }
      if (v === null || typeof v !== 'object') throw new HttpError(400, `Le champ « ${label} » doit être un objet ou un tableau JSON.`);
      return JSON.stringify(v);
    }
    case 'slug': {
      const v = optional(raw, label, { max: 90 });
      if (v) return ensureSlug(v, label);
      const source = body[spec.from || 'title'];
      return slugify(source || `element-${Date.now()}`);
    }
    default:
      throw new Error(`Type de champ inconnu : ${spec.type}`);
  }
}

function createCrud(resource) {
  const { name, table, fields, order = 'id DESC', updatedAt = true } = resource;
  const fieldNames = Object.keys(fields);

  adminRouter.get(`/${name}`, asyncHandler(async (_req, res) => {
    const { rows } = await query(`SELECT * FROM ${table} ORDER BY ${order}`);
    res.json(rows);
  }));

  adminRouter.get(`/${name}/:id`, asyncHandler(async (req, res) => {
    const { rows } = await query(`SELECT * FROM ${table} WHERE id = $1`, [req.params.id]);
    if (!rows[0]) throw new HttpError(404, 'Element introuvable.');
    res.json(rows[0]);
  }));

  adminRouter.post(`/${name}`, asyncHandler(async (req, res) => {
    const body = req.body || {};
    const cols = [];
    const vals = [];
    for (const key of fieldNames) {
      const value = convertField(key, fields[key], body[key], body);
      cols.push(key);
      vals.push(value);
    }
    const placeholders = cols.map((_, i) => `$${i + 1}`);
    const { rows } = await query(
      `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders.join(', ')}) RETURNING *`,
      vals,
    );
    res.status(201).json(rows[0]);
  }));

  adminRouter.put(`/${name}/:id`, asyncHandler(async (req, res) => {
    const body = req.body || {};
    const cols = [];
    const vals = [];
    for (const key of fieldNames) {
      // En modification, un champ absent est ignore ; present mais vide declenche l'erreur.
      if (!(key in body)) continue;
      const value = convertField(key, fields[key], body[key], body);
      cols.push(key);
      vals.push(value);
    }
    if (updatedAt) cols.push('updated_at');
    if (cols.length === 0) throw new HttpError(400, 'Aucune modification fournie.');
    const sets = cols.map((c, i) => (c === 'updated_at' ? 'updated_at = now()' : `${c} = $${i + 1}`));
    const params = cols.filter((c) => c !== 'updated_at');
    vals.push(req.params.id);
    const { rows } = await query(
      `UPDATE ${table} SET ${sets.join(', ')} WHERE id = $${params.length + 1} RETURNING *`,
      vals,
    );
    if (!rows[0]) throw new HttpError(404, 'Element introuvable.');
    res.json(rows[0]);
  }));

  adminRouter.delete(`/${name}/:id`, asyncHandler(async (req, res) => {
    const { rowCount } = await query(`DELETE FROM ${table} WHERE id = $1`, [req.params.id]);
    if (!rowCount) throw new HttpError(404, 'Element introuvable.');
    res.json({ message: 'Element supprimé.' });
  }));
}

createCrud({
  name: 'payment-methods', table: 'payment_methods', order: 'sort, id',
  fields: {
    name: { type: 'string', required: true, max: 100 },
    code: { type: 'slug', from: 'name' },
    category: { type: 'string', required: true, allowed: PAYMENT_CATEGORIES },
    provider: { type: 'string', required: true, allowed: PAYMENT_PROVIDERS },
    description: { type: 'text', max: 500 },
    instructions: { type: 'text', max: 4000 },
    account_label: { type: 'string', max: 120 },
    account_number: { type: 'string', max: 300 },
    payment_link: { type: 'url', max: 500 },
    logo_url: { type: 'url' },
    brand_color: { type: 'string', max: 20 },
    icon: { type: 'string', max: 40 },
    enabled: { type: 'bool', default: true },
    sort: { type: 'int' },
  },
});

createCrud({
  name: 'parcel-types', table: 'parcel_types', order: 'product, sort, id',
  fields: {
    product: { type: 'string', required: true, allowed: SUBSCRIPTION_PRODUCTS },
    name: { type: 'string', required: true, max: 150 },
    code: { type: 'slug', from: 'name' },
    description: { type: 'text', max: 600 },
    price: { type: 'num', required: false },
    image_url: { type: 'url' },
    icon: { type: 'string', required: true, allowed: PARCEL_TYPE_ICONS },
    enabled: { type: 'bool', default: true },
    sort: { type: 'int' },
  },
});

createCrud({
  name: 'posts', table: 'posts', order: 'published_at DESC, id DESC',
  fields: {
    title: { type: 'string', required: true, max: 200 },
    slug: { type: 'slug', from: 'title' },
    excerpt: { type: 'text', max: 600 },
    content: { type: 'text', required: true, max: 60000 },
    image_url: { type: 'url' },
    category: { type: 'string', max: 60 },
    published_at: { type: 'date', defaultNow: true },
    published: { type: 'bool', default: true },
  },
});

createCrud({
  name: 'projects', table: 'projects', order: 'type, sort, id',
  fields: {
    type: { type: 'string', required: true, allowed: ['realises', 'en-cours', 'a-venir', 'reserves'] },
    title: { type: 'string', required: true, max: 200 },
    slug: { type: 'slug', from: 'title' },
    location: { type: 'string', max: 120 },
    category: { type: 'string', max: 60 },
    description: { type: 'text', max: 4000 },
    image_url: { type: 'url' },
    sort: { type: 'int' },
    published: { type: 'bool', default: true },
  },
});

createCrud({
  name: 'products', table: 'products', order: 'type, sort, id',
  fields: {
    type: { type: 'string', required: true, allowed: PRODUCT_TYPES },
    title: { type: 'string', required: true, max: 200 },
    slug: { type: 'slug', from: 'title' },
    description: { type: 'text', max: 4000 },
    image_url: { type: 'url' },
    location: { type: 'string', max: 120 },
    surface: { type: 'string', max: 60 },
    price: { type: 'string', max: 60 },
    status: { type: 'string', max: 60 },
    features: { type: 'list' },
    site_id: { type: 'int' },
    sort: { type: 'int' },
    published: { type: 'bool', default: true },
  },
});

createCrud({
  name: 'gallery', table: 'gallery_items', order: 'sort, id', updatedAt: false,
  fields: {
    title: { type: 'string', required: true, max: 150 },
    category: { type: 'string', required: true, max: 60 },
    image_url: { type: 'url', required: true },
    sort: { type: 'int' },
  },
});

createCrud({
  name: 'offers', table: 'offers', order: 'published_at DESC, id DESC',
  fields: {
    type: { type: 'string', required: true, allowed: ['appels-offres', 'stage', 'plan-passation', 'cahier-charge'] },
    title: { type: 'string', required: true, max: 250 },
    reference: { type: 'string', max: 80 },
    description: { type: 'text', max: 4000 },
    file_url: { type: 'url' },
    department: { type: 'string', max: 100 },
    contract_type: { type: 'string', max: 80 },
    deadline: { type: 'date' },
    status: { type: 'string', max: 20, allowed: ['Actif', 'Cloture'] },
    published_at: { type: 'date', defaultNow: true },
    published: { type: 'bool', default: true },
  },
});

createCrud({
  name: 'pages', table: 'pages', order: 'id',
  fields: {
    title: { type: 'string', required: true, max: 200 },
    slug: { type: 'slug', from: 'title' },
    subtitle: { type: 'string', max: 250 },
    intro: { type: 'text', max: 1500 },
    body: { type: 'lines' },
    image_url: { type: 'url' },
    pdf_url: { type: 'url' },
  },
});

createCrud({
  name: 'sites', table: 'sites', order: 'sort, id', updatedAt: false,
  fields: {
    code: { type: 'string', required: true, max: 10 },
    name: { type: 'string', required: true, max: 100 },
    sort: { type: 'int' },
  },
});

createCrud({
  name: 'dossiers', table: 'dossiers', order: 'id DESC',
  fields: {
    dossier_number: { type: 'string', required: true, max: 40 },
    holder_name: { type: 'string', required: true, max: 120 },
    identity_number: { type: 'string', max: 40, nullOnEmpty: true },
    site_code: { type: 'string', max: 10, nullOnEmpty: true },
    section: { type: 'string', max: 20, nullOnEmpty: true },
    lot: { type: 'string', max: 20, nullOnEmpty: true },
    parcel_number: { type: 'string', max: 30, nullOnEmpty: true },
    title_status: { type: 'string', max: 120 },
    title_steps: { type: 'json', default: [] },
    balance: { type: 'num' },
  },
});

// ------------------------- Demandes -------------------------

adminRouter.get('/requests', asyncHandler(async (req, res) => {
  const type = optional(req.query.type, 'Type', { max: 30 });
  const status = optional(req.query.status, 'Statut', { max: 30 });
  const search = optional(req.query.q, 'Recherche', { max: 80 });
  const params = [];
  const where = [];
  if (type) { params.push(type); where.push(`type = $${params.length}`); }
  if (status) { params.push(status); where.push(`status = $${params.length}`); }
  if (search) {
    params.push(`%${search}%`);
    where.push(`(reference ILIKE $${params.length} OR data::text ILIKE $${params.length})`);
  }
  const sql = `SELECT id, reference, type, status, response, created_at, updated_at, data FROM requests
               ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY created_at DESC LIMIT 300`;
  const { rows } = await query(sql, params);
  const ids = rows.map((r) => r.id);
  const paymentsByRequest = new Map();
  if (ids.length > 0) {
    const { rows: pays } = await query(
      `SELECT DISTINCT ON (request_id) * FROM payments WHERE request_id = ANY($1::int[])
       ORDER BY request_id, created_at DESC, id DESC`,
      [ids],
    );
    for (const pay of pays) paymentsByRequest.set(pay.request_id, { ...pay, amount: Number(pay.amount) });
  }
  res.json(rows.map((r) => ({ ...r, data: { ...r.data }, payment: paymentsByRequest.get(r.id) || null })));
}));

adminRouter.get('/requests/:id', asyncHandler(async (req, res) => {
  const { rows } = await query('SELECT * FROM requests WHERE id = $1', [req.params.id]);
  if (!rows[0]) throw new HttpError(404, 'Demande introuvable.');
  res.json(rows[0]);
}));

adminRouter.put('/requests/:id', asyncHandler(async (req, res) => {
  const status = oneOf(req.body.status, 'Statut', ['Nouvelle', 'En cours', 'Traitée', 'Rejetée']);
  const response = str(req.body.response, 'Réponse', { required: false, max: 4000 });
  const { rows } = await query(
    `UPDATE requests SET status = $1, response = $2, updated_at = now() WHERE id = $3
     RETURNING id, reference, type, status, response, created_at, updated_at, data`,
    [status, response || null, req.params.id],
  );
  if (!rows[0]) throw new HttpError(404, 'Demande introuvable.');
  res.json(rows[0]);
}));

adminRouter.delete('/requests/:id', asyncHandler(async (req, res) => {
  const { rowCount } = await query('DELETE FROM requests WHERE id = $1', [req.params.id]);
  if (!rowCount) throw new HttpError(404, 'Demande introuvable.');
  res.json({ message: 'Demande supprimée.' });
}));

// ------------------------- Paiements des souscriptions -------------------------

adminRouter.get('/payments', asyncHandler(async (req, res) => {
  const status = optional(req.query.status, 'Statut', { max: 30 });
  if (status && !PAYMENT_STATUSES.includes(status)) throw new HttpError(400, 'Statut de paiement invalide.');
  const q = optional(req.query.q, 'Recherche', { max: 80 });
  res.json(await listAdminPayments({ status, q }));
}));

adminRouter.get('/payments/:id', asyncHandler(async (req, res) => {
  const payment = await getAdminPayment(req.params.id);
  if (!payment) throw new HttpError(404, 'Paiement introuvable.');
  res.json(payment);
}));

adminRouter.put('/payments/:id', asyncHandler(async (req, res) => {
  const status = oneOf(req.body.status, 'Statut du paiement', PAYMENT_STATUSES);
  const adminNote = optional(req.body.adminNote, 'Note interne', { max: 2000 });
  res.json(await updateAdminPayment(req.params.id, { status, adminNote }));
}));

adminRouter.post('/payments/:id/sync', asyncHandler(async (req, res) => {
  res.json(await syncAdminPayment(req.params.id));
}));

// ------------------------- Televersement (Cloudinary ou local) -------------------------

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1 } });
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];

adminRouter.post('/upload', upload.single('file'), asyncHandler(async (req, res) => {
  const file = req.file;
  if (!file) throw new HttpError(400, 'Aucun fichier reçu.');
  if (!ALLOWED_MIME.includes(file.mimetype)) throw new HttpError(400, 'Format non autorisé. Utilisez JPG, PNG, WebP, GIF ou PDF.');
  const isPdf = file.mimetype === 'application/pdf';
  const url = await saveBuffer(file.buffer, file.originalname || (isPdf ? 'document.pdf' : 'image.jpg'), {
    resourceType: isPdf ? 'raw' : 'image',
    subdir: isPdf ? 'documents' : 'uploads',
  });
  res.status(201).json({ url, fileName: file.originalname, resourceType: isPdf ? 'raw' : 'image' });
}));

// ------------------------- Dossiers : vue publique pour l'admin -------------------------

adminRouter.get('/dossiers-public/:id', asyncHandler(async (req, res) => {
  const { rows } = await query(
    'SELECT d.*, s.name AS site_name FROM dossiers d LEFT JOIN sites s ON s.code = d.site_code WHERE d.id = $1',
    [req.params.id],
  );
  if (!rows[0]) throw new HttpError(404, 'Dossier introuvable.');
  res.json(publicDossier(rows[0], { withBalance: true }));
}));
