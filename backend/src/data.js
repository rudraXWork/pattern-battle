import { query } from './db.js';
import { clock } from './contest.js';
import { provisional } from './rating.js';
import { GLOBAL_LADDER, pointsFor } from './points.js';

/**
 * SQL condition: the question is in an event whose results are not published yet, and the viewer
 * ($1) is not that event's organizer. Such questions stay out of practice and new battles so nobody
 * can see or solve them before the contest. Abandoned events stop holding questions: one that never
 * started a day after its scheduled time, or one whose results stayed unpublished a week after it ended.
 */
export const LOCKED = `EXISTS(SELECT 1 FROM event_problems ep JOIN events e ON e.id=ep.event_id
  WHERE ep.problem_id=p.id AND e.published_at IS NULL AND e.user_id IS DISTINCT FROM $1::uuid
    AND CASE WHEN e.started_at IS NULL THEN (e.data->>'startsAt')::timestamptz > now() - interval '1 day'
      ELSE coalesce(e.ended_at, e.started_at + ((e.data->>'durationMin')::int + e.extra_min) * interval '1 minute'
        + e.paused_sec * interval '1 second') > now() - interval '7 days' END)`;

/**
 * Questions with the viewer's progress. Only hints the viewer has revealed are included; the rest
 * are counted in hintCount but never sent.
 * @param opts.id return just this question
 * @param opts.includeLocked include questions held for an unpublished event (battle and event views)
 */
export async function problems(userId = null, { id = null, includeLocked = false } = {}) {
  const { rows } = await query(`SELECT p.data,
    EXISTS(SELECT 1 FROM solved s WHERE s.problem_id=p.id AND s.user_id=$1) AS solved,
    EXISTS(SELECT 1 FROM bookmarks b WHERE b.problem_id=p.id AND b.user_id=$1) AS bookmarked,
    (SELECT count(*)::int FROM solved s WHERE s.problem_id=p.id) AS solves,
    (SELECT count(*)::int FROM submissions s WHERE s.problem_id=p.id AND s.user_id=$1 AND s.mode='SUBMIT') AS attempts,
    (SELECT coalesce(100.0*count(*) FILTER(WHERE verdict='ACCEPTED')/nullif(count(*),0),0) FROM submissions s WHERE s.problem_id=p.id AND s.mode='SUBMIT' AND verdict NOT IN ('PENDING','RUNNING','JUDGE_ERROR')) AS acceptance,
    coalesce((SELECT revealed FROM hints h WHERE h.problem_id=p.id AND h.user_id=$1),0) AS revealed
    FROM problems p WHERE ($2::text IS NULL OR p.id=$2)
      AND ($2 IS NOT NULL OR (p.id LIKE 'demo-%') = $4::boolean) AND ($3 OR NOT ${LOCKED}) ORDER BY p.id`, [userId, id, includeLocked, process.env.PATTERN_CATALOG !== 'original']);
  return rows.map((r) => withHints({ ...r.data, source: r.data.source ?? 'OWN', points: r.data.source ? 0 : pointsFor(r.data.difficulty), solves: r.solves, acceptance: Number(r.acceptance), solvedByMe: r.solved, bookmarked: r.bookmarked, attempts: r.attempts }, r.revealed));
}

export async function problem(userId, id, opts = {}) {
  return (await problems(userId, { ...opts, id }))[0] ?? null;
}

/** Keep only the first `revealed` hint texts. */
export function withHints(problem, revealed) {
  const all = problem.hints ?? [];
  const shown = Math.max(0, Math.min(revealed, all.length));
  return { ...problem, hints: all.slice(0, shown), hintCount: all.length, hintsRevealed: shown };
}

export async function patterns(userId) {
  const list = (await problems(userId)).filter((p) => p.source === 'OWN');
  const { rows } = await query('SELECT data FROM patterns ORDER BY id');
  return rows.map(({ data }) => {
    const items = list.filter((p) => p.patternId === data.id);
    const solved = items.filter((p) => p.solvedByMe).length;
    return { ...data, total: items.length, solved, status: solved === items.length && solved > 0 ? 'MASTERED' : solved > 0 || items.some((p) => p.attempts) ? 'IN_PROGRESS' : 'AVAILABLE' };
  });
}

export function submission(row) {
  return { id: row.id, problemId: row.problem_id, problemTitle: row.title, language: row.language, sourceCode: row.source_code, battleId: row.battle_id ?? null, eventId: row.event_id ?? null, mode: row.mode, verdict: row.verdict, testsPassed: 0, totalTests: 0, executionTimeMs: 0, memoryKb: null, createdAt: row.created_at.toISOString(), ...row.result };
}

export const profile = (user) => ({ ...user.profile, username: user.username, displayName: user.display_name });

