import { getCloudflareContext } from "@opennextjs/cloudflare";
import { sql } from "drizzle-orm";
import { database } from "@/lib/db/client";
import { submissions } from "@/lib/db/schema";
import type { CompanySubmission } from "@/lib/jobs/types";

/** Host plus first path segment: ATS boards share a host, so the board slug identifies the company. */
export function boardKey(value: string): string | null {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    const board = url.pathname.split("/").filter(Boolean)[0]?.toLowerCase() || "";
    return `${host}/${board}`;
  } catch {
    return null;
  }
}

/** Visitor-suggested companies, queued for admin review. */
const path = "data/submissions.jsonl";
interface StoredSubmission extends CompanySubmission { reporterHash: string }

export async function localSubmissions(): Promise<StoredSubmission[]> {
  const { readFile } = await import("node:fs/promises");
  try {
    return (await readFile(path, "utf8")).split("\n").filter(Boolean).map((line) => JSON.parse(line) as StoredSubmission);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

export async function saveSubmission(submission: CompanySubmission, reporterHash: string): Promise<void> {
  const since = new Date(new Date(submission.submittedAt).getTime() - 60 * 60 * 1000).toISOString();
  if (process.env.NODE_ENV === "development") {
    if ((await localSubmissions()).filter((row) => row.reporterHash === reporterHash && row.submittedAt >= since).length >= 5) {
      throw new Error("Please wait before suggesting another company.");
    }
    const { appendFile, mkdir } = await import("node:fs/promises");
    await mkdir("data", { recursive: true });
    await appendFile(path, `${JSON.stringify({ ...submission, reporterHash })}\n`);
    return;
  }
  const { env } = await getCloudflareContext({ async: true });
  // One statement: the hourly limit is checked and the row written atomically.
  const result = await database(env.DB).run(sql`INSERT INTO ${submissions} (${sql.raw("id, careers_url, company_name, website_or_linkedin_url, context, submitted_at, reporter_hash")})
    SELECT ${submission.id}, ${submission.careersUrl}, ${submission.companyName}, ${submission.websiteOrLinkedinUrl}, ${submission.context}, ${submission.submittedAt}, ${reporterHash}
    WHERE (SELECT COUNT(*) FROM ${submissions} WHERE ${submissions.reporterHash} = ${reporterHash} AND ${submissions.submittedAt} >= ${since}) < 5`);
  if (!result.meta.changes) throw new Error("Please wait before suggesting another company.");
}
