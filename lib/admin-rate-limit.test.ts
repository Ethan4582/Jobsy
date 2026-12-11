import { afterEach, expect, it, vi } from "vitest";
const context = vi.hoisted(() => vi.fn());
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: context }));
import { consumeLoginAttempt } from "./admin-rate-limit";
import { testD1 } from "@/lib/db/testing";
afterEach(() => { vi.unstubAllEnvs(); vi.useRealTimers(); vi.clearAllMocks(); });
it("blocks the sixth attempt for one address and allows another after the window", async () => {
  vi.stubEnv("NODE_ENV", "development"); vi.useFakeTimers();
  for (let i = 0; i < 5; i++) expect(await consumeLoginAttempt("local-test-a")).toBe(true);
  expect(await consumeLoginAttempt("local-test-a")).toBe(false);
  expect(await consumeLoginAttempt("local-test-b")).toBe(true);
  vi.advanceTimersByTime(15 * 60 * 1000 + 1);
  expect(await consumeLoginAttempt("local-test-a")).toBe(true);
});
it("enforces the limit atomically in D1 and resets after the window", async () => {
  vi.stubEnv("NODE_ENV", "production"); vi.useFakeTimers({ now: new Date("2026-12-11T10:00:00Z") });
  const { binding } = testD1();
  context.mockResolvedValue({ env: { DB: binding } });
  for (let i = 0; i < 5; i++) expect(await consumeLoginAttempt("192.0.2.1")).toBe(true);
  expect(await consumeLoginAttempt("192.0.2.1")).toBe(false);
  expect(await consumeLoginAttempt("192.0.2.2")).toBe(true);
  vi.advanceTimersByTime(15 * 60 * 1000 + 1);
  expect(await consumeLoginAttempt("192.0.2.1")).toBe(true);
});
