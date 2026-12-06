"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { loginAdmin } from "./actions";
export function AdminLoginForm() {
  const [error, action, pending] = useActionState(loginAdmin, "");
  return <form action={action}><FieldGroup><Field><FieldLabel htmlFor="admin-password">Password</FieldLabel><Input id="admin-password" name="password" type="password" required maxLength={256} autoComplete="current-password" /></Field>{error ? <p role="alert">{error}</p> : null}<Button className="apply-button" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</Button></FieldGroup></form>;
}
