ALTER TABLE users ADD COLUMN IF NOT EXISTS verified_at timestamptz;

CREATE TABLE IF NOT EXISTS email_codes (
  email text NOT NULL,
  purpose text NOT NULL,
  digest text NOT NULL,
  attempts int NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '10 minutes',
  PRIMARY KEY(email,purpose)
);

CREATE TABLE IF NOT EXISTS social_accounts (
  provider text NOT NULL,
  subject text NOT NULL,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY(provider,subject),
  UNIQUE(provider,user_id)
);

CREATE TABLE IF NOT EXISTS sign_in_flows (
  digest text PRIMARY KEY,
  data jsonb NOT NULL,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '10 minutes'
);
