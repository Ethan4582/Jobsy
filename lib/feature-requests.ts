import { z } from "zod";
import { getCloudflareContext } from "@opennextjs/cloudflare";
export const featureRequestSchema = z.object({ title: z.string().trim().min(5, "Give your idea a short title.").max(120), description: z.string().trim().min(15, "Tell us a little more about your idea.").max(2000) });
export interface FeatureRequest { id: string; title: string; description: string; createdAt: string }
interface StoredRequest extends FeatureRequest { reporterHash: string }
async function localRequests(): Promise<StoredRequest[]> {
  const { readFile } = await import("node:fs/promises");
  try { return (await readFile("data/feature-requests.jsonl", "utf8")).split("\n").filter(Boolean).map(line => JSON.parse(line)); }
  catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return []; throw error; }
}
export async function saveFeatureRequest(request: FeatureRequest, reporterHash: string) {
  const since = new Date(new Date(request.createdAt).getTime() - 3600000).toISOString();
  if (process.env.NODE_ENV === "development") {
    if ((await localRequests()).filter(row => row.reporterHash === reporterHash && row.createdAt >= since).length >= 5) throw new Error("Please wait before submitting another request.");
    const { appendFile, mkdir } = await import("node:fs/promises");
    await mkdir("data", { recursive: true });
    await appendFile("data/feature-requests.jsonl", `${JSON.stringify({ ...request, reporterHash })}\n`);
  } else {
    const { env } = await getCloudflareContext({ async: true });
    const result = await env.DB.prepare(`INSERT INTO feature_requests (id, title, description, created_at, reporter_hash)
      SELECT ?, ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM feature_requests WHERE reporter_hash = ? AND created_at >= ?) < 5`)
      .bind(request.id, request.title, request.description, request.createdAt, reporterHash, reporterHash, since).run();
    if (!result.meta.changes) throw new Error("Please wait before submitting another request.");
  }
}
export async function getFeatureRequests(): Promise<FeatureRequest[]> {
  if (process.env.NODE_ENV === "development") return (await localRequests()).sort((a,b) => b.createdAt.localeCompare(a.createdAt)).slice(0,100).map(({ id, title, description, createdAt }) => ({ id, title, description, createdAt }));
  const { env } = await getCloudflareContext({ async: true });
  return (await env.DB.prepare("SELECT id, title, description, created_at AS createdAt FROM feature_requests ORDER BY created_at DESC LIMIT 100").all<FeatureRequest>()).results;
}
