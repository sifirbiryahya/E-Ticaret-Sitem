import { discountPercent } from "@/lib/money";
import { computeTotals } from "@/lib/pricing";

export type PdpTotal = {
  /** Anahtar kapalı: "Toplam"; açık: "Avantajlı Toplam" (PAGES-SPEC P7). */
  label: "Toplam" | "Avantajlı Toplam";
  totalMinor: number;
  /** Üstü çizili toplam (yalnız çapraz satış dahilken). */
  compareAtMinor: number | null;
  /** Kırmızı rozet yüzdesi; 0 = rozet yok. */
  badgePercent: number;
};

/**
 * PDP toplam satırı. `upsell.listMinor` çapraz satış ürününün indirimsiz fiyatı,
 * `upsell.priceMinor` indirimli (`applyPercentDiscount`) fiyatı. Float yok, tümü kuruş.
 * Sadece GÖSTERİM içindir — ödeme öncesi sunucu DB'den yeniden hesaplar.
 */
export function pdpTotal(input: {
  priceMinor: number;
  upsell: { listMinor: number; priceMinor: number } | null;
}): PdpTotal {
  if (!input.upsell) {
    const { subtotalMinor: totalMinor } = computeTotals({ lines: [{ unitPriceMinor: input.priceMinor, qty: 1 }] });
    return { label: "Toplam", totalMinor, compareAtMinor: null, badgePercent: 0 };
  }
  const withUpsell = computeTotals({
    lines: [
      { unitPriceMinor: input.priceMinor, qty: 1 },
      { unitPriceMinor: input.upsell.priceMinor, qty: 1 },
    ],
  }).subtotalMinor;
  const compareAt = computeTotals({
    lines: [
      { unitPriceMinor: input.priceMinor, qty: 1 },
      { unitPriceMinor: input.upsell.listMinor, qty: 1 },
    ],
  }).subtotalMinor;
  const badgePercent = discountPercent(compareAt, withUpsell);
  return {
    label: "Avantajlı Toplam",
    totalMinor: withUpsell,
    compareAtMinor: badgePercent > 0 ? compareAt : null,
    badgePercent,
  };
}
