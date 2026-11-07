-- Turns an event listing into a contest the organizer runs: problems, a pausable clock,
-- a leaderboard freeze, participant approval/disqualification, and confirm-then-publish results.
ALTER TABLE events ADD COLUMN IF NOT EXISTS require_approval boolean NOT NULL DEFAULT false;
ALTER TABLE events ADD COLUMN IF NOT EXISTS freeze_min integer NOT NULL DEFAULT 0 CHECK (freeze_min >= 0);
ALTER TABLE events ADD COLUMN IF NOT EXISTS extra_min integer NOT NULL DEFAULT 0 CHECK (extra_min >= 0);
ALTER TABLE events ADD COLUMN IF NOT EXISTS started_at timestamptz;
ALTER TABLE events ADD COLUMN IF NOT EXISTS paused_at timestamptz;
ALTER TABLE events ADD COLUMN IF NOT EXISTS paused_sec integer NOT NULL DEFAULT 0;
ALTER TABLE events ADD COLUMN IF NOT EXISTS ended_at timestamptz;
ALTER TABLE events ADD COLUMN IF NOT EXISTS confirmed_at timestamptz;
ALTER TABLE events ADD COLUMN IF NOT EXISTS published_at timestamptz;
CREATE TABLE IF NOT EXISTS event_problems (
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  problem_id text NOT NULL REFERENCES problems(id),
  position integer NOT NULL,
  points integer NOT NULL CHECK (points > 0),
  PRIMARY KEY (event_id, problem_id)
);
ALTER TABLE registrations ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'APPROVED';
ALTER TABLE registrations ADD COLUMN IF NOT EXISTS status_reason text;
ALTER TABLE registrations ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();
DO $$ BEGIN
  ALTER TABLE registrations ADD CONSTRAINT registrations_status CHECK (status IN ('PENDING','APPROVED','REMOVED','DISQUALIFIED'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
ALTER TABLE submissions ADD COLUMN IF NOT EXISTS event_id uuid REFERENCES events(id);
-- Contest seconds at admission, excluding paused time. Fixed at submit so later pauses cannot change it.
ALTER TABLE submissions ADD COLUMN IF NOT EXISTS event_sec integer;
CREATE INDEX IF NOT EXISTS submissions_event ON submissions(event_id, user_id, problem_id) WHERE event_id IS NOT NULL;
