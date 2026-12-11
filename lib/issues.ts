import { z } from "zod";
import { desc, sql } from "drizzle-orm";
import { database } from "@/lib/db/client";
import { issues } from "@/lib/db/schema";
import { getCloudflareContext } from "@opennextjs/cloudflare";

import { issueReasons } from "@/lib/issue-reasons";

export { issueReasonLabels, issueReasons } from "@/lib/issue-reasons";

/** An http(s) link, or empty. Anything else is rejected rather than stored. */
const optionalLink = z.string().trim().max(2000).refine((value) => {
  if (!value) return true;
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}, { message: "Enter a full link starting with https://." });

export const issueSchema = z.object({
  companySlug: z.string().max(120),
  companyName: z.string().trim().max(120).default(""),
  jobId: z.string().max(240),
  jobUrl: optionalLink.default(""),
  reasons: z.array(z.enum(issueReasons), { message: "Choose what’s wrong." }).max(3).transform(values => [...new Set(values)]),
  description: z.string().trim().max(2000),
}).refine(value => value.reasons.length > 0, { message: "Choose what’s wrong: expired job, broken URL, or other." });

export interface RaisedIssue {
  id: string;
  companySlug: string;
  companyName: string;
  jobId: string;
  jobTitle: string;
  /** The link that is broken: the job's official posting, or one the visitor entered. */
  jobUrl: string;
  /** The Jobsy page the report came from. */
  pageUrl: string;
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
  // One statement: the hourly limit is checked and the row written atomically.
  const result = await database(env.DB).run(sql`INSERT INTO ${issues} (${sql.raw("id, company_slug, company_name, job_id, job_title, job_url, page_url, reasons_json, description, created_at, reporter_hash")})
    SELECT ${issue.id}, ${issue.companySlug}, ${issue.companyName}, ${issue.jobId}, ${issue.jobTitle}, ${issue.jobUrl}, ${issue.pageUrl}, ${JSON.stringify(issue.reasons)}, ${issue.description}, ${issue.createdAt}, ${reporterHash}
    WHERE (SELECT COUNT(*) FROM ${issues} WHERE ${issues.reporterHash} = ${reporterHash} AND ${issues.createdAt} >= ${since}) < 5`);
  if (!result.meta.changes) throw new Error("Please wait before submitting another issue.");
}

export async function getIssues(): Promise<RaisedIssue[]> {
  if (process.env.NODE_ENV === "development") {
    return (await localIssues()).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 100).map(row => { const { reporterHash, ...issue } = row; void reporterHash; return { ...issue, jobUrl: issue.jobUrl ?? "", pageUrl: issue.pageUrl ?? "" }; });
  }
  const { env } = await getCloudflareContext({ async: true });
  const rows = await database(env.DB).select().from(issues).orderBy(desc(issues.createdAt)).limit(100);
  return rows.map(row => ({ id: row.id, companySlug: row.companySlug, companyName: row.companyName, jobId: row.jobId, jobTitle: row.jobTitle, jobUrl: row.jobUrl, pageUrl: row.pageUrl, reasons: JSON.parse(row.reasonsJson), description: row.description, createdAt: row.createdAt }));
}
