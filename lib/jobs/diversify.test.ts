import { describe, expect, it } from "vitest";
import { diversifyRecentJobs } from "./diversify";
import type { NormalizedJob } from "./types";

function job(companySlug: string, id: string, firstSeenAt: string): NormalizedJob {
  return {
    id,
    sourceKey: id,
    externalId: id,
    provider: "ashby",
    companySlug,
    companyName: companySlug,
    title: id,
    department: "Engineering",
    roleCategory: "Software Engineering",
    locationRaw: "Remote",
    locationType: "Remote",
    country: "",
    employmentType: "Full-time",
    experience: "",
    salary: "",
    description: "",
    descriptionSnippet: "",
    jobUrl: "https://example.com/job",
    applyUrl: "https://example.com/job",
    publishedAt: "",
    firstSeenAt,
    lastSeenAt: firstSeenAt,
    closedAt: "",
    status: "open",
  };
}

describe("diversifyRecentJobs", () => {
  it("shows different companies before repeating one from the same day", () => {
    const jobs = [
      job("a", "a-1", "2026-12-01T10:00:00Z"),
      job("a", "a-2", "2026-12-01T09:00:00Z"),
      job("a", "a-3", "2026-12-01T08:00:00Z"),
      job("b", "b-1", "2026-12-01T07:00:00Z"),
      job("c", "c-1", "2026-12-01T06:00:00Z"),
    ];

    const result = diversifyRecentJobs(jobs, 5, "2026-12-01");
    expect(new Set(result.slice(0, 3).map((item) => item.companySlug)).size).toBe(3);
    expect(result).toHaveLength(5);
  });

  it("never places an older day above a newer day", () => {
    const result = diversifyRecentJobs(
      [
        job("a", "new-a", "2026-12-01T01:00:00Z"),
        job("b", "old-b", "2026-11-30T23:00:00Z"),
        job("c", "new-c", "2026-12-01T00:30:00Z"),
      ],
      3,
      "seed",
    );

    expect(result.slice(0, 2).map((item) => item.id).sort()).toEqual(["new-a", "new-c"]);
    expect(result.at(-1)?.id).toBe("old-b");
  });

  it("is stable for the same seed", () => {
    const jobs = [
      job("a", "a", "2026-12-01T00:00:00Z"),
      job("b", "b", "2026-12-01T00:00:00Z"),
      job("c", "c", "2026-12-01T00:00:00Z"),
    ];
    expect(diversifyRecentJobs(jobs, 3, "daily")).toEqual(
      diversifyRecentJobs(jobs, 3, "daily"),
    );
  });
});
