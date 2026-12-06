"use client";
import { FeedbackChallenge } from "@/components/feedback-challenge";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { raiseIssue, type IssueState } from "./actions";
const initial: IssueState = { status: "idle", message: "" };
export function IssueForm({ companySlug, companyName, jobId, jobTitle }: { companySlug: string; companyName: string; jobId: string; jobTitle: string }) {
  const [state, action, pending] = useActionState(raiseIssue, initial);
  if (state.status === "saved") return <p role="status" className="issue-success">{state.message}</p>;
  return <form action={action} className="issue-form">
    <input type="hidden" name="companySlug" value={companySlug} /><input type="hidden" name="jobId" value={jobId} />
    <div hidden aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
    <FieldGroup>
      {companyName ? <Field><FieldLabel htmlFor="issue-company">Company</FieldLabel><Input id="issue-company" value={companyName} readOnly /></Field> : null}
      {jobTitle ? <Field><FieldLabel htmlFor="issue-job">Job</FieldLabel><Input id="issue-job" value={jobTitle} readOnly /></Field> : null}
      <fieldset className="issue-reasons"><legend>What’s the issue?</legend><p id="issue-reason-help">Select all that apply, or leave a remark below.</p>{["Job expired", "Broken URL", "Other"].map(reason => <label key={reason} className="facet-checkbox"><input type="checkbox" name="reasons" value={reason} aria-describedby="issue-reason-help" /><span>{reason}</span></label>)}</fieldset>
      <Field><FieldLabel htmlFor="issue-description">Describe the issue</FieldLabel><Textarea id="issue-description" name="description" maxLength={2000} rows={5} placeholder="Tell us what happened, which link is broken, or anything else we should know." /></Field>
      {state.status === "error" ? <p role="alert" className="issue-error">{state.message}</p> : null}
      <FeedbackChallenge resetKey={state} />
      <Button type="submit" size="sm" className="apply-button feedback-submit" disabled={pending}>{pending ? "Sending…" : "Send issue"}</Button>
    </FieldGroup>
  </form>;
}
