"use client";

import { startTransition, useActionState } from "react";
import { AlertCircleIcon, CheckCircle2Icon, InfoIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { EditorState } from "@/app/admin/actions";
import type { OverrideField } from "@/lib/jobs/overrides";

export interface EditorGroup {
  title: string;
  fields: Array<{ key: string; wide?: boolean; tall?: boolean; code?: boolean; hint?: string }>;
}

const initial: EditorState = { status: "idle", message: "" };

/** Field-level editor for a job or company; only changed fields become overrides. */
export function RecordEditor({
  action, idName, idValue, fields, groups, values, edited,
}: {
  action: (state: EditorState, form: FormData) => Promise<EditorState>;
  idName: string;
  idValue: string;
  fields: OverrideField[];
  groups: EditorGroup[];
  values: Record<string, string>;
  edited: string[];
}) {
  const [state, formAction, pending] = useActionState(action, initial);
  const byKey = new Map(fields.map((field) => [field.key, field]));

  return (
    <form
      className="adm-form"
      noValidate
      // Submitting manually keeps typed values when validation fails (form actions auto-reset fields).
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => formAction(data));
      }}
    >
      <input type="hidden" name={idName} value={idValue} />
      {groups.map((group) => (
        <fieldset key={group.title} className="adm-fieldset">
          <legend className="adm-fieldset-title">{group.title}</legend>
          {group.fields.map(({ key, wide, tall, code, hint }) => {
            const field = byKey.get(key);
            if (!field) return null;
            const id = `field-${key.replace(/\W/g, "-")}`;
            const value = values[key] || "";
            const common = { id, name: key, defaultValue: field.kind === "date" ? value.slice(0, 10) : value, "aria-invalid": state.field === key || undefined };
            return (
              <div key={key} className="adm-field" data-wide={wide || field.kind === "textarea" ? "" : undefined} data-invalid={state.field === key ? "" : undefined}>
                <label htmlFor={id}>{field.label}{edited.includes(key) ? <span className="adm-tag" data-accent>Edited</span> : null}</label>
                {field.kind === "select" ? (
                  <select {...common}>
                    {field.options!.map((option) => <option key={option} value={option}>{option ? option.charAt(0).toUpperCase() + option.slice(1) : "Not set"}</option>)}
                  </select>
                ) : field.kind === "textarea" ? (
                  <textarea {...common} maxLength={field.maxLength} data-tall={tall ? "" : undefined} data-code={code ? "" : undefined} spellCheck={!code} />
                ) : (
                  <input {...common} type={field.kind === "url" ? "url" : field.kind === "date" ? "date" : "text"} maxLength={field.kind === "date" ? undefined : field.maxLength} />
                )}
                {hint ? <p>{hint}</p> : null}
              </div>
            );
          })}
        </fieldset>
      ))}
      <div className="adm-form-footer">
        <p className="adm-form-status" data-status={state.status} role="status" aria-live="polite">
          {state.status === "saved" ? <CheckCircle2Icon aria-hidden="true" /> : state.status === "error" ? <AlertCircleIcon aria-hidden="true" /> : <InfoIcon aria-hidden="true" />}
          {state.message || "Only fields you change are saved as edits."}
        </p>
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save changes"}</Button>
      </div>
    </form>
  );
}
