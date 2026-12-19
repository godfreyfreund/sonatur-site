import { query } from './db.js';
import { generateReference } from './validate.js';

// Cree une demande avec une reference unique (re-essaie si collision).
export async function createRequest(type, prefix, data, status = 'Nouvelle') {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const reference = generateReference(prefix);
    try {
      const { rows } = await query(
        `INSERT INTO requests (reference, type, data, status) VALUES ($1, $2, $3::jsonb, $4)
         RETURNING id, reference, type, status, created_at`,
        [reference, type, JSON.stringify(data), status],
      );
      return rows[0];
    } catch (err) {
      if (err.code !== '23505') throw err;
    }
  }
  throw new Error('Impossible de generer une reference unique.');
}

export async function findDossier({ mode, dossierNumber, identityNumber, site, section, lot, parcelNumber }) {
  if (mode === 'dossier') {
    const { rows } = await query(
      `SELECT d.*, s.name AS site_name FROM dossiers d LEFT JOIN sites s ON s.code = d.site_code
       WHERE upper(d.dossier_number) = upper($1) LIMIT 1`,
      [dossierNumber],
    );
    return rows[0] || null;
  }
  const { rows } = await query(
    `SELECT d.*, s.name AS site_name FROM dossiers d LEFT JOIN sites s ON s.code = d.site_code
     WHERE upper(d.identity_number) = upper($1) AND d.site_code = $2
       AND upper(d.section) = upper($3) AND upper(d.lot) = upper($4) AND upper(d.parcel_number) = upper($5)
     LIMIT 1`,
    [identityNumber, site, section, lot, parcelNumber],
  );
  return rows[0] || null;
}

export function publicDossier(d, { withBalance = false } = {}) {
  if (!d) return null;
  const out = {
    dossier_number: d.dossier_number,
    holder_name: d.holder_name,
    site_code: d.site_code,
    site_name: d.site_name,
    section: d.section,
    lot: d.lot,
    parcel_number: d.parcel_number,
    title_status: d.title_status,
    title_steps: d.title_steps || [],
    updated_at: d.updated_at,
  };
  if (withBalance) {
    out.balance = Number(d.balance);
    out.balance_formatted = `${Number(d.balance).toLocaleString('fr-FR')} F CFA`;
  }
  return out;
}
