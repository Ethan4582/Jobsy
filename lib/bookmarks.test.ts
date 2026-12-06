import { afterEach, expect, it, vi } from "vitest";
import { bookmarkData, bookmarkSnapshot, parseBookmarks, subscribeBookmarks, toggleBookmark } from "./bookmarks";
import type { NormalizedJob } from "./jobs/types";
const job = Object.fromEntries(["id", "sourceKey", "externalId", "provider", "companySlug", "companyName", "title", "department", "roleCategory", "locationRaw", "locationType", "country", "employmentType", "experience", "salary", "description", "descriptionSnippet", "jobUrl", "applyUrl", "publishedAt", "firstSeenAt", "lastSeenAt", "closedAt", "status"].map(key => [key, key])) as unknown as NormalizedJob;
afterEach(() => vi.unstubAllGlobals());
it("saves and removes bookmarks, notifying all subscribed controls", () => {
  const map = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (key: string) => map.get(key) || null, setItem: (key: string, value: string) => map.set(key, value) });
  vi.stubGlobal("window", new EventTarget());
  const listener = vi.fn();
  const stop = subscribeBookmarks(listener);
  const entry = bookmarkData(job);
  toggleBookmark(entry);
  expect(parseBookmarks(bookmarkSnapshot())).toHaveLength(1);
  expect(parseBookmarks(bookmarkSnapshot())[0].job.description).toBe("");
  toggleBookmark(entry);
  expect(parseBookmarks(bookmarkSnapshot())).toEqual([]);
  expect(listener).toHaveBeenCalledTimes(2);
  stop();
});
it("ignores damaged browser data and duplicate IDs without crashing", () => {
  expect(parseBookmarks("not json")).toEqual([]);
  expect(parseBookmarks('{"job":{}}')).toEqual([]);
  const entry = { ...bookmarkData(job), savedAt: "2026-12-06" };
  expect(parseBookmarks(JSON.stringify([entry, entry]))).toHaveLength(1);
  expect(parseBookmarks(JSON.stringify([{ ...entry, job: { ...job, family: {} } }]))).toEqual([]);
});
