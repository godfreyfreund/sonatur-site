import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertDatabaseConfig } from '../src/config.js';
import { pool, withTransaction } from '../src/db.js';
import { ensureAdminUser } from '../src/auth.js';
import { saveSeedAsset } from '../src/media.js';
import { settings, pages, sites, products, projects, gallery, offers, dossiers, paymentMethods } from './seed-data.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  assertDatabaseConfig();
  const posts = JSON.parse(await fs.readFile(path.join(__dirname, 'content', 'posts.json'), 'utf8'));

  // 1. Fichiers : Cloudinary si configure, sinon copie locale dans uploads/seed.
  const assetCache = new Map();
  async function asset(fileName) {
    if (!fileName) return null;
    if (!assetCache.has(fileName)) assetCache.set(fileName, await saveSeedAsset(fileName));
    return assetCache.get(fileName);
  }

  // Le logo est utilise par l'interface (en-tete, pied de page, admin) : toujours le traiter.
  await asset('logo-sonatur.png');

  // 2. Contenu transforme (images -> URLs definitives).
  const resolvedSettings = {};
  for (const [key, value] of Object.entries(settings)) {
    const copy = structuredClone(value);
    if (key === 'hero') {
      for (const slide of copy.slides) slide.image = await asset(slide.image);
    }
    if (key === 'site' && copy.logoUrl && !/^https?:\/\//.test(copy.logoUrl)) {
      copy.logoUrl = await asset(copy.logoUrl);
    }
    if (key === 'home') {
      copy.missionImage = await asset(copy.missionImage);
      copy.visionImage = await asset(copy.visionImage);
      copy.qualityImage = await asset(copy.qualityImage);
      for (const k of Object.keys(copy.productImages || {})) {
        copy.productImages[k] = await asset(copy.productImages[k]);
      }
    }
    resolvedSettings[key] = copy;
  }
  const resolvedPages = [];
  for (const p of pages) resolvedPages.push({ ...p, image_url: await asset(p.image), pdf_url: await asset(p.pdf) });
  const resolvedProducts = [];
  for (const p of products) resolvedProducts.push({ ...p, image_url: await asset(p.image) });
  const resolvedProjects = [];
  for (const p of projects) resolvedProjects.push({ ...p, image_url: await asset(p.image) });
  const resolvedPosts = [];
  for (const p of posts) resolvedPosts.push({ ...p, image_url: await asset(p.image) });
  const resolvedGallery = [];
  for (const g of gallery) resolvedGallery.push({ ...g, image_url: await asset(g.image) });
  const resolvedOffers = [];
  for (const o of offers) resolvedOffers.push({ ...o, file_url: await asset(o.file) });

  await ensureAdminUser();

  await withTransaction(async (client) => {
    for (const [key, value] of Object.entries(resolvedSettings)) {
      if (key === 'payments') {
        // Ne pas ecraser les identifiants de paiement deja configures dans l'admin.
        await client.query(
          "INSERT INTO settings (key, value, updated_at) VALUES ($1, $2::jsonb, now()) ON CONFLICT (key) DO NOTHING",
          [key, JSON.stringify(value)],
        );
      } else {
        await client.query(
          `INSERT INTO settings (key, value, updated_at) VALUES ($1, $2::jsonb, now())
           ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
          [key, JSON.stringify(value)],
        );
      }
    }

    for (const m of paymentMethods) {
      await client.query(
        `INSERT INTO payment_methods (code, name, category, provider, description, instructions,
           account_label, account_number, payment_link, enabled, sort)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         ON CONFLICT (code) DO NOTHING`,
        [m.code, m.name, m.category, m.provider, m.description, m.instructions,
          m.account_label, m.account_number, m.payment_link, m.enabled, m.sort],
      );
    }

    for (const p of resolvedPages) {
      await client.query(
        `INSERT INTO pages (slug, title, subtitle, intro, body, image_url, pdf_url, updated_at)
         VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, now())
         ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, subtitle = EXCLUDED.subtitle, intro = EXCLUDED.intro,
           body = EXCLUDED.body, image_url = EXCLUDED.image_url, pdf_url = EXCLUDED.pdf_url, updated_at = now()`,
        [p.slug, p.title, p.subtitle, p.intro, JSON.stringify(p.body), p.image_url, p.pdf_url],
      );
    }

    for (const s of sites) {
      await client.query(
        `INSERT INTO sites (code, name, sort) VALUES ($1, $2, $3)
         ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, sort = EXCLUDED.sort`,
        [s.code, s.name, s.sort],
      );
    }

    for (const [i, p] of resolvedProducts.entries()) {
      const features = Array.isArray(p.features) && p.features.length
        ? p.features
        : ['Parcelles d’habitation', 'Parcelles de commerce', 'Viabilisation complète'];
      await client.query(
        `INSERT INTO products (type, slug, title, description, image_url, location, price, surface, status, features, site_id, published, sort)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, (SELECT id FROM sites WHERE code = $11), TRUE, $12)
         ON CONFLICT (slug) DO UPDATE SET type = EXCLUDED.type, title = EXCLUDED.title, description = EXCLUDED.description,
           image_url = EXCLUDED.image_url, location = EXCLUDED.location, price = EXCLUDED.price, surface = EXCLUDED.surface,
           status = EXCLUDED.status, features = EXCLUDED.features, site_id = EXCLUDED.site_id, sort = EXCLUDED.sort, updated_at = now()`,
        [p.type, p.slug, p.title, p.description, p.image_url, p.location, p.price || null, p.surface || null, p.status || 'Disponible', JSON.stringify(features), p.site || null, i + 1],
      );
    }

    for (const [i, p] of resolvedProjects.entries()) {
      await client.query(
        `INSERT INTO projects (type, slug, title, location, category, description, image_url, published, sort)
         VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE, $8)
         ON CONFLICT (slug) DO UPDATE SET type = EXCLUDED.type, title = EXCLUDED.title, location = EXCLUDED.location,
           category = EXCLUDED.category, description = EXCLUDED.description, image_url = EXCLUDED.image_url, sort = EXCLUDED.sort, updated_at = now()`,
        [p.type, p.slug, p.title, p.location, p.category, p.description, p.image_url, i + 1],
      );
    }

    for (const p of resolvedPosts) {
      await client.query(
        `INSERT INTO posts (slug, title, excerpt, content, image_url, category, published_at, published)
         VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE)
         ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, excerpt = EXCLUDED.excerpt, content = EXCLUDED.content,
           image_url = EXCLUDED.image_url, category = EXCLUDED.category, published_at = EXCLUDED.published_at, updated_at = now()`,
        [p.slug, p.title, p.excerpt || null, p.content, p.image_url, p.category, p.published_at],
      );
    }

    await client.query('DELETE FROM gallery_items');
    for (const [i, g] of resolvedGallery.entries()) {
      await client.query(
        'INSERT INTO gallery_items (title, category, image_url, sort) VALUES ($1, $2, $3, $4)',
        [g.title, g.category, g.image_url, i + 1],
      );
    }

    const { rows: offerCount } = await client.query('SELECT COUNT(*)::int AS total FROM offers');
    if (offerCount[0].total === 0) {
      for (const o of resolvedOffers) {
        await client.query(
          `INSERT INTO offers (type, title, reference, description, file_url, status, published_at, published)
           VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE)`,
          [o.type, o.title, o.reference, o.description, o.file_url, o.status, o.published_at],
        );
      }
    }

    for (const d of dossiers) {
      await client.query(
        `INSERT INTO dossiers (dossier_number, holder_name, identity_number, site_code, section, lot, parcel_number, title_status, title_steps, balance)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10)
         ON CONFLICT (dossier_number) DO UPDATE SET holder_name = EXCLUDED.holder_name, identity_number = EXCLUDED.identity_number,
           site_code = EXCLUDED.site_code, section = EXCLUDED.section, lot = EXCLUDED.lot, parcel_number = EXCLUDED.parcel_number,
           title_status = EXCLUDED.title_status, title_steps = EXCLUDED.title_steps, balance = EXCLUDED.balance, updated_at = now()`,
        [d.dossier_number, d.holder_name, d.identity_number, d.site_code, d.section, d.lot, d.parcel_number, d.title_status, JSON.stringify(d.title_steps), d.balance],
      );
    }
  });

  console.log('Seed termine :');
  console.log(`  - ${resolvedPages.length} pages, ${resolvedPosts.length} actualites, ${resolvedProducts.length} produits`);
  console.log(`  - ${resolvedProjects.length} projets, ${resolvedGallery.length} photos, ${resolvedOffers.length} offre(s), ${dossiers.length} dossiers d'exemple`);
  console.log(`  - ${paymentMethods.length} moyens de paiement par defaut (sans ecrasement des reglages admin)`);
  console.log(`  - ${assetCache.size} fichiers images/documents traites`);
}

main()
  .catch((err) => {
    console.error('Echec du seed :', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
