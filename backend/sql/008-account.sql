ALTER TABLE users ADD COLUMN IF NOT EXISTS judge_invited boolean NOT NULL DEFAULT false;
ALTER TABLE threads ALTER COLUMN user_id DROP NOT NULL;

CREATE TABLE IF NOT EXISTS marketing_emails (
  email text PRIMARY KEY
);
