import { formatTRY } from "@/lib/money";
import { discountAmount, type DiscountRule } from "@/lib/pricing";

/**
 * Kupon kural kontrolü (saf, testli). DB satırı + ara toplam + şimdiki zaman → kural ya da ret nedeni.
 * İndirim tutarı `pricing.discountAmount` ile hesaplanır (yuvarlama orada).
 */

export type CouponRecord = {
  code: string;
  type: "PERCENT" | "FIXED";
  value: number;
  minSubtotalMinor: number;
  usageLimit: number | null;
  usedCount: number;
  startsAt: Date | null;
  endsAt: Date | null;
  isActive: boolean;
};

export type CouponRejection =
  | "NOT_FOUND"
  | "INACTIVE"
  | "NOT_STARTED"
  | "EXPIRED"
  | "LIMIT_REACHED"
  | "MIN_SUBTOTAL";

export type CouponCheck =
  | { ok: true; code: string; rule: DiscountRule; discountMinor: number }
  | { ok: false; reason: CouponRejection; minSubtotalMinor?: number };

export function evaluateCoupon(coupon: CouponRecord | null, subtotalMinor: number, now: Date): CouponCheck {
  if (!coupon) return { ok: false, reason: "NOT_FOUND" };
  if (!coupon.isActive) return { ok: false, reason: "INACTIVE" };
  if (coupon.startsAt && now < coupon.startsAt) return { ok: false, reason: "NOT_STARTED" };
  if (coupon.endsAt && now > coupon.endsAt) return { ok: false, reason: "EXPIRED" };
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return { ok: false, reason: "LIMIT_REACHED" };
  }
  if (subtotalMinor < coupon.minSubtotalMinor) {
    return { ok: false, reason: "MIN_SUBTOTAL", minSubtotalMinor: coupon.minSubtotalMinor };
  }

  const rule: DiscountRule = {
    type: coupon.type,
    value: coupon.value,
    minSubtotalMinor: coupon.minSubtotalMinor,
  };
  const discountMinor = discountAmount(subtotalMinor, rule);
  // Sıfır indirim (ör. %0 / 0 kuruş) kupon sayılmaz.
  if (discountMinor <= 0) return { ok: false, reason: "INACTIVE" };
  return { ok: true, code: coupon.code, rule, discountMinor };
}

/**
 * Kullanıcıya gösterilen ret mesajı. "Yok / pasif / henüz başlamadı / süresi dolmuş / limit doldu" tek genel
 * mesajdır (bu nedenler kodun varlığını ayırt ettirmez). `MIN_SUBTOTAL` BİLİNÇLİ OLARAK ayrı mesaj verir:
 * kullanıcıya "sepete şu kadar ekle" demek deneyim için gerekli; bunun bedeli, kodun GEÇERLİ olduğunun
 * anlaşılabilmesidir. Kod tahminini oran sınırı (IP başına dakikada 10 deneme) yavaşlatır.
 */
export function couponRejectionMessage(check: Extract<CouponCheck, { ok: false }>): string {
  if (check.reason === "MIN_SUBTOTAL" && check.minSubtotalMinor !== undefined) {
    return `Bu kupon için sepet tutarı en az ${formatTRY(check.minSubtotalMinor)} olmalı`;
  }
  return "Kupon kodu geçersiz ya da süresi dolmuş";
}
