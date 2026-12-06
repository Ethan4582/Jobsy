import { describe, expect, it } from "vitest";
import { getAdminIssues } from "./admin-issues";
import type { CompanyRecord } from "./types";

function company(overrides: Partial<CompanyRecord> = {}): CompanyRecord {
  return {
    name: "Example",
    slug: "example",
    careersUrl: "https://jobs.example.com",
    canonicalCareersUrl: "https://jobs.example.com",
    websiteUrl: "https://example.com",
    linkedinUrl: "https://linkedin.com/company/example",
    provider: "ashby",
    scanStatus: "ok",
    scanMessage: "",
    lastScannedAt: "2026-12-01T00:00:00.000Z",
    openRoleCount: 1,
    profile: {
      logoUrl: "https://example.com/logo.webp",
      tagline: "A useful company",
      description: "A reviewed description.",
      sourceDescription: "Original company copy.",
    },
    ...overrides,
  };
}

describe("getAdminIssues", () => {
  it("returns no issues for a complete company", () => {
    expect(getAdminIssues([company()])).toEqual([]);
  });

  it("creates actionable issues from missing and failed scan data", () => {
    const issues = getAdminIssues([
      company({
        profile: {},
        scanStatus: "failed",
        scanMessage: "Provider timed out",
        linkedinUrl: "",
      }),
    ]);

    expect(issues.map((issue) => issue.category)).toEqual([
      "logo",
      "content",
      "content",
      "scan",
      "links",
    ]);
    expect(issues.find((issue) => issue.category === "scan")).toMatchObject({
      detail: "Provider timed out",
      severity: "error",
    });
  });
});
