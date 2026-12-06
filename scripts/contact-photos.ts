import { publicContactPhoto } from "@/lib/jobs/contact-photos";
import type { CompanySource, JobSnapshot } from "@/lib/jobs/types";
const path = "data/jobs.local.json";
const original = await Bun.file(path).text();
const snapshot = JSON.parse(original) as JobSnapshot;
const sources = await Bun.file("data/companies.json").json() as CompanySource[];
await Bun.write(`data/jobs.before-contact-photos-${Date.now()}.json`, original);
let found = 0;
let unavailable = 0;
let checked = 0;
companies: for (const company of snapshot.companies.filter(company => company.openRoleCount > 0)) {
  for (const contact of company.profile?.contacts || []) {
    if (contact.photoUrl || checked >= 25) continue;
    const url = new URL(contact.url);
    if (!/(^|\.)linkedin\.com$/.test(url.hostname) || !url.pathname.startsWith("/in/")) continue;
    checked++;
    try {
      const response = await fetch(contact.url, { signal: AbortSignal.timeout(8000) });
      if ([403, 429, 999].includes(response.status)) { console.log(`LinkedIn restricted access (${response.status}); stopping without bypassing.`); break companies; }
      if (!response.ok) { unavailable++; continue; }
      const photoUrl = publicContactPhoto(await response.text(), contact.name, contact.url);
      if (!photoUrl) { unavailable++; continue; }
      contact.photoUrl = photoUrl;
      const source = sources.find(item => item.slug === company.slug)?.profile?.contacts?.find(item => item.url === contact.url);
      if (source) source.photoUrl = photoUrl;
      found++;
    } catch { unavailable++; }
  }
}
await Bun.write(path, JSON.stringify(snapshot, null, 2));
await Bun.write("data/companies.json", JSON.stringify(sources, null, 2));
console.log(`Public contact photos: ${found} found, ${unavailable} unavailable, ${checked} checked. Unavailable contacts retain initials.`);
