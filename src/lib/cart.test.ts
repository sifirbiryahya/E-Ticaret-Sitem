import { describe, expect, it } from "vitest";
import {
  addLine,
  addLines,
  clearLines,
  countItems,
  MAX_CART_LINES,
  MAX_LINE_QTY,
  removeLine,
  replaceVariant,
  sanitizeLines,
  setQty,
  type CartLine,
} from "./cart";

describe("addLine", () => {
  it("yeni varyantı satır olarak ekler", () => {
    expect(addLine([], "v1")).toEqual([{ variantId: "v1", qty: 1 }]);
  });

  it("aynı varyantın adedini birleştirir", () => {
    const lines = addLine([{ variantId: "v1", qty: 2 }], "v1", 3);
    expect(lines).toEqual([{ variantId: "v1", qty: 5 }]);
  });

  it("üst sınırda kırpar", () => {
    const lines = addLine([{ variantId: "v1", qty: MAX_LINE_QTY - 1 }], "v1", 5);
    expect(lines[0].qty).toBe(MAX_LINE_QTY);
  });

  it("girdiyi değiştirmez", () => {
    const input = [{ variantId: "v1", qty: 1 }];
    addLine(input, "v1");
    expect(input).toEqual([{ variantId: "v1", qty: 1 }]);
  });

  it("geçersiz adet ve boş id için RangeError fırlatır", () => {
    expect(() => addLine([], "v1", 0)).toThrow(RangeError);
    expect(() => addLine([], "v1", 1.5)).toThrow(RangeError);
    expect(() => addLine([], "")).toThrow(RangeError);
  });

  it("aynı varyant çapraz satışla ve bağsız ayrı satırlardır", () => {
    const lines = addLine([{ variantId: "s1", qty: 1 }], "s1", 1, { upsellOf: "p1" });
    expect(lines).toEqual([
      { variantId: "s1", qty: 1 },
      { variantId: "s1", qty: 1, upsellOf: "p1" },
    ]);
    // Aynı bağ tekrar eklenirse birleşir.
    expect(addLine(lines, "s1", 2, { upsellOf: "p1" })[1].qty).toBe(3);
  });

  it("satır sayısı sınırında yeni satır eklemez", () => {
    const full: CartLine[] = Array.from({ length: MAX_CART_LINES }, (_, i) => ({
      variantId: `v${i}`,
      qty: 1,
    }));
    expect(addLine(full, "yeni")).toHaveLength(MAX_CART_LINES);
    expect(addLine(full, "v0", 2)[0].qty).toBe(3); // var olan satır hâlâ birleşir
  });
});

describe("addLines (çapraz satış bağlama)", () => {
  it("ana + bağlı çapraz satış satırını ekler", () => {
    const lines = addLines(
      [],
      [{ variantId: "tisort-xs" }, { variantId: "corap-1", upsellOf: "tisort-xs", seenPriceMinor: 13230 }],
    );
    expect(lines).toEqual([
      { variantId: "tisort-xs", qty: 1 },
      { variantId: "corap-1", qty: 1, upsellOf: "tisort-xs", seenPriceMinor: 13230 },
    ]);
  });
});

describe("removeLine", () => {
  const lines: CartLine[] = [
    { variantId: "p1", qty: 1 },
    { variantId: "s1", qty: 1, upsellOf: "p1" },
    { variantId: "x1", qty: 2 },
  ];

  it("ana ürünü silince bağlı çapraz satış da gider", () => {
    expect(removeLine(lines, "p1")).toEqual([{ variantId: "x1", qty: 2 }]);
  });

  it("çapraz satış satırını tek başına silebilir; ana kalır", () => {
    expect(removeLine(lines, "s1", "p1")).toEqual([
      { variantId: "p1", qty: 1 },
      { variantId: "x1", qty: 2 },
    ]);
  });

  it("olmayan satırda değişmez", () => {
    expect(removeLine(lines, "yok")).toEqual(lines);
  });

  it("girdiyi değiştirmez", () => {
    removeLine(lines, "p1");
    expect(lines).toHaveLength(3);
  });
});

describe("setQty", () => {
  const lines: CartLine[] = [
    { variantId: "a", qty: 2 },
    { variantId: "a", qty: 1, upsellOf: "p" },
  ];

  it("adedi ayarlar (satır kimliğine göre)", () => {
    expect(setQty(lines, "a", 5)[0].qty).toBe(5);
    expect(setQty(lines, "a", 4, { upsellOf: "p" })[1].qty).toBe(4);
    expect(setQty(lines, "a", 4, { upsellOf: "p" })[0].qty).toBe(2);
  });

  it("1–10 aralığına kırpar", () => {
    expect(setQty(lines, "a", 0)[0].qty).toBe(1);
    expect(setQty(lines, "a", -3)[0].qty).toBe(1);
    expect(setQty(lines, "a", 99)[0].qty).toBe(MAX_LINE_QTY);
  });

  it("stok sınırını uygular (en az 1)", () => {
    expect(setQty(lines, "a", 9, { stock: 3 })[0].qty).toBe(3);
    expect(setQty(lines, "a", 9, { stock: 0 })[0].qty).toBe(1);
  });

  it("NaN/Infinity'yi yok sayar", () => {
    expect(setQty(lines, "a", Number.NaN)).toEqual(lines);
    expect(setQty(lines, "a", Number.POSITIVE_INFINITY)).toEqual(lines);
  });
});

