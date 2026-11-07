import { describe, expect, it } from "vitest";
import { formatRatingValue, shortenAuthorName } from "./reviews";

describe("shortenAuthorName()", () => {
  it("shortens the last name to an initial", () => {
    expect(shortenAuthorName("Yasemin Arslan")).toBe("Yasemin A.");
    expect(shortenAuthorName("Ali Can Özdemir")).toBe("Ali Can Ö.");
  });
  it("uses Turkish upper-casing for the initial", () => {
    expect(shortenAuthorName("Enes ışık")).toBe("Enes I.");
    expect(shortenAuthorName("Ece iplik")).toBe("Ece İ.");
  });
  it("keeps single words and already shortened names", () => {
    expect(shortenAuthorName("Can")).toBe("Can");
    expect(shortenAuthorName("Enes A.")).toBe("Enes A.");
    expect(shortenAuthorName("  ")).toBe("");
  });
});

describe("formatRatingValue()", () => {
  it("rounds to one decimal", () => {
    expect(formatRatingValue(4.83)).toBe("4.8");
    expect(formatRatingValue(4.85)).toBe("4.9");
    expect(formatRatingValue(5)).toBe("5.0");
  });
});
