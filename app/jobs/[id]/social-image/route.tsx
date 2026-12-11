import { renderBrandCard } from "@/lib/og-card";
import { getCompanyBySlug, getCompanyLocations } from "@/lib/jobs/repository";
import { getSiteOrigin } from "@/lib/site-origin";
export const dynamic = "force-dynamic";

/** Link preview for a company page. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const company = await getCompanyBySlug(id);
  if (!company) return new Response("Company not found", { status: 404 });
  const [origin, locations] = await Promise.all([getSiteOrigin(), getCompanyLocations(company.slug).catch(() => [])]);
  const roles = company.openRoleCount;
  return renderBrandCard({
    headline: `${company.name} is hiring.`,
    facts: [roles ? `${roles} open ${roles === 1 ? "role" : "roles"}` : "No open roles", ...locations.slice(0, 2)],
    badge: roles ? "Hiring now" : undefined,
    footnote: company.profile?.tagline?.slice(0, 70) || "Straight from the company career page.",
    origin,
    requestUrl: request.url,
  });
}
