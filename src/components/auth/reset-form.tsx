"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { PasswordInput } from "@/components/ui/password-input";
import { authClient } from "@/lib/auth-client";
import { fieldErrors, resetPasswordSchema } from "@/lib/validators/auth";
import { genericErrorMessage } from "./auth-errors";
import { FormMessage, submitClass } from "./auth-shell";

/** Yeni şifre belirleme (REF-YOK, türetildi). `token` e-posta bağlantısından gelir. */
export function ResetForm({ token }: { token: string }) {
  const router = useRouter();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const parsed = resetPasswordSchema.safeParse({
      password: data.get("password"),
      passwordConfirm: data.get("passwordConfirm"),
    });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      setFormError(null);
      return;
    }
    setErrors({});
    setFormError(null);
    setPending(true);
    const { error } = await authClient.resetPassword({ newPassword: parsed.data.password, token });
    if (error) {
      setPending(false);
      setFormError(genericErrorMessage(error, "Bağlantı geçersiz ya da süresi dolmuş. Yeni bir bağlantı isteyin."));
      return;
    }
    router.replace("/giris?sifirlandi=1");
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
      <PasswordInput label="Yeni Şifre" name="password" autoComplete="new-password" required error={errors.password} />
      <p className="-mt-1 text-13 text-fg-muted">En az 8 karakter; en az bir harf ve bir rakam.</p>
      <PasswordInput
        label="Yeni Şifre Tekrar"
        name="passwordConfirm"
        autoComplete="new-password"
        required
        error={errors.passwordConfirm}
      />
      {formError ? <FormMessage tone="error">{formError}</FormMessage> : null}
      <button type="submit" disabled={pending} aria-busy={pending || undefined} className={`${submitClass} mt-6`}>
        Şifreyi Güncelle
      </button>
    </form>
  );
}
