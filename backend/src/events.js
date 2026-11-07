import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { query, transaction } from './db.js';
import { requireUser, requireMember } from './auth.js';
import * as data from './data.js';
import { clock, standings, formatSec } from './contest.js';

// Organizer-run events. An event with problems is a contest: the organizer starts it, can
// pause or extend the clock, manages participants, confirms the final standings and then
// publishes them (usually through the projector reveal).

function fail(status, message) { throw Object.assign(new Error(message), { status }); }

const DEFAULT_POINTS = { EASY: 100, MEDIUM: 200, HARD: 300 };
const ACTIVE = ['PENDING', 'APPROVED'];

async function load(db, id, lock = false) {
  z.uuid().parse(id);
  const { rows: [e] } = await db.query(`SELECT e.*, (e.data->>'durationMin')::int AS duration_min, clock_timestamp() AS server_now
    FROM events e WHERE e.id=$1 ${lock ? 'FOR UPDATE' : ''}`, [id]);
  if (!e) fail(404, 'Event not found.');
  e.clock = clock(e, e.server_now);
  return e;
}

const organizer = (e, user) => !!user && e.user_id === user.id;
function requireOrganizer(e, user) { if (!organizer(e, user)) fail(403, 'Only the organizer can do that.'); }

async function problemsOf(db, eventId) {
  const { rows } = await db.query(`SELECT ep.problem_id AS id, ep.points, ep.position, p.data->>'title' AS title, p.data->>'difficulty' AS difficulty
    FROM event_problems ep JOIN problems p ON p.id=ep.problem_id WHERE ep.event_id=$1 ORDER BY ep.position`, [eventId]);
  return rows;
}

async function registration(db, eventId, userId) {
  if (!userId) return null;
  const { rows: [r] } = await db.query('SELECT status,status_reason FROM registrations WHERE event_id=$1 AND user_id=$2', [eventId, userId]);
  return r ?? null;
}

// Problems are visible to the organizer always, to approved (or disqualified) participants once
// the contest starts, and to everyone once results are published.
function canSeeProblems(e, user, reg) {
  if (organizer(e, user)) return true;
  if (e.clock.state === 'SCHEDULED') return false;
  return e.clock.state === 'PUBLISHED' || ['APPROVED', 'DISQUALIFIED'].includes(reg?.status);
}

async function view(db, e, user) {
  const reg = await registration(db, e.id, user?.id);
  const problems = await problemsOf(db, e.id);
  const { rows: [seats] } = await db.query('SELECT count(*)::int AS n FROM registrations WHERE event_id=$1 AND status=ANY($2)', [e.id, ACTIVE]);
  return {
    ...e.data, id: e.id, seatsTaken: seats.n,
    registered: ACTIVE.includes(reg?.status), registrationStatus: reg?.status ?? null,
    registrationReason: reg?.status === 'REMOVED' || reg?.status === 'DISQUALIFIED' ? reg.status_reason ?? null : null,
    isOrganizer: organizer(e, user),
    contest: problems.length ? {
      ...e.clock, endsAt: e.clock.endsAt?.toISOString() ?? null, serverNow: e.server_now.toISOString(),
      freezeMin: e.freeze_min, requireApproval: e.require_approval, extraMin: e.extra_min,
      startedAt: e.started_at?.toISOString() ?? null, confirmedAt: e.confirmed_at?.toISOString() ?? null,
      publishedAt: e.published_at?.toISOString() ?? null, problemCount: problems.length,
      problems: canSeeProblems(e, user, reg) ? problems.map((p) => ({ id: p.id, title: p.title, difficulty: p.difficulty, points: p.points })) : [],
    } : null,
  };
}

