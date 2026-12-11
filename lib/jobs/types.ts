export type Provider =
  "ashby" | "greenhouse" | "lever" | "keka" | "gem" | "external";

export type JobStatus = "open" | "closed";

export type EmploymentType =
  "Full-time" | "Part-time" | "Contract" | "Internship" | "Unknown";

export type LocationType = "Remote" | "Hybrid" | "On-site" | "Unknown";

export type RoleCategory =
  | "Backend"
  | "Frontend"
  | "Full stack"
  | "Mobile"
  | "AI / ML"
  | "Data"
  | "Platform / Infra"
  | "DevOps / SRE"
  | "QA / SDET"
  | "Security"
  | "Engineering Management"
  | "Solutions"
  | "Software Engineering";

/**
 * Broader role family taxonomy (V1 revamp, additive): covers every role a
 * supported source lists, not only engineering. `specialization` is the
 * finer-grained role within a family (e.g. family "Engineering",
 * specialization "Backend"). Both are optional/blank until the scanner and
 * enrichment batch are updated to populate them — existing `roleCategory`
 * keeps working unchanged in the meantime.
 */
export type RoleFamily =
  | "Engineering"
  | "Data"
  | "Design"
  | "Product"
  | "Sales"
  | "Marketing"
  | "Operations"
  | "Finance"
  | "HR / Recruiting"
  | "Support"
  | "Other";

export interface JobEnrichmentState {
  version: 1;
  contentHash: string;
  enrichedAt: string;
  fields: string[];
}

export interface CompanyProfileData {
  tagline?: string;
  description?: string;
  logoUrl?: string;
  logoSource?: "website" | "ats" | "manual";
  logoSourceUrl?: string;
  sourceDescription?: string;
  enrichedAt?: string;
  contacts?: Array<{ name: string; role?: string; url: string }>;
}

export interface CompanySource {
  name: string;
  slug: string;
  careersUrl: string;
  websiteUrl: string;
  linkedinUrl: string;
  provider?: Provider;
  profile?: CompanyProfileData;
}

export interface CompanyRecord extends CompanySource {
  provider: Provider;
  canonicalCareersUrl: string;
  scanStatus: "ok" | "empty" | "failed";
  scanMessage: string;
  lastScannedAt: string;
  openRoleCount: number;
}

export interface NormalizedJob {
  id: string;
  sourceKey: string;
  externalId: string;
  provider: Provider;
  companySlug: string;
  companyName: string;
  title: string;
  department: string;
  roleCategory: RoleCategory;
  /** Blank until populated — see RoleFamily. */
  family?: RoleFamily | "";
  /** Blank until populated — see RoleFamily. */
  specialization?: string;
  locationRaw: string;
  locationType: LocationType;
  country: string;
  employmentType: EmploymentType;
  experience: string;
  salary: string;
  description: string;
  descriptionSnippet: string;
  jobUrl: string;
  applyUrl: string;
  publishedAt: string;
  firstSeenAt: string;
  lastSeenAt: string;
  closedAt: string;
  status: JobStatus;
  enrichment?: JobEnrichmentState;
}

export interface ProviderJob {
  externalId: string;
  title: string;
  department?: string;
  location?: string;
  country?: string;
  employmentType?: string;
  workplaceType?: string;
  experience?: string;
  salary?: string;
  descriptionHtml?: string;
  descriptionText?: string;
  jobUrl: string;
  applyUrl?: string;
  publishedAt?: string;
}

export interface ScanResult {
  company: CompanySource;
  provider: Provider;
  canonicalCareersUrl: string;
  jobs: ProviderJob[];
  warning?: string;
}

/** Totals for one completed scan, stored as a `scan_runs` row and in the local snapshot. */
export interface ScanRunSummary {
  finishedAt: string;
  newJobs: number;
  newCompanies: number;
  closedJobs: number;
  reopenedJobs: number;
  companiesScanned: number;
  failedCompanies: number;
}

export interface JobSnapshot {
  version: 1;
  generatedAt: string;
  companies: CompanyRecord[];
  jobs: NormalizedJob[];
  /** Totals from the scan that produced this snapshot. */
  lastScan?: ScanRunSummary;
}

export type ScanDeltaChange = "new" | "changed" | "reopened" | "closed";

export interface ScanDelta {
  version: 1;
  scanId: string;
  generatedAt: string;
  summary: {
    companies: number;
    jobs: Record<ScanDeltaChange, number>;
  };
  companies: Array<{
    change: "new" | "changed";
    record: CompanyRecord;
  }>;
  jobs: Array<{
    change: ScanDeltaChange;
    record: NormalizedJob;
  }>;
}

export interface JobQuery {
  q?: string;
  family?: string;
  specialization?: string;
  category?: string | string[];
  locationType?: string | string[];
  country?: string | string[];
  employmentType?: string | string[];
  date?: string;
  company?: string;
  excludeCompany?: string;
  excludeId?: string;
  page?: number;
  limit?: number;
}

export interface JobQueryResult {
  jobs: NormalizedJob[];
  total: number;
  page: number;
  pageCount: number;
}

/** Field-level admin override (`content_overrides` table). Scan merge must honor these. */
export interface ContentOverride {
  recordType: "job" | "company";
  recordId: string;
  field: string;
  value: string;
  updatedAt: string;
}

/** Apply-button click counters (`apply_clicks` table). */
export interface ApplyClickCounter {
  jobId: string;
  totalClicks: number;
  uniqueClicks: number;
  lastClickedAt: string;
}

/** Transient visitor-suggested company (`submissions` table). Admin copies then deletes. */
export interface CompanySubmission {
  id: string;
  careersUrl: string;
  companyName: string;
  websiteOrLinkedinUrl: string;
  context: string;
  submittedAt: string;
}

export type JobReportKind = "expired" | "broken_url";

/** Transient visitor report (`reports` table). Resolved by a targeted re-scan, then deleted. */
export interface JobReport {
  id: string;
  jobId: string;
  companySlug: string;
  kind: JobReportKind;
  reportedAt: string;
  reporterHash: string;
}
