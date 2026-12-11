import { renderJobCard } from "@/lib/og-card";
import { getJobByCompanyAndExternalId, getCompanyBySlug } from "@/lib/jobs/repository";
import { compactSalary } from "@/lib/jobs/salary";
import { shortPlace } from "@/lib/jobs/presentation";
import { getSiteOrigin } from "@/lib/site-origin";
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string; jobId: string }> }) {
  const { id, jobId } = await params;
  const job = await getJobByCompanyAndExternalId(id, jobId);
  if (!job) return new Response("Job not found", { status: 404 });
  const [origin, company] = await Promise.all([getSiteOrigin(), getCompanyBySlug(job.companySlug)]);
  return renderJobCard({
    title: job.title,
    companyName: job.companyName,
    companyLogoUrl: company?.profile?.logoUrl,
    location: shortPlace(job.locationRaw, job.locationType, job.country),
    salary: compactSalary(job.salary || ""),
    open: job.status !== "closed",
    origin,
    requestUrl: request.url,
  });
}
