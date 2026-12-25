"use client";
import { MailCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { Segmented } from "@/components/ui/segmented";
import { api, messageOf, RequestError } from "@/lib/api-client";
import { loginSchema, signUpSchema } from "@/lib/validation";
import type { SignUpResult } from "@/lib/auth";

export function AuthForm({ next, allowSignUp = true }: { next: string; allowSignUp?: boolean }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<string | null>(null);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFailure(null);
    const values = Object.fromEntries(new FormData(e.currentTarget));
    const parsed = (mode === "login" ? loginSchema : signUpSchema).safeParse(values);
    if (!parsed.success) return setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
    setErrors({});
    setBusy(true);
    try {
      const result = await api<SignUpResult>(`/api/auth/${mode}`, { body: parsed.data });
      if (result.status === "confirm_email") { setConfirm(parsed.data.email); return; }
      window.location.assign(next); // full load so every server component sees the new session
      return;
    } catch (error) {
      if (error instanceof RequestError) setErrors(error.fields);
      setFailure(messageOf(error));
      setBusy(false);
    }
  };

  if (confirm) return <div role="status" className="text-center"><MailCheck className="mx-auto size-10 text-success" aria-hidden /><h2 className="mt-4 text-h-sm font-bold">Confirm your email</h2><p className="mt-2 text-fg-2">We sent a link to {confirm}. Open it to finish creating your account.</p></div>;
  return (
    <>
      {allowSignUp && <Segmented label="Account action" value={mode} onChange={(m) => { setMode(m); setErrors({}); setFailure(null); }} className="mb-6 flex w-full *:flex-1 *:justify-center" options={[{ value: "login", label: "Log in" }, { value: "signup", label: "Create account" }]} />}
      <form method="post" noValidate onSubmit={submit} className="grid gap-5">
        {mode === "signup" && <Field label="Full name" error={errors.name}>{(p) => <Input {...p} name="name" autoComplete="name" />}</Field>}
        <Field label="Email" error={errors.email}>{(p) => <Input {...p} name="email" type="email" autoComplete="email" />}</Field>
        <Field label="Password" error={errors.password} hint={mode === "signup" ? "At least 10 characters." : undefined}>{(p) => <Input {...p} name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} />}</Field>
        {failure && <p role="alert" className="rounded-md bg-danger-soft px-4 py-3 text-sm text-on-danger-soft">{failure}</p>}
        <Button type="submit" size="lg" loading={busy}>{mode === "login" ? "Log in" : "Create account"}</Button>
      </form>
    </>
  );
}
