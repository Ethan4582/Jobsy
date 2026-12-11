import { requireAdmin } from "@/lib/admin-auth";
import { toCsv } from "@/lib/admin/csv";
import { getFeatureQueue, getIssueQueue, getSubmissionQueue } from "@/lib/admin/feedback";
import { listOverrides } from "@/lib/admin/store";
import { getAdminJobs, getCompanies } from "@/lib/jobs/repository";
import { jobPath } from "@/lib/jobs/presentation";

export const dynamic = "force-dynamic";

const DAY = 24 * 60 * 60 * 1000;

async function build(dataset: string, params: URLSearchParams): Promise<string | null> {
  const origin = process.env.NEXT_PUBLIC_SITE_URL || "";
  switch (dataset) {
    case "jobs": {
      const status = params.get("status");
      const since = Number(params.get("since") || 0);
      const cutoff = since > 0 ? Date.now() - since * DAY : 0;
      const jobs = (await getAdminJobs())
        .filter((job) => (status === "open" || status === "closed" ? job.status === status : true))
        .filter((job) => !cutoff || Date.parse(job.firstSeenAt) >= cutoff);
      return toCsv(jobs, [
        { header: "ID", value: (job) => job.id },
        { header: "Title", value: (job) => job.title },
        { header: "Company", value: (job) => job.companyName },
        { header: "Status", value: (job) => job.status },
        { header: "Category", value: (job) => job.roleCategory },
        { header: "Department", value: (job) => job.department },
        { header: "Employment type", value: (job) => job.employmentType },
        { header: "Workplace", value: (job) => job.locationType },
        { header: "Location", value: (job) => job.locationRaw },
        { header: "Country", value: (job) => job.country },
        { header: "Experience", value: (job) => job.experience },
        { header: "Salary", value: (job) => job.salary },
        { header: "Platform", value: (job) => job.provider },
        { header: "Posted", value: (job) => job.publishedAt },
        { header: "First seen", value: (job) => job.firstSeenAt },
        { header: "Closed", value: (job) => job.closedAt },
        { header: "Jobsy URL", value: (job) => `${origin}${jobPath(job)}` },
        { header: "Apply URL", value: (job) => job.applyUrl },
      ]);
    }
    case "companies":
      return toCsv(await getCompanies(), [
        { header: "Slug", value: (row) => row.slug },
        { header: "Name", value: (row) => row.name },
        { header: "Tagline", value: (row) => row.profile?.tagline },
        { header: "Platform", value: (row) => row.provider },
        { header: "Open roles", value: (row) => row.openRoleCount },
        { header: "Scan status", value: (row) => row.scanStatus },
        { header: "Scan message", value: (row) => row.scanMessage },
        { header: "Last scanned", value: (row) => row.lastScannedAt },
        { header: "Website", value: (row) => row.websiteUrl },
        { header: "LinkedIn", value: (row) => row.linkedinUrl },
        { header: "Careers", value: (row) => row.canonicalCareersUrl },
      ]);
    case "issues":
      return toCsv(await getIssueQueue(), [
        { header: "ID", value: (row) => row.id },
        { header: "Received", value: (row) => row.createdAt },
        { header: "Status", value: (row) => row.status },
        { header: "Reasons", value: (row) => row.reasons },
        { header: "Company", value: (row) => row.companyName },
        { header: "Job", value: (row) => row.jobTitle },
        { header: "Job ID", value: (row) => row.jobId },
        { header: "Reported URL", value: (row) => row.jobUrl },
        { header: "Jobsy page", value: (row) => row.pageUrl },
        { header: "Company slug", value: (row) => row.companySlug },
        { header: "Description", value: (row) => row.description },
        { header: "Resolved", value: (row) => row.resolvedAt },
        { header: "Admin note", value: (row) => row.note },
      ]);
    case "submissions":
      return toCsv(await getSubmissionQueue(), [
        { header: "ID", value: (row) => row.id },
        { header: "Received", value: (row) => row.submittedAt },
        { header: "Status", value: (row) => row.status },
        { header: "Company", value: (row) => row.companyName },
        { header: "Careers URL", value: (row) => row.careersUrl },
        { header: "Website or LinkedIn", value: (row) => row.websiteOrLinkedinUrl },
        { header: "Context", value: (row) => row.context },
      ]);
    case "feature-requests":
      return toCsv(await getFeatureQueue(), [
        { header: "ID", value: (row) => row.id },
        { header: "Received", value: (row) => row.createdAt },
        { header: "Status", value: (row) => row.status },
        { header: "Title", value: (row) => row.title },
        { header: "Description", value: (row) => row.description },
      ]);
    case "edits":
      return toCsv(await listOverrides(), [
        { header: "Record type", value: (row) => row.recordType },
        { header: "Record ID", value: (row) => row.recordId },
        { header: "Field", value: (row) => row.field },
        { header: "Value", value: (row) => row.value },
        { header: "Updated", value: (row) => row.updatedAt },
      ]);
    default:
      return null;
  }
}

export async function GET(request: Request, { params }: { params: Promise<{ dataset: string }> }) {
  await requireAdmin();
  const { dataset } = await params;
  const csv = await build(dataset, new URL(request.url).searchParams);
  if (csv === null) return new Response("Unknown export", { status: 404 });
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="jobsy-${dataset}-${stamp}.csv"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
