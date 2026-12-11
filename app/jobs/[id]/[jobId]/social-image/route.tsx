/* eslint-disable @next/next/no-img-element -- ImageResponse renders raw image nodes, not next/image. */
import { ogLogoData } from "@/lib/og-assets";
import { ImageResponse } from "next/og";
import { getJobByCompanyAndExternalId, getCompanyBySlug } from "@/lib/jobs/repository";
import { compactSalary } from "@/lib/jobs/salary";
import { locationLabel } from "@/lib/jobs/presentation";
import { getSiteOrigin } from "@/lib/site-origin";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string; jobId: string }> }) {
  const { id, jobId } = await params;
  const job = await getJobByCompanyAndExternalId(id, jobId);
  if (!job) return new Response("Job not found", { status: 404 });
  const origin = await getSiteOrigin();
  const company = await getCompanyBySlug(job.companySlug);
  const [companyLogo, jobsyLogo] = await Promise.all([ogLogoData(company?.profile?.logoUrl), ogLogoData(new URL("/jobsy-logo.png", _request.url).href)]);
  const metadata = [job.employmentType !== "Unknown" ? job.employmentType : "", job.locationType !== "Unknown" ? job.locationType : "", job.experience, compactSalary(job.salary || "")].filter(Boolean);
  const location = locationLabel(job.locationRaw, job.locationType);
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", padding: "52px 58px", background: "#f3f2ee", color: "#1b1a18", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 120, height: 70, background: "#ffffff", color: "#1b1a18", borderRadius: 12, fontSize: 30, fontWeight: 700 }}>{companyLogo ? <img src={companyLogo} alt="" width={112} height={64} style={{ objectFit: "contain" }} /> : job.companyName.slice(0, 1).toUpperCase()}</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}><div style={{ display: "flex", fontSize: 30, fontWeight: 700 }}>{job.companyName}</div><div style={{ display: "flex", fontSize: 18, color: "#6d6a63" }}>{company?.websiteUrl ? company.websiteUrl.replace(/^https?:\/\/(?:www\.)?/, "").split("/")[0] : "Company career listing"}</div></div>
        </div>
        <div style={{ display: "flex", fontSize: 18, color: "#6d6a63" }}>{job.status === "closed" ? "Listing closed" : "Open role"}</div>
      </div>
      <div style={{ display: "flex", marginTop: 54, fontSize: job.title.length > 75 ? 38 : job.title.length > 45 ? 46 : 54, fontWeight: 700, lineHeight: 1.15, maxHeight: 180, overflow: "hidden" }}>{job.title}</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 28 }}>{metadata.map((value, index) => <div key={index} style={{ display: "flex", padding: "10px 16px", border: "1px solid #e2e0da", borderRadius: 7, background: "#fbfaf8", fontSize: 21 }}>{value}</div>)}</div>
      {location ? <div style={{ display: "flex", fontSize: 22, marginTop: 20, color: "#3a3935", maxHeight: 54, overflow: "hidden" }}>{location}</div> : null}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "auto", paddingTop: 22, borderTop: "1px solid #e2e0da" }}><div style={{ display: "flex", fontSize: 18, color: "#6d6a63" }}>Find your next role, straight from the source.</div><div style={{ display: "flex", alignItems: "center", gap: 12 }}><div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, borderRadius: 7, background: "#1b1a18", color: "#fbfaf8", fontWeight: 700, fontSize: 23 }}>{jobsyLogo ? <img src={jobsyLogo} alt="" width={44} height={44} /> : "J"}</div><div style={{ display: "flex", flexDirection: "column", gap: 3 }}><div style={{ display: "flex", fontSize: 24, fontWeight: 700 }}>Jobsy</div><div style={{ display: "flex", fontSize: 18, color: "#3a3935" }}>{origin}</div></div></div></div>
    </div>, { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=300, s-maxage=3600" } },
  );
}
