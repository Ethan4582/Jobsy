import { renderOgCard } from "@/lib/og-card";
import { getCompanyBySlug, getCompanyLocations } from "@/lib/jobs/repository";
import { getSiteOrigin } from "@/lib/site-origin";
export const dynamic = "force-dynamic";

/** Social card for a company page. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const company = await getCompanyBySlug(id);
  if (!company) return new Response("Company not found", { status: 404 });
  const [origin, locations] = await Promise.all([getSiteOrigin(), getCompanyLocations(company.slug).catch(() => [])]);
  const roles = company.openRoleCount;
  return renderOgCard({
    eyebrow: "Company",
    title: company.name,
    subtitle: company.profile?.tagline,
    facts: [roles ? `${roles} open ${roles === 1 ? "role" : "roles"}` : "Not hiring right now", ...locations.slice(0, 3)],
    logoUrl: company.profile?.logoUrl,
    badge: roles ? "Hiring" : undefined,
    origin,
    requestUrl: request.url,
  });
}
