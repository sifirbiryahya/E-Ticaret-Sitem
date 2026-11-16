import { describe, expect, it } from "vitest";
import { buildCatalog, slugify } from "./catalog";
import { discountPercent } from "../../src/lib/money";

const catalog = buildCatalog();

describe("slugify()", () => {
  it("transliterates Turkish characters", () => {
    expect(slugify("Çorap & Şort İçin")).toBe("corap-sort-icin");
    expect(slugify("Kapüşonlu Sweatshirt Gri")).toBe("kapusonlu-sweatshirt-gri");
  });
});

describe("buildCatalog()", () => {
  it("is deterministic", () => {
    expect(JSON.stringify(buildCatalog())).toBe(JSON.stringify(catalog));
  });

  it("has 9 top-level collections and the category tree", () => {
    expect(catalog.collections).toHaveLength(9);
    expect(catalog.collections.filter((c) => c.parentSlug)).toHaveLength(0);
    const slugs = catalog.categories.map((c) => c.slug);
    for (const slug of ["giyim", "tshirt", "corap", "sweatshirt", "zip-hoodie", "taki", "kolye", "bileklik", "yuzuk", "ihtiyaclar", "masa-setup", "uyku-dinlenme", "kupa-termos", "rutin-plan", "yeme-icme", "teknoloji", "market", "kargo", "motivasyon"]) {
      expect(slugs).toContain(slug);
    }
    for (const category of catalog.categories.filter((c) => c.parentSlug)) {
      expect(slugs.indexOf(category.parentSlug!)).toBeLessThan(slugs.indexOf(category.slug));
    }
  });

  it("gives the Giyim tree a square image box and the rest portrait", () => {
    const aspect = (slug: string) => catalog.categories.find((c) => c.slug === slug)?.imageAspect;
    expect(aspect("giyim")).toBe("SQUARE");
    expect(aspect("tshirt")).toBe("SQUARE");
    expect(aspect("taki")).toBe("PORTRAIT");
    expect(aspect("masa-setup")).toBe("PORTRAIT");
  });

  it("has more than one page of Giyim products (infinite scroll needs > 24)", () => {
    const giyim = new Set(["giyim", "tshirt", "corap", "sweatshirt", "zip-hoodie"]);
    const active = catalog.products.filter((p) => p.status === "ACTIVE" && giyim.has(p.categorySlug));
    expect(active.length).toBeGreaterThan(24);
  });

  it("has 65 products with unique slugs and skus, at least 3 images each", () => {
    expect(catalog.products).toHaveLength(65);
    expect(new Set(catalog.products.map((p) => p.slug)).size).toBe(65);
    const skus = catalog.products.flatMap((p) => p.variants.map((v) => v.sku));
    expect(new Set(skus).size).toBe(skus.length);
    for (const product of catalog.products) {
      expect(product.images.length).toBeGreaterThanOrEqual(3);
      expect(product.reviews.length).toBeLessThanOrEqual(12);
    }
  });

  it("keeps every price an integer and consistent with the list price", () => {
    for (const product of catalog.products) {
      expect(Number.isInteger(product.priceMinor)).toBe(true);
      expect(Number.isInteger(product.listPriceMinor)).toBe(true);
      expect(product.priceMinor).toBeLessThanOrEqual(product.listPriceMinor);
    }
  });

  it("covers discounted, sold-out, color-sibling and upsell cases", () => {
    const discounted = catalog.products.filter((p) => discountPercent(p.listPriceMinor, p.priceMinor) > 0);
    expect(discounted.length).toBeGreaterThanOrEqual(5);

    const soldOut = catalog.products.filter((p) => p.variants.every((v) => v.stock === 0));
    expect(soldOut.length).toBeGreaterThanOrEqual(2);
    const inStock = catalog.products.filter((p) => p.status === "ACTIVE" && !soldOut.includes(p));
    for (const product of inStock) {
      expect(product.variants.some((v) => v.stock > 0)).toBe(true);
    }

    const groups = new Map<string, number>();
    for (const p of catalog.products) if (p.groupKey) groups.set(p.groupKey, (groups.get(p.groupKey) ?? 0) + 1);
    expect([...groups.values()].every((n) => n >= 2)).toBe(true);
    expect(groups.size).toBeGreaterThanOrEqual(3);

    const upsells = catalog.products.filter((p) => p.upsellSlug);
    expect(upsells).toHaveLength(3);
    for (const p of upsells) {
      expect(catalog.products.some((t) => t.slug === p.upsellSlug)).toBe(true);
    }
  });

  it("covers the size systems and review states", () => {
    const sizes = new Set(catalog.products.flatMap((p) => p.variants.map((v) => v.sizeLabel)));
    for (const size of ["XS", "6XL", "40-46", "Std", "7", "12"]) expect(sizes).toContain(size);

    const reviews = catalog.products.flatMap((p) => p.reviews);
    expect(reviews.some((r) => r.isVerifiedPurchase)).toBe(true);
    expect(reviews.some((r) => r.status !== "APPROVED")).toBe(true);
    expect(catalog.products.some((p) => p.reviews.length === 0)).toBe(true);
    for (const r of reviews) expect(r.rating).toBeGreaterThanOrEqual(1);
  });
});