export async function stats(user) {
  const list = (await problems(user?.id)).filter((p) => p.source === 'OWN');
  const { rows: [totals] } = await query(`SELECT count(*)::int AS attempts, count(*) FILTER(WHERE verdict='ACCEPTED')::int AS accepted FROM submissions WHERE user_id=$1 AND mode='SUBMIT' AND verdict NOT IN ('PENDING','RUNNING','JUDGE_ERROR')`, [user?.id ?? null]);
  const { rows: [points] } = await query(`SELECT coalesce(sum(greatest(0,(p.data->>'xp')::int - CASE WHEN coalesce(h.revealed,0)>1 THEN 5*(h.revealed*(h.revealed+1)/2-1) ELSE 0 END)),0)::int AS xp FROM solved s JOIN problems p ON p.id=s.problem_id LEFT JOIN hints h ON h.problem_id=s.problem_id AND h.user_id=s.user_id WHERE s.user_id=$1`, [user?.id ?? null]);
  const { rows: days } = await query("SELECT DISTINCT (created_at AT TIME ZONE 'UTC')::date::text AS day FROM submissions WHERE user_id=$1 AND mode='SUBMIT' AND verdict NOT IN ('PENDING','RUNNING','JUDGE_ERROR') ORDER BY day DESC", [user?.id ?? null]);
  let streak = 0;
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  if (days[0]?.day === today || days[0]?.day === yesterday) {
    let expected = days[0].day;
    for (const { day } of days) {
      if (day !== expected) break;
      streak++;
      expected = new Date(Date.parse(day) - 86400000).toISOString().slice(0, 10);
    }
  }
  const { rows: [standing] } = await query(`WITH ladder AS (${GLOBAL_LADDER})
    SELECT (SELECT count(*)::int FROM ladder) AS total, me.rank::int AS rank, me.points FROM (SELECT 1) one LEFT JOIN ladder me ON me.id=$1`, [user?.id ?? null]);
  const rated = user && !user.guest && user.rated_games > 0;
  const ladder = rated
    ? (await query('SELECT (1+count(*) FILTER(WHERE round(rating)>round($1::double precision)))::int AS rank, count(*)::int AS total FROM users WHERE NOT guest AND rated_games>0', [user.rating])).rows[0]
    : { rank: 0, total: 0 };
  const ratingStats = { rating: Math.round(user?.rating ?? 1500), ratingProvisional: provisional(user?.rating_rd ?? 350), ratedGames: user?.rated_games ?? 0, ratingRank: rated ? ladder.rank : 0, ratingRankTotal: rated ? ladder.total : 0 };
  return { ...ratingStats, username: user?.username ?? 'guest', displayName: user?.display_name ?? 'Guest', level: 1 + Math.floor(points.xp / 1000), xp: points.xp, xpToNext: (1 + Math.floor(points.xp / 1000)) * 1000, streakDays: user?.guest ? 0 : streak, solved: list.filter((p) => p.solvedByMe).length, totalProblems: list.length, accuracy: totals.attempts ? totals.accepted / totals.attempts * 100 : 0, reputation: 0, points: standing.points ?? 0, rank: standing.rank ?? 0, rankTotal: standing.total, byDifficulty: Object.fromEntries(['EASY','MEDIUM','HARD'].map((d) => [d, { solved: list.filter((p) => p.difficulty === d && p.solvedByMe).length, total: list.filter((p) => p.difficulty === d).length }])), weakPatterns: [] };
}

export async function threads(userId = null) {
  const { rows } = await query(`SELECT t.*,u.display_name,u.username,(SELECT coalesce(sum(value),0)::int FROM votes v WHERE v.thread_id=t.id) AS votes,(SELECT value FROM votes v WHERE v.thread_id=t.id AND v.user_id=$1) AS my_vote FROM threads t LEFT JOIN users u ON u.id=t.user_id ORDER BY t.created_at DESC`,[userId]);
  const { rows: answers } = await query(`SELECT a.*,u.display_name,u.username,(SELECT coalesce(sum(value),0)::int FROM votes v WHERE v.answer_id=a.id) AS votes,(SELECT value FROM votes v WHERE v.answer_id=a.id AND v.user_id=$1) AS my_vote FROM answers a JOIN users u ON u.id=a.user_id ORDER BY a.created_at`,[userId]);
  const author = (r) => ({ name: r.display_name ?? 'Deleted user', handle: r.username ?? '', reputation: 0 });
  return rows.map((t) => ({ id: t.id, title: t.title, body: t.body, tags: t.tags, author: author(t), votes: t.votes, myVote: t.my_vote ?? 0, views: 0, state: answers.some((a) => a.thread_id === t.id) ? 'ANSWERED' : 'OPEN', at: t.created_at.toISOString(), answers: answers.filter((a) => a.thread_id === t.id).map((a) => ({ id: a.id, body: a.body, author: author(a), votes: a.votes, myVote: a.my_vote ?? 0, accepted: a.accepted, at: a.created_at.toISOString() })) }));
}

export async function events(userId) {
  const { rows } = await query(`SELECT e.*,(e.data->>'durationMin')::int AS duration_min,clock_timestamp() AS server_now,
    (SELECT count(*)::int FROM registrations r WHERE r.event_id=e.id AND r.status IN ('PENDING','APPROVED')) AS seats,
    (SELECT r.status FROM registrations r WHERE r.event_id=e.id AND r.user_id=$1) AS my_status,
    (SELECT count(*)::int FROM event_problems ep WHERE ep.event_id=e.id) AS problem_count
    FROM events e ORDER BY e.data->>'startsAt'`, [userId ?? null]);
  return rows.map((r) => ({ ...r.data, id: r.id, seatsTaken: r.seats, registered: ['PENDING','APPROVED'].includes(r.my_status),
    registrationStatus: r.my_status ?? null, isOrganizer: r.user_id === userId,
    contestState: r.problem_count ? clock(r, r.server_now).state : null, problemCount: r.problem_count }));
}

export async function notifications(userId) {
  const { rows } = await query('SELECT * FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 100', [userId]);
  return rows.map((r) => ({ ...r.data, id: r.id, read: r.read, at: r.created_at.toISOString() }));
}
