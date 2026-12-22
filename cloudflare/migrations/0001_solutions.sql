CREATE TABLE IF NOT EXISTS solutions (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  problem_title TEXT NOT NULL,
  problem_statement TEXT NOT NULL DEFAULT '',
  code TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'saved',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_solutions_owner_created
  ON solutions(owner_id, created_at DESC);
