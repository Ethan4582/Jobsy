import { describe, expect, it } from "vitest";
import { boardHealth, percentChange, roleTrend, shares, windowKpi } from "./analytics";
import type { AdminJobRow } from "@/lib/jobs/repository";

const now = Date.parse("2026-12-10T12:00:00Z");
const row = (firstSeenAt: string, extra: Partial<AdminJobRow> = {}) => ({ id: firstSeenAt, firstSeenAt, status: "open", closedAt: "", salary: "", experience: "", locationType: "Remote", ...extra }) as AdminJobRow;

describe("admin analytics", () => {
  it("buckets added and closed roles by day", () => {
    const buckets = roleTrend([row("2026-12-10T01:00:00Z"), row("2026-12-09T01:00:00Z", { status: "closed", closedAt: "2026-12-10T05:00:00Z" })], "daily", 3, now);
    expect(buckets.map((bucket) => [bucket.key, bucket.added, bucket.closed])).toEqual([
      ["2026-12-08", 0, 0], ["2026-12-09", 1, 0], ["2026-12-10", 1, 1],
    ]);
  });

  it("compares this week with the previous week", () => {
    const kpi = windowKpi(["2026-12-09T00:00:00Z", "2026-12-10T00:00:00Z", "2026-12-01T00:00:00Z"], now);
    expect(kpi).toMatchObject({ value: 2, previous: 1 });
    expect(kpi.spark).toHaveLength(12);
    expect(percentChange(2, 1)).toBe(100);
    expect(percentChange(3, 0)).toBeNull();
  });

  it("folds the tail into Other and skips unknown values", () => {
    expect(shares(["A", "A", "B", "C", "Unknown"], 1)).toEqual([
      { label: "A", value: 2, share: 0.5 }, { label: "Other", value: 2, share: 0.5 },
    ]);
  });

  it("measures listing completeness across open roles", () => {
    const health = boardHealth([row("2026-12-09T12:00:00Z", { salary: "$100K" }), row("2026-12-07T12:00:00Z", { locationType: "On-site" }), row("2026-12-01T00:00:00Z", { status: "closed" })], now);
    expect(health).toMatchObject({ open: 2, closed: 1, salaryDisclosed: 0.5, remote: 0.5, medianAgeDays: 3 });
  });
});
