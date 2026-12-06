import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const state = vi.hoisted(() => ({ disk: "", append: vi.fn(), context: vi.fn() }));
vi.mock("node:fs/promises", () => ({ readFile: vi.fn(async () => state.disk), mkdir: vi.fn(), appendFile: state.append }));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: state.context }));
import { getIssues, issueSchema, saveIssue, type RaisedIssue } from "./issues";
const issue: RaisedIssue = { id: "test", companySlug: "example", companyName: "Example", jobId: "job-1", jobTitle: "Engineer", reasons: ["Job expired", "Broken URL"], description: "The job is no longer available.", createdAt: "2026-12-06T12:00:00Z" };
beforeEach(() => { vi.stubEnv("NODE_ENV", "development"); state.disk = ""; state.append.mockImplementation(async (_path, content) => { state.disk += content; }); });
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });
describe("raised issues", () => {
  it("validates multiple reasons and requires a description for Other", () => {
    expect(issueSchema.safeParse(issue).success).toBe(true);
    expect(issueSchema.safeParse({ ...issue, reasons: ["Other"], description: "" }).success).toBe(false);
    expect(issueSchema.safeParse({ ...issue, reasons: [], description: "" }).success).toBe(false);
    expect(issueSchema.safeParse({ ...issue, reasons: ["Invalid"] }).success).toBe(false);
  });
  it("persists local reports and exposes them to analytics without reporter hashes", async () => {
    await saveIssue(issue, "anonymous-hash");
    const rows = await getIssues();
    expect(rows).toEqual([issue]);
    expect(rows[0]).not.toHaveProperty("reporterHash");
    expect(state.append).toHaveBeenCalledOnce();
  });
  it("limits repeated submissions", async () => {
    for (let i = 0; i < 5; i++) await saveIssue({ ...issue, id: `test-${i}` }, "anonymous-hash");
    await expect(saveIssue(issue, "anonymous-hash")).rejects.toThrow("Please wait");
    expect((await getIssues()).length).toBe(5);
  });
  it("only reports success after a production D1 write succeeds", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const run = vi.fn().mockResolvedValue({ meta: { changes: 1 } });
    const bind = vi.fn().mockReturnValue({ run });
    state.context.mockResolvedValue({ env: { DB: { prepare: vi.fn().mockReturnValue({ bind }) } } });
    await saveIssue(issue, "hash");
    expect(bind.mock.calls[0]).toContain(JSON.stringify(issue.reasons));
    run.mockResolvedValue({ meta: { changes: 0 } });
    await expect(saveIssue(issue, "hash")).rejects.toThrow("Please wait");
  });
});
