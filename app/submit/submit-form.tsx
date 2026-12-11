"use client";

import Link from "next/link";
import { useActionState } from "react";
import { CheckCircle2Icon, InfoIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FeedbackChallenge } from "@/components/feedback-challenge";
import { submitCompany, type SubmitState } from "./actions";

const initialState: SubmitState = { status: "idle", message: "" };

export function SubmitForm() {
  const [state, formAction, pending] = useActionState(submitCompany, initialState);

  return (
    <form action={formAction} className="submit-form">
      <label>
        <span>Careers URL</span>
        <input
          name="careersUrl"
          type="url"
          required
          placeholder="https://jobs.ashbyhq.com/acme"
        />
      </label>
      <label>
        <span>Company name</span>
        <input name="companyName" type="text" required placeholder="Acme Inc." />
      </label>
      <label>
        <span>Website or LinkedIn <em>(optional)</em></span>
        <input name="link" type="url" placeholder="https://acme.com" />
      </label>
      <label>
        <span>Anything we should know? <em>(optional)</em></span>
        <textarea name="context" rows={3} placeholder="A short note about the company." />
      </label>

      <div hidden aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <FeedbackChallenge resetKey={state} />

      {state.status !== "idle" ? (
        <div className="submit-result" data-status={state.status} role="status">
          {state.status === "received" || state.status === "exists" ? (
            <CheckCircle2Icon aria-hidden="true" />
          ) : (
            <InfoIcon aria-hidden="true" />
          )}
          <p>
            {state.message}
            {state.companyHref ? (
              <>
                {" "}
                <Link href={state.companyHref}>View open roles</Link>
              </>
            ) : null}
          </p>
        </div>
      ) : null}

      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Submitting…" : "Submit company"}
      </Button>
    </form>
  );
}
