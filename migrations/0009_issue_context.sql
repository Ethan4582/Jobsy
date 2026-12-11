-- Issue reports keep the exact link that is broken (the job's official posting
-- URL, or one the visitor pasted) and the Jobsy page it was reported from, so
-- an admin can open both straight from the inbox. Additive only.

ALTER TABLE issues ADD COLUMN job_url TEXT NOT NULL DEFAULT '';
ALTER TABLE issues ADD COLUMN page_url TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS issues_job ON issues(job_id);
