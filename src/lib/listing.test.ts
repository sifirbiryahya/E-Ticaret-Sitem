import { describe, expect, it } from "vitest";
import {
  MAX_PAGES,
  hasActiveFilters,
  isNonCanonicalState,
  mergeUnique,
  parseListingParams,
  serializeListingParams,
  toggleValue,
  variantSummaryText,
} from "./listing";
import { slugify } from "./slug";

describe("parseListingParams", () => {
  it("parses sizes, colors, sort and page", () => {
    const state = parseListingParams(new URLSearchParams("beden=S,M&renk=Siyah,beyaz&sirala=fiyat-artan&sayfa=3"));
    expect(state).toEqual({
      sizes: ["S", "M"],
      colors: ["siyah", "beyaz"],
      sort: "fiyat-artan",
      page: 3,
      q: "",
    });
  });

  it("falls back to defaults for invalid input", () => {
    const state = parseListingParams({ sirala: "hack", sayfa: "abc", beden: ",, ,S,S" });
    expect(state.sort).toBe("yeni");
    expect(state.page).toBe(1);
    expect(state.sizes).toEqual(["S"]);
  });

  it("clamps page to [1, MAX_PAGES]", () => {
    expect(parseListingParams({ sayfa: "-4" }).page).toBe(1);
    expect(parseListingParams({ sayfa: "999" }).page).toBe(MAX_PAGES);
  });

  it("takes the first value of repeated params and trims q", () => {
    const state = parseListingParams({ q: ["  ısı ", "x"] });
    expect(state.q).toBe("ısı");
  });

  it("caps value count and length", () => {
    const many = Array.from({ length: 50 }, (_, i) => `v${i}`).join(",");
    expect(parseListingParams({ beden: many }).sizes).toHaveLength(20);
    expect(parseListingParams({ beden: "x".repeat(41) }).sizes).toEqual([]);
  });
});

describe("serializeListingParams", () => {
  it("omits defaults and keeps commas readable", () => {
    expect(serializeListingParams({ sizes: ["S", "M"], colors: ["siyah"], sort: "yeni", page: 1 })).toBe(
      "beden=S,M&renk=siyah",
    );
    expect(serializeListingParams({})).toBe("");
  });

  it("round-trips", () => {
    const state = parseListingParams(new URLSearchParams("q=kolye&beden=XL&sirala=fiyat-azalan&sayfa=2"));
    expect(parseListingParams(new URLSearchParams(serializeListingParams(state)))).toEqual(state);
  });
});

describe("noindex rule & toggling", () => {
  it("flags filtered, sorted or paged states as non-canonical", () => {
    expect(isNonCanonicalState(parseListingParams({}))).toBe(false);
    expect(isNonCanonicalState(parseListingParams({ beden: "S" }))).toBe(true);
    expect(isNonCanonicalState(parseListingParams({ sirala: "cok-satan" }))).toBe(true);
    expect(isNonCanonicalState(parseListingParams({ sayfa: "2" }))).toBe(true);
    expect(hasActiveFilters(parseListingParams({ renk: "siyah" }))).toBe(true);
  });

  it("toggles values without mutating", () => {
    const base = ["S"];
    expect(toggleValue(base, "M")).toEqual(["S", "M"]);
    expect(toggleValue(["S", "M"], "S")).toEqual(["M"]);
    expect(base).toEqual(["S"]);
  });
});

describe("variantSummaryText", () => {
  it("formats size and color counts", () => {
    expect(variantSummaryText({ sizeCount: 10, colorCount: 1 })).toBe("10 Beden");
    expect(variantSummaryText({ sizeCount: 10, colorCount: 2 })).toBe("2 Renk 10 Beden");
    expect(variantSummaryText({ sizeCount: 0, colorCount: 3 })).toBe("");
  });
});

describe("mergeUnique", () => {
  it("never duplicates ids across pages", () => {
    const merged = mergeUnique([{ id: "a" }, { id: "b" }], [{ id: "b" }, { id: "c" }, { id: "c" }]);
    expect(merged.map((item) => item.id)).toEqual(["a", "b", "c"]);
  });
});

describe("slugify", () => {
  it("folds Turkish characters", () => {
    expect(slugify("Gümüş")).toBe("gumus");
    expect(slugify("Kırmızı")).toBe("kirmizi");
    expect(slugify("İnci Siyah")).toBe("inci-siyah");
  });
});
