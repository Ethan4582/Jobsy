import { load } from "cheerio";
import { httpUrl } from "./company-metadata";
/** Accept a person's public portrait, never a LinkedIn placeholder/background/logo. */
export function publicContactPhoto(html: string, name: string, profileUrl: string): string {
  const $ = load(html);
  const normalized = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const valid = (value: unknown) => {
    const url = httpUrl(value, profileUrl);
    if (!url) return "";
    const parsed = new URL(url);
    return parsed.hostname === "media.licdn.com" && /\/profile-(?:displayphoto|framedphoto)/i.test(parsed.pathname) ? url : "";
  };
  let photo = "";
  $("img[alt]").each((_, image) => {
    if (normalized($(image).attr("alt") || "") !== normalized(name)) return;
    photo ||= valid($(image).attr("data-delayed-url")) || valid($(image).attr("src"));
  });
  return photo;
}
