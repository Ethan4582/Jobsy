import { expect, it, vi } from "vitest";
vi.mock("next/headers", () => ({ headers: vi.fn() }));
import { resolveSiteOrigin } from "./site-origin";
it("uses configured production origins and discovers deployed hosts without a localhost fallback", () => {
  expect(resolveSiteOrigin("https://jobs.example.com/", "localhost:3000")).toBe("https://jobs.example.com");
  expect(resolveSiteOrigin(undefined, "jobsy.example.com")).toBe("https://jobsy.example.com");
  expect(resolveSiteOrigin("", "localhost:3000")).toBe("http://localhost:3000");
  expect(() => resolveSiteOrigin(undefined, "evil.example/path")).toThrow();
  expect(() => resolveSiteOrigin("javascript:alert(1)", "example.com")).toThrow();
});
