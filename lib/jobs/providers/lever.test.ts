import { afterEach, expect, it, vi } from "vitest";
import { scanLever } from "./lever";
afterEach(() => vi.unstubAllGlobals());
it("keeps Lever responsibility and qualification lists in the source description", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify([{ id: "1", text: "Engineer", hostedUrl: "https://jobs.lever.co/example/1", description: "<p>About company</p>", lists: [{ text: "Responsibilities", content: "<li>Build systems</li>" }, { text: "Qualifications", content: "<li>Five years experience</li>" }], additional: "<p>Benefits</p>" }]))));
  const result = await scanLever({ name: "Example", slug: "example", careersUrl: "https://jobs.lever.co/example", websiteUrl: "", linkedinUrl: "" });
  expect(result.jobs[0].descriptionHtml).toContain("Build systems");
  expect(result.jobs[0].descriptionHtml).toContain("Five years experience");
  expect(result.jobs[0].descriptionHtml).toContain("Benefits");
});
