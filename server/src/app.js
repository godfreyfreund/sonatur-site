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

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(cors({ origin: config.isProduction ? true : [config.clientOrigin, 'http://localhost:5173', 'http://127.0.0.1:5173'], credentials: false }));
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

export async function initApp() {
  // Verifie la connexion et cree le compte admin par defaut si besoin.
  await query('SELECT 1');
  await ensureAdminUser();
}
