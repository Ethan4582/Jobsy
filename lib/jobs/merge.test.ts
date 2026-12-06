import { describe, expect, it } from "vitest";
import { mergeSnapshot } from "@/lib/jobs/merge";
import { normalizeProviderJob } from "@/lib/jobs/normalize";
import type { CompanyRecord, CompanySource, JobSnapshot, ProviderJob, ScanResult } from "@/lib/jobs/types";

const company: CompanySource = {
  name: "Example",
  slug: "example",
  careersUrl: "https://jobs.ashbyhq.com/example",
  websiteUrl: "",
  linkedinUrl: "",
  provider: "ashby",
};

const companyRecord: CompanyRecord = {
  ...company,
  provider: "ashby",
  canonicalCareersUrl: company.careersUrl,
  scanStatus: "ok",
  scanMessage: "",
  lastScannedAt: "2026-11-28T00:00:00.000Z",
  openRoleCount: 1,
};

function providerJob(externalId = "1"): ProviderJob {
  return {
    externalId,
    title: "Software Engineer",
    location: "Remote",
    employmentType: "Full-time",
    jobUrl: `https://jobs.ashbyhq.com/example/${externalId}`,
  };
}

function success(jobs: ProviderJob[]): ScanResult {
  return {
    company,
    provider: "ashby",
    canonicalCareersUrl: company.careersUrl,
    jobs,
  };
}

function snapshot(jobs = [normalizeProviderJob(company, "ashby", providerJob(), "2026-11-28T00:00:00.000Z")]): JobSnapshot {
  return { version: 1, generatedAt: "2026-11-28T00:00:00.000Z", companies: [companyRecord], jobs };
}

describe("snapshot merge", () => {
  it("keeps one record when a closed role reopens or the source repeats an ID", () => {
    const closed = { ...snapshot().jobs[0], status: "closed" as const, closedAt: "2026-11-29T00:00:00.000Z" };
    const merged = mergeSnapshot(snapshot([closed]), [company], [success([providerJob(), providerJob()])], [], "2026-11-30T00:00:00.000Z");
    expect(merged.jobs).toHaveLength(1);
    expect(merged.jobs[0]).toMatchObject({ status: "open", closedAt: "", firstSeenAt: closed.firstSeenAt });
    const again = mergeSnapshot(merged, [company], [success([providerJob()])], [], "2026-12-01T00:00:00.000Z");
    expect(again.jobs).toHaveLength(1);
    expect(again.jobs[0].firstSeenAt).toBe(closed.firstSeenAt);
  });
  it("preserves first-seen time when an open role is seen again", () => {
    const merged = mergeSnapshot(snapshot(), [company], [success([providerJob()])], [], "2026-11-30T00:00:00.000Z");

    expect(merged.jobs).toHaveLength(1);
    expect(merged.jobs[0].firstSeenAt).toBe("2026-11-28T00:00:00.000Z");
    expect(merged.jobs[0].lastSeenAt).toBe("2026-11-30T00:00:00.000Z");
    expect(merged.jobs[0].status).toBe("open");
  });

  it("marks a missing role closed after a successful company scan", () => {
    const merged = mergeSnapshot(snapshot(), [company], [success([])], [], "2026-11-30T00:00:00.000Z");

    expect(merged.jobs[0]).toMatchObject({
      status: "closed",
      closedAt: "2026-11-30T00:00:00.000Z",
    });
    expect(merged.companies[0].openRoleCount).toBe(0);
  });

  it("retains recently closed roles across later scans", () => {
    const closed = {
      ...snapshot().jobs[0],
      status: "closed" as const,
      closedAt: "2026-11-29T00:00:00.000Z",
    };
    const merged = mergeSnapshot(snapshot([closed]), [company], [success([])], [], "2026-11-30T00:00:00.000Z");

    expect(merged.jobs).toContainEqual(closed);
  });

  it("removes closed roles after the 30-day safety window", () => {
    const closed = {
      ...snapshot().jobs[0],
      status: "closed" as const,
      closedAt: "2026-10-01T00:00:00.000Z",
    };
    const merged = mergeSnapshot(snapshot([closed]), [company], [success([])], [], "2026-11-30T00:00:00.000Z");

    expect(merged.jobs).toHaveLength(0);
  });

  it("does not close old jobs when a provider scan fails", () => {
    const merged = mergeSnapshot(
      snapshot(),
      [company],
      [],
      [{ company, error: "Provider timed out" }],
      "2026-11-30T00:00:00.000Z",
    );

    expect(merged.jobs[0].status).toBe("open");
    expect(merged.companies[0]).toMatchObject({
      scanStatus: "failed",
      scanMessage: "Provider timed out",
      openRoleCount: 1,
    });
  });

  it("stores only roles that match the V1 software scope", () => {
    const merged = mergeSnapshot(
      snapshot([]),
      [company],
      [success([providerJob("engineering"), { ...providerJob("sales"), title: "Account Executive" }])],
      [],
      "2026-11-30T00:00:00.000Z",
    );

    expect(merged.jobs.map((job) => job.externalId)).toEqual(["engineering"]);
  });
});
