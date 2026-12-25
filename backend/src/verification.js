import { randomInt, randomUUID } from 'node:crypto';
import { createTransport } from 'nodemailer';
import { z } from 'zod';
import { query, transaction } from './db.js';
import { hashPassword, checkPassword, sessionFor } from './auth.js';

export const email = z.email().max(254).toLowerCase();
const password = z.string().min(8).max(128);
export const code = z.string().regex(/^\d{6}$/, 'Enter the six-digit code.');
export const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };

export async function sendMail(to, purpose, otp) {
  const local = process.env.MAIL_MODE === 'local' && process.env.NODE_ENV !== 'production';
  const action = { delete: 'permanently delete your account', signup: 'create your account', reset: 'reset your password', social: 'confirm your social sign-in' }[purpose];
  const text = `Your AlgoClash code to ${action} is ${otp}.\n\nIt expires in 10 minutes. Never share this code. If you did not request it, ignore this email.`;
  const subject = 'AlgoClash verification code';
  if (local) {
    const smtp = createTransport({ host: '127.0.0.1', port: 11025, ignoreTLS: true, connectionTimeout: 5000 });
    await smtp.sendMail({ from: 'AlgoClash <login@pattern-battle.test>', to, subject, text });
    return;
  }
  if (!process.env.RESEND_API_KEY || !process.env.MAIL_FROM) throw new Error('Mail is not configured');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST', signal: AbortSignal.timeout(8000),
    headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], subject, text }),
  });
  if (!response.ok) throw new Error('Mail delivery failed');
}

export async function issue(to, purpose, deliver) {
  const otp = String(randomInt(1000000)).padStart(6, '0');
  const digest = await hashPassword(otp);
  const { rowCount } = await query(`INSERT INTO email_codes(email,purpose,digest) VALUES($1,$2,$3)
    ON CONFLICT(email,purpose) DO UPDATE SET digest=excluded.digest,attempts=0,expires_at=excluded.expires_at
    WHERE email_codes.expires_at <= now()+interval '9 minutes'`, [to,purpose,digest]);
  if (!rowCount) fail(429, 'Wait a minute before requesting another code.');
  try { await deliver(to, purpose, otp); }
  catch {
    await query('DELETE FROM email_codes WHERE digest=$1', [digest]);
    fail(503, 'Could not send a code. Check the email service and try again.');
  }
  return digest;
}

// Commit failed attempts too. Successful consumption and account changes share one transaction.
export async function verified(to, purpose, otp, complete, expectedDigest) {
  const result = await transaction(async db => {
    const { rows: [row] } = await db.query(`UPDATE email_codes SET attempts=attempts+1
      WHERE email=$1 AND purpose=$2 AND attempts<5 AND expires_at>clock_timestamp() RETURNING digest`, [to,purpose]);
    if (!row || (expectedDigest && row.digest !== expectedDigest) || !await checkPassword(otp, row.digest)) return null;
    await db.query('DELETE FROM email_codes WHERE email=$1 AND purpose=$2', [to,purpose]);
    return complete(db);
  });
  if (!result) fail(422, 'Invalid or expired code. Request a new code after five attempts.');
  return result;
}

export async function newUser(db, address, name, hash) {
  const id = randomUUID();
  const username = (name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0,20) || 'player') + '-' + id.slice(0,8);
  const { rows: [user] } = await db.query(`INSERT INTO users(id,email,password_hash,username,display_name,verified_at)
    VALUES($1,$2,$3,$4,$5,now()) RETURNING *`, [id,address,hash,username,name]);
  return user;
}

export function emailRoutes(app, limit, deliver = sendMail) {
  app.post('/api/auth/code', limit, async (req, res) => {
    const input = z.object({ email, purpose: z.enum(['signup','reset']) }).parse(req.body);
    // Always send the same kind of response, regardless of account existence.
    await issue(input.email, input.purpose, deliver);
    res.sendStatus(204);
  });
  app.post('/api/auth/register', limit, async (req, res) => {
    const input = z.object({ email, code, password, displayName: z.string().trim().min(2).max(60) }).parse(req.body);
    const result = await verified(input.email, 'signup', input.code, async db => {
      const { rowCount } = await db.query('SELECT 1 FROM users WHERE email=$1', [input.email]);
      if (rowCount) return { existing: true };
      const user = await newUser(db, input.email, input.displayName, await hashPassword(input.password));
      return sessionFor(user, db);
    });
    if (result.existing) fail(409, 'This email is already registered. Sign in or reset your password.');
    res.status(201).json(result);
  });
  app.post('/api/auth/reset', limit, async (req, res) => {
    const input = z.object({ email, code, password }).parse(req.body);
    const changed = await verified(input.email, 'reset', input.code, async db => {
      const { rows: [user] } = await db.query('UPDATE users SET password_hash=$2,verified_at=now() WHERE email=$1 AND NOT guest RETURNING id',
        [input.email,await hashPassword(input.password)]);
      if (!user) return { missing: true };
      await db.query('DELETE FROM sessions WHERE user_id=$1', [user.id]);
      return { missing: false };
    });
    if (changed.missing) fail(404, 'No account for this email. Create one first.');
    res.sendStatus(204);
  });
}
