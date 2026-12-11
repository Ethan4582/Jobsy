"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import {
  deleteFeedback, deleteOverrides, featureStatuses, isLocal, issueStatuses, saveOverrides,
  setFeatureStatus, setIssueStatus, setSubmissionStatus, submissionStatuses,
} from "@/lib/admin/store";
import { getSubmissionQueue } from "@/lib/admin/feedback";
import {
  companyFields, companyFieldValue, diffOverrides, jobFields, jobFieldValue, parseContacts, type OverrideField,
} from "@/lib/jobs/overrides";
import { forgetSiteChrome, getCompanyBySlug, getJobById } from "@/lib/jobs/repository";

export type EditorState = { status: "idle" | "saved" | "unchanged" | "error"; message: string; field?: string };

function refresh() {
  forgetSiteChrome();
  revalidatePath("/", "layout");
}

/** Normalises one submitted value; returns an error message when it is not acceptable. */
function cleanValue(field: OverrideField, raw: string, current: string): { value: string } | { error: string } {
  const value = field.kind === "textarea" ? raw.replace(/\r\n/g, "\n").trim() : raw.replace(/[\u0000-\u001f]/g, " ").trim();
  if (value.length > field.maxLength) return { error: `${field.label} must be ${field.maxLength} characters or fewer.` };
  if (field.kind === "select" && !field.options!.includes(value)) return { error: `Choose a valid ${field.label.toLowerCase()}.` };
  if (field.kind === "url" && value) {
    try {
      const url = new URL(value);
      if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error();
    } catch {
      return { error: `${field.label} must be a full http(s) link.` };
    }
  }
  if (field.kind === "date") {
    if (!value) return { value: "" };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) return { error: `${field.label} must be a valid date.` };
    return { value: current.slice(0, 10) === value ? current : `${value}T00:00:00.000Z` };
  }
  if (field.key === "profile.contacts") {
    const contacts = parseContacts(value);
    if (value && !contacts.length) return { error: "Contacts must be a JSON list of { name, role, url } with https links." };
    return { value: contacts.length ? JSON.stringify(contacts) : "" };
  }
  return { value };
}

function collect(fields: readonly OverrideField[], form: FormData, current: Record<string, string>) {
  const submitted: Record<string, string> = {};
  for (const field of fields) {
    const raw = form.get(field.key);
    if (typeof raw !== "string") continue;
    const result = cleanValue(field, raw, current[field.key] || "");
    if ("error" in result) return { error: result.error, field: field.key };
    submitted[field.key] = result.value;
  }
  return { submitted };
}

export async function saveJob(_previous: EditorState, form: FormData): Promise<EditorState> {
  await requireAdmin();
  const job = await getJobById(String(form.get("id") || ""));
  if (!job) return { status: "error", message: "This job no longer exists." };
  const current = Object.fromEntries(jobFields.map((field) => [field.key, jobFieldValue(job, field.key)]));
  const result = collect(jobFields, form, current);
  if ("error" in result) return { status: "error", message: result.error!, field: result.field };
  const changes = diffOverrides("job", job.id, current, result.submitted, new Date().toISOString());
  if (!changes.length) return { status: "unchanged", message: "No changes to save." };
  await saveOverrides(changes);
  refresh();
  const edited = changes.filter((change) => change.field !== "closedAt" && change.field !== "descriptionSnippet").length;
  return { status: "saved", message: `Saved ${edited} ${edited === 1 ? "field" : "fields"}. Edits stay in place after future scans.` };
}

export async function saveCompany(_previous: EditorState, form: FormData): Promise<EditorState> {
  await requireAdmin();
  const company = await getCompanyBySlug(String(form.get("slug") || ""));
  if (!company) return { status: "error", message: "This company no longer exists." };
  const current = Object.fromEntries(companyFields.map((field) => [field.key, companyFieldValue(company, field.key)]));
  // Compare contacts in their stored (compact) form so formatting alone is not a change.
  if (current["profile.contacts"]) current["profile.contacts"] = JSON.stringify(parseContacts(current["profile.contacts"]));
  const result = collect(companyFields, form, current);
  if ("error" in result) return { status: "error", message: result.error!, field: result.field };
  if (!result.submitted.name) return { status: "error", message: "Company name cannot be empty.", field: "name" };
  const changes = diffOverrides("company", company.slug, current, result.submitted, new Date().toISOString());
  if (!changes.length) return { status: "unchanged", message: "No changes to save." };
  await saveOverrides(changes);
  refresh();
  return { status: "saved", message: `Saved ${changes.length} ${changes.length === 1 ? "field" : "fields"}. Edits stay in place after future scans.` };
}

