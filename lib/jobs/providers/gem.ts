import { z } from "zod";
import { fetchJson } from "@/lib/jobs/http";
import type { CompanySource, ScanResult } from "@/lib/jobs/types";

const responseSchema = z.object({
  data: z.object({
    oatsExternalJobPostings: z.object({
      jobPostings: z.array(z.object({
        extId: z.string().min(1), title: z.string().min(1),
        descriptionHtml: z.string().nullable(), firstPublishedTsSec: z.number().nullable(),
        locations: z.array(z.object({ name: z.string(), isoCountry: z.string().nullable(), isRemote: z.boolean() })),
        job: z.object({ department: z.object({ name: z.string() }).nullable(), locationType: z.string().nullable(), employmentType: z.string().nullable() }).nullable(),
      })),
    }),
  }),
});

export async function scanGem(company: CompanySource, canonicalUrl = company.careersUrl): Promise<ScanResult> {
  const url = new URL(canonicalUrl);
  const board = url.pathname.split("/").filter(Boolean)[0];
  if (url.hostname !== "jobs.gem.com" || !board) throw new Error("Invalid Gem board URL");
  const payload = await fetchJson<unknown>("https://jobs.gem.com/api/public/graphql", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: `query JobsyBoard($boardId: String!) {
        oatsExternalJobPostings(boardId: $boardId) { jobPostings {
          extId title descriptionHtml firstPublishedTsSec
          locations { name isoCountry isRemote }
          job { department { name } locationType employmentType }
        } }
      }`,
      variables: { boardId: board },
    }),
  });
  // GraphQL errors or a missing board must fail, never close prior jobs.
  if (typeof payload === "object" && payload !== null && "errors" in payload) throw new Error("Gem returned GraphQL errors");
  const parsed = responseSchema.parse(payload);
  return {
    company, provider: "gem", canonicalCareersUrl: `https://jobs.gem.com/${board}`,
    jobs: parsed.data.oatsExternalJobPostings.jobPostings.map((job) => ({
      externalId: job.extId, title: job.title,
      descriptionHtml: job.descriptionHtml || "",
      department: job.job?.department?.name || "",
      location: job.locations.map((location) => location.name).join(" · "),
      country: [...new Set(job.locations.map((location) => location.isoCountry).filter(Boolean))].join(", "),
      workplaceType: job.locations.some((location) => location.isRemote) ? "Remote" : job.job?.locationType || "",
      employmentType: job.job?.employmentType || "",
      publishedAt: job.firstPublishedTsSec ? new Date(job.firstPublishedTsSec * 1000).toISOString() : "",
      jobUrl: `https://jobs.gem.com/${board}/${encodeURIComponent(job.extId)}`,
    })),
  };
}
