import { expect, it } from "vitest";
import { jobPath, locationLabel, roleBrief, shortPlace } from "./presentation";
import { extractCompanyMetadata } from "./company-metadata";
it("preserves external IDs in company-scoped URLs",()=>expect(jobPath({companySlug:"example",externalId:"AbC-42"})).toBe("/jobs/example/AbC-42"));
it("does not repeat remote labels",()=>expect(locationLabel("Remote", "Remote")).toBe("Remote"));
it("keeps preview locations brief and falls back to workplace or country", () => {
  expect(shortPlace("Bangalore; Portugal", "Hybrid", "India")).toBe("Bangalore");
  expect(shortPlace("Remote", "Remote", "United States")).toBe("Remote");
  expect(shortPlace("", "Unknown", "Portugal")).toBe("Portugal");
  expect(shortPlace("", "Unknown", "Unspecified")).toBe("");
});
it("extracts role requirements without company boilerplate",()=>{
 const brief=roleBrief("## About us\nCompany story\n## What you’ll do\n• **Build** systems\n## Requirements\n• Five years\n## Benefits\nFree lunch");
 expect(brief).toContain("**Build**"); expect(brief).toContain("Five years"); expect(brief).not.toContain("Company story"); expect(brief).not.toContain("Free lunch");
});
it("ignores unsafe logo URLs",()=>expect(extractCompanyMetadata('<script type="application/ld+json">{"@type":"Organization","logo":"javascript:alert(1)"}</script>',"https://example.com")).toEqual({}));

it("routes official Apply actions to the job overview rather than the application form", async () => {
  const { officialJobOverview } = await import("./presentation");
  expect(officialJobOverview({ jobUrl: "https://jobs.ashbyhq.com/example/abc", applyUrl: "https://jobs.ashbyhq.com/example/abc/application" })).toBe("https://jobs.ashbyhq.com/example/abc");
  expect(officialJobOverview({ jobUrl: "https://jobs.ashbyhq.com/example/abc/application", applyUrl: "" })).toBe("https://jobs.ashbyhq.com/example/abc");
});
