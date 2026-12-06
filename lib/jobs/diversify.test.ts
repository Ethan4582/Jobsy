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

  it("includes companies from earlier scan days before repeating a company", () => {
    const result = diversifyRecentJobs(
      [
        job("a", "new-a", "2026-12-01T01:00:00Z"),
        job("b", "old-b", "2026-11-30T23:00:00Z"),
        job("c", "new-c", "2026-12-01T00:30:00Z"),
      ],
      3,
      "seed",
    );

    expect(new Set(result.map(item => item.companySlug)).size).toBe(3);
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


it("paginates the full mixed order without repeats or missing records", () => {
  const jobs = Array.from({ length: 103 }, (_, index) => job(index < 55 ? "large" : `small-${index % 7}`, `job-${index}`, index < 55 ? "2026-12-06T10:00:00Z" : "2026-12-05T10:00:00Z"));
  const ordered = diversifyRecentJobs(jobs, jobs.length, "2026-12-06");
  const pages = Array.from({ length: 4 }, (_, i) => ordered.slice(i * 30, (i + 1) * 30));
  expect(new Set(pages[0].slice(0, 8).map(item => item.companySlug)).size).toBe(8);
  expect(new Set(pages.flat().map(item => item.id)).size).toBe(103);
  expect(pages.flat()).toHaveLength(103);
  expect(diversifyRecentJobs(jobs.filter(item => item.companySlug === "large"), 30, "2026-12-06").every(item => item.companySlug === "large")).toBe(true);
});
