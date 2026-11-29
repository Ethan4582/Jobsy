PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS companies (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  careers_url TEXT NOT NULL,
  canonical_careers_url TEXT NOT NULL,
  website_url TEXT NOT NULL DEFAULT '',
  linkedin_url TEXT NOT NULL DEFAULT '',
  provider TEXT NOT NULL,
  scan_status TEXT NOT NULL DEFAULT 'empty',
  scan_message TEXT NOT NULL DEFAULT '',
  last_scanned_at TEXT NOT NULL DEFAULT '',
  open_role_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY,
  source_key TEXT NOT NULL UNIQUE,
  external_id TEXT NOT NULL,
  provider TEXT NOT NULL,
  company_slug TEXT NOT NULL REFERENCES companies(slug) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  title TEXT NOT NULL,
  department TEXT NOT NULL DEFAULT '',
  role_category TEXT NOT NULL,
  location_raw TEXT NOT NULL DEFAULT '',
  location_type TEXT NOT NULL DEFAULT 'Unknown',
  country TEXT NOT NULL DEFAULT 'Unspecified',
  employment_type TEXT NOT NULL DEFAULT 'Unknown',
  experience TEXT NOT NULL DEFAULT '',
  salary TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  description_snippet TEXT NOT NULL DEFAULT '',
  job_url TEXT NOT NULL,
  apply_url TEXT NOT NULL,
  published_at TEXT NOT NULL DEFAULT '',
  first_seen_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  closed_at TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open'
);

CREATE INDEX IF NOT EXISTS idx_jobs_feed ON jobs(status, first_seen_at DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_company ON jobs(company_slug, status, first_seen_at DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_category ON jobs(role_category, status, first_seen_at DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_location ON jobs(country, location_type, status, first_seen_at DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_employment ON jobs(employment_type, status, first_seen_at DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_published ON jobs(published_at DESC);

CREATE VIRTUAL TABLE IF NOT EXISTS jobs_fts USING fts5(
  title,
  company_name,
  department,
  role_category,
  description_snippet,
  content='jobs',
  content_rowid='rowid'
);

CREATE TRIGGER IF NOT EXISTS jobs_fts_insert AFTER INSERT ON jobs BEGIN
  INSERT INTO jobs_fts(rowid, title, company_name, department, role_category, description_snippet)
  VALUES (new.rowid, new.title, new.company_name, new.department, new.role_category, new.description_snippet);
END;

CREATE TRIGGER IF NOT EXISTS jobs_fts_delete AFTER DELETE ON jobs BEGIN
  INSERT INTO jobs_fts(jobs_fts, rowid, title, company_name, department, role_category, description_snippet)
  VALUES ('delete', old.rowid, old.title, old.company_name, old.department, old.role_category, old.description_snippet);
END;

CREATE TRIGGER IF NOT EXISTS jobs_fts_update AFTER UPDATE ON jobs BEGIN
  INSERT INTO jobs_fts(jobs_fts, rowid, title, company_name, department, role_category, description_snippet)
  VALUES ('delete', old.rowid, old.title, old.company_name, old.department, old.role_category, old.description_snippet);
  INSERT INTO jobs_fts(rowid, title, company_name, department, role_category, description_snippet)
  VALUES (new.rowid, new.title, new.company_name, new.department, new.role_category, new.description_snippet);
END;
