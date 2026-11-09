"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { UnderlineInput } from "@/components/ui/field";
import { authClient } from "@/lib/auth-client";
import { fieldErrors, forgotPasswordSchema } from "@/lib/validators/auth";
import { genericErrorMessage } from "./auth-errors";
import { FormMessage, submitClass } from "./auth-shell";

/** Parola sıfırlama isteği (REF-YOK, türetildi). Yanıt hesabın varlığını sızdırmaz. */
export function ForgotForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = forgotPasswordSchema.safeParse({ email: new FormData(event.currentTarget).get("email") });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setFormError(null);
    setPending(true);
    const { error } = await authClient.requestPasswordReset({
      email: parsed.data.email,
      redirectTo: "/parola-sifirla",
    });
    setPending(false);
    if (error && (error.status === 429 || !error.status)) {
      setFormError(genericErrorMessage(error, ""));
      return;
    }
    // Hesap yok/var fark etmeksizin aynı yanıt.
    setDone(true);
  }

  if (done) {
    return (
      <div role="status" className="flex flex-col gap-3 text-15">
        <p>
          Bu e-posta adresi kayıtlıysa şifre sıfırlama bağlantısı gönderildi. Bağlantı 1 saat geçerlidir.
        </p>
        <Link href="/giris" className="mt-3 inline-flex min-h-hit items-center font-extrabold underline">
          Üye Girişi
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
      <p className="text-15">Hesabınızın e-posta adresini girin; size şifre sıfırlama bağlantısı gönderelim.</p>
      <UnderlineInput
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        error={errors.email}
      />
      {formError ? <FormMessage tone="error">{formError}</FormMessage> : null}
      <button type="submit" disabled={pending} aria-busy={pending || undefined} className={`${submitClass} mt-6`}>
        Bağlantı Gönder
      </button>
      <Link href="/giris" className="inline-flex min-h-hit items-center text-15">
        Girişe dön
      </Link>
    </form>
  );
}
