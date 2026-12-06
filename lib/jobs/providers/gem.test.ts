import { afterEach, expect, it, vi } from "vitest";
import { scanGem } from "@/lib/jobs/providers/gem";
import { detectProvider } from "@/lib/jobs/providers";
import { detectEmbeddedProvider } from "@/lib/jobs/providers/external";
import { fetchJson } from "@/lib/jobs/http";

vi.mock("@/lib/jobs/http", () => ({ fetchJson: vi.fn() }));
const company = { name: "Example", slug: "example", careersUrl: "https://jobs.gem.com/example", websiteUrl: "", linkedinUrl: "" };
afterEach(() => vi.resetAllMocks());

it("detects direct and embedded Gem boards", () => {
  expect(detectProvider(company.careersUrl)).toBe("gem");
  expect(detectEmbeddedProvider(`<iframe src="${company.careersUrl}"></iframe>`)).toEqual({ provider: "gem", url: company.careersUrl });
});

it("normalizes Gem data from one board request", async () => {
  vi.mocked(fetchJson).mockResolvedValue({ data: { oatsExternalJobPostings: { jobPostings: [{
    extId: "job-1", title: "Software Engineer", descriptionHtml: "<p>Build software</p>", firstPublishedTsSec: 1700000000,
    locations: [{ name: "Remote", isoCountry: "US", isRemote: true }],
    job: { department: { name: "Engineering" }, locationType: "REMOTE", employmentType: "FULL_TIME" },
  }] } } });
  const result = await scanGem(company);
  expect(result.jobs[0]).toMatchObject({ externalId: "job-1", workplaceType: "Remote", jobUrl: "https://jobs.gem.com/example/job-1" });
  expect(fetchJson).toHaveBeenCalledTimes(1);
});

it("fails partial GraphQL responses instead of treating them as empty boards", async () => {
  vi.mocked(fetchJson).mockResolvedValue({ errors: [{ message: "Unavailable" }], data: null });
  await expect(scanGem(company)).rejects.toThrow("GraphQL errors");
});

it("accepts a valid empty board and rejects a malformed response", async () => {
  vi.mocked(fetchJson).mockResolvedValueOnce({ data: { oatsExternalJobPostings: { jobPostings: [] } } }).mockResolvedValueOnce({ data: {} });
  expect((await scanGem(company)).jobs).toEqual([]);
  await expect(scanGem(company)).rejects.toThrow();
});
