import { afterEach, beforeEach, expect, it, vi } from "vitest";
const state = vi.hoisted(() => ({ disk: "", append: vi.fn(), context: vi.fn() }));
vi.mock("node:fs/promises", () => ({ readFile: vi.fn(async () => state.disk), mkdir: vi.fn(), appendFile: state.append }));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: state.context }));
import { localSubmissions, saveSubmission } from "./submissions";

const submission = { id: "s1", careersUrl: "https://jobs.ashbyhq.com/example", companyName: "Example", websiteOrLinkedinUrl: "", context: "", submittedAt: "2026-12-10T00:00:00Z" };
beforeEach(() => { vi.stubEnv("NODE_ENV", "development"); state.disk = ""; state.append.mockImplementation(async (_path, content) => { state.disk += content; }); });
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

it("queues suggestions locally and limits repeated submissions", async () => {
  for (let i = 0; i < 5; i++) await saveSubmission({ ...submission, id: `s${i}` }, "reporter");
  await expect(saveSubmission(submission, "reporter")).rejects.toThrow("Please wait");
  expect(await localSubmissions()).toHaveLength(5);
});

it("does not acknowledge rejected production writes", async () => {
  vi.stubEnv("NODE_ENV", "production");
  const run = vi.fn().mockResolvedValue({ meta: { changes: 0 } });
  state.context.mockResolvedValue({ env: { DB: { prepare: vi.fn(() => ({ bind: vi.fn(() => ({ run })) })) } } });
  await expect(saveSubmission(submission, "reporter")).rejects.toThrow("Please wait");
});

it("identifies ATS boards by host and board slug", async () => {
  const { boardKey } = await import("./submissions");
  expect(boardKey("https://jobs.ashbyhq.com/Acme/123")).toBe("jobs.ashbyhq.com/acme");
  expect(boardKey("https://jobs.ashbyhq.com/other")).not.toBe(boardKey("https://jobs.ashbyhq.com/acme"));
  expect(boardKey("not a url")).toBeNull();
});
