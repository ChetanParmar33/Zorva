// Admin sign-in: scrypt password hashes and a session cookie whose token is stored only as a hash.
import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { q } from './db.js';
import { isProd } from './http.js';

const scryptAsync = promisify(scrypt);
const DAYS = 7;

export async function hashPassword(pw) {
  const salt = randomBytes(16);
  const h = await scryptAsync(pw, salt, 64);
  return `scrypt$${salt.toString('base64')}$${h.toString('base64')}`;
}

// a stored hash to compare against when the email is unknown, so both cases take the same time
const DUMMY = await hashPassword(randomBytes(12).toString('hex'));

export async function checkPassword(pw, stored = DUMMY) {
  const [, salt, hash] = stored.split('$');
  const got = await scryptAsync(String(pw), Buffer.from(salt, 'base64'), 64);
  return timingSafeEqual(got, Buffer.from(hash, 'base64'));
}

const sha = (t) => createHash('sha256').update(t).digest('hex');
const cookie = (value, maxAge) => `sid=${value}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${isProd ? '; Secure' : ''}`;
const readSid = (req) => /(?:^|;\s*)sid=([^;]+)/.exec(req.headers.cookie || '')?.[1];

export async function startSession(res, adminId) {
  const token = randomBytes(32).toString('base64url');
  await q('delete from admin_session where expires_at < now()');
  await q(`insert into admin_session (token_hash, admin_id, expires_at) values ($1, $2, now() + interval '${DAYS} days')`, [sha(token), adminId]);
  res.setHeader('Set-Cookie', cookie(token, DAYS * 86400));
}

export async function endSession(req, res) {
  const sid = readSid(req);
  if (sid) await q('delete from admin_session where token_hash = $1', [sha(sid)]);
  res.setHeader('Set-Cookie', cookie('', 0));
}

export async function requireAdmin(req, res, next) {
  const sid = readSid(req);
  if (sid) {
    const r = await q('select a.id, a.email from admin_session s join admin_user a on a.id = s.admin_id where s.token_hash = $1 and s.expires_at > now()', [sha(sid)]);
    if (r.rows[0]) {
      req.admin = r.rows[0];
      return next();
    }
  }
  res.status(401).json({ error: 'Sign in to continue.' });
}
