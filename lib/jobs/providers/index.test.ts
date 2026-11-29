import { describe, expect, it } from "vitest";
import { detectEmbeddedProvider } from "@/lib/jobs/providers/external";
import { detectProvider } from "@/lib/jobs/providers";

describe("provider detection", () => {
  it.each([
    ["https://jobs.ashbyhq.com/runway-ml", "ashby"],
    ["https://job-boards.greenhouse.io/gleanwork", "greenhouse"],
    ["https://jobs.lever.co/gohighlevel", "lever"],
    ["https://cognida.keka.com/careers/", "keka"],
    ["https://antithesis.com/company/careers/", "external"],
  ] as const)("detects %s as %s", (url, provider) => {
    expect(detectProvider(url)).toBe(provider);
  });

  it("finds an embedded Ashby board on a custom careers page", () => {
    const html = '<iframe src="https://jobs.ashbyhq.com/antithesis/embed"></iframe>';
    expect(detectEmbeddedProvider(html)).toEqual({
      provider: "ashby",
      url: "https://jobs.ashbyhq.com/antithesis",
    });
  });

  it("handles encoded embedded ATS URLs", () => {
    const html = '{"careers":"https:\\/\\/jobs.lever.co\\/mindtickle"}';
    expect(detectEmbeddedProvider(html)).toEqual({
      provider: "lever",
      url: "https://jobs.lever.co/mindtickle",
    });
  });

  it("returns null when the page exposes no supported provider", () => {
    expect(detectEmbeddedProvider("<main>Client-rendered jobs</main>")).toBeNull();
  });
});
