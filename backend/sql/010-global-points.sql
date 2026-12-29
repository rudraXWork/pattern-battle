-- Hints seen on a question when it was first solved. Later reveals must not change points already earned.
ALTER TABLE solved ADD COLUMN IF NOT EXISTS hints_used integer;
-- Solves from before this column: use the hints on record now, whether seen in practice or in that battle.
UPDATE solved s SET hints_used=greatest(
  coalesce((SELECT h.revealed FROM hints h WHERE h.user_id=s.user_id AND h.problem_id=s.problem_id),0),
  coalesce((SELECT CASE WHEN b.problem_id=s.problem_id THEN bp.hints_revealed ELSE coalesce((bp.extra_hints->>s.problem_id)::int,0) END
    FROM submissions sub JOIN battles b ON b.id=sub.battle_id JOIN battle_players bp ON bp.battle_id=b.id AND bp.user_id=s.user_id
    WHERE sub.id=s.submission_id),0))
  WHERE s.hints_used IS NULL;
