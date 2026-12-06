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

export interface JobSnapshot {
  version: 1;
  generatedAt: string;
  companies: CompanyRecord[];
  jobs: NormalizedJob[];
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
  category?: string;
  locationType?: string;
  country?: string;
  employmentType?: string;
  date?: string;
  company?: string;
  page?: number;
  limit?: number;
}

export interface JobQueryResult {
  jobs: NormalizedJob[];
  total: number;
  page: number;
  pageCount: number;
}
