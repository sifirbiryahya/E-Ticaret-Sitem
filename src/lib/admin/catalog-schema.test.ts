import { describe, expect, it } from "vitest";
import {
  categoryFormSchema,
  createCollectionFormSchema,
  wouldCreateCycle,
  type CollectionFormInput,
} from "./catalog-schema";

const collectionSchema = createCollectionFormSchema(["/placeholders/", "https://cdn.ornek.com/"]);

function collection(overrides: Partial<CollectionFormInput> = {}): CollectionFormInput {
  return {
    name: "Spartan",
    slug: "spartan",
    accentHex: "#842215",
    parentId: "",
    sortOrder: 1,
    isActive: true,
    tileImage: "/placeholders/tile.svg",
    wordmark: "",
    ...overrides,
  };
}

describe("koleksiyon şeması", () => {
  it("geçerli girdiyi kabul eder; boş alanları null yapar", () => {
    const r = collectionSchema.safeParse(collection());
    expect(r.success && r.data).toMatchObject({ parentId: null, wordmark: null, accentHex: "#842215" });
  });
  it("renk, slug ve sıra denetlenir", () => {
    expect(collectionSchema.safeParse(collection({ accentHex: "kırmızı" })).success).toBe(false);
    expect(collectionSchema.safeParse(collection({ slug: "Büyük Harf" })).success).toBe(false);
    expect(collectionSchema.safeParse(collection({ sortOrder: -1 })).success).toBe(false);
    expect(collectionSchema.safeParse(collection({ sortOrder: 1.5 })).success).toBe(false);
  });
  it("görsel adresleri yalnız kendi depomuzdan", () => {
    expect(collectionSchema.safeParse(collection({ tileImage: "https://evil.example/a.png" })).success).toBe(false);
    expect(collectionSchema.safeParse(collection({ tileImage: "" })).success).toBe(false);
    expect(collectionSchema.safeParse(collection({ wordmark: "javascript:alert(1)" })).success).toBe(false);
    expect(collectionSchema.safeParse(collection({ wordmark: "https://cdn.ornek.com/collections/202611/a.webp" })).success).toBe(true);
  });
});

describe("kategori şeması", () => {
  const base = { name: "Giyim", slug: "giyim", parentId: "", layout: "SIDEBAR", imageAspect: "SQUARE", sortOrder: 0 } as const;
  it("geçerli girdiyi kabul eder", () => {
    const r = categoryFormSchema.safeParse(base);
    expect(r.success && r.data.parentId).toBeNull();
  });
  it("bilinmeyen düzen/oran reddedilir", () => {
    expect(categoryFormSchema.safeParse({ ...base, layout: "GRID" }).success).toBe(false);
    expect(categoryFormSchema.safeParse({ ...base, imageAspect: "WIDE" }).success).toBe(false);
  });
});

describe("wouldCreateCycle", () => {
  const parents = new Map<string, string | null>([
    ["a", null],
    ["b", "a"],
    ["c", "b"],
  ]);
  it("kendisini ya da torununu üst öğe yapmayı reddeder", () => {
    expect(wouldCreateCycle("a", "a", parents)).toBe(true);
    expect(wouldCreateCycle("a", "c", parents)).toBe(true);
    expect(wouldCreateCycle("b", "c", parents)).toBe(true);
  });
  it("geçerli üst öğeyi ve köke taşımayı kabul eder", () => {
    expect(wouldCreateCycle("c", "a", parents)).toBe(false);
    expect(wouldCreateCycle("c", null, parents)).toBe(false);
  });
  it("mevcut veride döngü varsa güvenli tarafta kalır", () => {
    const bad = new Map<string, string | null>([["x", "y"], ["y", "x"]]);
    expect(wouldCreateCycle("z", "x", bad)).toBe(true);
  });
});
