import { minorToDecimalString } from "@/lib/money";
import { allocateProportionally, computeTotals, type DiscountRule, type PricedLine, type Totals } from "@/lib/pricing";

/**
 * Ödeme toplamları ve iyzico sepet kalemleri (saf, testli). Girdi fiyatları DB'den gelir;
 * istemcinin yolladığı hiçbir tutar buraya ulaşmaz (bkz. `server/checkout.ts`).
 */

export type CheckoutLine = PricedLine & {
  /** iyzico kalem kimliği (satır başına benzersiz). */
  id: string;
  name: string;
};

/**
 * Kupon + kargo dahil toplamlar. İndirim, her satırda en az 1 kuruş kalacak şekilde sınırlanır
 * (iyzico kalem fiyatı 0 olamaz); gerçekçi kuponlarda bu sınır devreye girmez.
 */
export function computeCheckoutTotals(input: {
  lines: readonly PricedLine[];
  discount?: DiscountRule;
}): Totals {
  const base = computeTotals(input);
  const maxDiscount = Math.max(base.subtotalMinor - input.lines.length, 0);
  if (base.discountMinor <= maxDiscount) return base;
  return computeTotals({ lines: input.lines, discount: { type: "FIXED", value: maxDiscount } });
}

export type BasketItem = {
  id: string;
  name: string;
  /** Kalem tutarı (kuruş): satır toplamı − paylaştırılan indirim; kargo kaleminde kargo ücreti. */
  priceMinor: number;
  itemType: "PHYSICAL" | "VIRTUAL";
};

export const SHIPPING_BASKET_ITEM_ID = "SHIPPING";

/**
 * iyzico sepet kalemleri: ürün satırları (indirim satır toplamlarına orantılı paylaştırılmış) +
 * ücretliyse ayrı VIRTUAL "Kargo" kalemi. Kalemler toplamı HER ZAMAN `subtotal − discount + shipping`.
 */
export function distributeBasket(input: {
  lines: readonly CheckoutLine[];
  discountMinor: number;
  shippingMinor: number;
}): BasketItem[] {
  const { lines, discountMinor, shippingMinor } = input;
  if (lines.length === 0) throw new RangeError("basket needs at least one line");

  const lineTotals = lines.map((line) => line.unitPriceMinor * line.qty);
  if (lineTotals.some((total) => total < 1)) throw new RangeError("line total must be at least 1 kuruş");

  const discounts = allocateProportionally(
    discountMinor,
    lineTotals,
    lineTotals.map((total) => total - 1),
  );

  const items: BasketItem[] = lines.map((line, index) => ({
    id: line.id,
    name: line.name,
    priceMinor: lineTotals[index] - discounts[index],
    itemType: "PHYSICAL",
  }));
  if (shippingMinor > 0) {
    items.push({ id: SHIPPING_BASKET_ITEM_ID, name: "Kargo", priceMinor: shippingMinor, itemType: "VIRTUAL" });
  }
  return items;
}

export function basketTotal(items: readonly BasketItem[]): number {
  return items.reduce((sum, item) => sum + item.priceMinor, 0);
}

/** iyzico'ya giden ondalık metin (`"1249.00"`). Float yok. */
export function toIyzicoPrice(minor: number): string {
  return minorToDecimalString(minor);
}

/**
 * Aynı varyantın tüm satırlarını (normal + çapraz satış) birleştirip stoğu aşan varyantları döner.
 * Sepet fiyatlaması satır başına stoğa kırpar; toplamı burada kontrol ederiz (ödeme anında zaten koşullu
 * düşüm vardır, bu ön kontrol kullanıcıyı ödemeden ÖNCE uyarır).
 */
export function findOverStock(lines: readonly { variantId: string; qty: number; stock: number }[]): string[] {
  const totals = new Map<string, { qty: number; stock: number }>();
  for (const line of lines) {
    const entry = totals.get(line.variantId) ?? { qty: 0, stock: line.stock };
    entry.qty += line.qty;
    totals.set(line.variantId, entry);
  }
  return [...totals].filter(([, entry]) => entry.qty > entry.stock).map(([variantId]) => variantId);
}
