import { describe, expect, it } from "vitest";
import { createProductFormSchema, type ProductFormInput } from "./product-schema";

const schema = createProductFormSchema(["/placeholders/", "https://cdn.ornek.com/"]);

function valid(overrides: Partial<ProductFormInput> = {}): ProductFormInput {
  return {
    name: "Spartan Tişört",
    slug: "spartan-tisort",
    categoryId: "cat1",
    collectionId: "",
    status: "DRAFT",
    isFeatured: false,
    price: "1.249,90",
    listPrice: "",
    groupKey: "",
    colorName: "",
    colorHex: "",
    accentHex: "#842215",
    descriptionHtml: "<p>Açıklama</p>",
    features: ["Kumaş: pamuk"],
    sizeNote: "",
    upsellProductId: "",
    upsellDiscountPct: null,
    variants: [{ sizeLabel: "M", sku: "SPT-M", stock: 5 }],
    images: [
      { url: "/placeholders/product-1.svg", alt: "Ön görünüm", width: 800, height: 1000, blurData: "" },
    ],
    ...overrides,
  };
}

function errorsOf(input: ProductFormInput): Record<string, string> {
  const result = schema.safeParse(input);
  if (result.success) return {};
  const out: Record<string, string> = {};
  for (const issue of result.error.issues) out[issue.path.join(".")] ??= issue.message;
  return out;
}

describe("ürün formu şeması", () => {
  it("geçerli girdiyi kuruşa çevirir, boş alanları null yapar", () => {
    const result = schema.safeParse(valid());
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.priceMinor).toBe(124990);
    expect(result.data.listPriceMinor).toBe(124990); // liste boş → satış fiyatı
    expect(result.data.collectionId).toBeNull();
    expect(result.data.groupKey).toBeNull();
    expect(result.data.colorHex).toBeNull();
    expect(result.data.images[0].blurData).toBeNull();
    expect("price" in result.data).toBe(false);
  });

  it("indirimli liste fiyatını kabul eder, düşük liste fiyatını reddeder", () => {
    const ok = schema.safeParse(valid({ price: "999", listPrice: "1499,90" }));
    expect(ok.success && ok.data.listPriceMinor).toBe(149990);
    expect(errorsOf(valid({ price: "999", listPrice: "500" })).listPrice).toMatch(/düşük olamaz/);
  });

  it.each(["", "abc", "0", "-5", "1,249.50"])("geçersiz fiyat %j reddedilir", (price) => {
    expect(errorsOf(valid({ price })).price).toBeTruthy();
  });

  it("slug biçimini zorlar", () => {
    for (const slug of ["Büyük", "a b", "-x", "x-", "a--b", "a/b", "x"]) {
      expect(errorsOf(valid({ slug })).slug, slug).toBeTruthy();
    }
  });

  it("renk alanları #RRGGBB olmalı", () => {
    expect(errorsOf(valid({ accentHex: "red" })).accentHex).toBeTruthy();
    expect(errorsOf(valid({ colorHex: "#12345" })).colorHex).toBeTruthy();
    expect(errorsOf(valid({ accentHex: "#46afa1", colorHex: "#000000" }))).toEqual({});
  });

  it("çapraz satış ürün ve yüzde birlikte olmalı", () => {
    expect(errorsOf(valid({ upsellProductId: "p2", upsellDiscountPct: null })).upsellDiscountPct).toBeTruthy();
    expect(errorsOf(valid({ upsellProductId: "", upsellDiscountPct: 30 })).upsellProductId).toBeTruthy();
    expect(errorsOf(valid({ upsellProductId: "p2", upsellDiscountPct: 30 }))).toEqual({});
    expect(errorsOf(valid({ upsellProductId: "p2", upsellDiscountPct: 95 })).upsellDiscountPct).toBeTruthy();
  });

  it("en az bir beden; beden ve SKU tekrarını reddeder", () => {
    expect(errorsOf(valid({ variants: [] })).variants).toBeTruthy();
    const dup = errorsOf(
      valid({
        variants: [
          { sizeLabel: "M", sku: "A-1", stock: 1 },
          { sizeLabel: "m", sku: "a-1", stock: 1 },
        ],
      }),
    );
    expect(dup["variants.1.sizeLabel"]).toBeTruthy();
    expect(dup["variants.1.sku"]).toBeTruthy();
  });

  it("stok negatif, ondalıklı ya da çok büyük olamaz", () => {
    for (const stock of [-1, 1.5, 100_001]) {
      const errs = errorsOf(valid({ variants: [{ sizeLabel: "M", sku: "SPT-M", stock }] }));
      expect(errs["variants.0.stock"], String(stock)).toBeTruthy();
    }
  });

  it("alt metin olmadan görsel kaydedilemez", () => {
    const img = { url: "/placeholders/product-1.svg", width: 800, height: 800, blurData: "" };
    expect(errorsOf(valid({ images: [{ ...img, alt: "" }] }))["images.0.alt"]).toBeTruthy();
    expect(errorsOf(valid({ images: [{ ...img, alt: "  " }] }))["images.0.alt"]).toBeTruthy();
    expect(errorsOf(valid({ images: [{ ...img, alt: "ab" }] }))["images.0.alt"]).toBeTruthy();
    expect(errorsOf(valid({ images: [{ ...img, alt: "Ön görünüm" }] }))).toEqual({});
  });

  it("görsel adresi yalnız kendi depomuzdan olabilir", () => {
    const img = { alt: "Ön görünüm", width: 800, height: 800, blurData: "" };
    expect(errorsOf(valid({ images: [{ ...img, url: "https://evil.example/x.png" }] }))["images.0.url"]).toBeTruthy();
    expect(errorsOf(valid({ images: [{ ...img, url: "javascript:alert(1)" }] }))["images.0.url"]).toBeTruthy();
    expect(errorsOf(valid({ images: [{ ...img, url: "https://cdn.ornek.com/products/202611/a.webp" }] }))).toEqual({});
  });

  it("blur verisi yalnız küçük base64 görsel olabilir", () => {
    const img = { url: "/placeholders/product-1.svg", alt: "Ön görünüm", width: 800, height: 800 };
    expect(errorsOf(valid({ images: [{ ...img, blurData: "data:text/html;base64,AAAA" }] }))["images.0.blurData"]).toBeTruthy();
    expect(errorsOf(valid({ images: [{ ...img, blurData: "data:image/webp;base64,AAAA" }] }))).toEqual({});
  });

  it("yayına almak için en az bir görsel gerekir; taslakta gerekmez", () => {
    expect(errorsOf(valid({ status: "ACTIVE", images: [] })).images).toMatch(/görsel/);
    expect(errorsOf(valid({ status: "DRAFT", images: [] }))).toEqual({});
  });

  it("özellik maddesi sayısını ve boyutunu sınırlar", () => {
    expect(errorsOf(valid({ features: Array.from({ length: 21 }, (_, i) => `m${i}`) })).features).toBeTruthy();
    expect(errorsOf(valid({ features: ["x".repeat(201)] }))["features.0"]).toBeTruthy();
  });
});
