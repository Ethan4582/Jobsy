CREATE TABLE IF NOT EXISTS admin_login_limits (
  key TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS feature_requests (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  created_at TEXT NOT NULL,
  reporter_hash TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS feature_requests_created ON feature_requests(created_at DESC);
CREATE INDEX IF NOT EXISTS feature_requests_reporter ON feature_requests(reporter_hash, created_at);
