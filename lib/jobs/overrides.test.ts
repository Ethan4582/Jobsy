import { describe, expect, it } from "vitest";
import { applyOverrides, diffOverrides, overrideReapplySql, parseContacts } from "./overrides";
import type { CompanyRecord, JobSnapshot, NormalizedJob } from "./types";

const company = { slug: "acme", name: "Acme", careersUrl: "https://jobs.example/acme", canonicalCareersUrl: "https://jobs.example/acme", websiteUrl: "", linkedinUrl: "", provider: "ashby", scanStatus: "ok", scanMessage: "", lastScannedAt: "", openRoleCount: 2, profile: { tagline: "Scanned" } } as CompanyRecord;
const job = (id: string, extra: Partial<NormalizedJob> = {}) => ({ id, companySlug: "acme", companyName: "Acme", title: `Role ${id}`, status: "open", closedAt: "", description: "", descriptionSnippet: "", ...extra }) as NormalizedJob;
const snapshot: JobSnapshot = { version: 1, generatedAt: "", companies: [company], jobs: [job("a"), job("b")] };
const at = "2026-12-10T00:00:00.000Z";

describe("content overrides", () => {
  it("applies job and company edits without mutating the snapshot and recounts open roles", () => {
    const result = applyOverrides(snapshot, [
      { recordType: "job", recordId: "a", field: "title", value: "Staff Engineer", updatedAt: at },
      { recordType: "job", recordId: "b", field: "status", value: "closed", updatedAt: at },
      { recordType: "company", recordId: "acme", field: "name", value: "Acme Labs", updatedAt: at },
      { recordType: "company", recordId: "acme", field: "profile.tagline", value: "Edited", updatedAt: at },
    ]);
    expect(result.jobs[0].title).toBe("Staff Engineer");
    expect(result.jobs[1]).toMatchObject({ status: "closed", closedAt: at, companyName: "Acme Labs" });
    expect(result.companies[0]).toMatchObject({ name: "Acme Labs", openRoleCount: 1, profile: { tagline: "Edited" } });
    expect(snapshot.jobs[0].title).toBe("Role a");
    expect(snapshot.companies[0].profile?.tagline).toBe("Scanned");
  });

  it("ignores unknown fields", () => {
    const result = applyOverrides(snapshot, [{ recordType: "job", recordId: "a", field: "sourceKey", value: "x", updatedAt: at }]);
    expect(result.jobs[0]).not.toHaveProperty("sourceKey");
  });

  it("only records changed fields and pins derived values", () => {
    const changes = diffOverrides("job", "a", { title: "Role a", status: "open", description: "" }, { title: "Role a", status: "closed", description: "## New **copy**" }, at);
    expect(changes.map((change) => change.field)).toEqual(["status", "description", "closedAt", "descriptionSnippet"]);
    expect(changes.find((change) => change.field === "closedAt")?.value).toBe(at);
    expect(changes.find((change) => change.field === "descriptionSnippet")?.value).toBe("New copy");
    expect(diffOverrides("job", "a", { title: "Same" }, { title: "Same" }, at)).toEqual([]);
  });

  it("keeps only well-formed https contacts", () => {
    expect(parseContacts('[{"name":"Ada","role":"Recruiter","url":"https://linkedin.com/in/ada"},{"name":"Bad","url":"javascript:alert(1)"}]'))
      .toEqual([{ name: "Ada", role: "Recruiter", url: "https://linkedin.com/in/ada" }]);
    expect(parseContacts("not json")).toEqual([]);
  });

  it("re-applies every editable column in D1 and recounts open roles last", () => {
    const sql = overrideReapplySql();
    expect(sql.some((statement) => statement.startsWith("UPDATE jobs SET title ="))).toBe(true);
    expect(sql.some((statement) => statement.includes("json_set") && statement.includes("'$.tagline'"))).toBe(true);
    expect(sql.at(-1)).toContain("open_role_count");
  });
});
