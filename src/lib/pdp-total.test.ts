import { describe, expect, it } from "vitest";
import { tl } from "./money";
import { pdpTotal } from "./pdp-total";
import { applyPercentDiscount } from "./pricing";

describe("pdpTotal", () => {
  it("indirimsiz ürün, çapraz satış yok → 'Toplam', rozet yok", () => {
    expect(pdpTotal({ priceMinor: tl(1249), listPriceMinor: tl(1249), upsell: null })).toEqual({
      label: "Toplam",
      totalMinor: tl(1249),
      compareAtMinor: null,
      badgePercent: 0,
    });
  });

  it("indirimli ürün, çapraz satış yok → 'Avantajlı Toplam' + ürün indirimi yüzdesi", () => {
    // ref 06: %10 → ₺ 2,499.00 / ₺ 2,249.10 yaklaşık
    const list = tl(2499);
    const price = applyPercentDiscount(list, 10);
    expect(pdpTotal({ priceMinor: price, listPriceMinor: list, upsell: null })).toEqual({
      label: "Avantajlı Toplam",
      totalMinor: price,
      compareAtMinor: list,
      badgePercent: 10,
    });
  });

  it("indirimsiz ürün + çapraz satış → kuruş hassasiyetiyle 'Avantajlı Toplam'", () => {
    const upsellList = tl(189);
    const upsellPrice = applyPercentDiscount(upsellList, 30); // 132.30
    expect(upsellPrice).toBe(13230);
    const result = pdpTotal({
      priceMinor: tl(1249),
      listPriceMinor: tl(1249),
      upsell: { listMinor: upsellList, priceMinor: upsellPrice },
    });
    expect(result.label).toBe("Avantajlı Toplam");
    expect(result.totalMinor).toBe(tl(1249) + 13230);
    expect(result.compareAtMinor).toBe(tl(1249) + upsellList);
    // (1438.00 − 1381.30) / 1438.00 ≈ %3.9 → 4
    expect(result.badgePercent).toBe(4);
  });

  it("indirimli ürün + çapraz satış → indirimler birleşik yüzdeye yansır", () => {
    const list = tl(1000);
    const price = tl(900); // %10
    const upsellList = tl(200);
    const upsellPrice = applyPercentDiscount(upsellList, 30); // 140
    const result = pdpTotal({
      priceMinor: price,
      listPriceMinor: list,
      upsell: { listMinor: upsellList, priceMinor: upsellPrice },
    });
    expect(result.totalMinor).toBe(tl(1040));
    expect(result.compareAtMinor).toBe(tl(1200));
    expect(result.badgePercent).toBe(13); // 160/1200 = 13.3
  });

  it("çapraz satış indirimi yoksa karşılaştırma fiyatı ve rozet gizlenir", () => {
    const result = pdpTotal({
      priceMinor: tl(100),
      listPriceMinor: tl(100),
      upsell: { listMinor: tl(50), priceMinor: tl(50) },
    });
    expect(result).toEqual({ label: "Toplam", totalMinor: tl(150), compareAtMinor: null, badgePercent: 0 });
  });

  it("listPrice güncel fiyattan düşükse (veri hatası) indirim uydurmaz", () => {
    const result = pdpTotal({ priceMinor: tl(100), listPriceMinor: tl(80), upsell: null });
    expect(result.label).toBe("Toplam");
    expect(result.compareAtMinor).toBeNull();
  });
});
