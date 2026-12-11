import { unlink } from "node:fs/promises";
import { z } from "zod";
import { mergeSnapshot, type ScanFailure } from "@/lib/jobs/merge";
import { buildScanDelta } from "@/lib/jobs/delta";
import { scanCompany } from "@/lib/jobs/providers";
import { extractCompanyMetadata } from "@/lib/jobs/company-metadata";
import type { CompanySource, JobSnapshot, ScanResult } from "@/lib/jobs/types";
import { overrideReapplySql } from "@/lib/jobs/overrides";
import { scanRunSql, summarizeScan } from "@/lib/jobs/scan-summary";

const companySchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(1),
  careersUrl: z.url(),
  websiteUrl: z.union([z.literal(""), z.url()]),
  linkedinUrl: z.union([z.literal(""), z.url()]),
  provider: z
    .enum(["ashby", "greenhouse", "lever", "keka", "gem", "external"])
    .optional(),
  profile: z
    .object({
      tagline: z.string().optional(),
      description: z.string().optional(),
      logoUrl: z.union([z.literal(""), z.url()]).optional(),
      logoSource: z.enum(["website", "ats", "manual"]).optional(),
      logoSourceUrl: z.url().optional(),
      contacts: z
        .array(
          z.object({
            name: z.string(),
            role: z.string().optional(),
            url: z.url(),
          }),
        )
        .optional(),
    })
    .optional(),
});

function getArg(name: string): string | undefined {
  const prefix = `--${name}=`;
  return process.argv
    .find((argument) => argument.startsWith(prefix))
    ?.slice(prefix.length);
}

function emptySnapshot(): JobSnapshot {
  return { version: 1, generatedAt: "", companies: [], jobs: [] };
}

async function loadSnapshot(): Promise<JobSnapshot> {
  try {
    return (await Bun.file("data/jobs.local.json").json()) as JobSnapshot;
  } catch {
    return emptySnapshot();
  }
}

async function loadCompanies(): Promise<CompanySource[]> {
  const path = "data/companies.json";
  if (!(await Bun.file(path).exists())) {
    throw new Error(
      "Missing data/companies.json. Add your private company list before running the scanner.",
    );
  }
  return z
    .array(companySchema)
    .parse(await Bun.file(path).json()) as CompanySource[];
}

async function mapConcurrent<T, R>(
  items: T[],
  concurrency: number,
  task: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;

  async function worker(): Promise<void> {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await task(items[index]);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, () => worker()),
  );
  return results;
}

function sqlValue(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number") return String(value);
  return `'${value.replaceAll("'", "''")}'`;
}

