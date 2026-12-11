import { renderOgCard } from "@/lib/og-card";
import { getJobByCompanyAndExternalId, getCompanyBySlug } from "@/lib/jobs/repository";
import { compactSalary } from "@/lib/jobs/salary";
import { locationLabel } from "@/lib/jobs/presentation";
import { getSiteOrigin } from "@/lib/site-origin";
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string; jobId: string }> }) {
  const { id, jobId } = await params;
  const job = await getJobByCompanyAndExternalId(id, jobId);
  if (!job) return new Response("Job not found", { status: 404 });
  const [origin, company] = await Promise.all([getSiteOrigin(), getCompanyBySlug(job.companySlug)]);
  const facts = [
    compactSalary(job.salary || ""),
    locationLabel(job.locationRaw, job.locationType),
    job.employmentType !== "Unknown" ? job.employmentType : "",
    job.experience,
  ].filter(Boolean);
  return renderOgCard({
    eyebrow: job.companyName,
    title: job.title,
    facts,
    logoUrl: company?.profile?.logoUrl,
    badge: job.status === "closed" ? "Closed role" : "Open role",
    origin,
    requestUrl: request.url,
  });
}
