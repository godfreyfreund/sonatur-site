// Insere uniquement les reglages et moyens de paiement par defaut.
// Rejouable : ne remplace jamais une configuration deja faite dans l'admin.
import { assertDatabaseConfig } from '../src/config.js';
import { pool } from '../src/db.js';
import { DEFAULT_PAYMENT_SETTINGS, DEFAULT_PAYMENT_METHODS } from '../src/payment-defaults.js';

async function main() {
  assertDatabaseConfig();
  await pool.query(
    "INSERT INTO settings (key, value, updated_at) VALUES ('payments', $1::jsonb, now()) ON CONFLICT (key) DO NOTHING",
    [JSON.stringify(DEFAULT_PAYMENT_SETTINGS)],
  );
  let inserted = 0;
  for (const m of DEFAULT_PAYMENT_METHODS) {
    const { rowCount } = await pool.query(
      `INSERT INTO payment_methods (code, name, category, provider, description, instructions,
         account_label, account_number, payment_link, enabled, sort)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       ON CONFLICT (code) DO NOTHING`,
      [m.code, m.name, m.category, m.provider, m.description, m.instructions,
        m.account_label, m.account_number, m.payment_link, m.enabled, m.sort],
    );
    inserted += rowCount;
  }
  const { rows: total } = await pool.query('SELECT COUNT(*)::int AS total FROM payment_methods');
  console.log(`Paiements prets : ${total[0].total} moyen(s) en base (${inserted} ajoute(s)), reglages par defaut assures.`);
}

main()
  .catch((err) => {
    console.error('Echec du seed paiements :', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
