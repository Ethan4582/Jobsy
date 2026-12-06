ALTER TABLE companies ADD COLUMN profile_json TEXT NOT NULL DEFAULT '{}';
CREATE INDEX IF NOT EXISTS idx_jobs_company_external ON jobs(company_slug, external_id);
