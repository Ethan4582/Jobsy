import { expect, it } from "vitest";
import { jobShareLinks } from "./job-sharing";
it("encodes the canonical job URL and text without dropping special characters", () => {
  const url = "https://example.com/jobs/company/123";
  const text = "Engineer & AI at Example · $134K–$209K";
  const links = jobShareLinks(url, text);
  expect(new URL(links.twitter).searchParams.get("text")).toBe(text);
  expect(new URL(links.twitter).searchParams.get("url")).toBe(url);
  expect(new URL(links.whatsapp).searchParams.get("text")).toBe(`${text}\n${url}`);
  const linkedin = new URL(links.linkedin);
  expect(linkedin.hostname).toBe("www.linkedin.com");
  expect(linkedin.searchParams.get("shareActive")).toBe("true");
  expect(linkedin.searchParams.get("text")).toBe(`${text}\n\n${url}`);
});