function buildD1Sql(snapshot: JobSnapshot): string {
  const statements = ["BEGIN TRANSACTION;"];
  for (const company of snapshot.companies) {
    statements.push(`INSERT INTO companies (
      slug, name, careers_url, canonical_careers_url, website_url, linkedin_url, provider,
      scan_status, scan_message, last_scanned_at, open_role_count, profile_json
    ) VALUES (${[
      company.slug,
      company.name,
      company.careersUrl,
      company.canonicalCareersUrl,
      company.websiteUrl,
      company.linkedinUrl,
      company.provider,
      company.scanStatus,
      company.scanMessage,
      company.lastScannedAt,
      company.openRoleCount,
      JSON.stringify(company.profile || {}),
    ]
      .map(sqlValue)
      .join(", ")}) ON CONFLICT(slug) DO UPDATE SET
      name=excluded.name, careers_url=excluded.careers_url, canonical_careers_url=excluded.canonical_careers_url,
      website_url=excluded.website_url, linkedin_url=excluded.linkedin_url, provider=excluded.provider,
      scan_status=excluded.scan_status, scan_message=excluded.scan_message, last_scanned_at=excluded.last_scanned_at,
      open_role_count=excluded.open_role_count, profile_json=excluded.profile_json;`);
  }

  for (const job of snapshot.jobs) {
    const columns = [
      "id",
      "source_key",
      "external_id",
      "provider",
      "company_slug",
      "company_name",
      "title",
      "department",
      "role_category",
      "location_raw",
      "location_type",
      "country",
      "employment_type",
      "experience",
      "salary",
      "description",
      "description_snippet",
      "job_url",
      "apply_url",
      "published_at",
      "first_seen_at",
      "last_seen_at",
      "closed_at",
      "status",
      "enrichment_json",
    ];
    const values = [
      job.id,
      job.sourceKey,
      job.externalId,
      job.provider,
      job.companySlug,
      job.companyName,
      job.title,
      job.department,
      job.roleCategory,
      job.locationRaw,
      job.locationType,
      job.country,
      job.employmentType,
      job.experience,
      job.salary,
      job.description,
      job.descriptionSnippet,
      job.jobUrl,
      job.applyUrl,
      job.publishedAt,
      job.firstSeenAt,
      job.lastSeenAt,
      job.closedAt,
      job.status,
      JSON.stringify(job.enrichment || {}),
    ];
    statements.push(`INSERT INTO jobs (${columns.join(", ")}) VALUES (${values.map(sqlValue).join(", ")})
      ON CONFLICT(id) DO UPDATE SET ${columns
        .slice(1)
        .map((column) => `${column}=excluded.${column}`)
        .join(", ")};`);
  }
  // Admin edits (content_overrides) win over freshly scanned values.
  statements.push(...overrideReapplySql());
  if (snapshot.lastScan) statements.push(scanRunSql(snapshot.lastScan));
  statements.push(
    "DELETE FROM jobs WHERE status = 'closed' AND closed_at < datetime('now', '-30 days');",
  );
  statements.push("COMMIT;");
  return statements.join("\n");
}

async function syncD1(snapshot: JobSnapshot, where: "--remote" | "--local" = "--remote"): Promise<void> {
  const path = ".jobsy-sync.sql";
  await Bun.write(path, buildD1Sql(snapshot));
  try {
    const process = Bun.spawn(
      [
        "bunx",
        "wrangler",
        "d1",
        "execute",
        "jobsy-db",
        where,
        `--file=${path}`,
        "--yes",
      ],
      {
        stdout: "inherit",
        stderr: "inherit",
        env: Bun.env,
      },
    );
    const exitCode = await process.exited;
    if (exitCode !== 0)
      throw new Error(`Wrangler exited with code ${exitCode}`);
  } finally {
    await unlink(path).catch(() => undefined);
  }
}

