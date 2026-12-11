import "server-only";
import { getFeatureRequests, type FeatureRequest } from "@/lib/feature-requests";
import { getIssues, type RaisedIssue } from "@/lib/issues";
import { localSubmissions } from "@/lib/submissions";
import type { CompanySubmission } from "@/lib/jobs/types";
import { db, isLocal, readLocalState, type FeatureStatus, type IssueStatus, type SubmissionStatus } from "@/lib/admin/store";

export interface QueuedIssue extends RaisedIssue { status: IssueStatus; resolvedAt: string; note: string }
export interface QueuedFeature extends FeatureRequest { status: FeatureStatus; updatedAt: string }
export interface QueuedSubmission extends CompanySubmission { status: SubmissionStatus; updatedAt: string }

const openFirst = <T extends { status: string }>(open: string, by: (row: T) => string) => (a: T, b: T) =>
  Number(a.status !== open) - Number(b.status !== open) || by(b).localeCompare(by(a));

export async function getIssueQueue(): Promise<QueuedIssue[]> {
  if (isLocal()) {
    const [issues, state] = await Promise.all([getIssues(), readLocalState()]);
    return issues
      .filter((issue) => !state.deleted.includes(issue.id))
      .map((issue) => ({ ...issue, ...(state.issues[issue.id] ?? { status: "open" as IssueStatus, resolvedAt: "", note: "" }) }))
      .sort(openFirst("open", (row) => row.createdAt));
  }
  const result = await (await db()).prepare(`SELECT id, company_slug, company_name, job_id, job_title, reasons_json, description, created_at, status, resolved_at, admin_note
    FROM issues ORDER BY CASE status WHEN 'open' THEN 0 ELSE 1 END, created_at DESC LIMIT 300`)
    .all<{ id: string; company_slug: string; company_name: string; job_id: string; job_title: string; reasons_json: string; description: string; created_at: string; status: IssueStatus; resolved_at: string; admin_note: string }>();
  return result.results.map((row) => ({
    id: row.id, companySlug: row.company_slug, companyName: row.company_name, jobId: row.job_id, jobTitle: row.job_title,
    reasons: JSON.parse(row.reasons_json) as string[], description: row.description, createdAt: row.created_at,
    status: row.status, resolvedAt: row.resolved_at, note: row.admin_note,
  }));
}

export async function getFeatureQueue(): Promise<QueuedFeature[]> {
  if (isLocal()) {
    const [requests, state] = await Promise.all([getFeatureRequests(), readLocalState()]);
    return requests
      .filter((request) => !state.deleted.includes(request.id))
      .map((request) => ({ ...request, ...(state.features[request.id] ?? { status: "new" as FeatureStatus, updatedAt: "" }) }))
      .sort(openFirst("new", (row) => row.createdAt));
  }
  const result = await (await db()).prepare(`SELECT id, title, description, created_at AS createdAt, status, updated_at AS updatedAt
    FROM feature_requests ORDER BY CASE status WHEN 'new' THEN 0 ELSE 1 END, created_at DESC LIMIT 300`).all<QueuedFeature>();
  return result.results;
}

export async function getSubmissionQueue(): Promise<QueuedSubmission[]> {
  if (isLocal()) {
    const [rows, state] = await Promise.all([localSubmissions(), readLocalState()]);
    return rows
      .filter((row) => !state.deleted.includes(row.id))
      .map(({ reporterHash, ...row }) => { void reporterHash; return { ...row, ...(state.submissions[row.id] ?? { status: "pending" as SubmissionStatus, updatedAt: "" }) }; })
      .sort(openFirst("pending", (row) => row.submittedAt));
  }
  const result = await (await db()).prepare(`SELECT id, careers_url, company_name, website_or_linkedin_url, context, submitted_at, status, updated_at
    FROM submissions ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END, submitted_at DESC LIMIT 300`)
    .all<{ id: string; careers_url: string; company_name: string; website_or_linkedin_url: string; context: string; submitted_at: string; status: SubmissionStatus; updated_at: string }>();
  return result.results.map((row) => ({
    id: row.id, careersUrl: row.careers_url, companyName: row.company_name, websiteOrLinkedinUrl: row.website_or_linkedin_url,
    context: row.context, submittedAt: row.submitted_at, status: row.status, updatedAt: row.updated_at,
  }));
}

export interface InboxCounts { issues: number; features: number; submissions: number }

export async function getInboxCounts(): Promise<InboxCounts> {
  const [issues, features, submissions] = await Promise.all([getIssueQueue(), getFeatureQueue(), getSubmissionQueue()]);
  return {
    issues: issues.filter((row) => row.status === "open").length,
    features: features.filter((row) => row.status === "new").length,
    submissions: submissions.filter((row) => row.status === "pending").length,
  };
}
