import type { CompanyRecord } from "./types";

export type AdminIssueCategory =
  | "logo"
  | "content"
  | "scan"
  | "links";

export interface AdminIssue {
  id: string;
  category: AdminIssueCategory;
  companySlug: string;
  companyName: string;
  title: string;
  detail: string;
  severity: "warning" | "error";
}

export const adminIssueLabels: Record<AdminIssueCategory, string> = {
  logo: "Logos",
  content: "Content",
  scan: "Scans",
  links: "Links",
};

export function getAdminIssues(companies: CompanyRecord[]): AdminIssue[] {
  return companies.flatMap((company) => {
    const issues: AdminIssue[] = [];
    const add = (
      category: AdminIssueCategory,
      title: string,
      detail: string,
      severity: AdminIssue["severity"] = "warning",
    ) => {
      issues.push({
        id: `${company.slug}-${category}`,
        category,
        companySlug: company.slug,
        companyName: company.name,
        title,
        detail,
        severity,
      });
    };

    if (!company.profile?.logoUrl) {
      add("logo", "Logo needs review", "No usable logo was found during the latest scan.");
    }
    if (!company.profile?.sourceDescription) {
      add(
        "content",
        "Source description missing",
        "The careers page did not expose a company introduction that Jobsy could extract.",
      );
    }
    if (!company.profile?.description || !company.profile?.tagline) {
      add(
        "content",
        "Profile copy is incomplete",
        "The company needs a reviewed tagline or short profile description.",
      );
    }
    if (company.scanStatus === "failed") {
      add(
        "scan",
        "Career scan failed",
        company.scanMessage || "The provider returned an unexpected response.",
        "error",
      );
    }
    if (!company.websiteUrl || !company.linkedinUrl || !company.canonicalCareersUrl) {
      add(
        "links",
        "Company links incomplete",
        "At least one of the website, LinkedIn, or careers links is missing.",
      );
    }

    return issues;
  });
}
