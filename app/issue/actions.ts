"use server";

import { reporterHash, verifyFeedbackChallenge } from "@/lib/feedback-security";
import { revalidatePath } from "next/cache";
import { issueSchema, saveIssue } from "@/lib/issues";
import { getCompanyBySlug, getJobById } from "@/lib/jobs/repository";
import { companyPath, jobPath, officialJobOverview } from "@/lib/jobs/presentation";
export type IssueState = { status: "idle" | "error" | "saved"; message: string };

export async function raiseIssue(_previous: IssueState, form: FormData): Promise<IssueState> {
  if (form.get("website")) return { status: "error", message: "Unable to submit this form." };
  const parsed = issueSchema.safeParse({
    companySlug: form.get("companySlug") || "", companyName: form.get("companyName") || "", jobId: form.get("jobId") || "",
    jobUrl: form.get("jobUrl") || "", reasons: form.getAll("reasons"), description: form.get("description") || "",
  });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message || "Check the form and try again." };
  const job = parsed.data.jobId ? await getJobById(parsed.data.jobId) : null;
  const slug = job?.companySlug || parsed.data.companySlug;
  const company = slug ? await getCompanyBySlug(slug) : null;
  if ((parsed.data.jobId && !job) || (slug && !company) || (job && parsed.data.companySlug && job.companySlug !== parsed.data.companySlug)) return { status: "error", message: "This job or company could not be found. Please open the issue form from its page again." };
  try {
    await verifyFeedbackChallenge(form);
    const hash = await reporterHash();
    await saveIssue({
      id: crypto.randomUUID(),
      companySlug: company?.slug || "",
      companyName: company?.name || parsed.data.companyName,
      jobId: job?.id || "",
      jobTitle: job?.title || "",
      // For a known job, record its official link from our own data rather than trusting the form.
      jobUrl: job ? officialJobOverview(job) || parsed.data.jobUrl : parsed.data.jobUrl,
      pageUrl: job ? jobPath(job) : company ? companyPath(company.slug) : "",
      reasons: parsed.data.reasons,
      description: parsed.data.description,
      createdAt: new Date().toISOString(),
    }, hash);
    revalidatePath("/admin/issues");
    return { status: "saved", message: "Thanks for letting us know. Your issue has been recorded for review." };
  } catch (error) {
    console.error("Issue submission failed", error);
    return { status: "error", message: error instanceof Error && /^(Please wait|Please complete)/.test(error.message) ? error.message : "We couldn’t save your issue. Please try again." };
  }
}
