import type { CompanyRecord, ContentOverride, JobSnapshot, NormalizedJob } from "@/lib/jobs/types";

/**
 * Admin edits are stored as field-level overrides (`content_overrides`).
 * They win over scraped values: the local snapshot applies them on read, and
 * the D1 sync re-applies them after every scan.
 */
export type FieldKind = "text" | "url" | "textarea" | "select" | "date";

export interface OverrideField {
  key: string;
  column: string;
  label: string;
  kind: FieldKind;
  options?: readonly string[];
  maxLength: number;
}

export const roleCategories = [
  "Software Engineering", "Backend", "Frontend", "Full stack", "Mobile", "AI / ML", "Data",
  "Platform / Infra", "DevOps / SRE", "QA / SDET", "Security", "Engineering Management", "Solutions",
] as const;
export const roleFamilies = [
  "", "Engineering", "Data", "Design", "Product", "Sales", "Marketing", "Operations", "Finance", "HR / Recruiting", "Support", "Other",
] as const;
export const locationTypes = ["Remote", "Hybrid", "On-site", "Unknown"] as const;
export const employmentTypes = ["Full-time", "Part-time", "Contract", "Internship", "Unknown"] as const;
export const jobStatuses = ["open", "closed"] as const;

export const jobFields: readonly OverrideField[] = [
  { key: "title", column: "title", label: "Title", kind: "text", maxLength: 200 },
  { key: "status", column: "status", label: "Status", kind: "select", options: jobStatuses, maxLength: 10 },
  { key: "roleCategory", column: "role_category", label: "Role category", kind: "select", options: roleCategories, maxLength: 60 },
  { key: "family", column: "family", label: "Role family", kind: "select", options: roleFamilies, maxLength: 60 },
  { key: "specialization", column: "specialization", label: "Specialization", kind: "text", maxLength: 80 },
  { key: "department", column: "department", label: "Department", kind: "text", maxLength: 120 },
  { key: "employmentType", column: "employment_type", label: "Employment type", kind: "select", options: employmentTypes, maxLength: 20 },
  { key: "locationType", column: "location_type", label: "Workplace", kind: "select", options: locationTypes, maxLength: 20 },
  { key: "locationRaw", column: "location_raw", label: "Location", kind: "text", maxLength: 300 },
  { key: "country", column: "country", label: "Country", kind: "text", maxLength: 80 },
  { key: "experience", column: "experience", label: "Experience", kind: "text", maxLength: 80 },
  { key: "salary", column: "salary", label: "Salary", kind: "text", maxLength: 160 },
  { key: "applyUrl", column: "apply_url", label: "Apply URL", kind: "url", maxLength: 2000 },
  { key: "jobUrl", column: "job_url", label: "Listing URL", kind: "url", maxLength: 2000 },
  { key: "publishedAt", column: "published_at", label: "Posted date", kind: "date", maxLength: 40 },
  { key: "description", column: "description", label: "Description (Markdown)", kind: "textarea", maxLength: 60000 },
];

export const companyFields: readonly OverrideField[] = [
  { key: "name", column: "name", label: "Company name", kind: "text", maxLength: 120 },
  { key: "profile.tagline", column: "$.tagline", label: "Tagline", kind: "text", maxLength: 200 },
  { key: "profile.description", column: "$.description", label: "About", kind: "textarea", maxLength: 6000 },
  { key: "websiteUrl", column: "website_url", label: "Website", kind: "url", maxLength: 500 },
  { key: "linkedinUrl", column: "linkedin_url", label: "LinkedIn", kind: "url", maxLength: 500 },
  { key: "canonicalCareersUrl", column: "canonical_careers_url", label: "Career portal", kind: "url", maxLength: 500 },
  { key: "profile.logoUrl", column: "$.logoUrl", label: "Logo URL", kind: "url", maxLength: 2000 },
  { key: "profile.contacts", column: "$.contacts", label: "Contacts", kind: "textarea", maxLength: 8000 },
];

/** Internal overrides written alongside a status or description change. */
const derivedJobFields = [
  { key: "closedAt", column: "closed_at" },
  { key: "descriptionSnippet", column: "description_snippet" },
] as const;

export function fieldFor(recordType: ContentOverride["recordType"], key: string): OverrideField | undefined {
  return (recordType === "job" ? jobFields : companyFields).find((field) => field.key === key);
}

export function jobFieldValue(job: NormalizedJob, key: string): string {
  const value = (job as unknown as Record<string, unknown>)[key];
  return typeof value === "string" ? value : "";
}

export function companyFieldValue(company: CompanyRecord, key: string): string {
  if (!key.startsWith("profile.")) {
    const value = (company as unknown as Record<string, unknown>)[key];
    return typeof value === "string" ? value : "";
  }
  const name = key.slice("profile.".length);
  const value = (company.profile as Record<string, unknown> | undefined)?.[name];
  if (name === "contacts") return Array.isArray(value) && value.length ? JSON.stringify(value, null, 2) : "";
  return typeof value === "string" ? value : "";
}

export type ContactEntry = { name: string; role?: string; url: string };

/** Contacts are edited as JSON; anything malformed is dropped rather than published. */
export function parseContacts(value: string): ContactEntry[] {
  if (!value.trim()) return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((entry) => {
      if (!entry || typeof entry !== "object") return [];
      const { name, role, url } = entry as Record<string, unknown>;
      if (typeof name !== "string" || typeof url !== "string" || !/^https:\/\//.test(url)) return [];
      return [{ name: name.slice(0, 120), url: url.slice(0, 500), ...(typeof role === "string" && role ? { role: role.slice(0, 120) } : {}) }];
    });
  } catch {
    return [];
  }
}

