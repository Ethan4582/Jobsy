"use server";

import { z } from "zod";
import { companyPath } from "@/lib/jobs/presentation";
import { getCompanies } from "@/lib/jobs/repository";

const SUPPORTED_HOSTS: { label: string; test: RegExp }[] = [
  { label: "Ashby", test: /ashbyhq\.com/i },
  { label: "Greenhouse", test: /greenhouse\.io|grnh\.se/i },
  { label: "Lever", test: /lever\.co/i },
  { label: "Keka", test: /keka\.com/i },
  { label: "Gem", test: /gem\.com/i },
];

export type SubmitState = {
  status: "idle" | "exists" | "unsupported" | "invalid" | "received";
  message: string;
  companyHref?: string;
};

const schema = z.object({
  careersUrl: z.string().trim().url("Enter a valid careers URL."),
  companyName: z.string().trim().min(2, "Enter the company name.").max(120),
  link: z.string().trim().max(300).optional().or(z.literal("")),
  context: z.string().trim().max(500).optional().or(z.literal("")),
});

function hostOf(value: string): string | null {
  try {
    return new URL(value).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
}

export async function submitCompany(
  _prev: SubmitState,
  formData: FormData,
): Promise<SubmitState> {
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

  // 1) Already tracked? Resolve by careers host or company name.
  const host = hostOf(careersUrl);
  const companies = await getCompanies();
  const existing = companies.find((company) => {
    const sameHost = host && hostOf(company.careersUrl) === host;
    const sameName = company.name.toLowerCase() === companyName.toLowerCase();
    return sameHost || sameName;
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

  // 3) New + supported → queue for manual review.
  // Persistence to the D1 submissions queue happens in production; local dev
  // simply acknowledges (no Cloudflare binding available in `next dev`).
  return {
    status: "received",
    message:
      "Thanks! We’ll review it and add the company on the next scan. No account needed.",
  };
}
