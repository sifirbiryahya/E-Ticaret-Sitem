import { describe, expect, it } from "vitest";
import { breadcrumbJsonLd, listingCrumbs, productCrumbs } from "./breadcrumbs";

describe("breadcrumbs", () => {
  it("ürün: üst kategori varsa araya girer", () => {
    const crumbs = productCrumbs({
      slug: "x",
      name: "Ürün",
      category: { slug: "tshirt", name: "Tshirt", parent: { slug: "giyim", name: "Giyim" } },
    });
    expect(crumbs.map((c) => c.path)).toEqual(["/", "/kategori/giyim", "/kategori/tshirt", "/urun/x"]);
  });

  it("ürün: üst kategori yoksa atlanır", () => {
    const crumbs = productCrumbs({ slug: "x", name: "Ürün", category: { slug: "taki", name: "Takı", parent: null } });
    expect(crumbs).toHaveLength(3);
  });

  it("liste: koleksiyon ve kategori kök yolları ayrı", () => {
    const col = listingCrumbs({ kind: "collection", slug: "a", title: "A", parent: { slug: "p", name: "P" } });
    expect(col.map((c) => c.path)).toEqual(["/", "/koleksiyon/p", "/koleksiyon/a"]);
    const cat = listingCrumbs({ kind: "category", slug: "a", title: "A", parent: null });
    expect(cat.map((c) => c.path)).toEqual(["/", "/kategori/a"]);
  });

  it("JSON-LD: konum 1'den başlar, URL mutlak", () => {
    const ld = breadcrumbJsonLd([{ name: "Anasayfa", path: "/" }, { name: "Giyim", path: "/kategori/giyim" }], "https://ornek.com");
    expect(ld["@type"]).toBe("BreadcrumbList");
    expect(ld.itemListElement[0]).toMatchObject({ position: 1, item: "https://ornek.com/" });
    expect(ld.itemListElement[1]).toMatchObject({ position: 2, item: "https://ornek.com/kategori/giyim" });
  });
});