describe("replaceVariant (Düzenle)", () => {
  it("bedeni değiştirir ve fiyat uyarı anlık görüntüsünü siler", () => {
    const next = replaceVariant([{ variantId: "xs", qty: 2, seenPriceMinor: 100 }], "xs", "m");
    expect(next).toEqual([{ variantId: "m", qty: 2 }]);
  });

  it("hedef zaten sepetteyse adetleri birleştirir", () => {
    const next = replaceVariant(
      [
        { variantId: "xs", qty: 2 },
        { variantId: "m", qty: 3 },
      ],
      "xs",
      "m",
    );
    expect(next).toEqual([{ variantId: "m", qty: 5 }]);
  });

  it("birleşen adet 10'u aşmaz", () => {
    const next = replaceVariant(
      [
        { variantId: "xs", qty: 8 },
        { variantId: "m", qty: 8 },
      ],
      "xs",
      "m",
    );
    expect(next[0].qty).toBe(MAX_LINE_QTY);
  });

  it("ana ürün taşınırsa bağlı çapraz satış yeni varyanta bağlanır", () => {
    const next = replaceVariant(
      [
        { variantId: "xs", qty: 1 },
        { variantId: "corap", qty: 1, upsellOf: "xs" },
      ],
      "xs",
      "m",
    );
    expect(next).toEqual([
      { variantId: "m", qty: 1 },
      { variantId: "corap", qty: 1, upsellOf: "m" },
    ]);
  });

  it("aynı varyant ya da olmayan satır için değişmez", () => {
    const lines = [{ variantId: "xs", qty: 1 }];
    expect(replaceVariant(lines, "xs", "xs")).toEqual(lines);
    expect(replaceVariant(lines, "yok", "m")).toEqual(lines);
  });
});

describe("countItems / clearLines", () => {
  it("adetleri toplar", () => {
    expect(countItems([])).toBe(0);
    expect(
      countItems([
        { variantId: "a", qty: 2 },
        { variantId: "b", qty: 3 },
      ]),
    ).toBe(5);
  });

  it("clearLines boş liste verir", () => {
    expect(clearLines()).toEqual([]);
  });
});

describe("sanitizeLines (kurcalanmış localStorage)", () => {
  it("dizi olmayan girdide boş döner", () => {
    expect(sanitizeLines(null)).toEqual([]);
    expect(sanitizeLines({ lines: [] })).toEqual([]);
    expect(sanitizeLines("x")).toEqual([]);
  });

  it("geçersiz öğeleri atar, adedi kırpar, bilinmeyen alanları (fiyat vb.) düşürür", () => {
    const result = sanitizeLines([
      { variantId: "a", qty: 999, priceMinor: 1, unitPrice: 1 },
      { variantId: "", qty: 1 },
      { variantId: 5, qty: 1 },
      null,
      { variantId: "b", qty: -4 },
      { variantId: "c", qty: "2" },
      { variantId: "d".repeat(41), qty: 1 },
    ]);
    expect(result).toEqual([
      { variantId: "a", qty: MAX_LINE_QTY },
      { variantId: "b", qty: 1 },
      { variantId: "c", qty: 1 },
    ]);
  });

  it("aynı kimliği birleştirir, geçersiz seenPriceMinor'u düşürür", () => {
    const result = sanitizeLines([
      { variantId: "a", qty: 1, seenPriceMinor: -5 },
      { variantId: "a", qty: 2, seenPriceMinor: 1.5 },
      { variantId: "b", qty: 1, seenPriceMinor: 1000 },
    ]);
    expect(result).toEqual([
      { variantId: "a", qty: 3 },
      { variantId: "b", qty: 1, seenPriceMinor: 1000 },
    ]);
  });

  it("ana satırı olmayan çapraz satış satırını eler", () => {
    const result = sanitizeLines([
      { variantId: "corap", qty: 1, upsellOf: "yok" },
      { variantId: "p", qty: 1 },
      { variantId: "corap2", qty: 1, upsellOf: "p" },
    ]);
    expect(result).toEqual([
      { variantId: "p", qty: 1 },
      { variantId: "corap2", qty: 1, upsellOf: "p" },
    ]);
  });
});
