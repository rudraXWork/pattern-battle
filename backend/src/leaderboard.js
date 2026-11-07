import { Router } from 'express';
import { z } from 'zod';
import { query } from './db.js';
import { requireUser } from './auth.js';
import { provisional } from './rating.js';

const entry = (r) => ({ rank: Number(r.rank), id: r.id, name: r.display_name, handle: r.username,
  rating: Math.round(r.rating), provisional: provisional(r.rating_rd), ratedGames: r.rated_games });

const RANKED = `SELECT id,display_name,username,rating,rating_rd,rated_games,
  rank() OVER (ORDER BY round(rating) DESC) AS rank
  FROM users WHERE NOT guest AND rated_games>0`;

export const leaderboardRoutes = Router();

// Ranked-battle ladder. Anyone can read it; your own row is included even outside the page.
leaderboardRoutes.get('/leaderboard', async (req, res) => {
  const { limit } = z.object({ limit: z.coerce.number().int().min(1).max(100).default(50) }).parse(req.query);
  const { rows } = await query(`${RANKED} ORDER BY round(rating) DESC, rated_games DESC, username LIMIT $1`, [limit]);
  const { rows: [total] } = await query('SELECT count(*)::int AS n FROM users WHERE NOT guest AND rated_games>0');
  let me = null;
  if (req.user && !req.user.guest) {
    const { rows: [row] } = await query(`SELECT * FROM (${RANKED}) r WHERE id=$1`, [req.user.id]);
    me = row ? entry(row) : null;
  }
  res.json({ players: rows.map(entry), total: total.n, me });
});

// Your own rating history, newest first.
leaderboardRoutes.get('/ratings/history', requireUser, async (req, res) => {
  const { rows } = await query(`SELECT rc.*, b.code, b.ends_at, p.data->>'title' AS title,
    (SELECT count(*)::int FROM battle_players bp WHERE bp.battle_id=rc.battle_id) AS players
    FROM rating_changes rc JOIN battles b ON b.id=rc.battle_id JOIN problems p ON p.id=b.problem_id
    WHERE rc.user_id=$1 ORDER BY rc.created_at DESC LIMIT 50`, [req.user.id]);
  res.json(rows.map((r) => ({ battleId: r.battle_id, code: r.code, problemTitle: r.title, place: r.place, players: r.players,
    ratingBefore: Math.round(r.rating_before), ratingAfter: Math.round(r.rating_after),
    change: Math.round(r.rating_after) - Math.round(r.rating_before), at: r.created_at.toISOString() })));
});
