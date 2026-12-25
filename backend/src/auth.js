import { randomBytes, randomUUID, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { query } from './db.js';

const derive = promisify(scrypt);
export const hashToken = (token) => createHash('sha256').update(token).digest('hex');

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const key = await derive(password, salt, 64);
  return `${salt}:${key.toString('hex')}`;
}

export async function checkPassword(password, hash) {
  const [salt, key] = hash.split(':');
  const actual = await derive(password, salt, 64);
  return timingSafeEqual(Buffer.from(key, 'hex'), actual);
}

export function canJudge(user, env = process.env) {
  if (env.NODE_ENV !== 'production') return true;
  if (user.guest || !user.verified_at || !user.email) return false;
  return user.judge_invited === true;
}

export function requireJudge(req, res, next) {
  if (!canJudge(req.user)) return res.status(403).json({ message: 'Ask the demo host to invite your verified email for coding and battles.' });
  next();
}

export const identity = (u) => ({ id: u.id, username: u.username, displayName: u.display_name, email: u.email, guest: u.guest, canJudge: canJudge(u) });

export async function sessionFor(user, db = { query }) {
  const token = randomBytes(32).toString('base64url');
  await db.query("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '7 days')", [hashToken(token), user.id]);
  return { token, user: identity(user) };
}

export async function authenticate(req, res, next) {
  const header = req.get('Authorization');
  if (!header) return next();
  if (!/^Bearer [A-Za-z0-9_-]{43}$/.test(header)) return res.status(401).json({ message: 'Please sign in again.' });
  const tokenHash = hashToken(header.slice(7));
  try {
    const { rows } = await query('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>now()', [tokenHash]);
    if (!rows[0]) return res.status(401).json({ message: 'Your session expired. Please sign in again.' });
    req.user = rows[0];
    req.tokenHash = tokenHash;
    next();
  } catch (err) { next(err); }
}

export function requireUser(req, res, next) {
  if (!req.user) return res.status(401).json({ message: 'Sign in or continue as a guest first.' });
  next();
}

export function requireMember(req, res, next) {
  if (!req.user || req.user.guest) return res.status(403).json({ message: 'Create an account to save community changes.' });
  next();
}

export async function guest() {
  const id = randomUUID();
  const { rows } = await query('INSERT INTO users(id,username,display_name,guest) VALUES($1,$2,$3,true) RETURNING *', [id, `guest-${id}`, 'Guest']);
  return sessionFor(rows[0]);
}
