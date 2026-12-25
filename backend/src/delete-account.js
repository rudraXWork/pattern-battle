import { z } from 'zod';
import { requireMember } from './auth.js';
import { code, fail, issue, verified } from './verification.js';

export function deletionRoutes(app, limit, deliver) {
  app.post('/api/account/deletion-code', requireMember, limit, async (req, res) => {
    await issue(req.user.email, 'delete', deliver);
    res.sendStatus(204);
  });

  app.delete('/api/account', requireMember, limit, async (req, res) => {
    const input = z.object({ code, marketing: z.boolean().default(false) }).strict().parse(req.body);
    const { email, id } = req.user;
    await verified(email, 'delete', input.code, async db => {
      const run = sql => db.query(sql, [id]);
      const session = await db.query(`SELECT u.id FROM users u JOIN sessions s ON s.user_id=u.id
        WHERE u.id=$1 AND s.token_hash=$2 AND s.expires_at>now() FOR UPDATE OF u`, [id, req.tokenHash]);
      if (!session.rowCount) fail(401, 'Sign in again.');

      await db.query(`DELETE FROM sign_in_flows f WHERE lower(data->>'address')=$1 OR EXISTS
        (SELECT 1 FROM social_accounts a WHERE a.user_id=$2 AND a.provider=f.data->>'provider' AND a.subject=f.data->>'subject')`, [email,id]);
      await db.query('DELETE FROM email_codes WHERE email=$1', [email]);

      await run(`DELETE FROM notifications WHERE user_id=$1
        OR data->>'eventId' IN (SELECT id::text FROM events WHERE user_id=$1)
        OR data->>'actorId'=$1::uuid::text
        OR (data->>'kind'='ANSWER' AND NOT (data ? 'actorId') AND data->>'href' IN
          (SELECT '/doubts/'||thread_id FROM answers WHERE user_id=$1))`);
      await run('DELETE FROM votes WHERE user_id=$1 OR answer_id IN (SELECT id FROM answers WHERE user_id=$1) OR thread_id IN (SELECT id FROM threads WHERE user_id=$1)');
      await run('DELETE FROM reports WHERE user_id=$1 OR thread_id IN (SELECT id FROM threads WHERE user_id=$1)');
      await run('DELETE FROM answers WHERE user_id=$1');
      // Keep other people's replies without retaining the original post or author.
      await run('DELETE FROM threads t WHERE user_id=$1 AND NOT EXISTS (SELECT 1 FROM answers WHERE thread_id=t.id)');
      await run("UPDATE threads SET user_id=NULL,title='Deleted question',body='',tags='[]',created_at=now() WHERE user_id=$1");

      for (const table of ['solved', 'submissions', 'bookmarks', 'hints', 'battle_players']) {
        await run('DELETE FROM ' + table + ' WHERE user_id=$1');
      }
      await run(`UPDATE battles b SET host_id=(SELECT user_id FROM battle_players WHERE battle_id=b.id ORDER BY joined_at,user_id LIMIT 1)
        WHERE host_id=$1 AND EXISTS (SELECT 1 FROM battle_players WHERE battle_id=b.id)`);
      await run('DELETE FROM battles WHERE host_id=$1');
      await run('UPDATE submissions SET event_id=NULL,event_sec=NULL WHERE event_id IN (SELECT id FROM events WHERE user_id=$1)');
      await run('DELETE FROM registrations WHERE user_id=$1 OR event_id IN (SELECT id FROM events WHERE user_id=$1)');
      await run('DELETE FROM events WHERE user_id=$1');
      await run('DELETE FROM users WHERE id=$1');
      if (input.marketing) await db.query('INSERT INTO marketing_emails(email) VALUES($1) ON CONFLICT DO NOTHING', [email]);
      else await db.query('DELETE FROM marketing_emails WHERE email=$1', [email]);
      return true;
    });
    res.clearCookie('pb_flow', { path: '/api/auth' });
    res.sendStatus(204);
  });
}
