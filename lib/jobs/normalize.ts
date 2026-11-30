import type {
  CompanySource,
  EmploymentType,
  LocationType,
  NormalizedJob,
  Provider,
  ProviderJob,
  RoleCategory,
} from "@/lib/jobs/types";
import { roleBrief } from "@/lib/jobs/presentation";

const INDIA_LOCATIONS = [
  "india",
  "bengaluru",
  "bangalore",
  "hyderabad",
  "pune",
  "mumbai",
  "gurugram",
  "gurgaon",
  "noida",
  "ncr",
  "chennai",
  "delhi",
];

const SOFTWARE_SIGNALS = [
  /software/i,
  /engineer/i,
  /developer/i,
  /sde\b/i,
  /member of technical staff|\bmts\b/i,
  /devops|site reliability|\bsre\b/i,
  /platform|infrastructure/i,
  /machine learning|\bml\b|artificial intelligence|\bai\b/i,
  /data engineer|analytics engineer/i,
  /ios|android|mobile|react native|flutter/i,
  /quality assurance|\bqa\b|sdet|test automation/i,
  /security engineer|application security|cloud security/i,
  /engineering manager|head of engineering|vp of engineering|director of engineering/i,
  /solutions? engineer|forward deployed/i,
  /architect/i,
];

const NON_SOFTWARE_SIGNALS = [
  /product designer|graphic designer|ux designer|ui designer/i,
  /account executive|accountant|sales|marketing|recruit|talent|people operations/i,
  /customer success|finance|legal|counsel|copywriter|content manager/i,
  /mechanical engineer|civil engineer|electrical engineer|manufacturing engineer/i,
  /policy manager/i,
];

export function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

export function decodeHtml(value: string): string {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ");
}

export function stripHtml(value: string): string {
  return decodeHtml(value)
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<h[1-6][^>]*>/gi, "\n## ")
    .replace(/<\/?(?:strong|b)\b[^>]*>/gi, "**")
    .replace(/<\s*br\s*\/?\s*>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|ul|ol)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n\s*\n\s*\n+/g, "\n\n")
    .trim();
}

export function isSoftwareRole(title: string, department = ""): boolean {
  const value = `${title} ${department}`;
  if (NON_SOFTWARE_SIGNALS.some((pattern) => pattern.test(value))) return false;
  return SOFTWARE_SIGNALS.some((pattern) => pattern.test(value));
}

export function classifyRole(title: string): RoleCategory {
  if (/engineering manager|head of engineering|vp of engineering|director of engineering/i.test(title)) {
    return "Engineering Management";
  }
  if (/devops|site reliability|\bsre\b/i.test(title)) return "DevOps / SRE";
  if (/platform|infrastructure|cloud engineer/i.test(title)) return "Platform / Infra";
  if (/machine learning|\bml\b|artificial intelligence|\bai\b|research engineer/i.test(title)) return "AI / ML";
  if (/data engineer|analytics engineer/i.test(title)) return "Data";
  if (/ios|android|mobile|react native|flutter/i.test(title)) return "Mobile";
  if (/quality assurance|\bqa\b|sdet|test automation/i.test(title)) return "QA / SDET";
  if (/security/i.test(title)) return "Security";
  if (/solutions? engineer|forward deployed/i.test(title)) return "Solutions";
  if (/full[ -]?stack/i.test(title)) return "Full stack";
  if (/front[ -]?end|ui engineer|web engineer/i.test(title)) return "Frontend";
  if (/back[ -]?end|server|distributed systems/i.test(title)) return "Backend";
  return "Software Engineering";
}

export function normalizeEmploymentType(value = "", title = ""): EmploymentType {
  const combined = `${value} ${title}`.toLowerCase().replace(/[_-]/g, " ");
  if (/intern|co op|apprentice/.test(combined)) return "Internship";
  if (/contract|temporary|freelance/.test(combined)) return "Contract";
  if (/part time/.test(combined)) return "Part-time";
  if (/full time|fulltime|permanent|regular|employee/.test(combined)) return "Full-time";
  return "Unknown";
}

export function normalizeLocationType(value = "", location = ""): LocationType {
  const combined = `${value} ${location}`.toLowerCase();
  if (/remote/.test(combined)) return "Remote";
  if (/hybrid/.test(combined)) return "Hybrid";
  if (/on[ -]?site|office/.test(combined)) return "On-site";
  return "Unknown";
}

export function normalizeCountry(location = "", explicitCountry = ""): string {
  if (/\bindia\b|\bin\b/i.test(explicitCountry)) return "India";
  if (INDIA_LOCATIONS.some((place) => location.toLowerCase().includes(place))) return "India";
  if (/united states|\busa\b|\bu\.s\.\b|\bus\b/i.test(`${explicitCountry} ${location}`)) return "United States";
  if (/united kingdom|\buk\b/i.test(`${explicitCountry} ${location}`)) return "United Kingdom";
  if (/canada/i.test(`${explicitCountry} ${location}`)) return "Canada";
  if (/singapore/i.test(`${explicitCountry} ${location}`)) return "Singapore";
  if (/australia/i.test(`${explicitCountry} ${location}`)) return "Australia";
  if (/remote/i.test(location) && !explicitCountry) return "Unspecified";
  return explicitCountry.trim() || "Unspecified";
}

export function extractExperience(text: string): string {
  const match = text.match(/(?:experience|years?)[^\n]{0,30}?(\d{1,2}\s*(?:\+|–|-|to)\s*\d{0,2}\s*years?|\d{1,2}\+?\s*years?)/i);
  return match?.[1]?.replace(/\s+/g, " ").trim() ?? "";
}

export function normalizeProviderJob(
  company: CompanySource,
  provider: Provider,
  job: ProviderJob,
  now: string,
  existing?: NormalizedJob,
): NormalizedJob {
  const sourceDescription = stripHtml(job.descriptionHtml || job.descriptionText || "");
  const description = roleBrief(sourceDescription);
  const sourceKey = `${provider}:${company.slug}:${job.externalId}`;
  const id = slugify(`${company.slug}-${job.externalId}`);
  const locationRaw = job.location?.trim() || "Location not listed";

  return {
    id,
    sourceKey,
    externalId: String(job.externalId),
    provider,
    companySlug: company.slug,
    companyName: company.name,
    title: job.title.trim(),
    department: job.department?.trim() || "Engineering",
    roleCategory: classifyRole(job.title),
    locationRaw,
    locationType: normalizeLocationType(job.workplaceType, locationRaw),
    country: normalizeCountry(locationRaw, job.country),
    employmentType: normalizeEmploymentType(job.employmentType, job.title),
    experience: job.experience?.trim() || extractExperience(sourceDescription),
    salary: job.salary?.trim() || "",
    description,
    descriptionSnippet: description.replace(/[#*•]/g, "").replace(/\n+/g, " ").slice(0, 260),
    jobUrl: job.jobUrl,
    applyUrl: job.applyUrl || job.jobUrl,
    publishedAt: job.publishedAt || "",
    firstSeenAt: existing?.firstSeenAt || now,
    lastSeenAt: now,
    closedAt: "",
    status: "open",
  };
}
