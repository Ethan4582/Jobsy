import { renderOgCard } from "@/lib/og-card";
import { getSiteChrome } from "@/lib/jobs/repository";
import { getSiteOrigin } from "@/lib/site-origin";
export const dynamic = "force-dynamic";

/** Social card for the home page and any page without its own. */
export async function GET(request: Request) {
  const [origin, chrome] = await Promise.all([getSiteOrigin(), getSiteChrome().catch(() => null)]);
  const footer = chrome?.footer;
  return renderOgCard({
    eyebrow: "Fresh software roles",
    title: "Real jobs, straight from company career pages.",
    facts: footer ? [`${footer.openRoles} open roles`, `${footer.hiringCompanies} companies hiring`] : [],
    badge: footer?.newThisWeek ? `${footer.newThisWeek} new this week` : undefined,
    footnote: "Free, no signup. Every link goes to the official posting.",
    origin,
    requestUrl: request.url,
  });
}
