import { afterEach, expect, it, vi } from "vitest";
import { ashbyEmployerMetadata, scanAshby } from "./ashby";
const company = { name: "Example", slug: "example", careersUrl: "https://jobs.ashbyhq.com/example", websiteUrl: "https://example.com", linkedinUrl: "" };
afterEach(() => vi.unstubAllGlobals());
it("requests and preserves structured compensation, secondary locations and explicit workplace", async () => {
  const fetcher = vi.fn().mockImplementation(async (url: string) => String(url).includes("posting-api") ? new Response(JSON.stringify({ jobs: [{ id: "abc", title: "Engineer", jobUrl: "https://jobs.ashbyhq.com/example/abc", applyUrl: "https://jobs.ashbyhq.com/example/abc/application", employmentType: "FullTime", location: "San Francisco", secondaryLocations: [{ location: "New York" }], workplaceType: "Hybrid", isRemote: true, compensation: { compensationTierSummary: "$160K – $300K • Offers Equity" } }] })) : new Response('<script type="application/ld+json">{"@type":"JobPosting","hiringOrganization":{"name":"Example","sameAs":"https://example.com","logo":"https://cdn.example.com/logo.png"}}</script>'));
  vi.stubGlobal("fetch", fetcher);
  const result = await scanAshby(company);
  expect(String(fetcher.mock.calls[0][0])).toContain("includeCompensation=true");
  expect(result.jobs[0]).toMatchObject({ salary: "$160K – $300K • Offers Equity", location: "San Francisco • New York", workplaceType: "Hybrid", applyUrl: "https://jobs.ashbyhq.com/example/abc" });
  expect(result.company.profile?.logoUrl).toBe("https://cdn.example.com/logo.png");
  expect(fetcher).toHaveBeenCalledTimes(2);
});
it("rejects malformed board payloads instead of treating them as empty boards", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ jobs: [{ title: "Incomplete" }] }))));
  await expect(scanAshby(company)).rejects.toThrow();
});
it("does not overwrite branding when employer website identity disagrees", () => {
  const html = '<script type="application/ld+json">{"@type":"JobPosting","hiringOrganization":{"sameAs":"https://other.example","logo":"https://other.example/logo.png"}}</script>';
  expect(ashbyEmployerMetadata(html, company.careersUrl, company)).toEqual({ warning: expect.stringContaining("differs") });
});
