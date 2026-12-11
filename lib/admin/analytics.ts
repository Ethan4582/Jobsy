import type { AdminJobRow } from "@/lib/jobs/repository";
import type { CompanyRecord } from "@/lib/jobs/types";

const DAY = 24 * 60 * 60 * 1000;

export interface Bucket { key: string; label: string; start: string; added: number; closed: number }
export interface Share { label: string; value: number; share: number }
export interface Kpi { value: number; previous: number; spark: number[] }

export type TrendRange = "daily" | "weekly" | "monthly";

function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function startOfUtcDay(time: number): Date {
  const date = new Date(time);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function startOfUtcWeek(time: number): Date {
  const day = startOfUtcDay(time);
  const offset = (day.getUTCDay() + 6) % 7; // Monday-based weeks
  return new Date(day.getTime() - offset * DAY);
}

function startOfUtcMonth(time: number): Date {
  const date = new Date(time);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

function bucketStart(range: TrendRange, time: number): Date {
  return range === "daily" ? startOfUtcDay(time) : range === "weekly" ? startOfUtcWeek(time) : startOfUtcMonth(time);
}

function step(range: TrendRange, date: Date, direction: 1 | -1): Date {
  if (range === "daily") return new Date(date.getTime() + direction * DAY);
  if (range === "weekly") return new Date(date.getTime() + direction * 7 * DAY);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + direction, 1));
}

function bucketLabel(range: TrendRange, date: Date): string {
  if (range === "monthly") return date.toLocaleDateString("en", { month: "short", year: "2-digit", timeZone: "UTC" });
  return date.toLocaleDateString("en", { month: "short", day: "numeric", timeZone: "UTC" });
}

const time = (value: string) => {
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : NaN;
};

/** Roles first seen and closed per bucket, oldest → newest, ending at `now`. */
export function roleTrend(jobs: AdminJobRow[], range: TrendRange, count: number, now = Date.now()): Bucket[] {
  const buckets: Bucket[] = [];
  let cursor = bucketStart(range, now);
  for (let i = 0; i < count; i++) {
    buckets.unshift({ key: dayKey(cursor), label: bucketLabel(range, cursor), start: cursor.toISOString(), added: 0, closed: 0 });
    cursor = step(range, cursor, -1);
  }
  const index = new Map(buckets.map((bucket, position) => [bucket.key, position]));
  for (const job of jobs) {
    const seen = time(job.firstSeenAt);
    if (Number.isFinite(seen)) {
      const position = index.get(dayKey(bucketStart(range, seen)));
      if (position !== undefined) buckets[position].added += 1;
    }
    if (job.status === "closed") {
      const closed = time(job.closedAt);
      if (Number.isFinite(closed)) {
        const position = index.get(dayKey(bucketStart(range, closed)));
        if (position !== undefined) buckets[position].closed += 1;
      }
    }
  }
  return buckets;
}

export function countBetween(values: string[], from: number, to: number): number {
  return values.reduce((sum, value) => {
    const at = time(value);
    return sum + (at >= from && at < to ? 1 : 0);
  }, 0);
}

/** A KPI with a 7-day comparison window and a 12-point daily spark line. */
export function windowKpi(values: string[], now = Date.now(), days = 7): Kpi {
  const end = startOfUtcDay(now).getTime() + DAY;
  const spark: number[] = [];
  for (let i = 11; i >= 0; i--) spark.push(countBetween(values, end - (i + 1) * DAY, end - i * DAY));
  return {
    value: countBetween(values, end - days * DAY, end),
    previous: countBetween(values, end - 2 * days * DAY, end - days * DAY),
    spark,
  };
}

export function percentChange(value: number, previous: number): number | null {
  if (!previous) return value ? null : 0;
  return Math.round(((value - previous) / previous) * 100);
}

export function shares(values: string[], limit = 8, skip: string[] = ["", "Unknown", "Unspecified"]): Share[] {
  const counts = new Map<string, number>();
  let total = 0;
  for (const value of values) {
    if (skip.includes(value)) continue;
    counts.set(value, (counts.get(value) || 0) + 1);
    total += 1;
  }
  const sorted = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const top = sorted.slice(0, limit);
  const rest = sorted.slice(limit).reduce((sum, [, value]) => sum + value, 0);
  if (rest) top.push(["Other", rest]);
  return top.map(([label, value]) => ({ label, value, share: total ? value / total : 0 }));
}

export interface BoardHealth {
  open: number;
  closed: number;
  salaryDisclosed: number;
  experienceListed: number;
  remote: number;
  medianAgeDays: number | null;
}

export function boardHealth(jobs: AdminJobRow[], now = Date.now()): BoardHealth {
  const open = jobs.filter((job) => job.status === "open");
  const ages = open.map((job) => (now - time(job.firstSeenAt)) / DAY).filter(Number.isFinite).sort((a, b) => a - b);
  const share = (count: number) => (open.length ? count / open.length : 0);
  return {
    open: open.length,
    closed: jobs.length - open.length,
    salaryDisclosed: share(open.filter((job) => job.salary.trim()).length),
    experienceListed: share(open.filter((job) => job.experience.trim()).length),
    remote: share(open.filter((job) => job.locationType === "Remote").length),
    medianAgeDays: ages.length ? Math.round(ages[Math.floor(ages.length / 2)]) : null,
  };
}

export function scanHealth(companies: CompanyRecord[]) {
  const latest = companies.map((company) => company.lastScannedAt).filter(Boolean).sort().at(-1) || "";
  return {
    ok: companies.filter((company) => company.scanStatus === "ok").length,
    empty: companies.filter((company) => company.scanStatus === "empty").length,
    failed: companies.filter((company) => company.scanStatus === "failed").length,
    lastScannedAt: latest,
  };
}

export function compactNumber(value: number): string {
  return new Intl.NumberFormat("en", { notation: value >= 10000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(value);
}

/** Request time for dynamic admin pages; each server render is a single request. */
export function requestTime(): number {
  return Date.now();
}
