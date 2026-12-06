"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { issueSchema, saveIssue } from "@/lib/issues";
import { getCompanyBySlug, getJobById } from "@/lib/jobs/repository";
export type IssueState = { status: "idle" | "error" | "saved"; message: string };

export async function raiseIssue(_previous: IssueState, form: FormData): Promise<IssueState> {
  if (form.get("website")) return { status: "error", message: "Unable to submit this form." };
  const parsed = issueSchema.safeParse({ companySlug: form.get("companySlug") || "", jobId: form.get("jobId") || "", reasons: form.getAll("reasons"), description: form.get("description") || "" });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message || "Check the form and try again." };
  const job = parsed.data.jobId ? await getJobById(parsed.data.jobId) : null;
  const slug = job?.companySlug || parsed.data.companySlug;
  const company = slug ? await getCompanyBySlug(slug) : null;
  if ((parsed.data.jobId && !job) || (slug && !company) || (job && parsed.data.companySlug && job.companySlug !== parsed.data.companySlug)) return { status: "error", message: "This job or company could not be found. Please open the issue form from its page again." };
  try {
    const requestHeaders = await headers();
    const address = requestHeaders.get("cf-connecting-ip") || requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`jobsy-issue:${address}`));
    const reporterHash = [...new Uint8Array(hash)].map(byte => byte.toString(16).padStart(2, "0")).join("");
    await saveIssue({ id: crypto.randomUUID(), companySlug: company?.slug || "", companyName: company?.name || "", jobId: job?.id || "", jobTitle: job?.title || "", reasons: parsed.data.reasons, description: parsed.data.description, createdAt: new Date().toISOString() }, reporterHash);
    revalidatePath("/admin/analytics");
    return { status: "saved", message: "Thanks for letting us know. Your issue has been recorded for review." };
  } catch (error) {
    console.error("Issue submission failed", error);
    return { status: "error", message: error instanceof Error && error.message.startsWith("Please wait") ? error.message : "We couldn’t save your issue. Please try again." };
  }
}
