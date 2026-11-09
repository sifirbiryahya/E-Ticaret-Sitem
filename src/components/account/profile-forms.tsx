"use client";

import { useActionState } from "react";
import { changePasswordAction, updateProfileAction } from "@/app/(shop)/hesabim/actions";
import { FormMessage, submitClass } from "@/components/auth/auth-shell";
import { UnderlineInput } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { initialFormState } from "@/lib/form-state";

export function ProfileForm({ name, email, phone }: { name: string; email: string; phone: string | null }) {
  const [state, action, pending] = useActionState(updateProfileAction, initialFormState);
  const e = state.errors ?? {};
  return (
    <form action={action} noValidate className="flex max-w-md flex-col gap-3">
      <UnderlineInput
        label="Ad Soyad"
        name="name"
        autoComplete="name"
        defaultValue={state.values?.name ?? name}
        required
        error={e.name}
      />
      <UnderlineInput label="Email" value={email} readOnly aria-readonly="true" className="opacity-70" />
      <UnderlineInput
        label="Telefon"
        name="phone"
        type="tel"
        autoComplete="tel"
        placeholder="05xx xxx xx xx"
        defaultValue={state.values?.phone ?? phone ?? ""}
        error={e.phone}
      />
      {state.ok && state.message ? <FormMessage tone="info">{state.message}</FormMessage> : null}
      {e._ ? <FormMessage tone="error">{e._}</FormMessage> : null}
      <button
        type="submit"
        disabled={pending}
        aria-busy={pending || undefined}
        className={`${submitClass} mt-4 w-auto self-start`}
      >
        Kaydet
      </button>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, initialFormState);
  const e = state.errors ?? {};
  return (
    <form action={action} noValidate className="flex max-w-md flex-col gap-3">
      <PasswordInput
        label="Mevcut Şifre"
        name="currentPassword"
        autoComplete="current-password"
        required
        error={e.currentPassword}
      />
      <PasswordInput label="Yeni Şifre" name="password" autoComplete="new-password" required error={e.password} />
      <p className="-mt-1 text-13 text-fg-muted">En az 8 karakter; en az bir harf ve bir rakam.</p>
      <PasswordInput
        label="Yeni Şifre Tekrar"
        name="passwordConfirm"
        autoComplete="new-password"
        required
        error={e.passwordConfirm}
      />
      {state.ok && state.message ? <FormMessage tone="info">{state.message}</FormMessage> : null}
      <button
        type="submit"
        disabled={pending}
        aria-busy={pending || undefined}
        className={`${submitClass} mt-4 w-auto self-start`}
      >
        Şifreyi Güncelle
      </button>
    </form>
  );
}
