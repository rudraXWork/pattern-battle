-- Question lists compute solve counts and acceptance per question; without these they scan every
-- submission and solve for every question on every request.
CREATE INDEX IF NOT EXISTS submissions_problem ON submissions(problem_id) WHERE mode = 'SUBMIT';
CREATE INDEX IF NOT EXISTS solved_problem ON solved(problem_id);
-- Checking whether a question is held for an unpublished event.
CREATE INDEX IF NOT EXISTS event_problems_problem ON event_problems(problem_id);
-- Expired sessions are purged periodically.
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
