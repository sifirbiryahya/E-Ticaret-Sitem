import { FREE_SHIPPING_THRESHOLD_MINOR, SHIPPING_FEE_MINOR } from "@/config/shipping";
import { discountPercent } from "@/lib/money";

/**
 * Fiyat kuralları. Hepsi kuruş `Int`; float yok. Yuvarlama YALNIZCA burada
 * (ve `money.ts` rozet yüzdesinde) yapılır. İstemci değerlerine güvenilmez:
 * sunucu, DB'den okuduğu fiyatlarla bu fonksiyonları çağırır.
 */

function assertMinor(value: number, name: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative integer (kuruş)`);
  }
}

function assertPercent(value: number, name: string): void {
  if (!Number.isInteger(value) || value < 0 || value > 100) {
    throw new RangeError(`${name} must be an integer between 0 and 100`);
  }
}

/** Rozet yüzdesi (liste/PDP): en yakın tam sayı; indirim yoksa 0. */
export const discountBadgePercent = discountPercent;

/** `amount`'ın %`percent`'i (kuruş). Yarım kuruş yukarı yuvarlanır (tamsayı aritmetiği). */
export function percentOf(amountMinor: number, percent: number): number {
  assertMinor(amountMinor, "amountMinor");
  assertPercent(percent, "percent");
  return Math.floor((amountMinor * percent + 50) / 100);
}

/** Yüzde indirimli birim fiyat (çapraz satış vb.). */
export function applyPercentDiscount(amountMinor: number, percent: number): number {
  return amountMinor - percentOf(amountMinor, percent);
}

export type DiscountRule = {
  type: "PERCENT" | "FIXED";
  /** PERCENT: 1–100 · FIXED: kuruş */
  value: number;
  minSubtotalMinor?: number;
};

/**
 * Kupon indirimi (kuruş). Alt tutar minimumun altındaysa 0; asla ara toplamı aşmaz
 * (toplam negatif olamaz).
 */
export function discountAmount(subtotalMinor: number, rule: DiscountRule): number {
  assertMinor(subtotalMinor, "subtotalMinor");
  assertMinor(rule.minSubtotalMinor ?? 0, "minSubtotalMinor");
  if (subtotalMinor < (rule.minSubtotalMinor ?? 0)) return 0;

  const raw =
    rule.type === "PERCENT"
      ? percentOf(subtotalMinor, rule.value)
      : (assertMinor(rule.value, "value"), rule.value);
  return Math.min(raw, subtotalMinor);
}

export type ShippingConfig = {
  freeThresholdMinor: number;
  feeMinor: number;
};

const DEFAULT_SHIPPING: ShippingConfig = {
  freeThresholdMinor: FREE_SHIPPING_THRESHOLD_MINOR,
  feeMinor: SHIPPING_FEE_MINOR,
};

/** Boş sepet: 0. Tutar eşiğin ÜZERİNDEYSE ücretsiz; eşitte ya da altında ücretli. */
export function shippingFor(
  subtotalMinor: number,
  config: ShippingConfig = DEFAULT_SHIPPING,
): number {
  assertMinor(subtotalMinor, "subtotalMinor");
  if (subtotalMinor === 0) return 0;
  return subtotalMinor > config.freeThresholdMinor ? 0 : config.feeMinor;
}

/** Eşiğe kalan tutar (kuruş); ücretsizse 0. "₺X daha ekle, kargo bedava" mesajı için. */
export function amountToFreeShipping(
  subtotalMinor: number,
  config: ShippingConfig = DEFAULT_SHIPPING,
): number {
  assertMinor(subtotalMinor, "subtotalMinor");
  if (subtotalMinor > config.freeThresholdMinor) return 0;
  return config.freeThresholdMinor - subtotalMinor + 1;
}

export type PricedLine = {
  unitPriceMinor: number;
  qty: number;
};

export type Totals = {
  subtotalMinor: number;
  discountMinor: number;
  shippingMinor: number;
  totalMinor: number;
};

/**
 * Sipariş toplamları. Kargo, kupon SONRASI tutara göre belirlenir.
 * `lines[].unitPriceMinor` DB'den gelen (çapraz satış indirimi uygulanmış) fiyattır.
 */
export function computeTotals(input: {
  lines: readonly PricedLine[];
  discount?: DiscountRule;
  shipping?: ShippingConfig;
}): Totals {
  let subtotalMinor = 0;
  for (const line of input.lines) {
    assertMinor(line.unitPriceMinor, "unitPriceMinor");
    if (!Number.isSafeInteger(line.qty) || line.qty < 1) {
      throw new RangeError("qty must be a positive integer");
    }
    subtotalMinor += line.unitPriceMinor * line.qty;
  }
  if (!Number.isSafeInteger(subtotalMinor)) {
    throw new RangeError("subtotal overflow");
  }

  const discountMinor = input.discount ? discountAmount(subtotalMinor, input.discount) : 0;
  const shippingMinor = shippingFor(subtotalMinor - discountMinor, input.shipping);
  return {
    subtotalMinor,
    discountMinor,
    shippingMinor,
    totalMinor: subtotalMinor - discountMinor + shippingMinor,
  };
}

/**
 * `totalMinor`'u (ör. kupon indirimi) ağırlıklara orantılı paylaştırır. Her pay aşağı yuvarlanır
 * (tamsayı bölme); artan kuruşlar sondan başa, `caps` sınırı içinde dağıtılır. Paylar toplamı
 * HER ZAMAN `totalMinor`'a eşittir. `caps` verilmezse üst sınır ağırlıktır (payı ağırlığı aşamaz).
 * iyzico sepet kalemleri toplamının `price`'a eşit olması için kullanılır.
 */
export function allocateProportionally(
  totalMinor: number,
  weights: readonly number[],
  caps: readonly number[] = weights,
): number[] {
  assertMinor(totalMinor, "totalMinor");
  if (caps.length !== weights.length) throw new RangeError("caps and weights length mismatch");
  weights.forEach((weight) => assertMinor(weight, "weight"));
  caps.forEach((cap) => assertMinor(cap, "cap"));

  const weightSum = weights.reduce((sum, weight) => sum + weight, 0);
  if (totalMinor === 0) return weights.map(() => 0);
  if (weightSum === 0) throw new RangeError("cannot allocate over zero weights");

  // BigInt: totalMinor * weight 2^53'ü aşabilir.
  const shares = weights.map((weight, index) =>
    Math.min(Number((BigInt(totalMinor) * BigInt(weight)) / BigInt(weightSum)), caps[index]),
  );
  let remaining = totalMinor - shares.reduce((sum, share) => sum + share, 0);
  for (let index = shares.length - 1; index >= 0 && remaining > 0; index--) {
    const room = caps[index] - shares[index];
    const add = Math.min(room, remaining);
    shares[index] += add;
    remaining -= add;
  }
  if (remaining > 0) throw new RangeError("total exceeds the combined caps");
  return shares;
}
