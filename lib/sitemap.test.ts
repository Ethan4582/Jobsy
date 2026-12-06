import { expect, it } from "vitest";
import { escapeXml, snapshotSitemap } from "./sitemap";
import type { JobSnapshot } from "./jobs/types";
it("includes canonical public jobs, company profiles and company jobs, excluding closed/private routes", () => {
  const snapshot = { companies: [{ slug: "example", openRoleCount: 1, lastScannedAt: "2026-12-06" }, { slug: "empty", openRoleCount: 0 }], jobs: [{ companySlug: "example", externalId: "ABC/1", status: "open", lastSeenAt: "2026-12-06" }, { companySlug: "example", externalId: "closed", status: "closed" }] } as JobSnapshot;
  const paths = snapshotSitemap(snapshot).map(row => row.path);
  expect(paths).toContain("/jobs/example/ABC%2F1");
  expect(paths).toContain("/jobs/example");
  expect(paths).toContain("/companies/example/jobs");
  expect(paths).toContain("/terms-of-service");
  expect(paths.some(path => /closed|empty|admin|issue/.test(path))).toBe(false);
  expect(new Set(paths).size).toBe(paths.length);
});
it("escapes sitemap URLs safely", () => expect(escapeXml('https://example.com?a=1&b="2"')).toBe("https://example.com?a=1&amp;b=&quot;2&quot;"));
