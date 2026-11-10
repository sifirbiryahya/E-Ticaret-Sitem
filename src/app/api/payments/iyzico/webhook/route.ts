import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getPaymentEnv } from "@/lib/env";
import { isWebhookSignatureRequired, webhookSignaturePayload } from "@/lib/payments/iyzico-result";
import { markOrderPaid } from "@/server/order-payments";
import { clientIpFrom } from "@/server/rate-limit";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

/** iyzico Checkout Form (HPP) webhook gövdesi. Yalnız `token` iş mantığına girer. */
const payloadSchema = z.object({
  token: z
    .string()
    .min(1)
    .max(200)
    .regex(/^[A-Za-z0-9_.-]+$/),
  status: z.string().max(40).optional(),
  iyziEventType: z.string().max(60).optional(),
  iyziPaymentId: z.union([z.string().max(40), z.number()]).optional(),
  paymentConversationId: z.string().max(60).optional(),
});

function signatureMatches(provided: string, expected: string): boolean {
  const a = Buffer.from(provided.toLowerCase());
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * iyzico webhook'u: callback'in YEDEĞİ (kullanıcı sekmeyi kapatırsa ödeme yine de işlenir).
 * `X-IYZ-SIGNATURE-V3` başlığı varsa (iyzico hesabında imza özelliği açıksa) HMAC-SHA256 ile doğrulanır; uyuşmazsa 401.
 * Canlı iyzico + production'da başlık ZORUNLUDUR (yoksa 401). Sandbox/sahte kipte başlık yoksa yük yalnız bir İPUCU sayılır: ödemenin gerçekliği her durumda `markOrderPaid` içinde iyzico'dan
 * sunucu-sunucu sorgulanır (token DB'de yoksa iyzico'ya hiç gidilmez). Aynı idempotent fonksiyon -> tekrar = no-op.
 * Geçici hatada 503 döner ki iyzico yeniden denesin.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400, headers: NO_STORE });
  }
  const parsed = payloadSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400, headers: NO_STORE });
  const payload = parsed.data;

  const env = getPaymentEnv();
  const signature = request.headers.get("x-iyz-signature-v3");
  // Canlı iyzico + production: imza ZORUNLU (hesapta imza özelliği açılmalı; CHECKLIST-LAUNCH).
  const signatureRequired = isWebhookSignatureRequired({
    nodeEnv: process.env.NODE_ENV,
    mode: env.mode,
    live: env.mode === "iyzico" && env.live,
  });
  if (signatureRequired && !signature) {
    return NextResponse.json({ ok: false }, { status: 401, headers: NO_STORE });
  }
  if (signature && env.mode === "iyzico") {
    if (!payload.iyziEventType || payload.iyziPaymentId === undefined || !payload.paymentConversationId || !payload.status) {
      return NextResponse.json({ ok: false }, { status: 401, headers: NO_STORE });
    }
    const expected = createHmac("sha256", env.secretKey)
      .update(
        webhookSignaturePayload({
          secretKey: env.secretKey,
          iyziEventType: payload.iyziEventType,
          iyziPaymentId: payload.iyziPaymentId,
          token: payload.token,
          paymentConversationId: payload.paymentConversationId,
          status: payload.status,
        }),
      )
      .digest("hex");
    if (!signatureMatches(signature, expected)) {
      return NextResponse.json({ ok: false }, { status: 401, headers: NO_STORE });
    }
  }

  // Yalnız Checkout Form ödeme olayı işlenir; diğerleri onaylanır ve yok sayılır.
  if (payload.iyziEventType && payload.iyziEventType !== "CHECKOUT_FORM_AUTH") {
    return NextResponse.json({ ok: true, ignored: true }, { headers: NO_STORE });
  }

  try {
    const outcome = await markOrderPaid(payload.token, { ip: clientIpFrom(request.headers) });
    if (outcome.kind === "pending") {
      return NextResponse.json({ ok: false, retry: true }, { status: 503, headers: NO_STORE });
    }
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (error) {
    console.error("[webhook] işlenemedi", error instanceof Error ? error.message : "bilinmiyor");
    return NextResponse.json({ ok: false, retry: true }, { status: 503, headers: NO_STORE });
  }
}

export function GET() {
  return new NextResponse(null, { status: 405, headers: { Allow: "POST" } });
}
