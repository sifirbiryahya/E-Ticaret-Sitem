import { describe, expect, it } from "vitest";
import type { CartLine } from "./cart";
import { priceCart, type Catalog, type CatalogVariant } from "./cart-pricing";
import { tl } from "./money";

function variant(
  id: string,
  overrides: Partial<CatalogVariant["product"]> & { stock?: number; sizeLabel?: string } = {},
): CatalogVariant {
  const { stock = 5, sizeLabel = "M", ...product } = overrides;
  return {
    id,
    sizeLabel,
    sku: `SKU-${id}`,
    stock,
    product: {
      id: `prod-${id}`,
      slug: `urun-${id}`,
      name: `Ürün ${id}`,
      colorName: "Siyah",
      active: true,
      priceMinor: tl(1000),
      listPriceMinor: tl(1000),
      upsellProductId: null,
      upsellDiscountPct: null,
      image: null,
      sizes: [{ variantId: id, sizeLabel, stock }],
      ...product,
    },
  };
}

const catalogOf = (...variants: CatalogVariant[]): Catalog => new Map(variants.map((v) => [v.id, v]));

describe("priceCart", () => {
  it("fiyatı DB'den alır, satır ve ara toplamı hesaplar", () => {
    const result = priceCart([{ variantId: "a", qty: 2 }], catalogOf(variant("a")));
    expect(result.lines[0]).toMatchObject({ unitPriceMinor: tl(1000), qty: 2, lineTotalMinor: tl(2000) });
    expect(result.subtotalMinor).toBe(tl(2000));
    expect(result.itemCount).toBe(2);
    expect(result.blocked).toBe(false);
  });

  it("istemci seenPriceMinor'u toplamı etkilemez (yalnız PRICE_CHANGED uyarısı)", () => {
    const result = priceCart([{ variantId: "a", qty: 1, seenPriceMinor: 1 }], catalogOf(variant("a")));
    expect(result.lines[0].unitPriceMinor).toBe(tl(1000));
    expect(result.lines[0].issue).toBe("PRICE_CHANGED");
    expect(result.subtotalMinor).toBe(tl(1000));
  });

  it("fiyat aynıysa uyarı yok", () => {
    const result = priceCart(
      [{ variantId: "a", qty: 1, seenPriceMinor: tl(1000) }],
      catalogOf(variant("a")),
    );
    expect(result.lines[0].issue).toBeNull();
  });

  it("indirimli üründe üstü çizili fiyat liste fiyatıdır", () => {
    const result = priceCart(
      [{ variantId: "a", qty: 1 }],
      catalogOf(variant("a", { priceMinor: tl(900), listPriceMinor: tl(1000) })),
    );
    expect(result.lines[0]).toMatchObject({
      unitPriceMinor: tl(900),
      compareAtUnitPriceMinor: tl(1000),
    });
  });

  describe("çapraz satış", () => {
    const main = variant("tisort", { upsellProductId: "prod-corap", upsellDiscountPct: 30 });
    const sock = variant("corap", { priceMinor: tl(189), listPriceMinor: tl(189) });
    const catalog = catalogOf(main, sock);

    it("geçerli bağda %30 indirim uygular", () => {
      const lines: CartLine[] = [
        { variantId: "tisort", qty: 1 },
        { variantId: "corap", qty: 1, upsellOf: "tisort" },
      ];
      const result = priceCart(lines, catalog);
      expect(result.lines[1]).toMatchObject({
        isUpsell: true,
        upsellDiscountPct: 30,
        unitPriceMinor: tl(132.3),
        compareAtUnitPriceMinor: tl(189),
      });
      expect(result.subtotalMinor).toBe(tl(1000) + tl(132.3));
    });

    it("kurcalanmış upsellOf (ilişki yok) indirim vermez", () => {
      const other = variant("baska"); // upsellProductId yok
      const result = priceCart(
        [
          { variantId: "baska", qty: 1 },
          { variantId: "corap", qty: 1, upsellOf: "baska" },
        ],
        catalogOf(other, sock),
      );
      expect(result.lines[1]).toMatchObject({ isUpsell: false, unitPriceMinor: tl(189) });
    });

    it("var olmayan ana varyanta bağlı satır indirim vermez", () => {
      const result = priceCart([{ variantId: "corap", qty: 1, upsellOf: "yok" }], catalog);
      expect(result.lines[0]).toMatchObject({ isUpsell: false, unitPriceMinor: tl(189) });
    });

    it("ana varyant sepette (çapraz satışsız satır olarak) yoksa indirim vermez", () => {
      const result = priceCart([{ variantId: "corap", qty: 1, upsellOf: "tisort" }], catalog);
      expect(result.lines[0]).toMatchObject({ isUpsell: false, unitPriceMinor: tl(189) });
    });

    it("ana satır yalnız çapraz satış satırıysa (kendi kendine bağ) indirim vermez", () => {
      const result = priceCart(
        [
          { variantId: "tisort", qty: 1, upsellOf: "tisort" },
          { variantId: "corap", qty: 1, upsellOf: "tisort" },
        ],
        catalog,
      );
      expect(result.lines[1]).toMatchObject({ isUpsell: false, unitPriceMinor: tl(189) });
    });

    it("indirimli adet ana satır adedini aşamaz; aşan satır normal fiyatlanır", () => {
      const result = priceCart(
        [
          { variantId: "tisort", qty: 1 },
          { variantId: "corap", qty: 3, upsellOf: "tisort" },
        ],
        catalog,
      );
      expect(result.lines[1]).toMatchObject({ isUpsell: false, unitPriceMinor: tl(189), lineTotalMinor: tl(567) });
    });

    it("ana adedi kadar çapraz satış adedi indirim alır", () => {
      const result = priceCart(
        [
          { variantId: "tisort", qty: 2 },
          { variantId: "corap", qty: 2, upsellOf: "tisort" },
        ],
        catalog,
      );
      expect(result.lines[1]).toMatchObject({ isUpsell: true, unitPriceMinor: tl(132.3), qty: 2 });
    });

    it("aynı ana varyanta bağlı birden çok çapraz satış satırı hakkı paylaşır", () => {
      const sockL = variant("corap-l", {
        id: "prod-corap",
        priceMinor: tl(189),
        listPriceMinor: tl(189),
        sizeLabel: "L",
      });
      const result = priceCart(
        [
          { variantId: "tisort", qty: 1 },
          { variantId: "corap", qty: 1, upsellOf: "tisort" },
          { variantId: "corap-l", qty: 1, upsellOf: "tisort" },
        ],
        catalogOf(main, sock, sockL),
      );
      expect(result.lines[1].isUpsell).toBe(true);
      expect(result.lines[2]).toMatchObject({ isUpsell: false, unitPriceMinor: tl(189) });
    });

    it("ana varyant tükenmişse çapraz satış indirimi verilmez", () => {
      const soldOutMain = variant("tisort", { upsellProductId: "prod-corap", upsellDiscountPct: 30, stock: 0 });
      const result = priceCart(
        [
          { variantId: "tisort", qty: 1 },
          { variantId: "corap", qty: 1, upsellOf: "tisort" },
        ],
        catalogOf(soldOutMain, sock),
      );
      expect(result.lines[1]).toMatchObject({ isUpsell: false, unitPriceMinor: tl(189) });
    });

    it("bağsız aynı ürün normal fiyatlanır", () => {
      const result = priceCart([{ variantId: "corap", qty: 2 }], catalog);
      expect(result.lines[0]).toMatchObject({ isUpsell: false, lineTotalMinor: tl(378) });
    });
  });

  describe("stok", () => {
    it("adedi stoğa kırpar ve QTY_REDUCED işaretler", () => {
      const result = priceCart([{ variantId: "a", qty: 5 }], catalogOf(variant("a", { stock: 2 })));
      expect(result.lines[0]).toMatchObject({
        qty: 2,
        requestedQty: 5,
        issue: "QTY_REDUCED",
        lineTotalMinor: tl(2000),
      });
      expect(result.itemCount).toBe(2);
    });

    it("tükenen satırı toplamdan çıkarır ve sepeti engeller", () => {
      const result = priceCart(
        [
          { variantId: "a", qty: 1 },
          { variantId: "b", qty: 3 },
        ],
        catalogOf(variant("a"), variant("b", { stock: 0 })),
      );
      expect(result.lines[1]).toMatchObject({ issue: "OUT_OF_STOCK", lineTotalMinor: 0, qty: 3 });
      expect(result.subtotalMinor).toBe(tl(1000));
      expect(result.itemCount).toBe(1);
      expect(result.blocked).toBe(true);
    });

    it("tükendi uyarısı fiyat uyarısından önceliklidir", () => {
      const result = priceCart(
        [{ variantId: "a", qty: 1, seenPriceMinor: 1 }],
        catalogOf(variant("a", { stock: 0 })),
      );
      expect(result.lines[0].issue).toBe("OUT_OF_STOCK");
    });
  });

  it("bilinmeyen ve yayında olmayan varyantları `unavailable` olarak döner", () => {
    const result = priceCart(
      [
        { variantId: "yok", qty: 1 },
        { variantId: "taslak", qty: 1, upsellOf: "a" },
        { variantId: "a", qty: 1 },
      ],
      catalogOf(variant("a"), variant("taslak", { active: false })),
    );
    expect(result.lines.map((line) => line.variantId)).toEqual(["a"]);
    expect(result.unavailable).toEqual([
      { variantId: "yok", upsellOf: null },
      { variantId: "taslak", upsellOf: "a" },
    ]);
  });

  it("adedi 1–10'a kırpar (istemci 999 yollasa bile)", () => {
    const result = priceCart(
      [{ variantId: "a", qty: 999 }],
      catalogOf(variant("a", { stock: 50 })),
    );
    expect(result.lines[0].qty).toBe(10);
    expect(result.subtotalMinor).toBe(tl(10_000));
  });

  it("kardeş bedenleri 'Düzenle' için listeler", () => {
    const v = variant("a", { sizes: [
      { variantId: "a", sizeLabel: "M", stock: 5 },
      { variantId: "b", sizeLabel: "L", stock: 0 },
    ] });
    const result = priceCart([{ variantId: "a", qty: 1 }], catalogOf(v));
    expect(result.lines[0].sizes).toEqual([
      { variantId: "a", sizeLabel: "M", inStock: true },
      { variantId: "b", sizeLabel: "L", inStock: false },
    ]);
  });

  it("boş sepet", () => {
    expect(priceCart([], catalogOf())).toEqual({
      lines: [],
      unavailable: [],
      subtotalMinor: 0,
      itemCount: 0,
      blocked: false,
    });
  });
});
