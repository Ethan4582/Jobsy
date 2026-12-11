-- One summary row per completed scan, written by the scanner in the same
-- transaction as the job sync. The site footer reads only the newest row.
-- Also indexes companies.last_scanned_at so the header/footer cache can check
-- for a finished scan by reading a single index entry. Additive only.

CREATE TABLE IF NOT EXISTS scan_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  finished_at TEXT NOT NULL,
  new_jobs INTEGER NOT NULL DEFAULT 0,
  new_companies INTEGER NOT NULL DEFAULT 0,
  closed_jobs INTEGER NOT NULL DEFAULT 0,
  reopened_jobs INTEGER NOT NULL DEFAULT 0,
  companies_scanned INTEGER NOT NULL DEFAULT 0,
  failed_companies INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_companies_last_scanned ON companies(last_scanned_at);
