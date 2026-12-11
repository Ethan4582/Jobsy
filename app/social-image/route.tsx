import { renderBrandCard } from "@/lib/og-card";
import { getSiteChrome } from "@/lib/jobs/repository";
import { getSiteOrigin } from "@/lib/site-origin";
export const dynamic = "force-dynamic";

/** Link preview for the home page and anything without its own card. */
export async function GET(request: Request) {
  const [origin, chrome] = await Promise.all([getSiteOrigin(), getSiteChrome().catch(() => null)]);
  const footer = chrome?.footer;
  return renderBrandCard({
    headline: "Real jobs, straight from company career pages.",
    facts: footer ? [`${footer.openRoles} open roles`, `${footer.hiringCompanies} companies hiring`] : [],
    badge: footer?.newThisWeek ? `${footer.newThisWeek} new this week` : undefined,
    footnote: "Free to browse. No account needed.",
    origin,
    requestUrl: request.url,
  });
}
