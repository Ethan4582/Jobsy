import { describe, expect, it } from "vitest";
import {
  classifyRole,
  extractSalary,
  isSoftwareRole,
  normalizeCountry,
  normalizeEmploymentType,
  normalizeLocationType,
  normalizeProviderJob,
  jobEnrichmentHash,
  stripHtml,
} from "@/lib/jobs/normalize";
import type { CompanySource } from "@/lib/jobs/types";

const company: CompanySource = {
  name: "Example",
  slug: "example",
  careersUrl: "https://jobs.ashbyhq.com/example",
  websiteUrl: "",
  linkedinUrl: "",
  provider: "ashby",
};

describe("job normalization", () => {
  it("keeps software-adjacent roles and rejects obvious false positives", () => {
    expect(isSoftwareRole("Staff Infrastructure Engineer")).toBe(true);
    expect(isSoftwareRole("Engineering Manager II")).toBe(true);
    expect(isSoftwareRole("Forward Deployed Engineer")).toBe(true);
    expect(isSoftwareRole("AI Safety & Responsibility Policy Manager")).toBe(false);
    expect(isSoftwareRole("Enterprise Account Executive")).toBe(false);
  });

  it("classifies the supported V1 role families", () => {
    expect(classifyRole("Senior Backend Engineer")).toBe("Backend");
    expect(classifyRole("Mobile Engineer, Android")).toBe("Mobile");
    expect(classifyRole("Site Reliability Engineer")).toBe("DevOps / SRE");
    expect(classifyRole("Director of Engineering")).toBe("Engineering Management");
  });

  it("normalizes provider-specific employment and location labels", () => {
    expect(normalizeEmploymentType("Employee")).toBe("Full-time");
    expect(normalizeEmploymentType("Permanent")).toBe("Full-time");
    expect(normalizeEmploymentType("Contractor")).toBe("Contract");
    expect(normalizeEmploymentType("", "Engineer", "This is a full-time role.")).toBe("Full-time");
    expect(normalizeLocationType("", "Remote - India")).toBe("Remote");
    expect(normalizeLocationType("Hybrid", "Bengaluru")).toBe("Hybrid");
  });

  it("extracts only explicit compensation ranges", () => {
    expect(extractSalary("The annual range is $160K - $190K USD per year.")).toBe("$160K - $190K USD per year");
    expect(extractSalary("Compensation is competitive.")).toBe("");
    expect(extractSalary("The role includes 0.5% - 1.0% equity.")).toBe("");
  });

  it("recognizes common locations without inventing a country", () => {
    expect(normalizeCountry("Bengaluru")).toBe("India");
    expect(normalizeCountry("Remote", "US")).toBe("United States");
    expect(normalizeCountry("Remote")).toBe("Unspecified");
  });

  it("turns provider HTML into a stable normalized record", () => {
    const normalized = normalizeProviderJob(
      company,
      "ashby",
      {
        externalId: "job-42",
        title: "Senior Software Engineer",
        location: "Remote - India",
        employmentType: "Employee",
        descriptionHtml: "<p>Build systems.</p><ul><li>5+ years experience</li></ul>",
        jobUrl: "https://jobs.ashbyhq.com/example/job-42",
      },
      "2026-11-30T00:00:00.000Z",
    );

    expect(normalized.id).toBe("example-job-42");
    expect(normalized.sourceKey).toBe("ashby:example:job-42");
    expect(normalized.description).toContain("Build systems.");
    expect(normalized.description).not.toContain("<p>");
    expect(normalized.country).toBe("India");
    expect(normalized.locationType).toBe("Remote");
    expect(normalized.employmentType).toBe("Full-time");
  });

  it("preserves reviewed metadata only while the source content is unchanged", () => {
    const providerJob = {
      externalId: "job-43",
      title: "Software Engineer",
      location: "New York",
      descriptionHtml: "<p>Build systems.</p>",
      jobUrl: "https://jobs.ashbyhq.com/example/job-43",
    };
    const original = normalizeProviderJob(
      company,
      "ashby",
      providerJob,
      "2026-11-30T00:00:00.000Z",
    );
    const reviewed = {
      ...original,
      employmentType: "Full-time" as const,
      roleCategory: "Backend" as const,
      enrichment: {
        version: 1 as const,
        contentHash: jobEnrichmentHash(original),
        enrichedAt: "2026-12-01T00:00:00.000Z",
        fields: ["employmentType", "roleCategory"],
      },
    };

    const unchanged = normalizeProviderJob(
        company,
        "ashby",
        providerJob,
        "2026-12-02T00:00:00.000Z",
        reviewed,
      );
    expect(unchanged.employmentType).toBe("Full-time");
    expect(unchanged.roleCategory).toBe("Backend");
    expect(
      normalizeProviderJob(
        company,
        "ashby",
        { ...providerJob, descriptionHtml: "<p>Build different systems.</p>" },
        "2026-12-02T00:00:00.000Z",
        reviewed,
      ).enrichment,
    ).toBeUndefined();
  });

  it("converts simple HTML to readable text", () => {
    expect(stripHtml("<p>Hello &amp; welcome</p><ul><li>One</li><li>Two</li></ul>"))
      .toBe("Hello & welcome\n• One\n• Two");
  });
});

it("prefers explicit provider employment/workplace data over incidental description wording", () => {
  expect(normalizeEmploymentType("FullTime", "Engineer", "Build internal tools alongside contractors and interns.")).toBe("Full-time");
  expect(normalizeEmploymentType("", "Engineer", "Maintain internal infrastructure.")).toBe("Unknown");
  expect(normalizeLocationType("Hybrid", "Remote-friendly office")).toBe("Hybrid");
});
