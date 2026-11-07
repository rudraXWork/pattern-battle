CREATE TABLE IF NOT EXISTS battles (
  id uuid PRIMARY KEY,
  code text UNIQUE NOT NULL,
  host_id uuid NOT NULL REFERENCES users(id),
  problem_id text NOT NULL REFERENCES problems(id),
  duration_min integer NOT NULL CHECK (duration_min BETWEEN 5 AND 60),
  starts_at timestamptz,
  ends_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS battle_players (
  battle_id uuid NOT NULL REFERENCES battles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id),
  ready boolean NOT NULL DEFAULT false,
  hints_revealed integer NOT NULL DEFAULT 0,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (battle_id, user_id)
);
ALTER TABLE submissions ADD COLUMN IF NOT EXISTS battle_id uuid REFERENCES battles(id);
CREATE INDEX IF NOT EXISTS submissions_battle ON submissions(battle_id, user_id, created_at) WHERE battle_id IS NOT NULL;
