"use server";

import { headers } from "next/headers";
import { checked, text } from "@/lib/admin/form-data";
import type { FormState } from "@/lib/form-state";
import { contactSchema } from "@/lib/validators/contact";
import { fieldErrors } from "@/lib/validators/auth";
import { createContactMessage } from "@/server/contact";
import { RATE_RULES, checkRateLimit, rateLimitIdentityFrom } from "@/server/rate-limit";

/** İletişim formu: zod → oran sınırı → bal küpü → kayıt. Mesaj içeriği loglanmaz. */
export async function sendContactMessageAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = {
    name: text(formData, "name"),
    email: text(formData, "email"),
    subject: text(formData, "subject"),
    message: text(formData, "message"),
  };
  const honeypot = text(formData, "website");

  const parsed = contactSchema.safeParse({ ...values, consent: checked(formData, "consent"), website: honeypot });
  if (!parsed.success) {
    // Bal küpü doluysa botu bilgilendirme: sessizce "başarılı" dön, kaydetme.
    if (honeypot !== "") return { ok: true };
    return { errors: fieldErrors(parsed.error), values };
  }

  const limit = await checkRateLimit(RATE_RULES.contact, rateLimitIdentityFrom(await headers()));
  if (!limit.allowed) {
    return {
      errors: { _: "Kısa sürede çok fazla mesaj gönderdiniz. Lütfen biraz bekleyip tekrar deneyin." },
      values,
    };
  }

  // Kimlikten bağımsız saatlik toplam sınır: aşılırsa kayıt alınmaz (e-posta/telefon yolu açık kalır).
  const globalLimit = await checkRateLimit(RATE_RULES.contactGlobal, "all");
  if (!globalLimit.allowed) {
    return { errors: { _: "Şu anda çok fazla mesaj alıyoruz. Lütfen daha sonra tekrar deneyin." }, values };
  }

  try {
    await createContactMessage(parsed.data);
  } catch (error) {
    console.error("[contact] mesaj kaydedilemedi", error instanceof Error ? error.message : "bilinmiyor");
    return { errors: { _: "Mesajınız şu an gönderilemedi. Lütfen daha sonra tekrar deneyin." }, values };
  }
  return { ok: true };
}
