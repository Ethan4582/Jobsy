"use server";

import { z } from "zod";
import { companyPath } from "@/lib/jobs/presentation";
import { getCompanies } from "@/lib/jobs/repository";
import { reporterHash, verifyFeedbackChallenge } from "@/lib/feedback-security";
import { boardKey, saveSubmission } from "@/lib/submissions";
import { revalidatePath } from "next/cache";

const SUPPORTED_HOSTS: { label: string; test: RegExp }[] = [
  { label: "Ashby", test: /ashbyhq\.com/i },
  { label: "Greenhouse", test: /greenhouse\.io|grnh\.se/i },
  { label: "Lever", test: /lever\.co/i },
  { label: "Keka", test: /keka\.com/i },
  { label: "Gem", test: /gem\.com/i },
];

export type SubmitState = {
  status: "idle" | "exists" | "unsupported" | "invalid" | "received" | "error";
  message: string;
  companyHref?: string;
};

const schema = z.object({
  careersUrl: z.string().trim().url("Enter a valid careers URL."),
  companyName: z.string().trim().min(2, "Enter the company name.").max(120),
  link: z.string().trim().max(300).optional().or(z.literal("")),
  context: z.string().trim().max(500).optional().or(z.literal("")),
});

export async function submitCompany(
  _prev: SubmitState,
  formData: FormData,
): Promise<SubmitState> {
  if (formData.get("website")) return { status: "invalid", message: "Unable to submit this form." };
  const parsed = schema.safeParse({
    careersUrl: formData.get("careersUrl"),
    companyName: formData.get("companyName"),
    link: formData.get("link"),
    context: formData.get("context"),
  });
  if (!parsed.success) {
    return {
      status: "invalid",
      message: parsed.error.issues[0]?.message || "Please check the form and try again.",
    };
  }
  const { careersUrl, companyName } = parsed.data;

  // 1) Already tracked? Resolve by careers board or company name.
  const board = boardKey(careersUrl);
  const companies = await getCompanies();
  const existing = companies.find((company) => {
    const sameBoard = board && [company.careersUrl, company.canonicalCareersUrl].some((url) => boardKey(url) === board);
    const sameName = company.name.toLowerCase() === companyName.toLowerCase();
    return sameBoard || sameName;
  });
  if (existing) {
    return {
      status: "exists",
      message: `${existing.name} is already on Jobsy — see their open roles.`,
      companyHref: companyPath(existing.slug),
    };
  }

  // 2) Supported platform?
  const supported = SUPPORTED_HOSTS.some((entry) => entry.test.test(careersUrl));
  if (!supported) {
    return {
      status: "unsupported",
      message:
        "We only track Ashby, Greenhouse, Lever, Keka, and Gem career pages. Please submit a link from one of those.",
    };
  }

  // 3) New + supported → queue for admin review.
  try {
    await verifyFeedbackChallenge(formData);
    await saveSubmission({
      id: crypto.randomUUID(),
      careersUrl,
      companyName,
      websiteOrLinkedinUrl: parsed.data.link || "",
      context: parsed.data.context || "",
      submittedAt: new Date().toISOString(),
    }, await reporterHash());
    revalidatePath("/admin/submissions");
  } catch (error) {
    console.error("Company suggestion failed", error);
    return {
      status: "error",
      message: error instanceof Error && /^(Please wait|Please complete)/.test(error.message) ? error.message : "We couldn’t save your suggestion. Please try again.",
    };
  }
  return {
    status: "received",
    message:
      "Thanks! We’ll review it and add the company on the next scan. No account needed.",
  };
}
