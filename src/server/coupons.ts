import "server-only";
import { computeCheckoutTotals } from "@/lib/checkout";
import { couponRejectionMessage, evaluateCoupon, type CouponCheck, type CouponRecord } from "@/lib/coupon";
import type { CartLine } from "@/lib/cart";
import { getCartPricing } from "./cart";
import { getDb } from "./db";

/** Kupon kodu büyük/küçük harf duyarsız aranır; kod zod ile zaten `[A-Za-z0-9_-]` ile sınırlıdır. */
export async function findCoupon(code: string): Promise<CouponRecord | null> {
  return getDb().discountCode.findFirst({
    where: { code: { equals: code, mode: "insensitive" } },
    select: {
      code: true,
      type: true,
      value: true,
      minSubtotalMinor: true,
      usageLimit: true,
      usedCount: true,
      startsAt: true,
      endsAt: true,
      isActive: true,
    },
  });
}

export async function checkCoupon(code: string, subtotalMinor: number, now = new Date()): Promise<CouponCheck> {
  return evaluateCoupon(await findCoupon(code), subtotalMinor, now);
}

export type CouponQuote =
  | {
      ok: true;
      code: string;
      subtotalMinor: number;
      discountMinor: number;
      shippingMinor: number;
      totalMinor: number;
    }
  | { ok: false; message: string };

/**
 * `/api/checkout/coupon`: sepeti DB'den fiyatlar, kuponu doğrular, kargo dahil toplamı hesaplar.
 * İstemciden yalnız `variantId/qty/upsellOf` ve kod gelir; hiçbir tutar istemciden alınmaz.
 */
export async function quoteCouponForLines(code: string, lines: readonly CartLine[]): Promise<CouponQuote> {
  const pricing = await getCartPricing(lines);
  if (pricing.blocked || pricing.unavailable.length > 0 || pricing.lines.length === 0) {
    return { ok: false, message: "Sepetinizdeki ürünler değişti; sepeti güncelleyip tekrar deneyin" };
  }

  const check = await checkCoupon(code, pricing.subtotalMinor);
  if (!check.ok) return { ok: false, message: couponRejectionMessage(check) };

  const totals = computeCheckoutTotals({
    lines: pricing.lines.map((line) => ({ unitPriceMinor: line.unitPriceMinor, qty: line.qty })),
    discount: check.rule,
  });
  return {
    ok: true,
    code: check.code,
    subtotalMinor: totals.subtotalMinor,
    discountMinor: totals.discountMinor,
    shippingMinor: totals.shippingMinor,
    totalMinor: totals.totalMinor,
  };
}
