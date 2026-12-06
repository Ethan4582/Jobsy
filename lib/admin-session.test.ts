import { afterEach, describe, expect, it, vi } from "vitest";
import { SignJWT } from "jose";
import { createAdminSession, equalPassword, validAdminSession } from "./admin-session";
const secret = "a-test-session-secret-with-at-least-32-characters";
const password = "a-long-test-password";
afterEach(() => vi.useRealTimers());
describe("admin sessions", () => {
  it("accepts a signed session but rejects tampering, other secrets and password rotation", async () => {
    const token = await createAdminSession(secret, password);
    expect(await validAdminSession(token, secret, password)).toBe(true);
    expect(await validAdminSession(`${token.slice(0, -8)}tampered`, secret, password)).toBe(false);
    expect(await validAdminSession(token, `${secret}-rotated`, password)).toBe(false);
    expect(await validAdminSession(token, secret, `${password}-rotated`)).toBe(false);
    expect(await validAdminSession(token, "", password)).toBe(false);
  });
  it("rejects expired sessions and tokens for other applications", async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date("2026-12-01T00:00:00Z"));
    const token = await createAdminSession(secret, password);
    vi.setSystemTime(new Date("2026-12-01T09:00:00Z"));
    expect(await validAdminSession(token, secret, password)).toBe(false);
    const wrongAudience = await new SignJWT({}).setProtectedHeader({ alg: "HS256" }).setSubject("admin").setIssuer("jobsy").setAudience("other").setIssuedAt().setExpirationTime("1h").sign(new TextEncoder().encode(secret));
    expect(await validAdminSession(wrongAudience, secret, password)).toBe(false);
  });
  it("compares the entire password", async () => {
    expect(await equalPassword(password, password)).toBe(true);
    expect(await equalPassword(`${password}x`, password)).toBe(false);
    expect(await equalPassword("", password)).toBe(false);
  });
});
