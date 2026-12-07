import { cache } from "react";
import { headers } from "next/headers";

export function resolveSiteOrigin(configured: string | undefined, host: string | null): string {
  if (configured?.trim()) {
    const url = new URL(configured);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw new Error("NEXT_PUBLIC_SITE_URL must be an HTTP(S) origin.");
    return url.origin;
  }
  if (!host || !/^(?:[a-z0-9.-]+|\[[a-f0-9:]+\])(?::\d+)?$/i.test(host)) throw new Error("Unable to determine the site origin.");
  const local = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host);
  return new URL(`${local ? "http" : "https"}://${host}`).origin;
}
export const getSiteOrigin = cache(async () => resolveSiteOrigin(process.env.NEXT_PUBLIC_SITE_URL, (await headers()).get("host")));
