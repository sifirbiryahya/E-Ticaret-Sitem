import { describe, expect, it } from "vitest";
import { tl } from "./money";
import { pdpTotal } from "./pdp-total";
import { applyPercentDiscount } from "./pricing";

describe("pdpTotal", () => {
  it("çapraz satış yokken 'Toplam' ve rozet yok", () => {
    expect(pdpTotal({ priceMinor: tl(1249), upsell: null })).toEqual({
      label: "Toplam",
      totalMinor: tl(1249),
      compareAtMinor: null,
      badgePercent: 0,
    });
  });

  it("çapraz satışlı 'Avantajlı Toplam' kuruş hassasiyetiyle hesaplanır", () => {
    const upsellList = tl(189);
    const upsellPrice = applyPercentDiscount(upsellList, 30); // 132.30
    expect(upsellPrice).toBe(13230);
    const result = pdpTotal({
      priceMinor: tl(1249),
      upsell: { listMinor: upsellList, priceMinor: upsellPrice },
    });
    expect(result.label).toBe("Avantajlı Toplam");
    expect(result.totalMinor).toBe(tl(1249) + 13230);
    expect(result.compareAtMinor).toBe(tl(1249) + upsellList);
    // (1438.00 − 1381.30) / 1438.00 ≈ %3.9 → 4
    expect(result.badgePercent).toBe(4);
  });

  it("indirim 0 ise karşılaştırma fiyatı ve rozet gizlenir", () => {
    const result = pdpTotal({
      priceMinor: tl(100),
      upsell: { listMinor: tl(50), priceMinor: tl(50) },
    });
    expect(result.label).toBe("Avantajlı Toplam");
    expect(result.compareAtMinor).toBeNull();
    expect(result.badgePercent).toBe(0);
  });
});
