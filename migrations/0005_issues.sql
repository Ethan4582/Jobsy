CREATE TABLE IF NOT EXISTS issues (
  id TEXT PRIMARY KEY,
  company_slug TEXT NOT NULL DEFAULT '',
  company_name TEXT NOT NULL DEFAULT '',
  job_id TEXT NOT NULL DEFAULT '',
  job_title TEXT NOT NULL DEFAULT '',
  reasons_json TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  reporter_hash TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS issues_created_at ON issues(created_at DESC);
CREATE INDEX IF NOT EXISTS issues_reporter_created ON issues(reporter_hash, created_at);
