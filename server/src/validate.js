import { HttpError } from './http.js';

export function str(value, label, { required = true, min = 0, max = 255, pattern = null } = {}) {
  if (value === undefined || value === null) value = '';
  if (typeof value !== 'string') throw new HttpError(400, `Le champ « ${label} » est invalide.`);
  const v = value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim();
  if (required && !v) throw new HttpError(400, `Le champ « ${label} » est obligatoire.`);
  if (v.length < min) throw new HttpError(400, `Le champ « ${label} » doit contenir au moins ${min} caracteres.`);
  if (v.length > max) throw new HttpError(400, `Le champ « ${label} » ne doit pas depasser ${max} caracteres.`);
  if (pattern && v && !pattern.test(v)) throw new HttpError(400, `Le champ « ${label} » est mal formate.`);
  return v;
}

export function optional(value, label, opts = {}) {
  return str(value, label, { ...opts, required: false });
}

export function email(value, label = 'Adresse e-mail', { required = false } = {}) {
  const v = str(value, label, { required, max: 160 });
  if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw new HttpError(400, `Le champ « ${label} » n'est pas une adresse e-mail valide.`);
  return v;
}

export function phone(value, label = 'Numero de telephone', { required = true } = {}) {
  const v = str(value, label, { required, max: 30 });
  const digits = v.replace(/[^0-9]/g, '');
  if (v && (digits.length < 8 || digits.length > 15)) throw new HttpError(400, `Le champ « ${label} » doit contenir 8 a 15 chiffres.`);
  return v;
}

export function oneOf(value, label, allowed, { required = true } = {}) {
  const v = str(value, label, { required });
  if (v && !allowed.includes(v)) throw new HttpError(400, `La valeur du champ « ${label} » n'est pas autorisee.`);
  return v;
}

export function boolean(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  return value === true || value === 'true' || value === 1 || value === '1';
}

export function int(value, fallback = 0) {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
}

export function slugify(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 90) || `element-${Date.now()}`;
}

export function ensureSlug(value, label = 'Titre') {
  const s = slugify(value);
  if (!/^[a-z0-9][a-z0-9-]*$/.test(s)) throw new HttpError(400, `Le champ « ${label} » doit produire un identifiant URL valide.`);
  return s;
}

export function generateReference(prefix = 'SNT') {
  const year = new Date().getFullYear();
  const rand = String(Math.floor(Math.random() * 900000) + 100000);
  return `${prefix}-${year}-${rand}`;
}
