// Global ranking points. Separate from battle ratings (rating.js): points only ever come from
// questions our own judge accepted, and each question pays a player once.
export const POINTS = { EASY: 10, MEDIUM: 25, HARD: 50 };
// The first hint is free. Each one after that removes this share of the question's points.
export const HINT_PENALTY_PERCENT = 20;
export const MIN_PERCENT = 20;

export const percentAfterHints = (hints) => Math.max(MIN_PERCENT, 100 - HINT_PENALTY_PERCENT * Math.max(0, hints - 1));

/** Points for solving a question of this difficulty after seeing `hints` hints. */
export const pointsFor = (difficulty, hints = 0) => (POINTS[difficulty] ?? 0) * percentAfterHints(hints) / 100;

/** The same rule in SQL, for a solved row `s` joined to its question `p`. */
export const POINTS_SQL = `(CASE p.data->>'difficulty' ${Object.entries(POINTS).map(([d, n]) => `WHEN '${d}' THEN ${n}`).join(' ')} ELSE 0 END
  * greatest(${MIN_PERCENT}, 100 - ${HINT_PENALTY_PERCENT} * greatest(0, coalesce(s.hints_used,0) - 1)) / 100)`;

/**
 * Every ranked player. Level on points, whoever reached the score first is ahead; that is the time
 * the last scoring solution was submitted, so a slow judge queue never costs anyone a place.
 */
export const GLOBAL_LADDER = `SELECT t.*, rank() OVER (ORDER BY t.points DESC, t.reached_at) AS rank FROM (
  SELECT u.id, u.display_name, u.username, coalesce((u.preferences->>'publicProfile')::boolean, true) AS public,
    sum(${POINTS_SQL})::int AS points, count(*)::int AS solved, max(sub.created_at) AS reached_at
  FROM solved s JOIN users u ON u.id=s.user_id JOIN problems p ON p.id=s.problem_id JOIN submissions sub ON sub.id=s.submission_id
  WHERE NOT u.guest GROUP BY u.id) t`;
