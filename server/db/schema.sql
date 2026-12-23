-- Schema SONATUR (PostgreSQL / Neon)
-- Toutes les tables sont creees avec IF NOT EXISTS : le script est rejouable.

CREATE TABLE IF NOT EXISTS admin_users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT 'Administrateur',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS pages (
  id SERIAL PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT,
  intro TEXT,
  body JSONB NOT NULL DEFAULT '[]'::jsonb,
  image_url TEXT,
  pdf_url TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sites (
  id SERIAL PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('parcelles', 'maisons-residences', 'plateaux-residentiels', 'plateaux-bureaux')),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  location TEXT,
  surface TEXT,
  price TEXT,
  status TEXT NOT NULL DEFAULT 'Disponible',
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  site_id INTEGER REFERENCES sites(id) ON DELETE SET NULL,
  published BOOLEAN NOT NULL DEFAULT TRUE,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Etend la contrainte des types de produits (ajout de « maisons-residences »). Rejouable.
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_type_check;
ALTER TABLE products ADD CONSTRAINT products_type_check
  CHECK (type IN ('parcelles', 'maisons-residences', 'plateaux-residentiels', 'plateaux-bureaux'));

CREATE TABLE IF NOT EXISTS projects (
  id SERIAL PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('realises', 'en-cours', 'a-venir', 'reserves')),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  location TEXT,
  category TEXT,
  description TEXT,
  image_url TEXT,
  published BOOLEAN NOT NULL DEFAULT TRUE,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS posts (
  id SERIAL PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  excerpt TEXT,
  content TEXT NOT NULL DEFAULT '',
  image_url TEXT,
  category TEXT NOT NULL DEFAULT 'Actualite',
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS gallery_items (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Autres',
  image_url TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS offers (
  id SERIAL PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('appels-offres', 'stage', 'plan-passation', 'cahier-charge')),
  title TEXT NOT NULL,
  reference TEXT,
  description TEXT,
  file_url TEXT,
  department TEXT,
  contract_type TEXT,
  deadline DATE,
  status TEXT NOT NULL DEFAULT 'Actif' CHECK (status IN ('Actif', 'Cloture')),
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Dossiers de reference utilises par le suivi des titres et la demande de solde.
CREATE TABLE IF NOT EXISTS dossiers (
  id SERIAL PRIMARY KEY,
  dossier_number TEXT UNIQUE NOT NULL,
  holder_name TEXT NOT NULL,
  identity_number TEXT,
  site_code TEXT REFERENCES sites(code) ON UPDATE CASCADE,
  section TEXT,
  lot TEXT,
  parcel_number TEXT,
  title_status TEXT NOT NULL DEFAULT 'En cours de traitement',
  title_steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  balance NUMERIC(14, 2) NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Demandes issues des formulaires : contact, reclamation, identification, attestation, solde, titre, souscription.
CREATE TABLE IF NOT EXISTS requests (
  id SERIAL PRIMARY KEY,
  reference TEXT UNIQUE NOT NULL,
  type TEXT NOT NULL,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'Nouvelle',
  response TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Moyens de paiement configurables depuis l'administration.
CREATE TABLE IF NOT EXISTS payment_methods (
  id SERIAL PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('card', 'paypal', 'mobile_money', 'transfer', 'cash', 'other')),
  provider TEXT NOT NULL DEFAULT 'manual' CHECK (provider IN ('manual', 'link', 'stripe', 'paypal')),
  description TEXT,
  instructions TEXT,
  account_label TEXT,
  account_number TEXT,
  payment_link TEXT,
  logo_url TEXT,
  brand_color TEXT,
  icon TEXT,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Types de parcelles proposes a l'etape de selection, configurables depuis l'administration.
CREATE TABLE IF NOT EXISTS parcel_types (
  id SERIAL PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  product TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC(14, 2) NOT NULL DEFAULT 0,
  image_url TEXT,
  icon TEXT NOT NULL DEFAULT 'home',
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Ajout du champ price si la table existe déjà (migration rejouable)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'parcel_types' AND column_name = 'price') THEN
    ALTER TABLE parcel_types ADD COLUMN price NUMERIC(14, 2) NOT NULL DEFAULT 0;
  END IF;
END $$ LANGUAGE plpgsql;

-- Ajout du champ image_url si la table existe deja (migration rejouable)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'parcel_types' AND column_name = 'image_url') THEN
    ALTER TABLE parcel_types ADD COLUMN image_url TEXT;
  END IF;
END $$ LANGUAGE plpgsql;

-- Ajout du champ logo_url si la table existe deja (migration rejouable)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payment_methods' AND column_name = 'logo_url') THEN
    ALTER TABLE payment_methods ADD COLUMN logo_url TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payment_methods' AND column_name = 'brand_color') THEN
    ALTER TABLE payment_methods ADD COLUMN brand_color TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payment_methods' AND column_name = 'icon') THEN
    ALTER TABLE payment_methods ADD COLUMN icon TEXT;
  END IF;
END $$ LANGUAGE plpgsql;

-- Paiements rattaches aux demandes de souscription.
CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  reference TEXT UNIQUE NOT NULL,
  request_id INTEGER NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
  method_id INTEGER REFERENCES payment_methods(id) ON DELETE SET NULL,
  method_code TEXT NOT NULL,
  method_name TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'manual',
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'XOF',
  status TEXT NOT NULL DEFAULT 'En attente'
    CHECK (status IN ('En attente', 'À confirmer', 'Payé', 'Échoué', 'Remboursé', 'Annulé')),
  payer_reference TEXT,
  payer_phone TEXT,
  proof_url TEXT,
  provider_ref TEXT,
  checkout_url TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  admin_note TEXT,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_type ON products (type);
CREATE INDEX IF NOT EXISTS idx_projects_type ON projects (type);
CREATE INDEX IF NOT EXISTS idx_posts_published_at ON posts (published_at DESC);
CREATE INDEX IF NOT EXISTS idx_gallery_category ON gallery_items (category);
CREATE INDEX IF NOT EXISTS idx_offers_type ON offers (type);
CREATE INDEX IF NOT EXISTS idx_requests_type ON requests (type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_dossiers_identity ON dossiers (identity_number);
CREATE INDEX IF NOT EXISTS idx_payments_request ON payments (request_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_methods_order ON payment_methods (sort, id);
CREATE INDEX IF NOT EXISTS idx_parcel_types_order ON parcel_types (product, sort, id);
