"use client";
import { FeedbackChallenge } from "@/components/feedback-challenge";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { issueReasonLabels, issueReasons } from "@/lib/issue-reasons";
import { raiseIssue, type IssueState } from "./actions";

const initial: IssueState = { status: "idle", message: "" };

/**
 * When opened from a job, the job, company and link arrive filled in and
 * read-only; the server re-derives them from the job ID on submit.
 */
export function IssueForm({ companySlug, companyName, jobId, jobTitle, jobUrl }: { companySlug: string; companyName: string; jobId: string; jobTitle: string; jobUrl: string }) {
  const [state, action, pending] = useActionState(raiseIssue, initial);
  if (state.status === "saved") return <p role="status" className="issue-success">{state.message}</p>;
  const known = Boolean(jobId);
  return <form action={action} className="issue-form">
    <input type="hidden" name="companySlug" value={companySlug} /><input type="hidden" name="jobId" value={jobId} />
    <div hidden aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
    <FieldGroup>
      {jobTitle ? <Field><FieldLabel htmlFor="issue-job">Job</FieldLabel><Input id="issue-job" value={jobTitle} readOnly /></Field> : null}
      <Field>
        <FieldLabel htmlFor="issue-company">Company</FieldLabel>
        {companySlug
          ? <Input id="issue-company" value={companyName} readOnly />
          : <Input id="issue-company" name="companyName" maxLength={120} placeholder="Which company is this about? (optional)" />}
      </Field>
      <Field>
        <FieldLabel htmlFor="issue-url">Job URL</FieldLabel>
        {known
          ? <Input id="issue-url" name="jobUrl" type="url" value={jobUrl} readOnly />
          : <Input id="issue-url" name="jobUrl" type="url" inputMode="url" maxLength={2000} placeholder="https://… the link that’s broken or expired (optional)" />}
      </Field>
      <fieldset className="issue-reasons">
        <legend>What’s the issue?</legend>
        {issueReasons.map(reason => <label key={reason} className="facet-checkbox"><input type="radio" name="reasons" value={reason} required /><span>{issueReasonLabels[reason]}</span></label>)}
      </fieldset>
      <Field><FieldLabel htmlFor="issue-description">Details <span className="issue-optional">(optional)</span></FieldLabel><Textarea id="issue-description" name="description" maxLength={2000} rows={5} placeholder="What did you see? For example: the page says the role is filled, or the link returns a 404." /></Field>
      {state.status === "error" ? <p role="alert" className="issue-error">{state.message}</p> : null}
      <FeedbackChallenge resetKey={state} />
      <Button type="submit" size="sm" className="apply-button feedback-submit" disabled={pending}>{pending ? "Sending…" : "Send report"}</Button>
    </FieldGroup>
  </form>;
}