async function main(): Promise<void> {
  const target = getArg("target") || "local";
  // Load the existing local snapshot into a D1 database without scanning,
  // e.g. `--target=d1-local --sync-only` to exercise the Worker build locally.
  if (process.argv.includes("--sync-only")) {
    if (target !== "d1" && target !== "d1-local") throw new Error("--sync-only needs --target=d1 or --target=d1-local.");
    const snapshot = await loadSnapshot();
    if (!snapshot.jobs.length) throw new Error("data/jobs.local.json is empty; run a scan first.");
    await syncD1(snapshot, target === "d1" ? "--remote" : "--local");
    console.log(`Synced ${snapshot.jobs.length} jobs and ${snapshot.companies.length} companies to ${target === "d1" ? "remote" : "local"} D1.`);
    return;
  }
  const reset = process.argv.includes("--reset");
  if (reset && target !== "local") {
    throw new Error("--reset is only available for local scans.");
  }
  const allCompanies = await loadCompanies();
  const limit = Number(getArg("limit") || allCompanies.length);
  const concurrency = Math.max(1, Number(getArg("concurrency") || 4));
  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    !Number.isInteger(concurrency) ||
    concurrency > 20
  ) {
    throw new Error(
      "Use a positive integer limit and concurrency between 1 and 20.",
    );
  }
  const selected = getArg("company");
  const candidates = (
    selected
      ? allCompanies.filter((company) => company.slug === selected)
      : allCompanies
  ).slice(0, limit);
  if (!candidates.length) throw new Error("No companies matched this scan.");
  const seen = new Set<string>();
  const companies = candidates.filter((company) => {
    const url = new URL(company.careersUrl);
    const key = `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  console.log(
    `Skipped ${candidates.length - companies.length} duplicate source URLs.`,
  );
  const previous = reset ? emptySnapshot() : await loadSnapshot();
  const failures: ScanFailure[] = [];

  console.log(
    `Scanning ${companies.length} companies with concurrency ${concurrency}…`,
  );
  const results = await mapConcurrent(
    companies,
    concurrency,
    async (company) => {
      try {
        const result = await scanCompany(company);
        const priorProfile = previous.companies.find(
          (item) => item.slug === company.slug,
        )?.profile;
        if (!priorProfile?.logoUrl || !priorProfile?.sourceDescription) {
          try {
            const url = company.websiteUrl || result.canonicalCareersUrl;
            const response = await fetch(url, {
              signal: AbortSignal.timeout(8000),
            });
            if (response.ok)
              result.company = {
                ...company,
                profile: {
                  ...extractCompanyMetadata(await response.text(), url),
                  ...result.company.profile,
                },
              };
          } catch {
            /* Optional branding must never fail a successful job scan. */
          }
        }
        console.log(
          `✓ ${company.name}: ${result.jobs.length} raw roles via ${result.provider}`,
        );
        return result;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error(`✗ ${company.name}: ${message}`);
        failures.push({ company, error: message });
        return null;
      }
    },
  );

  const now = new Date().toISOString();
  const snapshot = mergeSnapshot(
    previous,
    companies,
    results.filter((result): result is ScanResult => result !== null),
    failures,
    now,
  );
  const delta = buildScanDelta(
    previous,
    snapshot,
    new Set(companies.map((company) => company.slug)),
  );
  const priorByKey = new Map(previous.jobs.map((job) => [job.sourceKey, job]));
  const counts = { new: 0, changed: 0, unchanged: 0, reopened: 0, closed: 0 };
  for (const job of snapshot.jobs) {
    if (job.lastSeenAt !== now && job.closedAt !== now) continue;
    const old = priorByKey.get(job.sourceKey);
    if (!old) counts.new++;
    else if (job.status === "closed" && old.status === "open") counts.closed++;
    else if (job.status === "open" && old.status === "closed")
      counts.reopened++;
    else if (
      JSON.stringify({ ...old, lastSeenAt: now }) === JSON.stringify(job)
    )
      counts.unchanged++;
    else counts.changed++;
  }
  console.log(
    `Changes: ${JSON.stringify(counts)}; failed companies: ${failures.length}`,
  );
  snapshot.lastScan = summarizeScan(previous, snapshot, now, {
    closed: counts.closed,
    reopened: counts.reopened,
    scanned: companies.length,
    failed: failures.length,
  });
  await Bun.write(
    "data/jobs.local.json.tmp",
    `${JSON.stringify(snapshot, null, 2)}\n`,
  );
  await Bun.write("data/jobs.local.json", Bun.file("data/jobs.local.json.tmp"));
  await unlink("data/jobs.local.json.tmp").catch(() => undefined);
  await Bun.write(
    "data/scan-delta.json",
    `${JSON.stringify(delta, null, 2)}\n`,
  );

  const openJobs = snapshot.jobs.filter((job) => job.status === "open").length;
  console.log(
    `Saved ${openJobs} open software roles from ${snapshot.companies.length} companies.`,
  );
  console.log(
    `Delta: ${delta.companies.length} companies and ${delta.jobs.length} changed jobs saved to data/scan-delta.json.`,
  );

  if (target === "d1" || target === "d1-local") {
    await syncD1(snapshot, target === "d1" ? "--remote" : "--local");
    console.log("Synced the snapshot to Cloudflare D1.");
  }
}

await main();
