import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CompanyRecord, NormalizedJob } from "@/lib/jobs/types";

const mocks = vi.hoisted(() => ({ saveIssue: vi.fn(), getJobById: vi.fn(), getCompanyBySlug: vi.fn() }));
vi.mock("@/lib/feedback-security", () => ({ reporterHash: vi.fn(async () => "hash"), verifyFeedbackChallenge: vi.fn(async () => undefined) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/jobs/repository", () => ({ getJobById: mocks.getJobById, getCompanyBySlug: mocks.getCompanyBySlug }));
vi.mock("@/lib/issues", async (original) => ({ ...(await original<typeof import("@/lib/issues")>()), saveIssue: mocks.saveIssue }));
import { raiseIssue } from "./actions";

const job = { id: "acme-42", companySlug: "acme", externalId: "42", title: "Backend Engineer", jobUrl: "https://jobs.acme.com/42", applyUrl: "" } as NormalizedJob;
const company = { slug: "acme", name: "Acme" } as CompanyRecord;
const form = (fields: Record<string, string | string[]>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) for (const item of [value].flat()) data.append(key, item);
  return data;
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getJobById.mockImplementation(async (id: string) => (id === job.id ? job : null));
  mocks.getCompanyBySlug.mockImplementation(async (slug: string) => (slug === company.slug ? company : null));
});

describe("raising an issue", () => {
  it("records the job's own link and identifiers, ignoring a tampered URL from the form", async () => {
    const result = await raiseIssue({ status: "idle", message: "" }, form({ jobId: "acme-42", companySlug: "acme", jobUrl: "https://evil.example/phish", reasons: "Broken URL", description: "" }));
    expect(result).toEqual(expect.objectContaining({ status: "saved" }));
    expect(mocks.saveIssue).toHaveBeenCalledWith(expect.objectContaining({
      jobId: "acme-42", jobTitle: "Backend Engineer", companySlug: "acme", companyName: "Acme",
      jobUrl: "https://jobs.acme.com/42", pageUrl: "/jobs/acme/42", reasons: ["Broken URL"], description: "",
    }), "hash");
  });

  it("keeps a pasted link and company name for reports made without a job", async () => {
    const result = await raiseIssue({ status: "idle", message: "" }, form({ jobId: "", companySlug: "", companyName: "Initech", jobUrl: "https://initech.example/careers/7", reasons: "Job expired" }));
    expect(result.status).toBe("saved");
    expect(mocks.saveIssue).toHaveBeenCalledWith(expect.objectContaining({ jobId: "", companyName: "Initech", jobUrl: "https://initech.example/careers/7", pageUrl: "", reasons: ["Job expired"] }), "hash");
  });

  it("rejects a report without a reason or with an unknown job", async () => {
    expect((await raiseIssue({ status: "idle", message: "" }, form({ jobId: "acme-42", companySlug: "acme", description: "It is broken" }))).status).toBe("error");
    expect((await raiseIssue({ status: "idle", message: "" }, form({ jobId: "missing", companySlug: "acme", reasons: "Other" }))).status).toBe("error");
    expect(mocks.saveIssue).not.toHaveBeenCalled();
  });
});
