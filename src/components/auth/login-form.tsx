"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PasswordInput } from "@/components/ui/password-input";
import { UnderlineInput } from "@/components/ui/field";
import { authClient } from "@/lib/auth-client";
import { fieldErrors, loginSchema } from "@/lib/validators/auth";
import { FormMessage, submitClass } from "./auth-shell";
import { signInErrorMessage } from "./auth-errors";
import { GoogleButton } from "./google-button";

type Props = { next: string; googleEnabled: boolean; notice?: string };

export function LoginForm({ next, googleEnabled, notice }: Props) {
  const router = useRouter();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const parsed = loginSchema.safeParse({ email: data.get("email"), password: data.get("password") });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      setFormError(null);
      return;
    }
    setErrors({});
    setFormError(null);
    setPending(true);
    const { error } = await authClient.signIn.email({ ...parsed.data, callbackURL: next });
    if (error) {
      setFormError(signInErrorMessage(error));
      setPending(false);
      return;
    }
    router.replace(next);
    router.refresh();
  }

  return (
    <>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
        {notice ? <FormMessage tone="info">{notice}</FormMessage> : null}
        <UnderlineInput
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          error={errors.email}
        />
        <PasswordInput
          label="Şifre"
          name="password"
          autoComplete="current-password"
          required
          error={errors.password}
        />
        {formError ? <FormMessage tone="error">{formError}</FormMessage> : null}
        <button type="submit" disabled={pending} aria-busy={pending || undefined} className={`${submitClass} mt-9`}>
          Üye Girişi
        </button>
      </form>
      {googleEnabled ? <GoogleButton next={next} /> : null}
      <Link href="/parolami-unuttum" className="mt-1 inline-flex min-h-hit items-center text-sm">
        Parolamı Unuttum
      </Link>
    </>
  );
}
