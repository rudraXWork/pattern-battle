CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY,
  email text UNIQUE,
  password_hash text,
  username text UNIQUE NOT NULL,
  display_name text NOT NULL,
  guest boolean NOT NULL DEFAULT false,
  profile jsonb NOT NULL DEFAULT '{"bio":"","college":"","githubHandle":""}',
  preferences jsonb NOT NULL DEFAULT '{"editorFontSize":12.5,"editorTabSize":4,"editorMinimap":false,"notifyBattleInvites":true,"notifyAnswers":true,"notifyEvents":true,"publicProfile":true}',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS patterns (id text PRIMARY KEY, data jsonb NOT NULL);
CREATE TABLE IF NOT EXISTS problems (
  id text PRIMARY KEY,
  pattern_id text NOT NULL REFERENCES patterns(id),
  data jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS submissions (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id),
  problem_id text NOT NULL REFERENCES problems(id),
  source_code text NOT NULL,
  language text NOT NULL DEFAULT 'JAVA' CHECK (language IN ('JAVA', 'PYTHON', 'CPP')),
  mode text NOT NULL CHECK (mode IN ('SAMPLES', 'SUBMIT')),
  verdict text NOT NULL DEFAULT 'PENDING',
  result jsonb NOT NULL DEFAULT '{}',
  claimed_at timestamptz,
  worker_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);
ALTER TABLE submissions ADD COLUMN IF NOT EXISTS language text NOT NULL DEFAULT 'JAVA' CHECK (language IN ('JAVA', 'PYTHON', 'CPP'));
CREATE INDEX IF NOT EXISTS submissions_queue ON submissions(created_at) WHERE verdict = 'PENDING';
CREATE INDEX IF NOT EXISTS submissions_user ON submissions(user_id, created_at DESC);
CREATE TABLE IF NOT EXISTS solved (
  user_id uuid NOT NULL REFERENCES users(id),
  problem_id text NOT NULL REFERENCES problems(id),
  submission_id uuid NOT NULL REFERENCES submissions(id),
  solved_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, problem_id)
);
CREATE TABLE IF NOT EXISTS bookmarks (
  user_id uuid NOT NULL REFERENCES users(id),
  problem_id text NOT NULL REFERENCES problems(id),
  PRIMARY KEY (user_id, problem_id)
);
CREATE TABLE IF NOT EXISTS hints (
  user_id uuid NOT NULL REFERENCES users(id),
  problem_id text NOT NULL REFERENCES problems(id),
  revealed integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, problem_id)
);
CREATE TABLE IF NOT EXISTS threads (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id),
  title text NOT NULL,
  body text NOT NULL,
  tags jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS answers (
  id uuid PRIMARY KEY,
  thread_id uuid NOT NULL REFERENCES threads(id),
  user_id uuid NOT NULL REFERENCES users(id),
  body text NOT NULL,
  accepted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS one_accepted_answer ON answers(thread_id) WHERE accepted;
CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id),
  data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS registrations (
  user_id uuid NOT NULL REFERENCES users(id),
  event_id uuid NOT NULL REFERENCES events(id),
  PRIMARY KEY (user_id, event_id)
);
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id),
  data jsonb NOT NULL,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS judge_workers (id text PRIMARY KEY, heartbeat_at timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS votes (
  user_id uuid NOT NULL REFERENCES users(id),
  thread_id uuid REFERENCES threads(id),
  answer_id uuid REFERENCES answers(id),
  value smallint NOT NULL CHECK (value IN (-1,1)),
  CHECK ((thread_id IS NULL) <> (answer_id IS NULL)),
  UNIQUE (user_id,thread_id), UNIQUE (user_id,answer_id)
);
CREATE TABLE IF NOT EXISTS reports (
  user_id uuid NOT NULL REFERENCES users(id),
  thread_id uuid NOT NULL REFERENCES threads(id),
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id,thread_id)
);
