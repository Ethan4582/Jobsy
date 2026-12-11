import type { NormalizedJob } from "./types";

export function companyPath(slug: string): string {
  return `/jobs/${encodeURIComponent(slug)}`;
}

export function jobPath(job: Pick<NormalizedJob, "companySlug" | "externalId">): string {
  return `${companyPath(job.companySlug)}/${encodeURIComponent(job.externalId)}`;
}

export function locationLabel(location: string, type: string): string {
  const parts = location.split(/\s*[·;]\s*/).filter(Boolean);
  const unique = parts.filter((part, index) => parts.findIndex((item) => item.toLowerCase() === part.toLowerCase()) === index);
  if (type && type !== "Unknown" && !new RegExp(`\\b${type}\\b`, "i").test(location)) unique.push(type);
  return unique.join(" · ");
}

/**
 * One short place for tight spaces such as a link preview: the first named
 * city or region, or the workplace type when the role names no place.
 */
export function shortPlace(location: string, type: string, country: string): string {
  const first = location.split(/\s*[·;,]\s*/).map((part) => part.trim()).filter(Boolean)[0];
  if (first && !/^(remote|hybrid|on-?site)$/i.test(first)) return first.length > 28 ? first.slice(0, 27).trimEnd() + "…" : first;
  if (type && type !== "Unknown") return type;
  return country && country !== "Unspecified" ? country : "";
}

const roleHeading = /^(?:about (?:the|this) (?:role|position)|the (?:role|opportunity)|role overview|job (?:description|summary)|what you[’']?ll do|what you will do|responsibilities|(?:key |your )?responsibilities|what you[’']?ll (?:need|bring)|what you bring|what we(?:[’']re| are) looking for|requirements|(?:minimum |preferred |basic )?qualifications|you (?:will|bring)|skills(?: and experience)?)/i;
const otherHeading = /^(?:about (?:us|the company)|who we are|benefits|perks|compensation|equal opportunity|why (?:join|us)|our (?:mission|values)|privacy|salary)/i;

/** An extract, not a generated summary: retain original claims and emphasis. */
export function roleBrief(text: string): string {
  const lines = text.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  const selected: string[] = [];
  let active = false;
  let count = 0;
  for (const line of lines) {
    const plain = line.replace(/^[#\s]+|\*\*/g, "").replace(/:$/, "");
    const heading = plain.length < 100 && roleHeading.test(plain);
    if (heading) {
      active = true;
      count = 0;
      selected.push(`## ${plain}`);
    } else if (line.startsWith("## ") || (plain.length < 100 && otherHeading.test(plain))) {
      active = false;
    } else if (active && count < 5) {
      selected.push(line);
      count++;
    }
  }
  // Unstructured sources get a short verbatim excerpt, never invented facts.
  const candidates = selected.length > 1 ? selected : lines.filter((line) => !line.startsWith("## ")).slice(0, 3);
  const result: string[] = [];
  let length = 0;
  for (const line of candidates) {
    if (length + line.length > 3600) break;
    result.push(line);
    length += line.length;
  }
  while (result.at(-1)?.startsWith("## ")) result.pop();
  return result.join("\n");
}

/** Visitors review the official posting before choosing the employer's application form. */
export function officialJobOverview(job: Pick<NormalizedJob, "jobUrl" | "applyUrl">): string {
  const value = job.jobUrl || job.applyUrl;
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol)) return "";
    url.pathname = url.pathname.replace(/\/application\/?$/, "");
    return url.href;
  } catch { return ""; }
}

const COUNTRY_CODES: Record<string, string> = {
  India: "IN", "United States": "US", "United Kingdom": "UK", Portugal: "PT", Germany: "DE", Canada: "CA", Singapore: "SG",
  Netherlands: "NL", France: "FR", Ireland: "IE", Spain: "ES", Poland: "PL", Australia: "AU", Japan: "JP", Brazil: "BR",
  "United Arab Emirates": "AE", Israel: "IL", Mexico: "MX", Switzerland: "CH", Sweden: "SE",
};

/** Short market code for compact menus (ISO-style, "UK" for the United Kingdom). */
export function countryCode(country: string): string {
  return COUNTRY_CODES[country] || country.replace(/[^A-Za-z]/g, "").slice(0, 2).toUpperCase();
}
