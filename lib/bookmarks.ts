import type { CompanyRecord, NormalizedJob } from "@/lib/jobs/types";
export interface BookmarkData { job: NormalizedJob; company?: CompanyRecord }
export interface SavedBookmark extends BookmarkData { savedAt: string }
export const bookmarkKey = "jobsy.bookmarks.v1";
const eventName = "jobsy:bookmarks";

export function bookmarkData(job: NormalizedJob, company?: CompanyRecord): BookmarkData {
  return { job: { ...job, description: "", descriptionSnippet: "", enrichment: undefined }, company: company ? { ...company, profile: { tagline: company.profile?.tagline, logoUrl: company.profile?.logoUrl } } : undefined };
}
function record(value: unknown): value is Record<string, unknown> { return typeof value === "object" && value !== null; }
export function parseBookmarks(raw: string): SavedBookmark[] {
  try {
    const values: unknown = JSON.parse(raw);
    if (!Array.isArray(values)) return [];
    const seen = new Set<string>();
    return values.filter((value): value is SavedBookmark => {
      if (!record(value) || typeof value.savedAt !== "string" || !record(value.job)) return false;
      const fields = ["id", "sourceKey", "externalId", "provider", "companySlug", "companyName", "title", "department", "roleCategory", "locationRaw", "locationType", "country", "employmentType", "experience", "salary", "description", "descriptionSnippet", "jobUrl", "applyUrl", "publishedAt", "firstSeenAt", "lastSeenAt", "closedAt", "status"];
      if (!fields.every(key => typeof (value.job as Record<string, unknown>)[key] === "string")) return false;
      if (["family", "specialization"].some(key => value.job && record(value.job) && value.job[key] !== undefined && typeof value.job[key] !== "string")) return false;
      if (seen.has(value.job.id as string)) return false;
      if (value.company !== undefined) {
        if (!record(value.company) || typeof value.company.name !== "string" || typeof value.company.slug !== "string") return false;
        if (value.company.profile !== undefined && (!record(value.company.profile) || ["tagline", "logoUrl"].some(key => value.company && record(value.company) && record(value.company.profile) && value.company.profile[key] !== undefined && typeof value.company.profile[key] !== "string"))) return false;
      }
      seen.add(value.job.id as string);
      return true;
    });
  } catch { return []; }
}
export function bookmarkSnapshot(): string {
  try { return localStorage.getItem(bookmarkKey) || "[]"; } catch { return "[]"; }
}
export function subscribeBookmarks(listener: () => void): () => void {
  window.addEventListener("storage", listener);
  window.addEventListener(eventName, listener);
  return () => { window.removeEventListener("storage", listener); window.removeEventListener(eventName, listener); };
}
export function toggleBookmark(entry: BookmarkData): void {
  const current = parseBookmarks(bookmarkSnapshot());
  const next = current.some(item => item.job.id === entry.job.id) ? current.filter(item => item.job.id !== entry.job.id) : [{ ...entry, savedAt: new Date().toISOString() }, ...current];
  localStorage.setItem(bookmarkKey, JSON.stringify(next));
  window.dispatchEvent(new Event(eventName));
}
