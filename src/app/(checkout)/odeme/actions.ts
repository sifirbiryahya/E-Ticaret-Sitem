"use server";

import { headers } from "next/headers";
import type { CheckoutSessionInput } from "@/lib/validators/checkout";
import { createCheckoutSession, type CheckoutSessionResult } from "@/server/checkout";
import { clientIpFrom, rateLimitIdentityFrom } from "@/server/rate-limit";
import { getSession } from "@/server/session";

/**
 * Ödeme oturumu server action'ı (UI `PaymentStep` çağırır). Girdi `unknown` gibi ele alınır: zod
 * `createCheckoutSession` içinde doğrular. Oturum ve IP burada okunur; istemciden gelen kullanıcı/IP/tutar KULLANILMAZ.
 */
export async function createCheckoutSessionAction(input: CheckoutSessionInput): Promise<CheckoutSessionResult> {
  let user: { id: string; email: string } | null = null;
  try {
    const session = await getSession();
    if (session) user = { id: session.user.id, email: session.user.email };
  } catch {
    user = null; // oturum okunamazsa misafir akışı (e-posta formdan)
  }
  const requestHeaders = await headers();
  const ip = clientIpFrom(requestHeaders);
  const rateLimitKey = rateLimitIdentityFrom(requestHeaders);

  try {
    return await createCheckoutSession(input, { user, ip, rateLimitKey });
  } catch (error) {
    console.error("[checkout] beklenmeyen hata", error instanceof Error ? error.message : "bilinmiyor");
    return {
      ok: false,
      code: "PAYMENT_UNAVAILABLE",
      message: "Ödeme başlatılamadı. Lütfen birazdan tekrar deneyin.",
    };
  }
}
