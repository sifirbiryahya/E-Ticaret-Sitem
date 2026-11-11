"use client";

import Link from "next/link";
import { useActionState, useId } from "react";
import { sendContactMessageAction } from "@/app/(shop)/iletisim/actions";
import { Button } from "@/components/ui/button";
import { Checkbox, UnderlineInput } from "@/components/ui/field";
import { initialFormState } from "@/lib/form-state";
import { CONTACT_MESSAGE_MAX } from "@/lib/validators/contact";
import { cn } from "@/lib/utils";

/** İletişim formu (REF-YOK, türetildi): underline girdiler, koyu yüzey. Sunucu action'ı zod + oran sınırı uygular. */
export function ContactForm() {
  const [state, formAction, pending] = useActionState(sendContactMessageAction, initialFormState);
  const messageId = useId();
  const messageErrorId = `${messageId}-error`;
  const errors = state.errors ?? {};
  const values = state.values ?? {};

  if (state.ok) {
    return (
      <div role="status" className="border border-surface-line bg-surface-2 p-6">
        <p className="text-lg font-bold">Mesajınız alındı.</p>
        <p className="mt-2 text-15 text-review-text">En kısa sürede e-posta ile size dönüş yapacağız.</p>
      </div>
    );
  }

  return (
    <form action={formAction} noValidate className="flex flex-col gap-6">
      <UnderlineInput label="Ad Soyad" name="name" autoComplete="name" required defaultValue={values.name} error={errors.name} />
      <UnderlineInput
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        defaultValue={values.email}
        error={errors.email}
      />
      <UnderlineInput label="Konu" name="subject" defaultValue={values.subject} error={errors.subject} maxLength={120} />

      <div>
        <label htmlFor={messageId} className="flex gap-1 text-sm font-semibold">
          <span aria-hidden="true" className="text-danger">
            *
          </span>
          Mesaj
        </label>
        <textarea
          id={messageId}
          name="message"
          required
          rows={6}
          maxLength={CONTACT_MESSAGE_MAX}
          defaultValue={values.message}
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={errors.message ? messageErrorId : undefined}
          className={cn(
            "mt-1 w-full resize-y border bg-transparent p-3 text-15 text-fg",
            errors.message ? "border-danger" : "border-field-line focus:border-fg",
          )}
        />
        {errors.message ? (
          <p id={messageErrorId} role="alert" className="mt-1 text-13 text-danger">
            {errors.message}
          </p>
        ) : null}
      </div>

      {/* Bal küpü: ekranda ve ekran okuyucuda yok; botlar doldurur. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Web sitesi
          <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      <div>
        <Checkbox
          tone="dark"
          name="consent"
          required
          label={
            <span>
              <Link href="/kvkk-aydinlatma" className="underline">
                KVKK Aydınlatma Metni
              </Link>
              &apos;ni okudum, mesajımın yanıtlanması için verilerimin işlenmesini kabul ediyorum.
            </span>
          }
        />
        {errors.consent ? (
          <p role="alert" className="mt-1 text-13 text-danger">
            {errors.consent}
          </p>
        ) : null}
      </div>

      {errors._ ? (
        <p role="alert" className="text-13 text-danger">
          {errors._}
        </p>
      ) : null}

      <Button type="submit" variant="admin" loading={pending} className="self-start">
        Gönder
      </Button>
    </form>
  );
}
