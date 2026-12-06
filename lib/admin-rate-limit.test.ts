import { afterEach, expect, it, vi } from "vitest";
const context = vi.hoisted(() => vi.fn());
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: context }));
import { consumeLoginAttempt } from "./admin-rate-limit";
afterEach(() => { vi.unstubAllEnvs(); vi.useRealTimers(); vi.clearAllMocks(); });
it("blocks the sixth attempt for one address and allows another after the window", async () => {
  vi.stubEnv("NODE_ENV", "development"); vi.useFakeTimers();
  for (let i = 0; i < 5; i++) expect(await consumeLoginAttempt("local-test-a")).toBe(true);
  expect(await consumeLoginAttempt("local-test-a")).toBe(false);
  expect(await consumeLoginAttempt("local-test-b")).toBe(true);
  vi.advanceTimersByTime(15 * 60 * 1000 + 1);
  expect(await consumeLoginAttempt("local-test-a")).toBe(true);
});
it("uses the shared D1 gate in production and fails when an attempt is denied", async () => {
  vi.stubEnv("NODE_ENV", "production");
  const first = vi.fn().mockResolvedValue({ attempts: 1 });
  const bind = vi.fn(() => ({ first }));
  const prepare = vi.fn<(sql: string) => { bind: typeof bind }>(() => ({ bind }));
  context.mockResolvedValue({ env: { DB: { prepare } } });
  expect(await consumeLoginAttempt("192.0.2.1")).toBe(true);
  expect(prepare).toHaveBeenCalledTimes(2);
  first.mockResolvedValue(null);
  expect(await consumeLoginAttempt("192.0.2.1")).toBe(false);
  expect(prepare.mock.calls[0][0]).toContain("RETURNING attempts");
});
