import { requireAdmin } from "@/lib/admin-auth";
import Link from "next/link";
import { SearchIcon } from "lucide-react";
import { CompanyMark } from "@/components/company-mark";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getCompanies } from "@/lib/jobs/repository";

interface Props {
  searchParams: Promise<{ q?: string | string[] }>;
}

export default async function AdminCompaniesPage({ searchParams }: Props) {
  await requireAdmin();
  const query = (await searchParams).q;
  const value = (Array.isArray(query) ? query[0] : query)?.trim() || "";
  const companies = (await getCompanies()).filter((company) =>
    `${company.name} ${company.provider}`.toLowerCase().includes(value.toLowerCase()),
  );

  return (
    <>
      <header className="admin-page-heading">
        <div>
          <p className="eyebrow">Company records</p>
          <h1>Companies</h1>
          <p>Review company profiles, source platforms, and scan status.</p>
        </div>
        <Badge variant="secondary">Read-only</Badge>
      </header>
      <form className="admin-search" action="/admin/companies">
        <InputGroup>
          <InputGroupAddon><SearchIcon aria-hidden="true" /></InputGroupAddon>
          <InputGroupInput name="q" defaultValue={value} placeholder="Search by company or provider" />
          <InputGroupAddon align="inline-end"><InputGroupButton type="submit" variant="outline">Search</InputGroupButton></InputGroupAddon>
        </InputGroup>
      </form>
      {companies.length ? (
        <Table className="admin-table">
          <TableHeader><TableRow><TableHead>Company</TableHead><TableHead>Provider</TableHead><TableHead>Roles</TableHead><TableHead>Status</TableHead><TableHead><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader>
          <TableBody>
            {companies.map((company) => (
              <TableRow key={company.slug}>
                <TableCell><div className="admin-company-cell"><CompanyMark name={company.name} logoUrl={company.profile?.logoUrl} /><strong>{company.name}</strong></div></TableCell>
                <TableCell>{company.provider}</TableCell>
                <TableCell>{company.openRoleCount}</TableCell>
                <TableCell><Badge variant="secondary">{company.scanStatus}</Badge></TableCell>
                <TableCell><Button variant="outline" size="sm" render={<Link href={`/admin/companies/${company.slug}`} />}>Review</Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <Empty><EmptyHeader><EmptyTitle>No matching companies</EmptyTitle><EmptyDescription>No companies match “{value}”.</EmptyDescription></EmptyHeader></Empty>
      )}
    </>
  );
}
