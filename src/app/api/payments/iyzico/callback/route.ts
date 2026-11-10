import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { ORDER_ACCESS_COOKIE } from "@/lib/order-access";
import type { PaymentOutcome } from "@/lib/order-payment";
import { buildOrderAccessCookie } from "@/server/order-access";
import { markOrderPaid } from "@/server/order-payments";
import { clientIpFrom } from "@/server/rate-limit";

export const dynamic = "force-dynamic";

/** iyzico yalnız form-encoded `token` yollar; biçim dışı değerler iyzico'ya hiç sorulmaz. */
const tokenSchema = z
  .string()
  .min(1)
  .max(200)
  .regex(/^[A-Za-z0-9_.-]+$/);

const FAILURE_SLUG = { PAYMENT: "odeme", VERIFY: "dogrulama", STOCK: "stok", COUPON: "kupon" } as const;

/** Göreli `Location` (başlıklardan taban türetilmez -> host başlığı enjeksiyonu yok). */
function see(path: string): NextResponse {
  return new NextResponse(null, { status: 303, headers: { Location: path, "Cache-Control": "no-store" } });
}

function targetFor(outcome: PaymentOutcome): { path: string; orderNumber: string | null } {
  switch (outcome.kind) {
    case "paid":
    case "pending":
      return { path: `/siparis/${encodeURIComponent(outcome.orderNumber)}/tesekkurler`, orderNumber: outcome.orderNumber };
    case "failed": {
      const refund =
        outcome.refundStatus === "REFUNDED"
          ? "ok"
          : outcome.refundStatus === "REFUND_FAILED"
            ? "hata"
            : outcome.refundStatus === "PENDING_REFUND"
              ? "bekliyor"
              : "yok";
      const query = `no=${encodeURIComponent(outcome.orderNumber)}&neden=${FAILURE_SLUG[outcome.failure]}&iade=${refund}`;
      return { path: `/odeme/hata?${query}`, orderNumber: outcome.orderNumber };
    }
    case "unknown":
      return { path: "/odeme/hata?neden=gecersiz", orderNumber: null };
  }
}

/**
 * iyzico Checkout Form callback'i (kullanıcının tarayıcısı üzerinden POST). Gövdedeki hiçbir değere güvenilmez:
 * yalnız `token` alınır, sonuç iyzico'dan sunucu-sunucu sorgulanır ve siparişin kayıtlarıyla karşılaştırılır.
 * Tekrar gelen istek (yenileme, webhook ile çakışma) aynı sonuca yönlendirir; ikinci kez sipariş/stok düşümü olmaz.
 */
export async function POST(request: NextRequest) {
  let raw: FormDataEntryValue | null = null;
  try {
    raw = (await request.formData()).get("token");
  } catch {
    return see("/odeme/hata?neden=gecersiz");
  }
  const token = tokenSchema.safeParse(raw);
  if (!token.success) return see("/odeme/hata?neden=gecersiz");

  let outcome: PaymentOutcome;
  try {
    outcome = await markOrderPaid(token.data, { ip: clientIpFrom(request.headers) });
  } catch (error) {
    console.error("[callback] işlenemedi", error instanceof Error ? error.message : "bilinmiyor");
    return see("/odeme/hata?neden=hata");
  }

  const { path, orderNumber } = targetFor(outcome);
  const response = see(path);
  if (orderNumber) {
    // Misafir, kendi siparişinin sonuç sayfasını görebilsin (HMAC imzalı, httpOnly, 24 saat).
    response.cookies.set(buildOrderAccessCookie(request.cookies.get(ORDER_ACCESS_COOKIE)?.value, orderNumber));
  }
  return response;
}

export function GET() {
  return new NextResponse(null, { status: 405, headers: { Allow: "POST" } });
}
