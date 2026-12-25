ALTER TABLE battles ADD COLUMN IF NOT EXISTS extra_problem_ids text[] NOT NULL DEFAULT '{}'
  CHECK (cardinality(extra_problem_ids) <= 2);
ALTER TABLE battle_players ADD COLUMN IF NOT EXISTS extra_hints jsonb NOT NULL DEFAULT '{}';