async function board(db, e, { full }) {
  const problems = await problemsOf(db, e.id);
  const { rows: people } = await db.query(`SELECT u.id,u.display_name,u.username,u.email,u.profile->>'college' AS college,r.status,r.status_reason,r.created_at
    FROM registrations r JOIN users u ON u.id=r.user_id WHERE r.event_id=$1 AND r.status IN ('APPROVED','DISQUALIFIED') ORDER BY r.created_at,u.id`, [e.id]);
  const { rows: subs } = await db.query(`SELECT user_id,problem_id,verdict,event_sec FROM submissions
    WHERE event_id=$1 AND mode='SUBMIT'`, [e.id]);
  const cutoffSec = !full && e.clock.frozen ? e.clock.freezeStartSec : null;
  const rows = standings(problems, people.map((p) => ({ id: p.id, name: p.display_name, handle: p.username, college: p.college || '',
    status: p.status, reason: full ? p.status_reason : undefined, email: full ? p.email : undefined })), subs, { cutoffSec });
  return { problems, rows, frozen: cutoffSec !== null };
}

/** Called inside the submission transaction. Locks the event and returns the contest second. */
export async function checkEventSubmission(db, eventId, user, problemId) {
  const e = await load(db, eventId, true);
  if (e.clock.state === 'PAUSED') fail(409, 'The organizer has paused the contest. Submissions reopen when it resumes.');
  if (e.clock.state !== 'LIVE') fail(409, e.clock.state === 'SCHEDULED' ? 'The contest has not started yet.' : 'The contest has ended.');
  const reg = await registration(db, e.id, user.id);
  if (reg?.status !== 'APPROVED') fail(403, reg?.status === 'DISQUALIFIED' ? 'You have been disqualified from this event.' : 'Only approved participants can submit in this event.');
  const { rowCount } = await db.query('SELECT 1 FROM event_problems WHERE event_id=$1 AND problem_id=$2', [e.id, problemId]);
  if (!rowCount) fail(422, 'That question is not part of this event.');
  return e.clock.elapsedSec;
}

const problemList = z.array(z.object({ id: z.string().min(1).max(100), points: z.number().int().min(1).max(10000).optional() })).max(12);

async function setProblems(db, eventId, list) {
  if (new Set(list.map((p) => p.id)).size !== list.length) fail(422, 'Each question can be added once.');
  await db.query('DELETE FROM event_problems WHERE event_id=$1', [eventId]);
  for (const [i, item] of list.entries()) {
    const { rows: [p] } = await db.query("SELECT data FROM problems WHERE id=$1 AND coalesce(data->>'source','OWN')='OWN'", [item.id]);
    if (!p) fail(422, 'Events can only use graded Pattern Battle questions with hidden tests.');
    await db.query('INSERT INTO event_problems(event_id,problem_id,position,points) VALUES($1,$2,$3,$4)',
      [eventId, item.id, i + 1, item.points ?? DEFAULT_POINTS[p.data.difficulty] ?? 100]);
  }
}

const csvCell = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // keep spreadsheet apps from running cell formulas
  return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};

export const eventRoutes = Router();

eventRoutes.post('/', requireMember, async (req, res) => {
  const input = z.object({
    title: z.string().trim().min(4).max(120),
    kind: z.enum(['CONTEST','HACKATHON','WORKSHOP','DSA_SESSION','COMPANY_CHALLENGE','MEETUP']),
    host: z.object({ name: z.string().min(2).max(120), type: z.enum(['CLUB','COMPANY','COMMUNITY']), initials: z.string().max(4) }),
    startsAt: z.iso.datetime({ offset: true }).refine((s) => Date.parse(s) > Date.now(), 'Choose a future start time.'),
    durationMin: z.number().int().min(5).max(1440), seats: z.number().int().min(1).max(10000),
    summary: z.string().min(10).max(2000), tags: z.array(z.string().max(30)).max(10), prize: z.string().max(120).optional(),
    problems: problemList.default([]), freezeMin: z.number().int().min(0).max(240).default(0), requireApproval: z.boolean().default(false),
  }).parse(req.body);
  const { problems, freezeMin, requireApproval, ...details } = input;
  if (freezeMin >= details.durationMin) fail(422, 'The freeze must be shorter than the contest.');
  const id = randomUUID();
  await transaction(async (db) => {
    await db.query('INSERT INTO events(id,user_id,data,freeze_min,require_approval) VALUES($1,$2,$3,$4,$5)', [id, req.user.id, details, freezeMin, requireApproval]);
    await setProblems(db, id, problems);
    // Organizers of a contest see its questions early, so they do not take part in it.
    if (!problems.length) await db.query("INSERT INTO registrations(user_id,event_id,status) VALUES($1,$2,'APPROVED')", [req.user.id, id]);
  });
  res.status(201).json(await view({ query }, await load({ query }, id), req.user));
});

