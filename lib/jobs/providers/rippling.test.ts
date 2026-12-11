import { afterEach, expect, it, vi } from "vitest";
import { ripplingBoardUrl, scanRippling } from "./rippling";
import { detectProvider } from "./index";
const company = { name: "Example", slug: "example", careersUrl: "https://ats.rippling.com/en-GB/example/jobs?searchQuery=software", websiteUrl: "", linkedinUrl: "" };
const html = (pageProps: unknown) => `<script id="__NEXT_DATA__">${JSON.stringify({ props: { pageProps } })}</script>`;
afterEach(() => vi.unstubAllGlobals());
it("detects Rippling and removes locale and search filters", () => {
  expect(detectProvider(company.careersUrl)).toBe("rippling");
  expect(ripplingBoardUrl(company.careersUrl)).toBe("https://ats.rippling.com/example/jobs");
});
it("fetches every page and its descriptions", async () => {
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    const page = Number(new URL(url).searchParams.get("page"));
    const id = url.endsWith("/a") ? "a" : "b";
    return new Response(html(url.includes("?page=") ? {
      dehydratedState: { queries: [{ queryKey: ["board", "example", "job-posts"], state: { data: { page, pageSize: 1, totalPages: 2, totalItems: 2, items: [{ id: page === 0 ? "a" : "b", name: "Engineer", locations: [{ name: "India", country: "India" }] }] } } }] },
    } : { apiData: { jobPost: { uuid: id, name: "Engineer", description: { role: "<p>Build software</p>" }, employmentType: { id: "Salaried, full-time" } } } }));
  }));
  const result = await scanRippling(company);
  expect(result.jobs.map(job => job.externalId)).toEqual(["a", "b"]);
  expect(result.jobs[0].descriptionHtml).toContain("Build software");
});
it("fails an unavailable board instead of returning zero jobs", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(html({}))));
  await expect(scanRippling(company)).rejects.toThrow("board unavailable");
});
