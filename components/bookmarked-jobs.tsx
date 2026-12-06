"use client";
import { useSyncExternalStore } from "react";
import { JobRow } from "@/components/job-row";
import { bookmarkSnapshot, parseBookmarks, subscribeBookmarks } from "@/lib/bookmarks";
const serverSnapshot = () => "[]";
export function BookmarkedJobs() {
  const raw = useSyncExternalStore(subscribeBookmarks, bookmarkSnapshot, serverSnapshot);
  const entries = parseBookmarks(raw);
  return entries.length ? <><p className="bookmark-count" role="status">{entries.length} saved {entries.length === 1 ? "job" : "jobs"}</p><div className="job-list">{entries.map(entry => <JobRow key={entry.job.id} job={entry.job} company={entry.company} />)}</div></> : <p className="bookmark-empty" role="status">No bookmarked jobs yet. Use the bookmark icon on any job to save it here.</p>;
}