eventRoutes.get('/:id', async (req, res) => {
  const e = await load({ query }, req.params.id);
  res.json(await view({ query }, e, req.user));
});

eventRoutes.put('/:id/registration', requireMember, async (req, res) => {
  const { registered } = z.object({ registered: z.boolean() }).parse(req.body);
  await transaction(async (db) => {
    const e = await load(db, req.params.id, true);
    const reg = await registration(db, e.id, req.user.id);
    const contest = (await problemsOf(db, e.id)).length > 0;
    if (contest && e.clock.state !== 'SCHEDULED') fail(409, 'Registration closed when the contest started.');
    if (reg && !ACTIVE.includes(reg.status)) fail(409, 'The organizer removed you from this event.');
    if (registered) {
      if (contest && organizer(e, req.user)) fail(409, 'Organizers cannot take part in their own contest.');
      if (!reg) {
        const { rows: [count] } = await db.query('SELECT count(*)::int AS n FROM registrations WHERE event_id=$1 AND status=ANY($2)', [e.id, ACTIVE]);
        if (count.n >= e.data.seats) fail(409, 'This event is full.');
        await db.query('INSERT INTO registrations(user_id,event_id,status) VALUES($1,$2,$3)', [req.user.id, e.id, e.require_approval ? 'PENDING' : 'APPROVED']);
      }
    } else await db.query('DELETE FROM registrations WHERE event_id=$1 AND user_id=$2', [e.id, req.user.id]);
    await db.query("DELETE FROM notifications WHERE user_id=$1 AND data->>'eventId'=$2", [req.user.id, e.id]);
    if (registered && req.user.preferences.notifyEvents) {
      await db.query('INSERT INTO notifications(id,user_id,data) VALUES($1,$2,$3)', [randomUUID(), req.user.id,
        { kind: 'EVENT', title: e.require_approval ? 'Registration sent for approval' : 'You are registered', body: e.data.title, href: `/events/${e.id}`, eventId: e.id }]);
    }
  });
  res.json(await view({ query }, await load({ query }, req.params.id), req.user));
});

eventRoutes.get('/:id/standings', async (req, res) => {
  const e = await load({ query }, req.params.id);
  // ?view=public lets the organizer's projector show exactly what players see (frozen).
  const full = organizer(e, req.user) && req.query.view !== 'public';
  if (e.clock.state === 'SCHEDULED' && !full) return res.json({ problems: [], rows: [], frozen: false, final: false, winners: [] });
  const { problems, rows, frozen } = await board({ query }, e, { full });
  const final = e.clock.state === 'PUBLISHED' || (full && e.clock.state === 'CONFIRMED');
  res.json({
    problems: problems.map((p) => ({ id: p.id, title: p.title, points: p.points })),
    rows: rows.map(({ email: _email, ...r }) => ({ ...r, isYou: r.id === req.user?.id })),
    frozen, final,
    winners: final ? rows.filter((r) => r.rank !== null && r.rank <= 3 && r.score > 0).map((r) => r.id) : [],
  });
});

eventRoutes.get('/:id/problems/:problemId', requireUser, async (req, res) => {
  const e = await load({ query }, req.params.id);
  const reg = await registration({ query }, e.id, req.user.id);
  if (!canSeeProblems(e, req.user, reg)) fail(403, e.clock.state === 'SCHEDULED' ? 'Questions open when the contest starts.' : 'Only approved participants can open the questions.');
  const { rowCount } = await query('SELECT 1 FROM event_problems WHERE event_id=$1 AND problem_id=$2', [e.id, req.params.problemId]);
  if (!rowCount) fail(404, 'That question is not part of this event.');
  const problem = await data.problem(req.user.id, req.params.problemId, { includeLocked: true });
  // No hints during contests: everyone gets the same statement and samples.
  res.json({ ...problem, hints: [], hintCount: 0, hintsRevealed: 0 });
});

