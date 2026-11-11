"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Checkbox, UnderlineInput } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { authClient } from "@/lib/auth-client";
import { fieldErrors, registerSchema } from "@/lib/validators/auth";
import { genericErrorMessage } from "./auth-errors";
import { FormMessage, submitClass } from "./auth-shell";
import { GoogleButton } from "./google-button";

type Props = { next: string; googleEnabled: boolean };

/**
 * Üye Ol (REF-YOK, türetildi): Ad, Soyad, Email, Şifre, Şifre tekrar, üyelik/KVKK onayı (zorunlu)
 * ve AYRI, işaretsiz ticari ileti onayı. Başarıda hesap varlığı sızdırılmaz: yanıt hep aynı.
 */
export function RegisterForm({ next, googleEnabled }: Props) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const parsed = registerSchema.safeParse({
      firstName: data.get("firstName"),
      lastName: data.get("lastName"),
      email: data.get("email"),
      password: data.get("password"),
      passwordConfirm: data.get("passwordConfirm"),
      terms: data.get("terms") === "on",
      marketing: data.get("marketing") === "on",
    });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      setFormError(null);
      return;
    }
    setErrors({});
    setFormError(null);
    setPending(true);
    const { firstName, lastName, email, password, marketing } = parsed.data;
    const { error } = await authClient.signUp.email({
      name: `${firstName} ${lastName}`,
      email,
      password,
      termsAccepted: true,
      marketingConsent: marketing,
      // Doğrulama sonrası otomatik giriş YOK (pre-hijack koruması) → bağlantı girişe yönlendirir.
      callbackURL: `/giris?dogrulandi=1&next=${encodeURIComponent(next)}`,
    });
    setPending(false);
    if (error) {
      setFormError(genericErrorMessage(error, "Kayıt tamamlanamadı. Bilgilerinizi kontrol edip tekrar deneyin."));
      return;
    }
    setSentTo(email);
  }

  if (sentTo) {
    return (
      <div role="status" className="flex flex-col gap-3 text-15">
        <p className="font-semibold">Doğrulama e-postası gönderildi</p>
        <p>
          <span className="break-all">{sentTo}</span> adresine bir bağlantı yolladık. Hesabınızı etkinleştirmek için
          bağlantıya tıklayın; ardından giriş yapabilirsiniz.
        </p>
        <Link href="/giris" className="mt-3 inline-flex min-h-hit items-center font-extrabold underline">
          Üye Girişi
        </Link>
      </div>
    );
  }

  return (
    <>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
        <UnderlineInput label="Ad" name="firstName" autoComplete="given-name" required error={errors.firstName} />
        <UnderlineInput label="Soyad" name="lastName" autoComplete="family-name" required error={errors.lastName} />
        <UnderlineInput
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          error={errors.email}
        />
        <PasswordInput label="Şifre" name="password" autoComplete="new-password" required error={errors.password} />
        <p className="-mt-1 text-13 text-fg-muted">En az 8 karakter; en az bir harf ve bir rakam.</p>
        <PasswordInput
          label="Şifre Tekrar"
          name="passwordConfirm"
          autoComplete="new-password"
          required
          error={errors.passwordConfirm}
        />

        <div className="mt-4 flex flex-col gap-3">
          <Checkbox
            tone="dark"
            name="terms"
            aria-invalid={errors.terms ? true : undefined}
            className="items-start text-13"
            label={
              <span>
                <Link href="/kullanici-sozlesmesi" target="_blank" className="underline">
                  Üyelik Sözleşmesi
                </Link>{" "}
                ve{" "}
                <Link href="/kvkk-aydinlatma" target="_blank" className="underline">
                  KVKK Aydınlatma Metni
                </Link>
                &apos;ni okudum, kabul ediyorum.
              </span>
            }
          />
          {errors.terms ? <FormMessage tone="error">{errors.terms}</FormMessage> : null}
          <Checkbox
            tone="dark"
            name="marketing"
            className="items-start text-13"
            label="Kampanya ve yeniliklerden e-posta ile haberdar olmak istiyorum (isteğe bağlı)."
          />
        </div>

        {formError ? <FormMessage tone="error">{formError}</FormMessage> : null}
        <button type="submit" disabled={pending} aria-busy={pending || undefined} className={`${submitClass} mt-6`}>
          Üye Ol
        </button>
      </form>
      {googleEnabled ? (
        <>
          <GoogleButton next={next} label="Google ile üye ol" />
          <p className="mt-4 text-center text-11 text-fg-muted">
            Google ile devam ederek Üyelik Sözleşmesi ve KVKK Aydınlatma Metni&apos;ni kabul etmiş olursunuz.
          </p>
        </>
      ) : null}
    </>
  );
}