export function descriptionSnippet(markdown: string): string {
  return markdown.replace(/[#*_`>\[\]()!-]/g, " ").replace(/\s+/g, " ").trim().slice(0, 280);
}

/** Applies overrides to a snapshot without mutating it, then recounts open roles. */
export function applyOverrides(snapshot: JobSnapshot, overrides: ContentOverride[]): JobSnapshot {
  if (!overrides.length) return snapshot;
  const byRecord = new Map<string, ContentOverride[]>();
  for (const override of overrides) {
    const key = `${override.recordType}:${override.recordId}`;
    byRecord.set(key, [...(byRecord.get(key) || []), override]);
  }

  const companies = snapshot.companies.map((company) => {
    const rows = byRecord.get(`company:${company.slug}`);
    if (!rows) return company;
    const next: CompanyRecord = { ...company, profile: { ...company.profile } };
    for (const row of rows) {
      if (row.field.startsWith("profile.")) {
        const name = row.field.slice("profile.".length);
        if (name === "contacts") next.profile!.contacts = parseContacts(row.value);
        else if (name === "tagline" || name === "description" || name === "logoUrl") {
          next.profile![name] = row.value;
          if (name === "logoUrl") next.profile!.logoSource = "manual";
        }
      } else if (row.field === "name" || row.field === "websiteUrl" || row.field === "linkedinUrl" || row.field === "canonicalCareersUrl") {
        next[row.field] = row.value;
      }
    }
    return next;
  });
  const companyNames = new Map(companies.map((company) => [company.slug, company.name]));

  const jobs = snapshot.jobs.map((job) => {
    const rows = byRecord.get(`job:${job.id}`);
    const renamed = companyNames.get(job.companySlug);
    if (!rows && (!renamed || renamed === job.companyName)) return job;
    const next = { ...job, companyName: renamed || job.companyName } as NormalizedJob & Record<string, unknown>;
    for (const row of rows || []) {
      if (fieldFor("job", row.field) || derivedJobFields.some((field) => field.key === row.field)) next[row.field] = row.value;
    }
    if (rows?.some((row) => row.field === "status")) {
      if (next.status === "open") next.closedAt = "";
      else if (!next.closedAt) next.closedAt = rows.find((row) => row.field === "status")!.updatedAt;
    }
    return next as NormalizedJob;
  });

  const openCounts = new Map<string, number>();
  for (const job of jobs) if (job.status === "open") openCounts.set(job.companySlug, (openCounts.get(job.companySlug) || 0) + 1);
  return {
    ...snapshot,
    companies: companies.map((company) => ({ ...company, openRoleCount: openCounts.get(company.slug) || 0 })),
    jobs,
  };
}

/**
 * Overrides to write for one save: only fields whose submitted value differs
 * from the current record. A status change also pins `closedAt`.
 */
export function diffOverrides(
  recordType: ContentOverride["recordType"],
  recordId: string,
  current: Record<string, string>,
  submitted: Record<string, string>,
  now: string,
): ContentOverride[] {
  const fields = recordType === "job" ? jobFields : companyFields;
  const changes: ContentOverride[] = [];
  for (const field of fields) {
    if (!(field.key in submitted)) continue;
    const value = submitted[field.key].slice(0, field.maxLength);
    if (value === (current[field.key] || "")) continue;
    changes.push({ recordType, recordId, field: field.key, value, updatedAt: now });
  }
  const status = changes.find((change) => change.field === "status");
  if (status) changes.push({ recordType, recordId, field: "closedAt", value: status.value === "closed" ? now : "", updatedAt: now });
  const description = changes.find((change) => change.field === "description");
  if (description) changes.push({ recordType, recordId, field: "descriptionSnippet", value: descriptionSnippet(description.value), updatedAt: now });
  return changes;
}

function sqlString(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}

function overrideValue(recordType: string, idColumn: string, field: string): string {
  return `(SELECT value FROM content_overrides WHERE record_type = ${sqlString(recordType)} AND record_id = ${idColumn} AND field = ${sqlString(field)})`;
}

function hasOverride(recordType: string, field: string): string {
  return `(SELECT record_id FROM content_overrides WHERE record_type = ${sqlString(recordType)} AND field = ${sqlString(field)})`;
}

/**
 * SQL that re-applies every stored override to D1 rows. The scan sync runs it
 * after upserting fresh data so admin edits survive re-scans.
 */
export function overrideReapplySql(): string[] {
  const statements: string[] = [];
  for (const field of [...jobFields, ...derivedJobFields]) {
    statements.push(`UPDATE jobs SET ${field.column} = ${overrideValue("job", "jobs.id", field.key)} WHERE id IN ${hasOverride("job", field.key)};`);
  }
  for (const field of companyFields) {
    if (field.column.startsWith("$.")) {
      const jsonValue = field.key === "profile.contacts"
        ? `json(COALESCE(NULLIF(${overrideValue("company", "companies.slug", field.key)}, ''), '[]'))`
        : overrideValue("company", "companies.slug", field.key);
      statements.push(`UPDATE companies SET profile_json = json_set(COALESCE(NULLIF(profile_json, ''), '{}'), '${field.column}', ${jsonValue}) WHERE slug IN ${hasOverride("company", field.key)};`);
    } else {
      statements.push(`UPDATE companies SET ${field.column} = ${overrideValue("company", "companies.slug", field.key)} WHERE slug IN ${hasOverride("company", field.key)};`);
    }
  }
  statements.push(`UPDATE jobs SET company_name = (SELECT name FROM companies WHERE companies.slug = jobs.company_slug) WHERE company_slug IN ${hasOverride("company", "name")};`);
  statements.push("UPDATE companies SET open_role_count = (SELECT COUNT(*) FROM jobs WHERE jobs.company_slug = companies.slug AND jobs.status = 'open');");
  return statements;
}
