import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from './config.js';
import { query } from './db.js';
import { HttpError } from './http.js';

export function hashPassword(plain) {
  return bcrypt.hash(plain, 10);
}

export function verifyPassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}

export function signToken(user) {
  return jwt.sign({ sub: user.id, email: user.email, role: 'admin' }, config.jwtSecret, { expiresIn: '7d' });
}

export async function requireAdmin(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) throw new HttpError(401, 'Authentification requise.');
    let payload;
    try {
      payload = jwt.verify(token, config.jwtSecret);
    } catch {
      throw new HttpError(401, 'Session expiree ou invalide. Reconnectez-vous.');
    }
    const { rows } = await query('SELECT id, email, name FROM admin_users WHERE id = $1', [payload.sub]);
    if (!rows[0]) throw new HttpError(401, 'Compte administrateur introuvable.');
    req.admin = rows[0];
    next();
  } catch (err) {
    next(err);
  }
}

// Cree le compte administrateur par defaut s'il n'existe aucun compte.
export async function ensureAdminUser() {
  const { rows } = await query('SELECT COUNT(*)::int AS total FROM admin_users');
  if (rows[0].total > 0) return false;
  const hash = await hashPassword(config.adminPassword);
  await query(
    'INSERT INTO admin_users (email, password_hash, name) VALUES ($1, $2, $3) ON CONFLICT (email) DO NOTHING',
    [config.adminEmail.toLowerCase(), hash, 'Administrateur'],
  );
  console.log(`[admin] compte administrateur cree : ${config.adminEmail}`);
  return true;
}
