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
  type TEXT NOT NULL CHECK (type IN ('parcelles', 'plateaux-residentiels', 'plateaux-bureaux')),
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

CREATE INDEX IF NOT EXISTS idx_products_type ON products (type);
CREATE INDEX IF NOT EXISTS idx_projects_type ON projects (type);
CREATE INDEX IF NOT EXISTS idx_posts_published_at ON posts (published_at DESC);
CREATE INDEX IF NOT EXISTS idx_gallery_category ON gallery_items (category);
CREATE INDEX IF NOT EXISTS idx_offers_type ON offers (type);
CREATE INDEX IF NOT EXISTS idx_requests_type ON requests (type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_dossiers_identity ON dossiers (identity_number);
