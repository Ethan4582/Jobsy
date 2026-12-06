import { load } from "cheerio";
import type { CompanyProfileData } from "./types";

export function httpUrl(value: unknown, base?: string): string {
  if (typeof value !== "string" || !value.trim()) return "";
  try {
    const url = new URL(value, base);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch { return ""; }
}

/** Only explicit organization metadata, never a guessed logo or social preview. */
export function extractCompanyMetadata(html: string, base: string): CompanyProfileData {
  const $ = load(html);
  const profile: CompanyProfileData = {};
  function visit(value: unknown): void {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) { value.forEach(visit); return; }
    const item = value as Record<string, unknown>;
    const types = Array.isArray(item["@type"]) ? item["@type"] : [item["@type"]];
    if (types.some((type) => type === "Organization" || type === "Corporation")) {
      const logo = typeof item.logo === "object" && item.logo ? (item.logo as Record<string, unknown>).url : item.logo;
      const logoUrl = httpUrl(logo, base);
      if (logoUrl) profile.logoUrl = logoUrl;
      if (typeof item.description === "string") profile.sourceDescription = load(item.description).text().trim().slice(0, 2000);
    }
    if (item.hiringOrganization) visit({ "@type": "Organization", ...(item.hiringOrganization as object) });
    if (item["@graph"]) visit(item["@graph"]);
  }
  $('script[type="application/ld+json"]').each((_, element) => {
    try { visit(JSON.parse($(element).text())); } catch { /* Optional malformed metadata. */ }
  });
  if (!profile.logoUrl) {
    const icon = $('link[rel="apple-touch-icon"], link[rel="icon"], link[rel="shortcut icon"]').first().attr("href");
    const logoUrl = httpUrl(icon, base);
    if (logoUrl) profile.logoUrl = logoUrl;
  }
  return profile;
}
