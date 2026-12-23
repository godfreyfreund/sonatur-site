import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { config, UPLOADS_DIR, ROOT_DIR } from './config.js';
import { errorHandler, notFound } from './http.js';
import { publicRouter } from './routes/public.js';
import { adminRouter } from './routes/admin.js';
import { ensureAdminUser } from './auth.js';
import { query } from './db.js';
import { handleStripeWebhook } from './payments.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(cors({ origin: config.isProduction ? true : [config.clientOrigin, 'http://localhost:5173', 'http://127.0.0.1:5173'], credentials: false }));

  // Webhook Stripe : le corps brut est necessaire pour verifier la signature.
  // Cette route doit etre declaree avant express.json().
  app.post('/api/payments/webhook/stripe', express.raw({ type: 'application/json', limit: '1mb' }), async (req, res) => {
    try {
      await handleStripeWebhook(req.body, req.headers['stripe-signature']);
      res.json({ received: true });
    } catch (err) {
      console.error('[paiement] webhook Stripe refuse :', err.message);
      res.status(err.status || 400).json({ error: err.message || 'Webhook invalide.' });
    }
  });

  app.use(express.json({ limit: '2mb' }));

  app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d', fallthrough: true }));

  app.use('/api', publicRouter);
  app.use('/api/admin', adminRouter);

  // En production, le serveur sert aussi le front React compile.
  const clientDist = path.join(ROOT_DIR, '..', 'client', 'dist');
  if (fs.existsSync(path.join(clientDist, 'index.html'))) {
    app.use(express.static(clientDist, { index: false, maxAge: '1h' }));
    app.get(/^\/(?!api\/|uploads\/).*/, (_req, res) => {
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.use('/api', notFound);
  app.use(errorHandler);
  return app;
}

async function ensureProductTypes() {
  // Etend la contrainte des types de produits si la base existante ne connait pas encore
  // le type « maisons-residences ».
  const { rows } = await query(
    `SELECT conname FROM pg_constraint
     WHERE conrelid = 'products'::regclass AND contype = 'c'
       AND pg_get_constraintdef(oid) ILIKE '%type%'`,
  );
  if (rows.length === 0) return;
  for (const row of rows) {
    await query(`ALTER TABLE products DROP CONSTRAINT IF EXISTS "${String(row.conname).replace(/"/g, '""')}"`);
  }
  await query(
    `ALTER TABLE products ADD CONSTRAINT products_type_check
     CHECK (type IN ('parcelles', 'maisons-residences', 'plateaux-residentiels', 'plateaux-bureaux'))`,
  );
}

export async function initApp() {
  // Verifie la connexion et cree le compte admin par defaut si besoin.
  await query('SELECT 1');
  await ensureAdminUser();
  try {
    await ensureProductTypes();
  } catch (err) {
    console.warn('[demarrage] Mise a jour du schema des produits ignoree :', err.message);
  }
}
