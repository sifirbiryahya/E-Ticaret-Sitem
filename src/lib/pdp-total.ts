import { discountPercent } from "@/lib/money";
import { computeTotals } from "@/lib/pricing";

export type PdpTotal = {
  /** Toplam indirimsiz toplamın altındaysa "Avantajlı Toplam" (ürün indirimi ve/veya çapraz satış), değilse "Toplam" (ref 06/07). */
  label: "Toplam" | "Avantajlı Toplam";
  totalMinor: number;
  /** Üstü çizili indirimsiz toplam; yalnız indirim varken. */
  compareAtMinor: number | null;
  /** Kırmızı rozet yüzdesi; 0 = rozet yok. */
  badgePercent: number;
};

/**
 * PDP toplam satırı. Ürün: `priceMinor` (güncel) ve `listPriceMinor` (indirimsiz).
 * Çapraz satış (anahtar açıkken): `upsell.listMinor` indirimsiz, `upsell.priceMinor` indirimli fiyat.
 * Kural: toplam, indirimsiz toplamdan düşükse "Avantajlı Toplam" + `%N` + üstü çizili; değilse "Toplam".
 * Float yok, tümü kuruş. Sadece GÖSTERİM içindir — ödeme öncesi sunucu DB'den yeniden hesaplar.
 */
export function pdpTotal(input: {
  priceMinor: number;
  listPriceMinor: number;
  upsell: { listMinor: number; priceMinor: number } | null;
}): PdpTotal {
  const total = computeTotals({
    lines: [
      { unitPriceMinor: input.priceMinor, qty: 1 },
      ...(input.upsell ? [{ unitPriceMinor: input.upsell.priceMinor, qty: 1 }] : []),
    ],
  }).subtotalMinor;
  const compareAt = computeTotals({
    lines: [
      { unitPriceMinor: Math.max(input.listPriceMinor, input.priceMinor), qty: 1 },
      ...(input.upsell ? [{ unitPriceMinor: input.upsell.listMinor, qty: 1 }] : []),
    ],
  }).subtotalMinor;

  const badgePercent = discountPercent(compareAt, total);
  if (badgePercent === 0) {
    return { label: "Toplam", totalMinor: total, compareAtMinor: null, badgePercent: 0 };
  }
  return { label: "Avantajlı Toplam", totalMinor: total, compareAtMinor: compareAt, badgePercent };
}
