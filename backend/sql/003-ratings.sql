ALTER TABLE users ADD COLUMN IF NOT EXISTS rating double precision NOT NULL DEFAULT 1500;
ALTER TABLE users ADD COLUMN IF NOT EXISTS rating_rd double precision NOT NULL DEFAULT 350;
ALTER TABLE users ADD COLUMN IF NOT EXISTS rating_volatility double precision NOT NULL DEFAULT 0.06;
ALTER TABLE users ADD COLUMN IF NOT EXISTS rated_games integer NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_rated_at timestamptz;
ALTER TABLE battles ADD COLUMN IF NOT EXISTS ranked boolean NOT NULL DEFAULT false;
ALTER TABLE battles ADD COLUMN IF NOT EXISTS rated_at timestamptz;
CREATE TABLE IF NOT EXISTS rating_changes (
  battle_id uuid NOT NULL REFERENCES battles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  place integer NOT NULL,
  rating_before double precision NOT NULL,
  rating_after double precision NOT NULL,
  rd_before double precision NOT NULL,
  rd_after double precision NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (battle_id, user_id)
);
CREATE INDEX IF NOT EXISTS rating_changes_user ON rating_changes(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS users_rating ON users(rating DESC) WHERE NOT guest AND rated_games > 0;
CREATE INDEX IF NOT EXISTS battles_unrated ON battles(ends_at) WHERE ranked AND rated_at IS NULL AND starts_at IS NOT NULL;
