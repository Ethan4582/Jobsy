import { requireAdmin } from "@/lib/admin-auth";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ImageUpIcon } from "lucide-react";
import { CompanyMark } from "@/components/company-mark";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getCompanyBySlug } from "@/lib/jobs/repository";

export default async function AdminCompanyEditPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireAdmin();
  const company = await getCompanyBySlug((await params).slug);
  if (!company) notFound();

  return (
    <>
      <Link href="/admin/companies" className="admin-back">
        Companies
      </Link>
      <header className="admin-page-heading admin-edit-heading">
        <div>
          <p className="eyebrow">Company profile</p>
          <h1>{company.name}</h1>
          <p>Read-only preview. Profile editing and logo uploads are not connected yet.</p>
        </div>
        <Button disabled>Save changes</Button>
      </header>
      <fieldset disabled className="admin-edit-grid">
        <Card className="admin-form-section">
          <CardHeader><CardTitle>Public profile</CardTitle></CardHeader>
          <CardContent>
            <FieldGroup className="admin-fields two-column">
              <Field><FieldLabel>Name</FieldLabel><Input defaultValue={company.name} /></Field>
              <Field data-disabled><FieldLabel>Provider</FieldLabel><Input defaultValue={company.provider} disabled /></Field>
              <Field className="full-field"><FieldLabel>Tagline</FieldLabel><Input defaultValue={company.profile?.tagline || ""} placeholder="Add a one-line description" /></Field>
              <Field className="full-field"><FieldLabel>Description</FieldLabel><Textarea defaultValue={company.profile?.description || ""} rows={7} /></Field>
            </FieldGroup>
          </CardContent>
        </Card>
        <Card className="admin-logo-panel">
          <CardHeader><CompanyMark name={company.name} logoUrl={company.profile?.logoUrl} size="lg" /><CardTitle>Company logo</CardTitle><CardDescription>Current logo from the company source. Uploads will be available when media storage is connected.</CardDescription></CardHeader>
          <CardContent><Field><FieldLabel><ImageUpIcon aria-hidden="true" />Choose image</FieldLabel><Input type="file" disabled accept="image/png,image/jpeg,image/webp,image/svg+xml" /></Field></CardContent>
        </Card>
        <Card className="admin-form-section admin-links-section">
          <CardHeader><CardTitle>Company links</CardTitle></CardHeader>
          <CardContent><FieldGroup className="admin-fields">
            <Field><FieldLabel>Website</FieldLabel><Input type="url" defaultValue={company.websiteUrl} /></Field>
            <Field><FieldLabel>LinkedIn</FieldLabel><Input type="url" defaultValue={company.linkedinUrl} /></Field>
            <Field><FieldLabel>Career portal</FieldLabel><Input type="url" defaultValue={company.canonicalCareersUrl} /></Field>
          </FieldGroup></CardContent>
        </Card>
        <Card className="admin-form-section admin-contacts-section">
          <CardHeader><CardTitle>Contacts</CardTitle></CardHeader>
          <CardContent>
            {company.profile?.contacts?.length ? <FieldSet><FieldLegend>LinkedIn contacts</FieldLegend><FieldGroup className="admin-contact-fields">{company.profile.contacts.map((contact) => (
              <FieldGroup key={contact.url} className="admin-contact-row">
                <Field><FieldLabel>Name</FieldLabel><Input defaultValue={contact.name} /></Field>
                <Field><FieldLabel>LinkedIn</FieldLabel><Input type="url" defaultValue={contact.url} /></Field>
              </FieldGroup>
            ))}</FieldGroup></FieldSet> : <Empty><EmptyHeader><EmptyTitle>No contacts added</EmptyTitle><EmptyDescription>Add LinkedIn contacts when the write flow is connected.</EmptyDescription></EmptyHeader></Empty>}
          </CardContent>
        </Card>
      </fieldset>
    </>
  );
}
