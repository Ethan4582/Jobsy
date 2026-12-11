import "server-only";
import { getFeatureRequests, type FeatureRequest } from "@/lib/feature-requests";
import { getIssues, type RaisedIssue } from "@/lib/issues";
import { localSubmissions } from "@/lib/submissions";
import type { CompanySubmission } from "@/lib/jobs/types";
import { db, isLocal, readLocalState, type FeatureStatus, type IssueStatus, type SubmissionStatus } from "@/lib/admin/store";
import { count, desc, eq, sql } from "drizzle-orm";
import { featureRequests, issues as issueTable, submissions as submissionTable } from "@/lib/db/schema";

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
  const rows = await (await db()).select().from(issueTable)
    .orderBy(sql`CASE ${issueTable.status} WHEN 'open' THEN 0 ELSE 1 END`, desc(issueTable.createdAt)).limit(300);
  return rows.map((row) => ({
    id: row.id, companySlug: row.companySlug, companyName: row.companyName, jobId: row.jobId, jobTitle: row.jobTitle,
    jobUrl: row.jobUrl, pageUrl: row.pageUrl, reasons: JSON.parse(row.reasonsJson) as string[], description: row.description,
    createdAt: row.createdAt, status: row.status as IssueStatus, resolvedAt: row.resolvedAt, note: row.adminNote,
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
  const rows = await (await db()).select({
    id: featureRequests.id, title: featureRequests.title, description: featureRequests.description,
    createdAt: featureRequests.createdAt, status: featureRequests.status, updatedAt: featureRequests.updatedAt,
  }).from(featureRequests).orderBy(sql`CASE ${featureRequests.status} WHEN 'new' THEN 0 ELSE 1 END`, desc(featureRequests.createdAt)).limit(300);
  return rows.map((row) => ({ ...row, status: row.status as FeatureStatus }));
}

export async function getSubmissionQueue(): Promise<QueuedSubmission[]> {
  if (isLocal()) {
    const [rows, state] = await Promise.all([localSubmissions(), readLocalState()]);
    return rows
      .filter((row) => !state.deleted.includes(row.id))
      .map(({ reporterHash, ...row }) => { void reporterHash; return { ...row, ...(state.submissions[row.id] ?? { status: "pending" as SubmissionStatus, updatedAt: "" }) }; })
      .sort(openFirst("pending", (row) => row.submittedAt));
  }
  const rows = await (await db()).select({
    id: submissionTable.id, careersUrl: submissionTable.careersUrl, companyName: submissionTable.companyName, websiteOrLinkedinUrl: submissionTable.websiteOrLinkedinUrl,
    context: submissionTable.context, submittedAt: submissionTable.submittedAt, status: submissionTable.status, updatedAt: submissionTable.updatedAt,
  }).from(submissionTable).orderBy(sql`CASE ${submissionTable.status} WHEN 'pending' THEN 0 ELSE 1 END`, desc(submissionTable.submittedAt)).limit(300);
  return rows.map((row) => ({ ...row, status: row.status as SubmissionStatus }));
}

export interface InboxCounts { issues: number; features: number; submissions: number }

/** Open items per queue for the admin navigation; on D1 these are three indexed counts. */
export async function getInboxCounts(): Promise<InboxCounts> {
  if (!isLocal()) {
    const database = await db();
    const [[openIssues], [newFeatures], [pending]] = await Promise.all([
      database.select({ total: count() }).from(issueTable).where(eq(issueTable.status, "open")),
      database.select({ total: count() }).from(featureRequests).where(eq(featureRequests.status, "new")),
      database.select({ total: count() }).from(submissionTable).where(eq(submissionTable.status, "pending")),
    ]);
    return { issues: openIssues?.total ?? 0, features: newFeatures?.total ?? 0, submissions: pending?.total ?? 0 };
  }
  const [issues, features, submissions] = await Promise.all([getIssueQueue(), getFeatureQueue(), getSubmissionQueue()]);
  return {
    issues: issues.filter((row) => row.status === "open").length,
    features: features.filter((row) => row.status === "new").length,
    submissions: submissions.filter((row) => row.status === "pending").length,
  };
}
