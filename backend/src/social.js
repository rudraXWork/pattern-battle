import * as oauth from 'oauth4webapi';
import { z } from 'zod';
import { query, transaction } from './db.js';
import { hashToken, sessionFor } from './auth.js';
import { email, code, fail, issue, verified, newUser, sendMail } from './verification.js';

const providers = {
  google: { issuer: 'https://accounts.google.com', authorize: 'https://accounts.google.com/o/oauth2/v2/auth',
    token_endpoint: 'https://oauth2.googleapis.com/token', scope: 'openid email profile' },
  github: { issuer: 'https://github.com', authorize: 'https://github.com/login/oauth/authorize',
    token_endpoint: 'https://github.com/login/oauth/access_token', scope: 'read:user user:email' },
};

function config(provider) {
  const key = provider.toUpperCase();
  const origin = process.env.APP_ORIGIN;
  const client_id = process.env[key+'_CLIENT_ID'];
  const secret = process.env[key+'_CLIENT_SECRET'];
  if (!origin || !client_id || !secret) return null;
  const url = new URL(origin);
  if (url.origin !== origin || (url.protocol !== 'https:' && !['127.0.0.1','localhost'].includes(url.hostname))) return null;
  return { origin, client: { client_id }, secret, redirect: origin+'/api/auth/'+provider+'/callback' };
}

export async function providerProfile(provider, params, verifier, settings) {
  const server = providers[provider];
  const { client, secret, redirect } = settings;
  const response = await oauth.authorizationCodeGrantRequest(server, client, oauth.ClientSecretPost(secret),
    params, redirect, verifier, { signal: AbortSignal.timeout(8000) });
  const tokens = await oauth.processAuthorizationCodeResponse(server, client, response, { requireIdToken: provider === 'google' });
  async function read(url) {
    const r = await fetch(url, { headers: { Authorization: 'Bearer '+tokens.access_token, 'User-Agent': 'AlgoClash' },
      signal: AbortSignal.timeout(8000), redirect: 'error' });
    if (!r.ok) throw new Error('Profile unavailable');
    return r.json();
  }
  if (provider === 'google') {
    const claims = oauth.getValidatedIdTokenClaims(tokens);
    const user = await read('https://openidconnect.googleapis.com/v1/userinfo');
    if (!claims || claims.sub !== user.sub || user.email_verified !== true) throw new Error('Verified email required');
    return { subject: user.sub, address: user.email, name: user.name };
  }
  const user = await read('https://api.github.com/user');
  const emails = await read('https://api.github.com/user/emails');
  const primary = emails.find(e => e.primary && e.verified);
  if (!primary || !Number.isSafeInteger(user.id)) throw new Error('Verified email required');
  return { subject: String(user.id), address: primary.email, name: user.name || user.login };
}

const cookie = 'pb_flow';
const key = req => hashToken(req.get('cookie')?.match(/(?:^|;\s*)pb_flow=([\w-]{43})(?:;|$)/)?.[1] ?? '');
function options() {
  return { httpOnly: true, sameSite: 'lax', secure: process.env.APP_ORIGIN?.startsWith('https://'), path: '/api/auth' };
}
async function save(res, data) {
  const id = oauth.generateRandomState();
  await query('INSERT INTO sign_in_flows(digest,data) VALUES($1,$2)', [hashToken(id),data]);
  res.cookie(cookie, id, { ...options(), maxAge: 600000 });
}
async function consume(db, digest) {
  const { rows: [row] } = await db.query('DELETE FROM sign_in_flows WHERE digest=$1 AND expires_at>now() RETURNING data', [digest]);
  if (!row) fail(400, 'Sign-in expired. Start again.');
  return row.data;
}

export function socialRoutes(app, limit, deliver = sendMail, profile = providerProfile) {
  app.get('/api/auth/providers', (req,res) => res.json({
    origin: process.env.APP_ORIGIN,
    google: !!config('google'), github: !!config('github'),
    localMail: process.env.MAIL_MODE === 'local' && process.env.NODE_ENV !== 'production',
  }));
  app.get('/api/auth/:provider/start', limit, async (req,res) => {
    const provider = z.enum(['google','github']).parse(req.params.provider);
    const settings = config(provider);
    if (!settings) fail(503, 'Provider is not configured.');
    const state = oauth.generateRandomState();
    const verifier = oauth.generateRandomCodeVerifier();
    await save(res, { provider, state, verifier });
    const url = new URL(providers[provider].authorize);
    url.search = new URLSearchParams({ client_id: settings.client.client_id, redirect_uri: settings.redirect,
      response_type: 'code', scope: providers[provider].scope, state, code_challenge_method: 'S256',
      code_challenge: await oauth.calculatePKCECodeChallenge(verifier) }).toString();
    res.redirect(url.href);
  });
  app.get('/api/auth/:provider/callback', limit, async (req,res) => {
    const provider = z.enum(['google','github']).parse(req.params.provider);
    const settings = config(provider);
    if (!settings) fail(503, 'Provider is not configured.');
    res.set('Referrer-Policy','no-referrer');
    try {
      const flow = await consume({ query }, key(req));
      if (flow.provider !== provider || !flow.state) throw new Error();
      const params = oauth.validateAuthResponse(providers[provider], settings.client,
        new URL(req.originalUrl,settings.origin).searchParams,flow.state);
      const info = await profile(provider, params, flow.verifier, settings);
      const subject = z.string().min(1).max(255).parse(info.subject);
      const address = email.parse(info.address);
      const name = String(info.name || 'Player').trim().slice(0,60) || 'Player';
      const { rowCount } = await query('SELECT 1 FROM social_accounts WHERE provider=$1 AND subject=$2', [provider,subject]);
      const challenge = rowCount ? null : await issue(address,'social',deliver);
      await save(res, { provider, subject, address, name, challenge, needsCode: !rowCount });
      res.redirect('/login?social='+(rowCount ? 'ready' : 'verify'));
    } catch (err) {
      res.redirect('/login?social='+(err.status === 429 ? 'wait' : err.status === 503 ? 'mail' : 'error'));
    }
  });
  app.post('/api/auth/social', limit, async (req,res) => {
    if (!req.is('application/json')) fail(415,'JSON required.');
    const digest = key(req);
    const { rows: [row] } = await query('SELECT data FROM sign_in_flows WHERE digest=$1 AND expires_at>now()', [digest]);
    if (!row?.data.subject) fail(400, 'Sign-in expired. Start again.');
    const { provider, subject, address, name, needsCode } = row.data;
    async function finish(db) {
      await consume(db,digest);
      const { rows: [linked] } = await db.query(`SELECT u.* FROM social_accounts a JOIN users u ON u.id=a.user_id
        WHERE a.provider=$1 AND a.subject=$2`, [provider,subject]);
      if (linked) return sessionFor(linked,db);
      if (!needsCode) fail(409, 'Start sign-in again.');
      const { rows: [existing] } = await db.query('SELECT * FROM users WHERE email=$1 FOR UPDATE',[address]);
      if (existing && !existing.verified_at) fail(409,'Reset your password by email before linking this existing account.');
      const user = existing ?? await newUser(db,address,name,null);
      await db.query('INSERT INTO social_accounts(provider,subject,user_id) VALUES($1,$2,$3)',[provider,subject,user.id]);
      return sessionFor(user,db);
    }
    const result = needsCode ? await verified(address,'social',code.parse(req.body.code),finish,row.data.challenge) : await transaction(finish);
    res.clearCookie(cookie,options());
    res.json(result);
  });
}
