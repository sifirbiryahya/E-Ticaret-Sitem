import { describe, expect, it } from "vitest";
import { discountPercent, formatTRY, minorToDecimalString, tl } from "./money";

describe("discountPercent()", () => {
  it("computes the rounded percentage", () => {
    expect(discountPercent(166500, 124900)).toBe(25);
    expect(discountPercent(18900, 13230)).toBe(30);
    expect(discountPercent(10000, 9230)).toBe(8);
  });

  it("returns 0 when there is no real discount", () => {
    expect(discountPercent(10000, 10000)).toBe(0);
    expect(discountPercent(10000, 12000)).toBe(0);
    expect(discountPercent(0, 0)).toBe(0);
  });

  it("rejects non-integer amounts", () => {
    expect(() => discountPercent(100.5, 50)).toThrow(RangeError);
  });
});

describe("tl()", () => {
  it("converts whole lira to kuruş", () => {
    expect(tl(1249)).toBe(124900);
    expect(tl(1500)).toBe(150000);
  });

  it("rounds to the nearest kuruş", () => {
    expect(tl(10.994)).toBe(1099);
    expect(tl(10.996)).toBe(1100);
  });

  it("rounds half away from zero and survives binary drift", () => {
    expect(tl(1.005)).toBe(101);
    expect(tl(0.1 + 0.2)).toBe(30);
    expect(tl(-1.005)).toBe(-101);
  });

  it("handles zero and negatives", () => {
    expect(tl(0)).toBe(0);
    expect(Object.is(tl(-0), 0)).toBe(true);
    expect(tl(-12.5)).toBe(-1250);
  });

  it("rejects non-finite input", () => {
    expect(() => tl(Number.NaN)).toThrow(RangeError);
    expect(() => tl(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });
});

describe("formatTRY()", () => {
  it("uses the reference format by default", () => {
    expect(formatTRY(124900)).toBe("₺ 1,249.00");
    expect(formatTRY(5)).toBe("₺ 0.05");
    expect(formatTRY(99)).toBe("₺ 0.99");
  });

  it("formats zero", () => {
    expect(formatTRY(0)).toBe("₺ 0.00");
  });

  it("groups thousands", () => {
    expect(formatTRY(100000000)).toBe("₺ 1,000,000.00");
    expect(formatTRY(99999)).toBe("₺ 999.99");
    expect(formatTRY(100000)).toBe("₺ 1,000.00");
  });

  it("puts the sign first for negatives", () => {
    expect(formatTRY(-1250)).toBe("-₺ 12.50");
    expect(formatTRY(-5)).toBe("-₺ 0.05");
  });

  it("supports the Turkish style", () => {
    expect(formatTRY(124900, "tr")).toBe("1.249,00 ₺");
    expect(formatTRY(0, "tr")).toBe("0,00 ₺");
    expect(formatTRY(-1250, "tr")).toBe("-12,50 ₺");
  });

  it("rejects non-integer minor units", () => {
    expect(() => formatTRY(12.5)).toThrow(RangeError);
  });
});

describe("tl() + formatTRY()", () => {
  it("round-trips a typical price", () => {
    expect(formatTRY(tl(1249))).toBe("₺ 1,249.00");
    expect(formatTRY(tl(1399.9))).toBe("₺ 1,399.90");
  });
});

describe("minorToDecimalString()", () => {
  it("formats kuruş as a plain decimal string", () => {
    expect(minorToDecimalString(124900)).toBe("1249.00");
    expect(minorToDecimalString(5)).toBe("0.05");
    expect(minorToDecimalString(13230)).toBe("132.30");
  });
  it("rejects negative or fractional input", () => {
    expect(() => minorToDecimalString(-1)).toThrow(RangeError);
    expect(() => minorToDecimalString(1.5)).toThrow(RangeError);
  });
});
