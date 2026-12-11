import * as cheerio from "cheerio";
import { z } from "zod";
import { fetchText } from "@/lib/jobs/http";
import type { CompanySource, ProviderJob, ScanResult } from "@/lib/jobs/types";

const itemSchema = z.object({
  id: z.string().min(1), name: z.string().min(1),
  department: z.object({ name: z.string() }).nullish(),
  locations: z.array(z.object({ name: z.string(), country: z.string().nullish(), workplaceType: z.string().nullish() })),
});
const pageSchema = z.object({ items: z.array(itemSchema), page: z.number().int().nonnegative(), totalItems: z.number().int().nonnegative(), totalPages: z.number().int().nonnegative() });
const hydrationSchema = z.object({ props: z.object({ pageProps: z.object({
  dehydratedState: z.object({ queries: z.array(z.object({ queryKey: z.array(z.unknown()), state: z.object({ data: z.unknown() }) })) }).optional(),
  apiData: z.object({ jobPost: z.object({ uuid: z.string(), name: z.string(), description: z.object({ company: z.string().nullish(), role: z.string() }), employmentType: z.object({ id: z.string() }).nullish() }).optional() }).optional(),
}) }) });

function hydration(html: string) {
  const $ = cheerio.load(html);
  return hydrationSchema.parse(JSON.parse($("#__NEXT_DATA__").text()));
}

export function ripplingBoardUrl(value: string): string {
  const url = new URL(value);
  if (url.hostname !== "ats.rippling.com") throw new Error("Expected an official Rippling ATS URL");
  const parts = url.pathname.split("/").filter(Boolean);
  if (/^[a-z]{2}-[a-z]{2}$/i.test(parts[0] || "")) parts.shift();
  if (!parts[0] || parts[1] !== "jobs") throw new Error("Invalid Rippling board URL");
  return `https://ats.rippling.com/${encodeURIComponent(parts[0])}/jobs`;
}

export async function scanRippling(company: CompanySource, sourceUrl = company.careersUrl): Promise<ScanResult> {
  const canonicalCareersUrl = ripplingBoardUrl(sourceUrl);
  const jobs: ProviderJob[] = [];
  const ids = new Set<string>();
  let total = -1;
  for (let page = 0; page < 1000; page++) {
    const data = hydration(await fetchText(`${canonicalCareersUrl}?page=${page}`));
    const query = data.props.pageProps.dehydratedState?.queries.find(entry => entry.queryKey.includes("job-posts"));
    if (!query) throw new Error("Rippling board unavailable: no job listing data returned");
    const listing = pageSchema.parse(query.state.data);
    if (listing.page !== page) throw new Error("Rippling pagination did not advance");
    if (total === -1) total = listing.totalItems;
    if (total !== listing.totalItems) throw new Error("Rippling board changed during pagination; retry scan");
    for (const item of listing.items) {
      if (ids.has(item.id)) throw new Error("Rippling returned duplicate jobs across pages");
      ids.add(item.id);
      const jobUrl = `${canonicalCareersUrl}/${encodeURIComponent(item.id)}`;
      const detail = hydration(await fetchText(jobUrl)).props.pageProps.apiData?.jobPost;
      if (!detail || detail.uuid !== item.id) throw new Error("Rippling job detail unavailable or mismatched");
      jobs.push({ externalId: item.id, title: detail.name,
        department: item.department?.name || "",
        location: item.locations.map(location => location.name).join(" · "),
        country: [...new Set(item.locations.map(location => location.country).filter(Boolean))].join(", "),
        workplaceType: [...new Set(item.locations.map(location => location.workplaceType).filter(Boolean))].join(" · "),
        employmentType: detail.employmentType?.id || "", descriptionHtml: [detail.description.company, detail.description.role].filter(Boolean).join("\n"), jobUrl,
      });
    }
    if (page + 1 >= listing.totalPages) {
      if (jobs.length !== total) throw new Error("Rippling returned an incomplete board");
      return { company, provider: "rippling", canonicalCareersUrl, jobs };
    }
  }
  throw new Error("Rippling pagination limit exceeded");
}
