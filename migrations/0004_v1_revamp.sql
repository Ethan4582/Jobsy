-- V1 revamp: role taxonomy expansion, content overrides, apply-click counters,
-- transient submissions queue, transient user reports queue. All additive;
-- existing columns, data, and queries are unaffected until the application
-- code is wired to read/write them.

ALTER TABLE jobs ADD COLUMN family TEXT NOT NULL DEFAULT '';
ALTER TABLE jobs ADD COLUMN specialization TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_jobs_family ON jobs(family, status, first_seen_at DESC);

-- Field-level admin overrides. One row per (record_type, record_id, field).
-- The scan merge must read this table and skip re-writing any field present
-- here; admin edits always win over scraped/enriched values.
CREATE TABLE IF NOT EXISTS content_overrides (
  record_type TEXT NOT NULL CHECK (record_type IN ('job', 'company')),
  record_id TEXT NOT NULL,
  field TEXT NOT NULL,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (record_type, record_id, field)
);

-- Apply-button click counters per job. Written by a rate-limited,
-- deduped server action (per visitor + job), never a public bulk endpoint.
CREATE TABLE IF NOT EXISTS apply_clicks (
  job_id TEXT PRIMARY KEY REFERENCES jobs(id) ON DELETE CASCADE,
  total_clicks INTEGER NOT NULL DEFAULT 0,
  unique_clicks INTEGER NOT NULL DEFAULT 0,
  last_clicked_at TEXT NOT NULL DEFAULT ''
);

-- Transient queue of visitor-suggested companies/platforms. The admin
-- manually copies useful rows into data/companies.json, then deletes them.
-- No long-term history is kept here by design.
CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY,
  careers_url TEXT NOT NULL,
  company_name TEXT NOT NULL,
  website_or_linkedin_url TEXT NOT NULL DEFAULT '',
  context TEXT NOT NULL DEFAULT '',
  submitted_at TEXT NOT NULL
);

-- Transient queue of visitor reports ("expired" / "broken_url") per job.
-- Resolved automatically by a targeted re-scan restricted to the affected
-- companies, then deleted; this table is never a permanent archive.
CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  company_slug TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('expired', 'broken_url')),
  reported_at TEXT NOT NULL,
  reporter_hash TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_reports_company ON reports(company_slug);
