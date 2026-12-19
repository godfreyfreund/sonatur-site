// Migre toutes les images/documents du seed vers Cloudinary et met a jour les URLs en base.
// Usage : npm run cloudinary:sync   (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET requis)
import fs from 'node:fs/promises';
import path from 'node:path';
import { assertDatabaseConfig, cloudinaryEnabled, UPLOADS_DIR } from '../src/config.js';
import { pool } from '../src/db.js';
import { uploadExistingSeedFile } from '../src/media.js';

const JSONB_COLUMNS = [
  ['settings', 'value'],
  ['dossiers', 'title_steps'],
  ['requests', 'data'],
];
const TEXT_COLUMNS = [
  ['pages', 'image_url'],
  ['pages', 'pdf_url'],
  ['products', 'image_url'],
  ['projects', 'image_url'],
  ['posts', 'image_url'],
  ['gallery_items', 'image_url'],
  ['offers', 'file_url'],
];

async function main() {
  assertDatabaseConfig();
  if (!cloudinaryEnabled()) {
    console.error('Cloudinary n\'est pas configure. Renseignez CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY et CLOUDINARY_API_SECRET dans server/.env.');
    process.exit(1);
  }
  const seedDir = path.join(UPLOADS_DIR, 'seed');
  let files = [];
  try {
    files = await fs.readdir(seedDir);
  } catch {
    console.error('Dossier server/uploads/seed introuvable. Lancez d\'abord : npm run db:seed');
    process.exit(1);
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    let migrated = 0;
    for (const file of files) {
      const localUrl = `/uploads/seed/${file}`;
      const { rows } = await client.query(
        `SELECT COUNT(*)::int AS total FROM (
           SELECT 1 FROM pages WHERE image_url LIKE $1 OR pdf_url LIKE $1
           UNION ALL SELECT 1 FROM products WHERE image_url LIKE $1
           UNION ALL SELECT 1 FROM projects WHERE image_url LIKE $1
           UNION ALL SELECT 1 FROM posts WHERE image_url LIKE $1
           UNION ALL SELECT 1 FROM gallery_items WHERE image_url LIKE $1
           UNION ALL SELECT 1 FROM settings WHERE value::text LIKE $1
           UNION ALL SELECT 1 FROM dossiers WHERE title_steps::text LIKE $1
           UNION ALL SELECT 1 FROM offers WHERE file_url LIKE $1
         ) t`,
        [`%${localUrl}%`],
      );
      if (rows[0].total === 0) continue;

      const remoteUrl = await uploadExistingSeedFile(file);
      for (const [table, column] of TEXT_COLUMNS) {
        await client.query(`UPDATE ${table} SET ${column} = replace(${column}, $1, $2) WHERE ${column} LIKE $3`, [localUrl, remoteUrl, `%${localUrl}%`]);
      }
      for (const [table, column] of JSONB_COLUMNS) {
        await client.query(
          `UPDATE ${table} SET ${column} = replace(${column}::text, $1, $2)::jsonb WHERE ${column}::text LIKE $3`,
          [localUrl, remoteUrl, `%${localUrl}%`],
        );
      }
      migrated += 1;
      console.log(`  ${file} -> ${remoteUrl}`);
    }
    await client.query('COMMIT');
    console.log(`Termine : ${migrated} fichier(s) migre(s) vers Cloudinary.`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

main()
  .catch((err) => {
    console.error('Echec de la migration Cloudinary :', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
