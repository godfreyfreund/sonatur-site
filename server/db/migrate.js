import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertDatabaseConfig } from '../src/config.js';
import { pool } from '../src/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function migrate() {
  assertDatabaseConfig();
  const sql = await fs.readFile(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(sql);
  console.log('Schema applique avec succes.');
}

migrate()
  .catch((err) => {
    console.error('Echec de la migration :', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
