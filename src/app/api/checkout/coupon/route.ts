import { NextResponse } from "next/server";
import { couponQuoteSchema } from "@/lib/validators/checkout";
import { quoteCouponForLines } from "@/server/coupons";
import { RATE_RULES, checkRateLimit, rateLimitIdentityFrom } from "@/server/rate-limit";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Kupon önizlemesi (ödeme özeti "Uygula"). Sözleşme:
 *   İstek : POST `{ code: string, lines: { variantId, qty, upsellOf? }[] }`  (tutar YOK)
 *   200   : `{ ok: true, code, subtotalMinor, discountMinor, shippingMinor, totalMinor }`
 *   422   : `{ ok: false, error }`  (geçersiz kupon ya da sepet değişti; mesaj Türkçe)
 *   400   : `{ ok: false, error }`  (biçim hatası)
 *   429   : `{ ok: false, error }` + `Retry-After` (IP başına dakikada 10 deneme)
 * Hesap DB'den yapılır; bu uç nokta indirimi KESİNLEŞTİRMEZ - `createCheckoutSession` kodu yeniden doğrular.
 */
export async function POST(request: Request) {
  const limit = await checkRateLimit(RATE_RULES.coupon, rateLimitIdentityFrom(request.headers));
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Çok fazla kupon denemesi yaptınız. Lütfen biraz bekleyin." },
      { status: 429, headers: { ...NO_STORE, "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Geçersiz istek" }, { status: 400, headers: NO_STORE });
  }
  const parsed = couponQuoteSchema.safeParse(body);
  if (!parsed.success) {
    const codeIssue = parsed.error.issues.find((issue) => issue.path[0] === "code");
    return NextResponse.json(
      { ok: false, error: codeIssue?.message ?? "Geçersiz istek" },
      { status: 400, headers: NO_STORE },
    );
  }

  try {
    const quote = await quoteCouponForLines(parsed.data.code, parsed.data.lines);
    if (!quote.ok) return NextResponse.json({ ok: false, error: quote.message }, { status: 422, headers: NO_STORE });
    return NextResponse.json(quote, { headers: NO_STORE });
  } catch (error) {
    console.error("[coupon] hesaplanamadı", error instanceof Error ? error.message : "bilinmiyor");
    return NextResponse.json({ ok: false, error: "Kupon doğrulanamadı" }, { status: 500, headers: NO_STORE });
  }
}
