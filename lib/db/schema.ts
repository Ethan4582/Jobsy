/**
 * Drizzle schema for Jobsy's Cloudflare D1 database. It mirrors the result of
 * applying every file in `migrations/` in order; `lib/db/schema.test.ts` fails
 * if the two ever drift. To change the database, edit this file and run
 * `bun run db:generate`, which writes the next numbered migration.
 *
 * Not modelled here (kept in migrations/0001_initial.sql): the `jobs_fts`
 * full-text table and the triggers that keep it in sync with `jobs`.
 */
import { sql } from "drizzle-orm";
import { check, index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const companies = sqliteTable("companies", {
  slug: text("slug").primaryKey(),
  name: text("name").notNull(),
  careersUrl: text("careers_url").notNull(),
  canonicalCareersUrl: text("canonical_careers_url").notNull(),
  websiteUrl: text("website_url").notNull().default(""),
  linkedinUrl: text("linkedin_url").notNull().default(""),
  provider: text("provider").notNull(),
  scanStatus: text("scan_status").notNull().default("empty"),
  scanMessage: text("scan_message").notNull().default(""),
  lastScannedAt: text("last_scanned_at").notNull().default(""),
  openRoleCount: integer("open_role_count").notNull().default(0),
  profileJson: text("profile_json").notNull().default("{}"),
}, (table) => [
  index("idx_companies_last_scanned").on(table.lastScannedAt),
]);

export const jobs = sqliteTable("jobs", {
  id: text("id").primaryKey(),
  sourceKey: text("source_key").notNull().unique(),
  externalId: text("external_id").notNull(),
  provider: text("provider").notNull(),
  companySlug: text("company_slug").notNull().references(() => companies.slug, { onDelete: "cascade" }),
  companyName: text("company_name").notNull(),
  title: text("title").notNull(),
  department: text("department").notNull().default(""),
  roleCategory: text("role_category").notNull(),
  locationRaw: text("location_raw").notNull().default(""),
  locationType: text("location_type").notNull().default("Unknown"),
  country: text("country").notNull().default("Unspecified"),
  employmentType: text("employment_type").notNull().default("Unknown"),
  experience: text("experience").notNull().default(""),
  salary: text("salary").notNull().default(""),
  description: text("description").notNull().default(""),
  descriptionSnippet: text("description_snippet").notNull().default(""),
  jobUrl: text("job_url").notNull(),
  applyUrl: text("apply_url").notNull(),
  publishedAt: text("published_at").notNull().default(""),
  firstSeenAt: text("first_seen_at").notNull(),
  lastSeenAt: text("last_seen_at").notNull(),
  closedAt: text("closed_at").notNull().default(""),
  status: text("status").notNull().default("open"),
  enrichmentJson: text("enrichment_json").notNull().default("{}"),
  family: text("family").notNull().default(""),
  specialization: text("specialization").notNull().default(""),
}, (table) => [
  index("idx_jobs_feed").on(table.status, sql`${table.firstSeenAt} desc`),
  index("idx_jobs_company").on(table.companySlug, table.status, sql`${table.firstSeenAt} desc`),
  index("idx_jobs_category").on(table.roleCategory, table.status, sql`${table.firstSeenAt} desc`),
  index("idx_jobs_location").on(table.country, table.locationType, table.status, sql`${table.firstSeenAt} desc`),
  index("idx_jobs_employment").on(table.employmentType, table.status, sql`${table.firstSeenAt} desc`),
  index("idx_jobs_published").on(sql`${table.publishedAt} desc`),
  index("idx_jobs_company_external").on(table.companySlug, table.externalId),
  index("idx_jobs_family").on(table.family, table.status, sql`${table.firstSeenAt} desc`),
]);

export const contentOverrides = sqliteTable("content_overrides", {
  recordType: text("record_type").notNull(),
  recordId: text("record_id").notNull(),
  field: text("field").notNull(),
  value: text("value").notNull(),
  updatedAt: text("updated_at").notNull(),
}, (table) => [
  primaryKey({ columns: [table.recordType, table.recordId, table.field] }),
  check("content_overrides_record_type", sql`${table.recordType} IN ('job', 'company')`),
  index("content_overrides_updated").on(sql`${table.updatedAt} desc`),
]);

export const applyClicks = sqliteTable("apply_clicks", {
  jobId: text("job_id").primaryKey().references(() => jobs.id, { onDelete: "cascade" }),
  totalClicks: integer("total_clicks").notNull().default(0),
  uniqueClicks: integer("unique_clicks").notNull().default(0),
  lastClickedAt: text("last_clicked_at").notNull().default(""),
});

export const submissions = sqliteTable("submissions", {
  id: text("id").primaryKey(),
  careersUrl: text("careers_url").notNull(),
  companyName: text("company_name").notNull(),
  websiteOrLinkedinUrl: text("website_or_linkedin_url").notNull().default(""),
  context: text("context").notNull().default(""),
  submittedAt: text("submitted_at").notNull(),
  status: text("status").notNull().default("pending"),
  reporterHash: text("reporter_hash").notNull().default(""),
  updatedAt: text("updated_at").notNull().default(""),
}, (table) => [
  index("submissions_submitted").on(sql`${table.submittedAt} desc`),
  index("submissions_reporter").on(table.reporterHash, table.submittedAt),
]);

export const reports = sqliteTable("reports", {
  id: text("id").primaryKey(),
  jobId: text("job_id").notNull().references(() => jobs.id, { onDelete: "cascade" }),
  companySlug: text("company_slug").notNull(),
  kind: text("kind").notNull(),
  reportedAt: text("reported_at").notNull(),
  reporterHash: text("reporter_hash").notNull().default(""),
}, (table) => [
  check("reports_kind", sql`${table.kind} IN ('expired', 'broken_url')`),
  index("idx_reports_company").on(table.companySlug),
]);

export const issues = sqliteTable("issues", {
  id: text("id").primaryKey(),
  companySlug: text("company_slug").notNull().default(""),
  companyName: text("company_name").notNull().default(""),
  jobId: text("job_id").notNull().default(""),
  jobTitle: text("job_title").notNull().default(""),
  reasonsJson: text("reasons_json").notNull(),
  description: text("description").notNull().default(""),
  createdAt: text("created_at").notNull(),
  reporterHash: text("reporter_hash").notNull(),
  status: text("status").notNull().default("open"),
  resolvedAt: text("resolved_at").notNull().default(""),
  adminNote: text("admin_note").notNull().default(""),
  jobUrl: text("job_url").notNull().default(""),
  pageUrl: text("page_url").notNull().default(""),
}, (table) => [
  index("issues_created_at").on(sql`${table.createdAt} desc`),
  index("issues_reporter_created").on(table.reporterHash, table.createdAt),
  index("issues_status_created").on(table.status, sql`${table.createdAt} desc`),
  index("issues_job").on(table.jobId),
]);

export const adminLoginLimits = sqliteTable("admin_login_limits", {
  key: text("key").primaryKey(),
  attempts: integer("attempts").notNull().default(0),
  expiresAt: integer("expires_at").notNull(),
});

export const featureRequests = sqliteTable("feature_requests", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  createdAt: text("created_at").notNull(),
  reporterHash: text("reporter_hash").notNull(),
  status: text("status").notNull().default("new"),
  updatedAt: text("updated_at").notNull().default(""),
}, (table) => [
  index("feature_requests_created").on(sql`${table.createdAt} desc`),
  index("feature_requests_reporter").on(table.reporterHash, table.createdAt),
]);

export const scanRuns = sqliteTable("scan_runs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  finishedAt: text("finished_at").notNull(),
  newJobs: integer("new_jobs").notNull().default(0),
  newCompanies: integer("new_companies").notNull().default(0),
  closedJobs: integer("closed_jobs").notNull().default(0),
  reopenedJobs: integer("reopened_jobs").notNull().default(0),
  companiesScanned: integer("companies_scanned").notNull().default(0),
  failedCompanies: integer("failed_companies").notNull().default(0),
});