eventRoutes.get('/:id/submissions', requireUser, async (req, res) => {
  z.uuid().parse(req.params.id);
  const { rows } = await query(`SELECT s.*,p.data->>'title' AS title FROM submissions s JOIN problems p ON p.id=s.problem_id
    WHERE s.event_id=$1 AND s.user_id=$2 ORDER BY s.created_at DESC LIMIT 200`, [req.params.id, req.user.id]);
  res.json(rows.map(data.submission));
});

// ---- Organizer console ----

// Cancel an event that has not started. This also releases its questions back to practice.
eventRoutes.delete('/:id', requireUser, async (req, res) => {
  await transaction(async (db) => {
    const e = await load(db, req.params.id, true);
    requireOrganizer(e, req.user);
    if (e.clock.state !== 'SCHEDULED') fail(409, 'Only events that have not started can be cancelled.');
    const { rows: people } = await db.query("SELECT user_id FROM registrations WHERE event_id=$1 AND status IN ('PENDING','APPROVED')", [e.id]);
    await db.query("DELETE FROM notifications WHERE data->>'eventId'=$1", [e.id]);
    for (const { user_id } of people) {
      await db.query(`INSERT INTO notifications(id,user_id,data) SELECT $1,u.id,$2 FROM users u WHERE u.id=$3 AND (u.preferences->>'notifyEvents')::boolean`,
        [randomUUID(), { kind: 'EVENT', title: 'An event was cancelled', body: e.data.title, href: '/events' }, user_id]);
    }
    await db.query('DELETE FROM registrations WHERE event_id=$1', [e.id]);
    await db.query('DELETE FROM events WHERE id=$1', [e.id]);
  });
  res.status(204).end();
});

eventRoutes.put('/:id/config', requireUser, async (req, res) => {
  const input = z.object({ problems: problemList.min(1).optional(), freezeMin: z.number().int().min(0).max(240).optional(), requireApproval: z.boolean().optional() }).parse(req.body);
  await transaction(async (db) => {
    const e = await load(db, req.params.id, true);
    requireOrganizer(e, req.user);
    if (e.clock.state !== 'SCHEDULED') fail(409, 'Questions and rules are locked once the contest starts.');
    if (input.freezeMin !== undefined && input.freezeMin >= e.duration_min) fail(422, 'The freeze must be shorter than the contest.');
    if (input.problems) {
      await setProblems(db, e.id, input.problems);
      // The organizer cannot also be a participant once the event is a contest.
      await db.query('DELETE FROM registrations WHERE event_id=$1 AND user_id=$2', [e.id, req.user.id]);
    }
    await db.query('UPDATE events SET freeze_min=coalesce($2,freeze_min),require_approval=coalesce($3,require_approval) WHERE id=$1', [e.id, input.freezeMin ?? null, input.requireApproval ?? null]);
  });
  res.json(await view({ query }, await load({ query }, req.params.id), req.user));
});

eventRoutes.get('/:id/participants', requireUser, async (req, res) => {
  const e = await load({ query }, req.params.id);
  requireOrganizer(e, req.user);
  const { rows: people } = await query(`SELECT u.id,u.display_name,u.username,u.email,u.profile->>'college' AS college,r.status,r.status_reason,r.created_at
    FROM registrations r JOIN users u ON u.id=r.user_id WHERE r.event_id=$1 ORDER BY r.created_at,u.id`, [e.id]);
  const { rows } = await board({ query }, e, { full: true });
  const record = new Map(rows.map((r) => [r.id, r]));
  // Participants are told at registration that the organizer receives their email.
  res.json(people.map((p) => ({ id: p.id, name: p.display_name, handle: p.username, email: p.email, college: p.college || '', status: p.status,
    reason: p.status_reason, registeredAt: p.created_at.toISOString(),
    rank: record.get(p.id)?.rank ?? null, score: record.get(p.id)?.score ?? 0, solved: record.get(p.id)?.solved ?? 0,
    lastSolveSec: record.get(p.id)?.lastSolveSec ?? null, cells: record.get(p.id)?.cells ?? [] })));
});

