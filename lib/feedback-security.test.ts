import { afterEach, beforeEach, expect, it, vi } from "vitest";
vi.mock("next/headers", () => ({ headers: async () => ({ get: () => "192.0.2.1" }) }));
import { reporterHash, verifyFeedbackChallenge } from "./feedback-security";
beforeEach(() => { vi.stubEnv("NODE_ENV", "production"); vi.stubEnv("TURNSTILE_SECRET_KEY", "test-secret"); vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.com"); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
it("rejects missing, invalid, wrong-host and wrong-action challenges", async () => {
  const form = new FormData();
  await expect(verifyFeedbackChallenge(form)).rejects.toThrow("Please complete");
  form.set("cf-turnstile-response", "token");
  const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ success: false }) }); vi.stubGlobal("fetch", fetcher);
  await expect(verifyFeedbackChallenge(form)).rejects.toThrow("Please complete");
  fetcher.mockResolvedValue({ ok: true, json: async () => ({ success: true, hostname: "other.example", action: "feedback" }) });
  await expect(verifyFeedbackChallenge(form)).rejects.toThrow("Please complete");
  fetcher.mockResolvedValue({ ok: true, json: async () => ({ success: true, hostname: "example.com", action: "other" }) });
  await expect(verifyFeedbackChallenge(form)).rejects.toThrow("Please complete");
  fetcher.mockResolvedValue({ ok: true, json: async () => ({ success: true, hostname: "example.com", action: "feedback" }) });
  await expect(verifyFeedbackChallenge(form)).resolves.toBeUndefined();
});
it("hashes the trusted reporter address instead of storing the raw address", async () => {
  const value = await reporterHash(); expect(value).toMatch(/^[a-f0-9]{64}$/); expect(value).not.toContain("192.0.2.1");
});
