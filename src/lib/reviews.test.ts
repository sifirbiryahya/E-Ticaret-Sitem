import { describe, expect, it } from "vitest";
import { formatRatingValue, formatReviewDate, reviewPageWindow, shortenAuthorName } from "./reviews";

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

describe("formatReviewDate()", () => {
  it("formats ISO dates as Turkish long dates", () => {
    expect(formatReviewDate("2025-12-10T09:30:00.000Z")).toBe("10 Aralık 2025");
  });
  it("uses the Istanbul calendar day", () => {
    expect(formatReviewDate("2025-12-09T22:30:00.000Z")).toBe("10 Aralık 2025");
  });
  it("returns an empty string for invalid input", () => {
    expect(formatReviewDate("nope")).toBe("");
  });
});

describe("reviewPageWindow()", () => {
  it("returns an empty window without pages", () => {
    expect(reviewPageWindow(1, 0)).toEqual([]);
  });
  it("shows fewer numbers when there are few pages", () => {
    expect(reviewPageWindow(1, 1)).toEqual([1]);
    expect(reviewPageWindow(2, 2)).toEqual([1, 2]);
  });
  it("keeps the current page centred when possible", () => {
    expect(reviewPageWindow(1, 9)).toEqual([1, 2, 3]);
    expect(reviewPageWindow(5, 9)).toEqual([4, 5, 6]);
    expect(reviewPageWindow(9, 9)).toEqual([7, 8, 9]);
  });
});
