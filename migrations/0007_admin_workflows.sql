-- Admin workflows: triage status for visitor feedback, a persisted queue for
-- company suggestions, and lookup indexes for admin edits. Additive only;
-- public inserts keep working because every new column has a default.

ALTER TABLE issues ADD COLUMN status TEXT NOT NULL DEFAULT 'open';
ALTER TABLE issues ADD COLUMN resolved_at TEXT NOT NULL DEFAULT '';
ALTER TABLE issues ADD COLUMN admin_note TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS issues_status_created ON issues(status, created_at DESC);

ALTER TABLE feature_requests ADD COLUMN status TEXT NOT NULL DEFAULT 'new';
ALTER TABLE feature_requests ADD COLUMN updated_at TEXT NOT NULL DEFAULT '';

ALTER TABLE submissions ADD COLUMN status TEXT NOT NULL DEFAULT 'pending';
ALTER TABLE submissions ADD COLUMN reporter_hash TEXT NOT NULL DEFAULT '';
ALTER TABLE submissions ADD COLUMN updated_at TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS submissions_submitted ON submissions(submitted_at DESC);
CREATE INDEX IF NOT EXISTS submissions_reporter ON submissions(reporter_hash, submitted_at);

CREATE INDEX IF NOT EXISTS content_overrides_updated ON content_overrides(updated_at DESC);
