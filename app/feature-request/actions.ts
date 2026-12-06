"use server";
import { revalidatePath } from "next/cache";
import { featureRequestSchema, saveFeatureRequest } from "@/lib/feature-requests";
import { reporterHash, verifyFeedbackChallenge } from "@/lib/feedback-security";
export type FeatureState = { status: "idle" | "saved" | "error"; message: string };
export async function requestFeature(_previous: FeatureState, form: FormData): Promise<FeatureState> {
  if (form.get("website")) return { status: "error", message: "Unable to submit this form." };
  const parsed = featureRequestSchema.safeParse({ title: form.get("title"), description: form.get("description") });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message || "Check your request." };
  try {
    await verifyFeedbackChallenge(form);
    await saveFeatureRequest({ ...parsed.data, id: crypto.randomUUID(), createdAt: new Date().toISOString() }, await reporterHash());
    revalidatePath("/admin/features");
    return { status: "saved", message: "Thanks for sharing your idea. Your request is ready for review." };
  } catch (error) { return { status: "error", message: error instanceof Error && /^(Please wait|Please complete)/.test(error.message) ? error.message : "We couldn’t save your request. Please try again." }; }
}
