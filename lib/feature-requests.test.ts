import { afterEach, beforeEach, expect, it, vi } from "vitest";
const state = vi.hoisted(() => ({ disk: "", append: vi.fn(), context: vi.fn() }));
vi.mock("node:fs/promises", () => ({ readFile: vi.fn(async () => state.disk), mkdir: vi.fn(), appendFile: state.append }));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: state.context }));
import { featureRequestSchema, getFeatureRequests, saveFeatureRequest } from "./feature-requests";
const request = { id: "example", title: "Improve saved searches", description: "Let me save a search and return to it.", createdAt: "2026-12-07T00:00:00Z" };
beforeEach(() => { vi.stubEnv("NODE_ENV", "development"); state.disk = ""; state.append.mockImplementation(async (_path, content) => { state.disk += content; }); });
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });
it("requires useful content and preserves requests without exposing reporter hashes", async () => {
  expect(featureRequestSchema.safeParse({ title: "", description: "" }).success).toBe(false);
  expect(featureRequestSchema.safeParse(request).success).toBe(true);
  await saveFeatureRequest(request, "reporter");
  expect(await getFeatureRequests()).toEqual([request]);
});
it("limits repeated submissions", async () => {
  for (let i = 0; i < 5; i++) await saveFeatureRequest({ ...request, id: `${i}` }, "reporter");
  await expect(saveFeatureRequest(request, "reporter")).rejects.toThrow("Please wait");
});
it("does not acknowledge rejected production writes", async () => {
  vi.stubEnv("NODE_ENV", "production");
  const run = vi.fn().mockResolvedValue({ meta: { changes: 0 } });
  state.context.mockResolvedValue({ env: { DB: { prepare: vi.fn(() => ({ bind: vi.fn(() => ({ run })) })) } } });
  await expect(saveFeatureRequest(request, "reporter")).rejects.toThrow("Please wait");
});