eventRoutes.put('/:id/participants/:userId', requireUser, async (req, res) => {
  z.uuid().parse(req.params.userId);
  const { status, reason } = z.object({ status: z.enum(['APPROVED','REMOVED','DISQUALIFIED']), reason: z.string().trim().max(300).optional() }).parse(req.body);
  await transaction(async (db) => {
    const e = await load(db, req.params.id, true);
    requireOrganizer(e, req.user);
    if (['CONFIRMED','PUBLISHED'].includes(e.clock.state)) fail(409, 'Results are confirmed. Participants can no longer change.');
    const reg = await registration(db, e.id, req.params.userId);
    if (!reg) fail(404, 'That person is not registered for this event.');
    const started = e.clock.state !== 'SCHEDULED';
    if (status === 'DISQUALIFIED') {
      if (!started) fail(409, 'Before the start, remove the participant instead of disqualifying them.');
      if (!reason || reason.length < 3) fail(422, 'Give a reason for the disqualification.');
      if (reg.status !== 'APPROVED') fail(409, 'Only approved participants can be disqualified.');
    }
    if (status === 'REMOVED' && started && reg.status !== 'PENDING') fail(409, 'After the start, disqualify the participant instead of removing them.');
    if (status === 'APPROVED' && reg.status === 'REMOVED' && started) fail(409, 'Removed participants cannot rejoin after the start.');
    if (status === 'APPROVED' && reg.status === 'PENDING' && ['ENDED'].includes(e.clock.state)) fail(409, 'The contest has ended.');
    if (status === 'APPROVED' && reg.status === 'PENDING') {
      const { rows: [count] } = await db.query("SELECT count(*)::int AS n FROM registrations WHERE event_id=$1 AND status='APPROVED'", [e.id]);
      if (count.n >= e.data.seats) fail(409, 'All seats are taken.');
    }
    await db.query('UPDATE registrations SET status=$3,status_reason=$4 WHERE event_id=$1 AND user_id=$2', [e.id, req.params.userId, status, status === 'APPROVED' ? null : reason ?? null]);
    const title = { APPROVED: reg.status === 'DISQUALIFIED' ? 'You have been reinstated' : 'Your registration was approved', REMOVED: 'You were removed from an event', DISQUALIFIED: 'You were disqualified from an event' }[status];
    await db.query(`INSERT INTO notifications(id,user_id,data) SELECT $1,u.id,$2 FROM users u WHERE u.id=$3 AND (u.preferences->>'notifyEvents')::boolean`,
      [randomUUID(), { kind: 'EVENT', title, body: e.data.title, href: `/events/${e.id}`, eventId: e.id }, req.params.userId]);
  });
  res.status(204).end();
});

eventRoutes.get('/:id/participants/:userId/submissions', requireUser, async (req, res) => {
  const e = await load({ query }, req.params.id);
  requireOrganizer(e, req.user);
  z.uuid().parse(req.params.userId);
  const { rows } = await query(`SELECT s.*,p.data->>'title' AS title FROM submissions s JOIN problems p ON p.id=s.problem_id
    WHERE s.event_id=$1 AND s.user_id=$2 ORDER BY s.created_at DESC LIMIT 200`, [e.id, req.params.userId]);
  res.json(rows.map((r) => ({ ...data.submission(r), eventSec: r.event_sec })));
});

const clockAction = (name, fn) => eventRoutes.post(`/:id/${name}`, requireUser, async (req, res) => {
  await transaction(async (db) => {
    const e = await load(db, req.params.id, true);
    requireOrganizer(e, req.user);
    await fn(db, e, req.body ?? {});
  });
  res.json(await view({ query }, await load({ query }, req.params.id), req.user));
});

