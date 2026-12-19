import { config, assertDatabaseConfig, cloudinaryEnabled } from './config.js';
import { createApp, initApp } from './app.js';

async function start() {
  assertDatabaseConfig();
  try {
    await initApp();
  } catch (err) {
    console.error('\n[demarrage] Impossible de joindre la base de donnees :', err.message);
    console.error('Verifiez DATABASE_URL dans server/.env, puis lancez : npm run db:setup\n');
    process.exit(1);
  }

  const app = createApp();
  const server = app.listen(config.port, process.env.HOST || '127.0.0.1', () => {
    console.log(`API SONATUR demarree sur http://localhost:${config.port}`);
    console.log(`  - Base de donnees : connectee`);
    console.log(`  - Cloudinary : ${cloudinaryEnabled() ? 'configure' : 'non configure (stockage local dans server/uploads)'}`);
    console.log(`  - Espace admin : http://localhost:${config.port}/admin`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`\n[demarrage] Le port ${config.port} est deja utilise. Changez PORT dans server/.env puis relancez.\n`);
      process.exit(1);
    }
    throw err;
  });

  const shutdown = (signal) => {
    console.log(`\n[${signal}] Arret du serveur...`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 5000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start();
