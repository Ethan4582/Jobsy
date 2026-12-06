import { expect, it } from "vitest";
import { buildScanDelta } from "@/lib/jobs/delta";
import type {
  CompanyRecord,
  JobSnapshot,
  NormalizedJob,
} from "@/lib/jobs/types";

const company: CompanyRecord = {
  name: "Example",
  slug: "example",
  careersUrl: "https://example.com/jobs",
  websiteUrl: "https://example.com",
  linkedinUrl: "",
  provider: "lever",
  canonicalCareersUrl: "https://example.com/jobs",
  scanStatus: "ok",
  scanMessage: "",
  lastScannedAt: "2026-01-01T00:00:00.000Z",
  openRoleCount: 1,
};

const job: NormalizedJob = {
  id: "example-1",
  sourceKey: "lever:example:1",
  externalId: "1",
  provider: "lever",
  companySlug: "example",
  companyName: "Example",
  title: "Software Engineer",
  department: "Engineering",
  roleCategory: "Software Engineering",
  locationRaw: "Remote",
  locationType: "Remote",
  country: "Unspecified",
  employmentType: "Full-time",
  experience: "",
  salary: "",
  description: "Build the product.",
  descriptionSnippet: "Build the product.",
  jobUrl: "https://example.com/jobs/1",
  applyUrl: "https://example.com/jobs/1",
  publishedAt: "",
  firstSeenAt: "2026-01-01T00:00:00.000Z",
  lastSeenAt: "2026-01-01T00:00:00.000Z",
  closedAt: "",
  status: "open",
};

function snapshot(
  companies: CompanyRecord[],
  jobs: NormalizedJob[],
): JobSnapshot {
  return { version: 1, generatedAt: "", companies, jobs };
}

it("omits records whose only change is the scan timestamp", () => {
  const nextCompany = {
    ...company,
    lastScannedAt: "2026-01-02T00:00:00.000Z",
  };
  const nextJob = { ...job, lastSeenAt: "2026-01-02T00:00:00.000Z" };
  const delta = buildScanDelta(
    snapshot([company], [job]),
    snapshot([nextCompany], [nextJob]),
    new Set(["example"]),
  );
  expect(delta.companies).toEqual([]);
  expect(delta.jobs).toEqual([]);
});

it("includes new companies and jobs in an initial scan", () => {
  const delta = buildScanDelta(
    snapshot([], []),
    snapshot([company], [job]),
    new Set(["example"]),
  );
  expect(delta.companies[0]).toMatchObject({
    change: "new",
    record: { slug: "example" },
  });
  expect(delta.jobs[0]).toMatchObject({
    change: "new",
    record: { sourceKey: job.sourceKey },
  });
  expect(delta.summary.jobs.new).toBe(1);
});

it("classifies a missing open role as closed", () => {
  const closed = {
    ...job,
    status: "closed" as const,
    closedAt: "2026-01-02T00:00:00.000Z",
  };
  const delta = buildScanDelta(
    snapshot([company], [job]),
    snapshot([company], [closed]),
    new Set(["example"]),
  );
  expect(delta.jobs[0]?.change).toBe("closed");
});
