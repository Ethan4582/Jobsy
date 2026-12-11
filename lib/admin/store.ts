import { getCloudflareContext } from "@opennextjs/cloudflare";
import { and, desc, eq, getTableColumns, sql } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { database as drizzleFor, type Database } from "@/lib/db/client";
import { companies, contentOverrides, featureRequests, issues, jobs, submissions } from "@/lib/db/schema";
import { fieldFor } from "@/lib/jobs/overrides";
import type { ContentOverride } from "@/lib/jobs/types";

/**
 * Persistence for admin edits and triage state.
 * `next dev` writes Git-ignored JSON files under data/; production writes D1.
 */
const OVERRIDES_PATH = "data/admin-overrides.local.json";
const STATE_PATH = "data/admin-state.local.json";

export const isLocal = () => process.env.NODE_ENV === "development";

async function readJson<T>(path: string, fallback: T): Promise<T> {
  if (!isLocal()) return fallback;
  const { readFile } = await import("node:fs/promises");
  try {
    return JSON.parse(await readFile(path, "utf8")) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return fallback;
    throw error;
  }
}

async function writeJson(path: string, value: unknown): Promise<void> {
  const { mkdir, rename, writeFile } = await import("node:fs/promises");
  await mkdir("data", { recursive: true });
  await writeFile(`${path}.tmp`, `${JSON.stringify(value, null, 2)}\n`);
  await rename(`${path}.tmp`, path);
}

export async function db(): Promise<Database> {
  const { env } = await getCloudflareContext({ async: true });
  return drizzleFor(env.DB);
}

/** Drizzle property for a SQL column name, from the table's own definition. */
function propertyFor(table: typeof jobs | typeof companies, column: string): string {
  const entry = Object.entries(getTableColumns(table)).find(([, definition]) => definition.name === column);
  if (!entry) throw new Error(`Unknown column: ${column}`);
  return entry[0];
}

/* ---------------- Content overrides ---------------- */

export async function readLocalOverrides(): Promise<ContentOverride[]> {
  return readJson<ContentOverride[]>(OVERRIDES_PATH, []);
}

