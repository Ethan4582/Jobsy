import { requireAdmin } from "@/lib/admin-auth";
import Link from "next/link";
import { AlertCircleIcon } from "lucide-react";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { adminIssueLabels, getAdminIssues, type AdminIssueCategory } from "@/lib/jobs/admin-issues";
import { getCompanies } from "@/lib/jobs/repository";

interface Props { searchParams: Promise<{ type?: string | string[] }> }

export default async function AdminLogsPage({ searchParams }: Props) {
  await requireAdmin();
  const rawType = (await searchParams).type;
  const selected = (Array.isArray(rawType) ? rawType[0] : rawType) as AdminIssueCategory | undefined;
  const allIssues = getAdminIssues(await getCompanies());
  const issues = selected ? allIssues.filter((issue) => issue.category === selected) : allIssues;
  const filters: Array<{ label: string; value?: AdminIssueCategory }> = [
    { label: "All" },
    ...Object.entries(adminIssueLabels).map(([value, label]) => ({ label, value: value as AdminIssueCategory })),
  ];

  return (
    <>
      <header className="admin-page-heading">
        <div>
          <p className="eyebrow">Review queue</p>
          <h1>Scan and content logs</h1>
          <p>Every row comes from current company data and points to a record that needs human review.</p>
        </div>
        <Badge variant="secondary">{allIssues.length} open</Badge>
      </header>
      <Tabs value={selected || "all"} className="admin-log-tabs">
        <TabsList aria-label="Log categories">
          {filters.map((filter) => (
            <TabsTrigger
              key={filter.label}
              value={filter.value || "all"}
              render={<Link href={filter.value ? `/admin/logs?type=${filter.value}` : "/admin/logs"} />}
            >
              {filter.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <div className="admin-log-list">
        {issues.map((issue) => (
          <Alert key={issue.id} className="admin-log-row" variant={issue.severity === "error" ? "destructive" : "default"}>
            <AlertCircleIcon aria-hidden="true" />
            <AlertTitle>{issue.title}</AlertTitle>
            <AlertDescription><Badge variant="secondary">{adminIssueLabels[issue.category]}</Badge> {issue.companyName} · {issue.detail}</AlertDescription>
            <AlertAction><Button variant="outline" size="sm" render={<Link href={`/admin/companies/${issue.companySlug}`} />}>Edit</Button></AlertAction>
          </Alert>
        ))}
        {issues.length === 0 ? <Empty><EmptyHeader><EmptyTitle>No open issues</EmptyTitle><EmptyDescription>No issues in this category.</EmptyDescription></EmptyHeader></Empty> : null}
      </div>
    </>
  );
}