const recordSchema = z.object({ recordType: z.enum(["job", "company"]), recordId: z.string().min(1).max(300), field: z.string().min(1).max(60) });

export async function resetField(form: FormData): Promise<void> {
  await requireAdmin();
  const parsed = recordSchema.safeParse({ recordType: form.get("recordType"), recordId: form.get("recordId"), field: form.get("field") });
  if (!parsed.success) return;
  await deleteOverrides(parsed.data.recordType, parsed.data.recordId, [parsed.data.field]);
  refresh();
}

export async function setJobOpenState(form: FormData): Promise<void> {
  await requireAdmin();
  const job = await getJobById(String(form.get("id") || ""));
  const status = form.get("status");
  if (!job || (status !== "open" && status !== "closed")) return;
  await saveOverrides(diffOverrides("job", job.id, { status: job.status }, { status }, new Date().toISOString()));
  refresh();
}

export async function updateIssue(form: FormData): Promise<void> {
  await requireAdmin();
  const parsed = z.object({
    id: z.string().min(1).max(100),
    status: z.enum(issueStatuses),
    note: z.string().max(500).default(""),
    closeJob: z.string().max(300).optional(),
  }).safeParse({ id: form.get("id"), status: form.get("status"), note: form.get("note") || "", closeJob: form.get("closeJob") || undefined });
  if (!parsed.success) return;
  if (parsed.data.closeJob) {
    const job = await getJobById(parsed.data.closeJob);
    if (job && job.status === "open") await saveOverrides(diffOverrides("job", job.id, { status: "open" }, { status: "closed" }, new Date().toISOString()));
  }
  await setIssueStatus(parsed.data.id, parsed.data.status, parsed.data.note);
  refresh();
}

export async function updateFeature(form: FormData): Promise<void> {
  await requireAdmin();
  const parsed = z.object({ id: z.string().min(1).max(100), status: z.enum(featureStatuses) }).safeParse({ id: form.get("id"), status: form.get("status") });
  if (!parsed.success) return;
  await setFeatureStatus(parsed.data.id, parsed.data.status);
  refresh();
}

function slugify(name: string): string {
  return name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

export async function updateSubmission(form: FormData): Promise<void> {
  await requireAdmin();
  const parsed = z.object({ id: z.string().min(1).max(100), status: z.enum(submissionStatuses), addToSources: z.literal("1").optional() })
    .safeParse({ id: form.get("id"), status: form.get("status"), addToSources: form.get("addToSources") || undefined });
  if (!parsed.success) return;
  // Local only: append the suggestion to the private source list used by `bun run scan`.
  if (parsed.data.addToSources && isLocal()) {
    const submission = (await getSubmissionQueue()).find((row) => row.id === parsed.data.id);
    if (submission) {
      const { readFile, writeFile } = await import("node:fs/promises");
      const path = "data/companies.json";
      let sources: Array<Record<string, unknown>> = [];
      try { sources = JSON.parse(await readFile(path, "utf8")); } catch { sources = []; }
      const slug = slugify(submission.companyName);
      if (slug && !sources.some((source) => source.slug === slug || source.careersUrl === submission.careersUrl)) {
        const link = submission.websiteOrLinkedinUrl;
        sources.push({
          name: submission.companyName,
          slug,
          careersUrl: submission.careersUrl,
          websiteUrl: link && !/linkedin\.com/i.test(link) ? link : "",
          linkedinUrl: link && /linkedin\.com/i.test(link) ? link : "",
        });
        await writeFile(path, `${JSON.stringify(sources, null, 2)}\n`);
      }
    }
  }
  await setSubmissionStatus(parsed.data.id, parsed.data.status);
  refresh();
}

export async function removeFeedback(form: FormData): Promise<void> {
  await requireAdmin();
  const parsed = z.object({ kind: z.enum(["issue", "feature", "submission"]), id: z.string().min(1).max(100) }).safeParse({ kind: form.get("kind"), id: form.get("id") });
  if (!parsed.success) return;
  await deleteFeedback(parsed.data.kind, parsed.data.id);
  refresh();
}
