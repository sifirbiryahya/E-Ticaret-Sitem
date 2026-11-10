import { describe, expect, it } from "vitest";
import { diffFields, diffVariants } from "./audit-diff";

describe("diffFields", () => {
  it("yalnız değişen alanları döndürür", () => {
    const diff = diffFields({ name: "A", priceMinor: 1000, status: "DRAFT" }, { name: "A", priceMinor: 1500, status: "ACTIVE" });
    expect(diff).toEqual({
      priceMinor: { from: 1000, to: 1500 },
      status: { from: "DRAFT", to: "ACTIVE" },
    });
  });
  it("değişiklik yoksa null", () => {
    expect(diffFields({ a: 1, b: [1, 2] }, { a: 1, b: [1, 2] })).toBeNull();
  });
  it("null ile undefined eşit sayılır", () => {
    expect(diffFields({ a: null as string | null }, { a: undefined })).toBeNull();
  });
  it("dizi ve tarih karşılaştırır", () => {
    const d1 = new Date("2026-01-01T00:00:00Z");
    expect(diffFields({ f: ["a"], at: d1 }, { f: ["a", "b"], at: new Date(d1) })).toEqual({
      f: { from: ["a"], to: ["a", "b"] },
    });
  });
  it("uzun metni kısaltır", () => {
    const diff = diffFields({ html: "x" }, { html: "y".repeat(500) });
    expect(String(diff?.html.to).length).toBeLessThan(260);
    expect(String(diff?.html.to)).toContain("500 karakter");
  });
  it("keys verilirse yalnız onlara bakar", () => {
    expect(diffFields({ a: 1, b: 1 }, { a: 2, b: 2 }, ["a"])).toEqual({ a: { from: 1, to: 2 } });
  });
});

describe("diffVariants", () => {
  const before = [
    { id: "a", sizeLabel: "S", sku: "X-S", stock: 5 },
    { id: "b", sizeLabel: "M", sku: "X-M", stock: 2 },
  ];
  it("stok değişimi, eklenen ve silinen bedenleri özetler", () => {
    const result = diffVariants(before, [
      { id: "a", sizeLabel: "S", sku: "X-S", stock: 9 },
      { sizeLabel: "L", sku: "X-L", stock: 4 },
    ]);
    expect(result).toEqual({
      added: ["L (stok 4)"],
      removed: ["M"],
      changed: { S: { stock: { from: 5, to: 9 } } },
    });
  });
  it("değişiklik yoksa null", () => {
    expect(diffVariants(before, before)).toBeNull();
  });
});
