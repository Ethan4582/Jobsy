import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon, ExternalLinkIcon, RotateCcwIcon } from "lucide-react";
import { requireAdmin } from "@/lib/admin-auth";
import { getAdminJobs, getCompanyBySlug } from "@/lib/jobs/repository";
import { listOverrides } from "@/lib/admin/store";
import { companyFields, companyFieldValue } from "@/lib/jobs/overrides";
import { companyPath } from "@/lib/jobs/presentation";
import { resetField, saveCompany } from "@/app/admin/actions";
import { CompanyMark } from "@/components/company-mark";
import { Button } from "@/components/ui/button";
import { RecordEditor, type EditorGroup } from "@/components/admin/record-editor";
import { dateTime, PageHeader, Panel, StatusPill, timeAgo } from "@/components/admin/ui";

export const metadata = { title: "Edit company" };

const groups: EditorGroup[] = [
  { title: "Public profile", fields: [{ key: "name", wide: true }, { key: "profile.tagline", wide: true, hint: "One line shown beside the company on every job card." }, { key: "profile.description", hint: "Shown on the company page." }] },
  { title: "Links & logo", fields: [{ key: "websiteUrl" }, { key: "linkedinUrl" }, { key: "canonicalCareersUrl", wide: true }, { key: "profile.logoUrl", wide: true, hint: "A square or wide logo over https. It replaces the scanned logo." }] },
  { title: "Contacts", fields: [{ key: "profile.contacts", code: true, hint: "JSON list, for example [{ \"name\": \"Ada\", \"role\": \"Recruiter\", \"url\": \"https://www.linkedin.com/in/…\" }]. Leave empty to show none." }] },
];

export default async function AdminCompanyEditPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireAdmin();
  const company = await getCompanyBySlug((await params).slug);
  if (!company) notFound();
  const [overrides, jobs] = await Promise.all([listOverrides({ recordType: "company", recordId: company.slug }), getAdminJobs()]);
  const values = Object.fromEntries(companyFields.map((field) => [field.key, companyFieldValue(company, field.key)]));
  const labels = new Map(companyFields.map((field) => [field.key, field.label]));
  const companyJobs = jobs.filter((job) => job.companySlug === company.slug);

  return (
    <>
      <Link href="/admin/companies" className="adm-back"><ArrowLeftIcon aria-hidden="true" />All companies</Link>
      <PageHeader
        title={<span className="adm-entity-head"><CompanyMark name={company.name} logoUrl={company.profile?.logoUrl} /><span>{company.name}</span></span>}
        description={<span className="adm-title-meta"><span className="adm-tag">{company.provider}</span><StatusPill status={company.scanStatus} /><span>{company.openRoleCount} open roles</span></span>}
        actions={<>
          <Button variant="outline" render={<Link href={`/admin/jobs?company=${company.slug}`} />}>View roles</Button>
          <Button variant="outline" render={<Link href={companyPath(company.slug)} target="_blank" />}><ExternalLinkIcon aria-hidden="true" />Public page</Button>
        </>}
      />
      <div className="adm-grid adm-grid-editor">
        <Panel title="Company profile">
          <RecordEditor action={saveCompany} idName="slug" idValue={company.slug} fields={[...companyFields]} groups={groups} values={values} edited={overrides.map((row) => row.field)} />
        </Panel>
        <div className="adm-stack">
          <Panel title="Logo">
            <div className="adm-logo-preview"><CompanyMark name={company.name} logoUrl={company.profile?.logoUrl} size="lg" /></div>
            <p className="adm-prose" style={{ marginTop: 12 }}>Source: {company.profile?.logoSource || "scanner"}. Paste a new image link in <strong>Logo URL</strong> to replace it.</p>
          </Panel>
          <Panel title="Edits" info="Fields you changed. They stay in place when the scanner runs again.">
            {overrides.length ? (
              <ul className="adm-edits">
                {overrides.map((row) => (
                  <li key={row.field}>
                    <div><strong>{labels.get(row.field) || row.field}</strong><p title={row.value}>{row.value || "Empty"}</p><small>{timeAgo(row.updatedAt)}</small></div>
                    <form action={resetField}>
                      <input type="hidden" name="recordType" value="company" />
                      <input type="hidden" name="recordId" value={company.slug} />
                      <input type="hidden" name="field" value={row.field} />
                      <button className="adm-row-link" data-icon type="submit" aria-label={`Revert ${labels.get(row.field)} to the scanned value`} title="Revert to scanned value"><RotateCcwIcon aria-hidden="true" /></button>
                    </form>
                  </li>
                ))}
              </ul>
            ) : <p className="adm-empty-line">No manual edits yet.</p>}
          </Panel>
          <Panel title="Scan">
            <dl className="adm-facts">
              <div><dt>Status</dt><dd><StatusPill status={company.scanStatus} /></dd></div>
              <div><dt>Last scanned</dt><dd>{dateTime(company.lastScannedAt)}</dd></div>
              {company.scanMessage ? <div><dt>Message</dt><dd>{company.scanMessage}</dd></div> : null}
              <div><dt>Roles tracked</dt><dd className="adm-num">{companyJobs.length} ({companyJobs.filter((job) => job.status === "open").length} open)</dd></div>
              <div><dt>Careers source</dt><dd><a href={company.careersUrl} target="_blank" rel="noreferrer">Open</a></dd></div>
            </dl>
          </Panel>
        </div>
      </div>
    </>
  );
}
