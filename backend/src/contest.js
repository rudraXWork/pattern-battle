// Pure contest logic for organizer-run events: the pausable clock and points+time standings.
// Kept free of database access so it can be unit-tested directly.

/**
 * Where an event's contest clock stands.
 * @param e event row with duration_min, extra_min, freeze_min, started_at, paused_at, paused_sec,
 *          ended_at, confirmed_at, published_at
 * @param now Date (server time)
 */
export function clock(e, now) {
  const totalSec = (e.duration_min + e.extra_min) * 60;
  const freezeStartSec = e.freeze_min > 0 ? Math.max(0, totalSec - e.freeze_min * 60) : null;
  if (!e.started_at) {
    return { state: 'SCHEDULED', elapsedSec: 0, totalSec, remainingSec: totalSec, freezeStartSec, frozen: false, endsAt: null };
  }
  const until = e.ended_at ?? e.paused_at ?? now;
  const elapsedSec = Math.min(totalSec, Math.max(0, Math.floor((until - e.started_at) / 1000) - e.paused_sec));
  const timeUp = !!e.ended_at || elapsedSec >= totalSec;
  const state = e.published_at ? 'PUBLISHED' : e.confirmed_at ? 'CONFIRMED' : timeUp ? 'ENDED' : e.paused_at ? 'PAUSED' : 'LIVE';
  const remainingSec = timeUp ? 0 : totalSec - elapsedSec;
  return {
    state, elapsedSec, totalSec, remainingSec, freezeStartSec,
    frozen: freezeStartSec !== null && elapsedSec >= freezeStartSec && state !== 'PUBLISHED',
    endsAt: state === 'LIVE' ? new Date(now.getTime() + remainingSec * 1000) : null,
  };
}

const JUDGED_OUT = new Set(['PENDING', 'RUNNING', 'JUDGE_ERROR']);

/**
 * Points + time standings.
 * - A solved problem earns its points once; wrong answers cost nothing.
 * - Ties on points break on the contest time of the last accepted solve (earlier is better);
 *   equal points and equal time share a rank.
 * - With cutoffSec set (leaderboard freeze), submissions at or after it are hidden as "frozen".
 * - Disqualified participants are listed last without a rank.
 *
 * @param problems [{id, points}]
 * @param participants [{id, status, ...anything to pass through}]
 * @param submissions [{user_id, problem_id, verdict, event_sec}]
 */
export function standings(problems, participants, submissions, { cutoffSec = null } = {}) {
  const byUser = new Map(participants.map((p) => [p.id, []]));
  for (const s of submissions) byUser.get(s.user_id)?.push(s);
  const rows = participants.map((p) => {
    const mine = byUser.get(p.id);
    let score = 0, lastSolveSec = null, solved = 0;
    const cells = problems.map((problem) => {
      const subs = mine.filter((s) => s.problem_id === problem.id).sort((a, b) => a.event_sec - b.event_sec);
      const visible = cutoffSec === null ? subs : subs.filter((s) => s.event_sec < cutoffSec);
      const frozen = subs.length - visible.length;
      const accepted = visible.find((s) => s.verdict === 'ACCEPTED');
      const solvedSec = accepted ? accepted.event_sec : null;
      const attempts = visible.filter((s) => !JUDGED_OUT.has(s.verdict) && (solvedSec === null || s.event_sec <= solvedSec)).length;
      const pending = visible.filter((s) => s.verdict === 'PENDING' || s.verdict === 'RUNNING').length;
      if (solvedSec !== null) {
        score += problem.points; solved++;
        lastSolveSec = Math.max(lastSolveSec ?? 0, solvedSec);
      }
      return { problemId: problem.id, solvedSec, attempts, pending, frozen };
    });
    return { ...p, disqualified: p.status === 'DISQUALIFIED', score, solved, lastSolveSec, cells, rank: null };
  });
  const ranked = rows.filter((r) => !r.disqualified)
    .sort((a, b) => b.score - a.score || (a.lastSolveSec ?? Infinity) - (b.lastSolveSec ?? Infinity));
  ranked.forEach((r, i) => {
    const prev = ranked[i - 1];
    r.rank = prev && prev.score === r.score && prev.lastSolveSec === r.lastSolveSec ? prev.rank : i + 1;
  });
  return [...ranked, ...rows.filter((r) => r.disqualified)];
}

/** "1:05:09" or "5:09" for contest seconds. */
export function formatSec(sec) {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}
