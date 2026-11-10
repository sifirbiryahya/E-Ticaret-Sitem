import type { CartLine } from "@/lib/cart";

/** `/api/checkout/coupon` 200 yanıtı (tutarlar kuruş; sunucu hesabı). */
export type AppliedCoupon = {
  code: string;
  subtotalMinor: number;
  discountMinor: number;
  shippingMinor: number;
  totalMinor: number;
};

export type CouponResult = { ok: true; coupon: AppliedCoupon } | { ok: false; message: string };

/**
 * Kupon önizlemesi. İstekte YALNIZ kod ve `{variantId, qty, upsellOf}` satırları gider (fiyat/`seenPriceMinor` yok).
 * 400/422/429 sunucu mesajıyla; ağ hatası jenerik mesajla döner.
 */
export async function quoteCoupon(code: string, lines: readonly CartLine[]): Promise<CouponResult> {
  try {
    const response = await fetch("/api/checkout/coupon", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        lines: lines.map((line) => ({
          variantId: line.variantId,
          qty: line.qty,
          ...(line.upsellOf ? { upsellOf: line.upsellOf } : {}),
        })),
      }),
    });
    const body = (await response.json().catch(() => null)) as
      | (AppliedCoupon & { ok: true })
      | { ok: false; error?: string }
      | null;
    if (response.ok && body && body.ok) {
      return {
        ok: true,
        coupon: {
          code: body.code,
          subtotalMinor: body.subtotalMinor,
          discountMinor: body.discountMinor,
          shippingMinor: body.shippingMinor,
          totalMinor: body.totalMinor,
        },
      };
    }
    const message = body && !body.ok && body.error ? body.error : "Kupon doğrulanamadı. Lütfen tekrar deneyin.";
    return { ok: false, message };
  } catch {
    return { ok: false, message: "Bağlantı hatası. Kupon doğrulanamadı." };
  }
}
