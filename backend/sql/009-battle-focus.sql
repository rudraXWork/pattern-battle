ALTER TABLE battle_players ADD COLUMN IF NOT EXISTS focus_count integer NOT NULL DEFAULT 0;
ALTER TABLE battle_players ADD COLUMN IF NOT EXISTS focus_reason text;
ALTER TABLE battle_players ADD COLUMN IF NOT EXISTS focus_at timestamptz;
