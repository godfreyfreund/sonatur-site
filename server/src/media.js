import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { v2 as cloudinary } from 'cloudinary';
import { config, cloudinaryEnabled, UPLOADS_DIR, SEED_ASSETS_DIR } from './config.js';
import { HttpError } from './http.js';

if (cloudinaryEnabled()) {
  cloudinary.config({
    cloud_name: config.cloudinary.cloudName,
    api_key: config.cloudinary.apiKey,
    api_secret: config.cloudinary.apiSecret,
    secure: true,
  });
}

function safeBaseName(name = 'fichier') {
  const ext = path.extname(name).toLowerCase().replace(/[^.a-z0-9]/g, '');
  const base = path.basename(name, path.extname(name)).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'fichier';
  return `${base}${ext}`;
}

function uploadToCloudinary(buffer, { fileName, resourceType = 'image', useName = false }) {
  return new Promise((resolve, reject) => {
    const safe = safeBaseName(fileName);
    const publicId = useName ? safe.replace(/\.[^.]+$/, '') : `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safe.replace(/\.[^.]+$/, '')}`;
    const stream = cloudinary.uploader.upload_stream(
      { folder: config.cloudinary.folder, resource_type: resourceType, public_id: publicId },
      (err, result) => {
        if (err) return reject(new HttpError(502, `Echec de l'envoi vers Cloudinary : ${err.message || err}`));
        resolve(result.secure_url);
      },
    );
    stream.end(buffer);
  });
}

// Enregistre un fichier uploade (multer memoryStorage) : Cloudinary si configure, sinon stockage local.
export async function saveBuffer(buffer, originalName, { resourceType = 'image', subdir = 'uploads' } = {}) {
  if (cloudinaryEnabled()) {
    return uploadToCloudinary(buffer, { fileName: originalName, resourceType });
  }
  const dir = path.join(UPLOADS_DIR, subdir);
  await fs.mkdir(dir, { recursive: true });
  const name = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeBaseName(originalName)}`;
  await fs.writeFile(path.join(dir, name), buffer);
  return `/uploads/${subdir}/${name}`;
}

// Enregistre un fichier de seed-assets : Cloudinary si configure, sinon copie dans uploads/seed.
export async function saveSeedAsset(fileName) {
  const source = path.join(SEED_ASSETS_DIR, fileName);
  const isPdf = /\.pdf$/i.test(fileName);
  const resourceType = isPdf ? 'raw' : 'image';
  await fs.access(source);
  if (cloudinaryEnabled()) {
    const buffer = await fs.readFile(source);
    return uploadToCloudinary(buffer, { fileName, resourceType, useName: true });
  }
  const dir = path.join(UPLOADS_DIR, 'seed');
  await fs.mkdir(dir, { recursive: true });
  const target = path.join(dir, fileName);
  await fs.copyFile(source, target);
  return `/uploads/seed/${fileName}`;
}

// Re-upload d'un fichier deja present dans uploads/seed (utilise par cloudinary:sync).
export async function uploadExistingSeedFile(fileName) {
  const source = path.join(UPLOADS_DIR, 'seed', fileName);
  const buffer = await fs.readFile(source);
  const isPdf = /\.pdf$/i.test(fileName);
  return uploadToCloudinary(buffer, { fileName, resourceType: isPdf ? 'raw' : 'image', useName: true });
}
