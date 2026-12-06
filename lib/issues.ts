import { z } from "zod";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const issueReasons = ["Job expired", "Broken URL", "Other"] as const;
export const issueSchema = z.object({
  companySlug: z.string().max(120),
  jobId: z.string().max(240),
  reasons: z.array(z.enum(issueReasons)).max(3).transform(values => [...new Set(values)]),
  description: z.string().trim().max(2000),
}).refine(value => value.reasons.length > 0 || value.description.length > 0, { message: "Select a reason or describe the issue." })
  .refine(value => !value.reasons.includes("Other") || value.description.length >= 5, { message: "Please describe the issue when selecting Other." });

export interface RaisedIssue {
  id: string;
  companySlug: string;
  companyName: string;
  jobId: string;
  jobTitle: string;
  reasons: string[];
  description: string;
  createdAt: string;
}
interface StoredIssue extends RaisedIssue { reporterHash: string }
const path = "data/issues.jsonl";

async function localIssues(): Promise<StoredIssue[]> {
  const { readFile } = await import("node:fs/promises");
  try { return (await readFile(path, "utf8")).trim().split("\n").filter(Boolean).map(line => JSON.parse(line) as StoredIssue); }
  catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return []; throw error; }
}

export async function saveIssue(issue: RaisedIssue, reporterHash: string): Promise<void> {
  const since = new Date(new Date(issue.createdAt).getTime() - 60 * 60 * 1000).toISOString();
  if (process.env.NODE_ENV === "development") {
    const records = await localIssues();
    if (records.filter(row => row.reporterHash === reporterHash && row.createdAt >= since).length >= 5) throw new Error("Please wait before submitting another issue.");
    const { appendFile, mkdir } = await import("node:fs/promises");
    await mkdir("data", { recursive: true });
    await appendFile(path, `${JSON.stringify({ ...issue, reporterHash })}\n`);
    return;
  }
  const { env } = await getCloudflareContext({ async: true });
  const result = await env.DB.prepare(`INSERT INTO issues (id, company_slug, company_name, job_id, job_title, reasons_json, description, created_at, reporter_hash)
    SELECT ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM issues WHERE reporter_hash = ? AND created_at >= ?) < 5`)
    .bind(issue.id, issue.companySlug, issue.companyName, issue.jobId, issue.jobTitle, JSON.stringify(issue.reasons), issue.description, issue.createdAt, reporterHash, reporterHash, since).run();
  if (!result.meta.changes) throw new Error("Please wait before submitting another issue.");
}

export async function getIssues(): Promise<RaisedIssue[]> {
  if (process.env.NODE_ENV === "development") {
    return (await localIssues()).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 100).map(row => { const { reporterHash, ...issue } = row; void reporterHash; return issue; });
  }
  const { env } = await getCloudflareContext({ async: true });
  const result = await env.DB.prepare("SELECT id, company_slug, company_name, job_id, job_title, reasons_json, description, created_at FROM issues ORDER BY created_at DESC LIMIT 100").all<{ id: string; company_slug: string; company_name: string; job_id: string; job_title: string; reasons_json: string; description: string; created_at: string }>();
  return result.results.map(row => ({ id: row.id, companySlug: row.company_slug, companyName: row.company_name, jobId: row.job_id, jobTitle: row.job_title, reasons: JSON.parse(row.reasons_json), description: row.description, createdAt: row.created_at }));
}