export async function listOverrides(filter: { recordType?: ContentOverride["recordType"]; recordId?: string } = {}): Promise<ContentOverride[]> {
  let rows: ContentOverride[];
  if (isLocal()) rows = await readLocalOverrides();
  else {
    rows = (await (await db()).select().from(contentOverrides).orderBy(desc(contentOverrides.updatedAt)).limit(1000))
      .map((row) => ({ ...row, recordType: row.recordType as ContentOverride["recordType"] }));
  }
  return rows
    .filter((row) => (!filter.recordType || row.recordType === filter.recordType) && (!filter.recordId || row.recordId === filter.recordId))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

function columnFor(change: ContentOverride): string {
  if (change.field === "closedAt") return "closed_at";
  if (change.field === "descriptionSnippet") return "description_snippet";
  const field = fieldFor(change.recordType, change.field);
  if (!field) throw new Error(`Unknown ${change.recordType} field: ${change.field}`);
  return field.column;
}

/** Stores overrides and updates the live D1 row in the same batch. */
export async function saveOverrides(changes: ContentOverride[]): Promise<void> {
  if (!changes.length) return;
  if (isLocal()) {
    const existing = await readLocalOverrides();
    const key = (row: ContentOverride) => `${row.recordType}:${row.recordId}:${row.field}`;
    const next = new Map(existing.map((row) => [key(row), row]));
    for (const change of changes) next.set(key(change), change);
    await writeJson(OVERRIDES_PATH, [...next.values()]);
    return;
  }
  const database = await db();
  const statements: BatchItem<"sqlite">[] = [];
  for (const change of changes) {
    statements.push(database.insert(contentOverrides).values(change).onConflictDoUpdate({
      target: [contentOverrides.recordType, contentOverrides.recordId, contentOverrides.field],
      set: { value: change.value, updatedAt: change.updatedAt },
    }));
    const column = columnFor(change);
    if (change.recordType === "job") {
      statements.push(database.update(jobs).set({ [propertyFor(jobs, column)]: change.value }).where(eq(jobs.id, change.recordId)));
    } else if (column.startsWith("$.")) {
      // Profile fields live in a JSON column; contacts are stored as a JSON array.
      const value = change.field === "profile.contacts" ? sql`json(${change.value || "[]"})` : sql`${change.value}`;
      statements.push(database.update(companies)
        .set({ profileJson: sql`json_set(COALESCE(NULLIF(${companies.profileJson}, ''), '{}'), ${column}, ${value})` })
        .where(eq(companies.slug, change.recordId)));
    } else {
      statements.push(database.update(companies).set({ [propertyFor(companies, column)]: change.value }).where(eq(companies.slug, change.recordId)));
      if (change.field === "name") statements.push(database.update(jobs).set({ companyName: change.value }).where(eq(jobs.companySlug, change.recordId)));
    }
    if (change.recordType === "job" && change.field === "status") {
      statements.push(database.update(companies)
        .set({ openRoleCount: sql`(SELECT COUNT(*) FROM ${jobs} WHERE ${jobs.companySlug} = ${companies.slug} AND ${jobs.status} = 'open')` })
        .where(eq(companies.slug, sql`(SELECT ${jobs.companySlug} FROM ${jobs} WHERE ${jobs.id} = ${change.recordId})`)));
    }
  }
  await database.batch(statements as [BatchItem<"sqlite">, ...BatchItem<"sqlite">[]]);
}

/**
 * Removes overrides. Locally the scraped value returns immediately; in D1 the
 * row keeps the edited value until the next scan rewrites it from source.
 */
export async function deleteOverrides(recordType: ContentOverride["recordType"], recordId: string, fields: string[]): Promise<void> {
  const remove = new Set(fields);
  if (fields.includes("status")) remove.add("closedAt");
  if (fields.includes("description")) remove.add("descriptionSnippet");
  if (isLocal()) {
    const existing = await readLocalOverrides();
    await writeJson(OVERRIDES_PATH, existing.filter((row) => !(row.recordType === recordType && row.recordId === recordId && remove.has(row.field))));
    return;
  }
  const database = await db();
  const statements = [...remove].map((field) => database.delete(contentOverrides).where(and(
    eq(contentOverrides.recordType, recordType), eq(contentOverrides.recordId, recordId), eq(contentOverrides.field, field),
  )));
  const [first, ...rest] = statements;
  if (first) await database.batch([first, ...rest]);
}

/* ---------------- Triage state ---------------- */

export const issueStatuses = ["open", "resolved", "dismissed"] as const;
export type IssueStatus = (typeof issueStatuses)[number];
export const featureStatuses = ["new", "planned", "in_progress", "shipped", "declined"] as const;
export type FeatureStatus = (typeof featureStatuses)[number];
export const submissionStatuses = ["pending", "added", "rejected"] as const;
export type SubmissionStatus = (typeof submissionStatuses)[number];

interface LocalState {
  issues: Record<string, { status: IssueStatus; resolvedAt: string; note: string }>;
  features: Record<string, { status: FeatureStatus; updatedAt: string }>;
  submissions: Record<string, { status: SubmissionStatus; updatedAt: string }>;
  deleted: string[];
}

export async function readLocalState(): Promise<LocalState> {
  const state = await readJson<Partial<LocalState>>(STATE_PATH, {});
  return { issues: state.issues || {}, features: state.features || {}, submissions: state.submissions || {}, deleted: state.deleted || [] };
}

async function updateLocalState(update: (state: LocalState) => void): Promise<void> {
  const state = await readLocalState();
  update(state);
  await writeJson(STATE_PATH, state);
}

export async function setIssueStatus(id: string, status: IssueStatus, note: string): Promise<void> {
  const resolvedAt = status === "open" ? "" : new Date().toISOString();
  if (isLocal()) return updateLocalState((state) => { state.issues[id] = { status, resolvedAt, note }; });
  await (await db()).update(issues).set({ status, resolvedAt, adminNote: note }).where(eq(issues.id, id));
}

export async function setFeatureStatus(id: string, status: FeatureStatus): Promise<void> {
  const updatedAt = new Date().toISOString();
  if (isLocal()) return updateLocalState((state) => { state.features[id] = { status, updatedAt }; });
  await (await db()).update(featureRequests).set({ status, updatedAt }).where(eq(featureRequests.id, id));
}

export async function setSubmissionStatus(id: string, status: SubmissionStatus): Promise<void> {
  const updatedAt = new Date().toISOString();
  if (isLocal()) return updateLocalState((state) => { state.submissions[id] = { status, updatedAt }; });
  await (await db()).update(submissions).set({ status, updatedAt }).where(eq(submissions.id, id));
}

/** Permanently removes a feedback record (spam, duplicates, personal data). */
export async function deleteFeedback(kind: "issue" | "feature" | "submission", id: string): Promise<void> {
  if (isLocal()) return updateLocalState((state) => { if (!state.deleted.includes(id)) state.deleted.push(id); });
  const database = await db();
  if (kind === "issue") await database.delete(issues).where(eq(issues.id, id));
  else if (kind === "feature") await database.delete(featureRequests).where(eq(featureRequests.id, id));
  else await database.delete(submissions).where(eq(submissions.id, id));
}
