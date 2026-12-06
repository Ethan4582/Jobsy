"use client";
import { useState, useSyncExternalStore } from "react";
import { BookmarkIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { bookmarkSnapshot, parseBookmarks, subscribeBookmarks, toggleBookmark, type BookmarkData } from "@/lib/bookmarks";
const serverSnapshot = () => "[]";
export function BookmarkButton({ entry }: { entry: BookmarkData }) {
  const raw = useSyncExternalStore(subscribeBookmarks, bookmarkSnapshot, serverSnapshot);
  const saved = parseBookmarks(raw).some(item => item.job.id === entry.job.id);
  const [error, setError] = useState("");
  return <span className="bookmark-control"><Button variant="ghost" size="icon" className="bookmark-button" aria-pressed={saved} aria-label={`${saved ? "Remove bookmark for" : "Bookmark"} ${entry.job.title}`} title={saved ? "Remove bookmark" : "Bookmark job"} onClick={() => { try { toggleBookmark(entry); setError(""); } catch { setError("Bookmarks could not be saved. Enable browser storage and try again."); } }}><BookmarkIcon fill={saved ? "currentColor" : "none"} /></Button>{error ? <span role="alert" className="bookmark-error">{error}</span> : null}</span>;
}
