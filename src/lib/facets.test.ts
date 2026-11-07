import { describe, expect, it } from "vitest";
import { compareSizes, countFacets, type FacetProductRow } from "./facets";

const product = (
  id: string,
  colorName: string | null,
  variants: [string, number][],
): FacetProductRow => ({
  id,
  colorName,
  colorHex: colorName ? "#000000" : null,
  variants: variants.map(([sizeLabel, stock]) => ({ sizeLabel, stock })),
});

describe("compareSizes()", () => {
  it("orders letter sizes, then numeric, then the rest", () => {
    const sorted = ["Std", "40-46", "XL", "S", "7", "4XL", "XS", "10", "2XL", "XXXL"].sort(compareSizes);
    expect(sorted).toEqual(["XS", "S", "XL", "2XL", "XXXL", "4XL", "7", "10", "40-46", "Std"]);
  });
});

describe("countFacets()", () => {
  it("returns empty facets for no products", () => {
    expect(countFacets([])).toEqual({ sizes: [], colors: [] });
  });

  it("counts only in-stock sizes, once per product", () => {
    const facets = countFacets([
      product("a", "Siyah", [["S", 3], ["M", 0], ["L", 1]]),
      product("b", "Siyah", [["S", 1], ["M", 2]]),
      product("c", "Beyaz", [["S", 0], ["XL", 5]]),
    ]);
    expect(facets.sizes).toEqual([
      { value: "S", count: 2 },
      { value: "M", count: 1 },
      { value: "L", count: 1 },
      { value: "XL", count: 1 },
    ]);
  });

  it("does not double-count duplicate size rows of one product", () => {
    const facets = countFacets([product("a", null, [["M", 1], ["M", 4]])]);
    expect(facets.sizes).toEqual([{ value: "M", count: 1 }]);
  });

  it("counts colors (even for sold-out products) sorted by count then name", () => {
    const facets = countFacets([
      product("a", "Siyah", []),
      product("b", "Siyah", [["S", 1]]),
      product("c", "Çelik", [["S", 1]]),
      product("d", "Beyaz", [["S", 1]]),
      product("e", null, [["S", 1]]),
    ]);
    expect(facets.colors.map((c) => [c.name, c.count])).toEqual([
      ["Siyah", 2],
      ["Beyaz", 1],
      ["Çelik", 1],
    ]);
  });
});
