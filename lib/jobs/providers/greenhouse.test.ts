import { afterEach, expect, it, vi } from "vitest";
import { greenhouseSalary, scanGreenhouse } from "./greenhouse";
afterEach(() => vi.unstubAllGlobals());
it("requests pay transparency and carries published compensation and the complete description", async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ jobs: [{ id: 123, title: "Engineer", absolute_url: "https://job-boards.greenhouse.io/example/jobs/123", content: "<p>Base Salary Range</p><p>$134,000 - $209,000 USD</p>", pay_input_ranges: [{ min_cents: 13400000, max_cents: 20900000, currency_type: "USD", title: "Base salary" }] }] })));
  vi.stubGlobal("fetch", fetcher);
  const result = await scanGreenhouse({ name: "Example", slug: "example", careersUrl: "https://job-boards.greenhouse.io/example", websiteUrl: "", linkedinUrl: "" });
  expect(String(fetcher.mock.calls[0][0])).toContain("content=true&pay_transparency=true");
  expect(result.jobs[0].salary).toBe("$134K–$209K USD");
  expect(result.jobs[0].descriptionHtml).toContain("$134,000");
});
it("retains distinct regional ranges, hourly amounts and decimal precision", () => {
  expect(greenhouseSalary({ pay_input_ranges: [{ min_cents: 13450000, max_cents: 20900000, currency_type: "USD", title: "New York" }, { min_cents: 12000000, max_cents: 19000000, currency_type: "CAD", title: "Canada" }] })).toBe("New York: $134.5K–$209K USD • Canada: C$120K–C$190K CAD");
  expect(greenhouseSalary({ pay_input_ranges: [{ min_cents: 2550, max_cents: 3000, currency_type: "USD" }] })).toBe("$25.5–$30 USD");
});
it("falls back to published description ranges and leaves absent/invalid compensation empty", () => {
  expect(greenhouseSalary({ content: "&lt;p&gt;Base salary £90,000 to £120,000 per year&lt;/p&gt;" })).toBe("£90K to £120K per year");
  expect(greenhouseSalary({ content: "3-5 years experience; company manages 100000 clients" })).toBe("");
  expect(greenhouseSalary({ pay_input_ranges: [{ min_cents: 200, max_cents: 100 }] })).toBe("");
});