clockAction('start', async (db, e) => {
  if (e.clock.state !== 'SCHEDULED') fail(409, 'The contest has already started.');
  if (!(await problemsOf(db, e.id)).length) fail(409, 'Add at least one question before starting.');
  const { rows: [worker] } = await db.query("SELECT EXISTS(SELECT 1 FROM judge_workers WHERE heartbeat_at>clock_timestamp()-interval '15 seconds') AS ready");
  if (!worker.ready) fail(503, 'The judge is offline. Start the judge worker before the contest.');
  await db.query('UPDATE events SET started_at=clock_timestamp() WHERE id=$1', [e.id]);
});
clockAction('pause', async (db, e) => {
  if (e.clock.state !== 'LIVE') fail(409, 'Only a running contest can be paused.');
  await db.query('UPDATE events SET paused_at=clock_timestamp() WHERE id=$1', [e.id]);
});
const resume = (db, id) => db.query(`UPDATE events SET paused_sec=paused_sec+floor(extract(epoch FROM clock_timestamp()-paused_at))::int,paused_at=NULL WHERE id=$1 AND paused_at IS NOT NULL`, [id]);
clockAction('resume', async (db, e) => {
  if (e.clock.state !== 'PAUSED') fail(409, 'The contest is not paused.');
  await resume(db, e.id);
});
clockAction('extend', async (db, e, body) => {
  const { minutes } = z.object({ minutes: z.number().int().min(1).max(240) }).parse(body);
  if (!['LIVE','PAUSED'].includes(e.clock.state)) fail(409, 'Time can only be added while the contest is running or paused.');
  await db.query('UPDATE events SET extra_min=extra_min+$2 WHERE id=$1', [e.id, minutes]);
});
clockAction('end', async (db, e) => {
  if (!['LIVE','PAUSED'].includes(e.clock.state)) fail(409, 'The contest is not running.');
  await resume(db, e.id);
  await db.query('UPDATE events SET ended_at=clock_timestamp() WHERE id=$1', [e.id]);
});
clockAction('confirm', async (db, e) => {
  if (e.clock.state !== 'ENDED') fail(409, e.clock.state === 'CONFIRMED' || e.clock.state === 'PUBLISHED' ? 'Results are already confirmed.' : 'Confirm results after the contest ends.');
  const { rows: [pending] } = await db.query("SELECT count(*)::int AS n FROM submissions WHERE event_id=$1 AND verdict IN ('PENDING','RUNNING')", [e.id]);
  if (pending.n) fail(409, `Wait for ${pending.n} submission${pending.n === 1 ? '' : 's'} to finish judging.`);
  await db.query('UPDATE events SET confirmed_at=clock_timestamp() WHERE id=$1', [e.id]);
});
clockAction('publish', async (db, e) => {
  if (e.clock.state === 'PUBLISHED') return;
  if (e.clock.state !== 'CONFIRMED') fail(409, 'Confirm the results before publishing them.');
  await db.query('UPDATE events SET published_at=clock_timestamp() WHERE id=$1', [e.id]);
  await db.query(`INSERT INTO notifications(id,user_id,data) SELECT gen_random_uuid(),u.id,jsonb_build_object('kind','EVENT','title','Results are out','body',$2::text,'href',$3::text,'eventId',$1::text)
    FROM registrations r JOIN users u ON u.id=r.user_id WHERE r.event_id=$1::uuid AND r.status IN ('APPROVED','DISQUALIFIED') AND (u.preferences->>'notifyEvents')::boolean`,
  [e.id, e.data.title, `/events/${e.id}`]);
});

eventRoutes.get('/:id/export', requireUser, async (req, res) => {
  const e = await load({ query }, req.params.id);
  requireOrganizer(e, req.user);
  const { problems, rows } = await board({ query }, e, { full: true });
  const header = ['Rank', 'Name', 'Username', 'Email', 'College', 'Status', 'Score', 'Solved', 'Last solve',
    ...problems.flatMap((p, i) => [`Q${i + 1} ${p.title} (${p.points}) solved at`, `Q${i + 1} attempts`]), 'Note'];
  const lines = rows.map((r) => [r.rank ?? 'DQ', r.name, r.handle, r.email, r.college, r.status, r.score, r.solved,
    r.lastSolveSec === null ? '' : formatSec(r.lastSolveSec),
    ...r.cells.flatMap((c) => [c.solvedSec === null ? '' : formatSec(c.solvedSec), c.attempts]), r.reason ?? '']);
  const slug = String(e.data.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'event';
  res.set('Content-Type', 'text/csv; charset=utf-8');
  res.set('Content-Disposition', `attachment; filename="${slug}-results.csv"`);
  res.send([header, ...lines].map((l) => l.map(csvCell).join(',')).join('\r\n') + '\r\n');
});
