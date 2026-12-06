"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FeedbackChallenge } from "@/components/feedback-challenge";
import { requestFeature, type FeatureState } from "./actions";
const initial: FeatureState = { status: "idle", message: "" };
export function FeatureForm() {
  const [state, action, pending] = useActionState(requestFeature, initial);
  if (state.status === "saved") return <p role="status" className="issue-success">{state.message}</p>;
  return <form action={action} className="issue-form"><div hidden aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div><FieldGroup>
    <Field><FieldLabel htmlFor="feature-title">Your idea</FieldLabel><Input id="feature-title" name="title" minLength={5} maxLength={120} required placeholder="What would make Jobsy better?" /></Field>
    <Field><FieldLabel htmlFor="feature-description">Tell us more</FieldLabel><Textarea id="feature-description" name="description" minLength={15} maxLength={2000} rows={5} required placeholder="Describe what you’d like to do and how it would help." /></Field>
    <FeedbackChallenge resetKey={state} />{state.status === "error" ? <p role="alert" className="issue-error">{state.message}</p> : null}
    <Button type="submit" size="sm" className="apply-button feedback-submit" disabled={pending}>{pending ? "Sending…" : "Send request"}</Button>
  </FieldGroup></form>;
}
