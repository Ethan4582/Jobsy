import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ headers: new Map<string, string>(), cookie: "", verify: vi.fn(), limit: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => ({ get: (key: string) => mocks.headers.get(key) }), cookies: async () => ({ get: () => mocks.cookie ? { value: mocks.cookie } : undefined }) }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("NOT_FOUND"); }, redirect: (path: string) => { throw new Error(`REDIRECT:${path}`); } }));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: async () => ({ env: { ADMIN_REQUEST_LIMITER: { limit: mocks.limit } } }) }));
vi.mock("jose", async (original) => ({ ...await original<typeof import("jose")>(), jwtVerify: mocks.verify, createRemoteJWKSet: vi.fn(() => "keys") }));
import { adminConfigured, requireAdmin, requireAdminAccess } from "./admin-auth";
beforeEach(() => {
  vi.stubEnv("NODE_ENV", "production"); vi.stubEnv("ADMIN_PASSWORD", "a-long-test-password"); vi.stubEnv("ADMIN_SESSION_SECRET", "a-test-session-secret-with-at-least-32-characters"); vi.stubEnv("ADMIN_ACCESS_TEAM_DOMAIN", "example.cloudflareaccess.com"); vi.stubEnv("ADMIN_ACCESS_AUD", "expected-audience");
  mocks.headers.clear(); mocks.headers.set("cf-connecting-ip", "192.0.2.1"); mocks.cookie = ""; mocks.limit.mockResolvedValue({ success: true }); mocks.verify.mockResolvedValue({ payload: {} });
});
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });
describe("private admin access", () => {
  it("fails closed without credentials, Access settings or a signed Access token", async () => {
    await expect(requireAdminAccess()).rejects.toThrow("NOT_FOUND");
    vi.stubEnv("ADMIN_PASSWORD", ""); expect(adminConfigured()).toBe(false);
    await expect(requireAdminAccess()).rejects.toThrow("NOT_FOUND");
    vi.stubEnv("ADMIN_PASSWORD", "a-long-test-password"); vi.stubEnv("ADMIN_ACCESS_TEAM_DOMAIN", "attacker.example");
    mocks.headers.set("cf-access-jwt-assertion", "token");
    await expect(requireAdminAccess()).rejects.toThrow("NOT_FOUND");
    expect(mocks.verify).not.toHaveBeenCalled();
  });
  it("shows local sign-in when configuration is missing, without exposing admin data", async () => {
    vi.stubEnv("NODE_ENV", "development"); vi.stubEnv("ADMIN_PASSWORD", ""); vi.stubEnv("ADMIN_SESSION_SECRET", "");
    await expect(requireAdminAccess()).resolves.toBeUndefined();
    await expect(requireAdmin()).rejects.toThrow("REDIRECT:/admin-login");
  });
  it("verifies Access signature, issuer, audience and algorithm before password sign-in", async () => {
    mocks.headers.set("cf-access-jwt-assertion", "access-token");
    await requireAdminAccess();
    expect(mocks.verify).toHaveBeenCalledWith("access-token", "keys", { issuer: "https://example.cloudflareaccess.com", audience: "expected-audience", algorithms: ["RS256"] });
    await expect(requireAdmin()).rejects.toThrow("REDIRECT:/admin-login");
    mocks.verify.mockRejectedValue(new Error("bad signature"));
    await expect(requireAdminAccess()).rejects.toThrow("NOT_FOUND");
  });
  it("rejects request bursts before Access verification", async () => {
    mocks.headers.set("cf-access-jwt-assertion", "access-token"); mocks.limit.mockResolvedValue({ success: false });
    await expect(requireAdminAccess()).rejects.toThrow("NOT_FOUND");
    expect(mocks.verify).not.toHaveBeenCalled();
  });
});
