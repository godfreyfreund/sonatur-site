import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const ROOT_DIR = path.resolve(__dirname, '..');
export const UPLOADS_DIR = path.join(ROOT_DIR, 'uploads');
export const SEED_ASSETS_DIR = path.join(ROOT_DIR, 'seed-assets', 'images');

export const config = {
  port: Number(process.env.PORT || 4000),
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret: process.env.JWT_SECRET || 'sonatur-dev-secret-change-me',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@sonatur.bf',
  adminPassword: process.env.ADMIN_PASSWORD || 'ChangeMe123!',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  publicApiUrl: (process.env.PUBLIC_API_URL || '').replace(/\/$/, ''),
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: process.env.CLOUDINARY_FOLDER || 'sonatur',
  },
  isProduction: process.env.NODE_ENV === 'production',
};

export function cloudinaryEnabled() {
  return Boolean(config.cloudinary.cloudName && config.cloudinary.apiKey && config.cloudinary.apiSecret);
}

export function assertDatabaseConfig() {
  if (!config.databaseUrl) {
    console.error('\n[erreur] DATABASE_URL est vide. Copiez server/.env.example vers server/.env et renseignez la chaine de connexion Neon.\n');
    process.exit(1);
  }
}
