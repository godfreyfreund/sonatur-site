// Insere uniquement les types de parcelles par defaut.
// Rejouable : ne remplace jamais une configuration deja faite dans l'admin.
import { assertDatabaseConfig } from '../src/config.js';
import { pool } from '../src/db.js';
import { DEFAULT_PARCEL_TYPES } from '../src/parcel-types.js';

async function main() {
  assertDatabaseConfig();
  let inserted = 0;
  for (const t of DEFAULT_PARCEL_TYPES) {
    const { rowCount } = await pool.query(
      `INSERT INTO parcel_types (code, product, name, description, price, icon, enabled, sort)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (code) DO NOTHING`,
      [t.code, t.product, t.name, t.description, t.price, t.icon, t.enabled, t.sort],
    );
    inserted += rowCount;
  }
  const { rows: total } = await pool.query('SELECT COUNT(*)::int AS total FROM parcel_types');
  console.log(`Types de parcelles prets : ${total[0].total} type(s) en base (${inserted} ajoute(s)).`);
}

main()
  .catch((err) => {
    console.error('Echec du seed types de parcelles :', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
