import { expect, it } from "vitest";
import { jobShareLinks } from "./job-sharing";
it("encodes the canonical job URL and text without dropping special characters", () => {
  const url = "https://example.com/jobs/company/123";
  const text = "Engineer & AI at Example · $134K–$209K";
  const links = jobShareLinks(url, text);
  expect(new URL(links.twitter).searchParams.get("text")).toBe(text);
  expect(new URL(links.twitter).searchParams.get("url")).toBe(url);
  expect(new URL(links.whatsapp).searchParams.get("text")).toBe(`${text}\n${url}`);
  expect(new URL(links.linkedin).searchParams.get("url")).toBe(url);
});
