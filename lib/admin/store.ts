import { getCloudflareContext } from "@opennextjs/cloudflare";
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

export async function db(): Promise<D1Database> {
  const { env } = await getCloudflareContext({ async: true });
  return env.DB;
}

/* ---------------- Content overrides ---------------- */

export async function readLocalOverrides(): Promise<ContentOverride[]> {
  return readJson<ContentOverride[]>(OVERRIDES_PATH, []);
}

interface OverrideRow { record_type: ContentOverride["recordType"]; record_id: string; field: string; value: string; updated_at: string }

export async function listOverrides(filter: { recordType?: ContentOverride["recordType"]; recordId?: string } = {}): Promise<ContentOverride[]> {
  let rows: ContentOverride[];
  if (isLocal()) rows = await readLocalOverrides();
  else {
    const result = await (await db()).prepare("SELECT record_type, record_id, field, value, updated_at FROM content_overrides ORDER BY updated_at DESC LIMIT 1000").all<OverrideRow>();
    rows = result.results.map((row) => ({ recordType: row.record_type, recordId: row.record_id, field: row.field, value: row.value, updatedAt: row.updated_at }));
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
  const statements: D1PreparedStatement[] = [];
  for (const change of changes) {
    statements.push(database.prepare(`INSERT INTO content_overrides (record_type, record_id, field, value, updated_at) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(record_type, record_id, field) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`)
      .bind(change.recordType, change.recordId, change.field, change.value, change.updatedAt));
    const column = columnFor(change);
    if (change.recordType === "job") {
      statements.push(database.prepare(`UPDATE jobs SET ${column} = ? WHERE id = ?`).bind(change.value, change.recordId));
    } else if (column.startsWith("$.")) {
      const value = change.field === "profile.contacts" ? change.value || "[]" : change.value;
      statements.push(change.field === "profile.contacts"
        ? database.prepare(`UPDATE companies SET profile_json = json_set(COALESCE(NULLIF(profile_json, ''), '{}'), '${column}', json(?)) WHERE slug = ?`).bind(value, change.recordId)
        : database.prepare(`UPDATE companies SET profile_json = json_set(COALESCE(NULLIF(profile_json, ''), '{}'), '${column}', ?) WHERE slug = ?`).bind(value, change.recordId));
    } else {
      statements.push(database.prepare(`UPDATE companies SET ${column} = ? WHERE slug = ?`).bind(change.value, change.recordId));
      if (change.field === "name") statements.push(database.prepare("UPDATE jobs SET company_name = ? WHERE company_slug = ?").bind(change.value, change.recordId));
    }
    if (change.recordType === "job" && change.field === "status") {
      statements.push(database.prepare(`UPDATE companies SET open_role_count = (SELECT COUNT(*) FROM jobs WHERE jobs.company_slug = companies.slug AND jobs.status = 'open')
        WHERE slug = (SELECT company_slug FROM jobs WHERE id = ?)`).bind(change.recordId));
    }
  }
  await database.batch(statements);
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
  await database.batch([...remove].map((field) => database
    .prepare("DELETE FROM content_overrides WHERE record_type = ? AND record_id = ? AND field = ?")
    .bind(recordType, recordId, field)));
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
  await (await db()).prepare("UPDATE issues SET status = ?, resolved_at = ?, admin_note = ? WHERE id = ?").bind(status, resolvedAt, note, id).run();
}

export async function setFeatureStatus(id: string, status: FeatureStatus): Promise<void> {
  const updatedAt = new Date().toISOString();
  if (isLocal()) return updateLocalState((state) => { state.features[id] = { status, updatedAt }; });
  await (await db()).prepare("UPDATE feature_requests SET status = ?, updated_at = ? WHERE id = ?").bind(status, updatedAt, id).run();
}

export async function setSubmissionStatus(id: string, status: SubmissionStatus): Promise<void> {
  const updatedAt = new Date().toISOString();
  if (isLocal()) return updateLocalState((state) => { state.submissions[id] = { status, updatedAt }; });
  await (await db()).prepare("UPDATE submissions SET status = ?, updated_at = ? WHERE id = ?").bind(status, updatedAt, id).run();
}

/** Permanently removes a feedback record (spam, duplicates, personal data). */
export async function deleteFeedback(kind: "issue" | "feature" | "submission", id: string): Promise<void> {
  if (isLocal()) return updateLocalState((state) => { if (!state.deleted.includes(id)) state.deleted.push(id); });
  const table = kind === "issue" ? "issues" : kind === "feature" ? "feature_requests" : "submissions";
  await (await db()).prepare(`DELETE FROM ${table} WHERE id = ?`).bind(id).run();
}
