import { describe, expect, it } from "vitest";
import { FREE_SHIPPING_THRESHOLD_MINOR, SHIPPING_FEE_MINOR } from "@/config/shipping";
import {
  amountToFreeShipping,
  allocateProportionally,
  applyPercentDiscount,
  computeTotals,
  discountAmount,
  discountBadgePercent,
  percentOf,
  shippingFor,
} from "./pricing";

describe("discountBadgePercent()", () => {
  it("rounds to the nearest whole percent", () => {
    expect(discountBadgePercent(10000, 9230)).toBe(8);
    expect(discountBadgePercent(10000, 9250)).toBe(8); // 7.5 → 8
    expect(discountBadgePercent(10000, 9251)).toBe(7); // 7.49 → 7
  });

  it("is 0 without a real discount", () => {
    expect(discountBadgePercent(10000, 10000)).toBe(0);
    expect(discountBadgePercent(0, 0)).toBe(0);
  });
});

describe("percentOf() / applyPercentDiscount()", () => {
  it("handles zero amount and zero/100 percent", () => {
    expect(percentOf(0, 30)).toBe(0);
    expect(applyPercentDiscount(12345, 0)).toBe(12345);
    expect(applyPercentDiscount(12345, 100)).toBe(0);
  });

  it("rounds half a kuruş up", () => {
    expect(percentOf(1, 50)).toBe(1); // 0.5 → 1
    expect(percentOf(1, 49)).toBe(0); // 0.49 → 0
    expect(percentOf(3, 50)).toBe(2); // 1.5 → 2
    expect(applyPercentDiscount(1, 50)).toBe(0);
  });

  it("applies the 30% upsell discount in whole kuruş", () => {
    expect(applyPercentDiscount(18900, 30)).toBe(13230);
    expect(applyPercentDiscount(19999, 30)).toBe(13999); // discount 5999.7 → 6000
  });

  it("rejects bad input", () => {
    expect(() => percentOf(-1, 10)).toThrow(RangeError);
    expect(() => percentOf(100.5, 10)).toThrow(RangeError);
    expect(() => percentOf(100, 101)).toThrow(RangeError);
    expect(() => percentOf(100, 10.5)).toThrow(RangeError);
  });
});

describe("shippingFor()", () => {
  it("is free for an empty cart", () => {
    expect(shippingFor(0)).toBe(0);
  });

  it("charges at and below the threshold, is free strictly above", () => {
    expect(shippingFor(FREE_SHIPPING_THRESHOLD_MINOR - 1)).toBe(SHIPPING_FEE_MINOR);
    expect(shippingFor(FREE_SHIPPING_THRESHOLD_MINOR)).toBe(SHIPPING_FEE_MINOR);
    expect(shippingFor(FREE_SHIPPING_THRESHOLD_MINOR + 1)).toBe(0);
  });

  it("accepts an explicit config", () => {
    const config = { freeThresholdMinor: 10000, feeMinor: 2500 };
    expect(shippingFor(9999, config)).toBe(2500);
    expect(shippingFor(10001, config)).toBe(0);
  });

  it("rejects negative or fractional subtotals", () => {
    expect(() => shippingFor(-1)).toThrow(RangeError);
    expect(() => shippingFor(10.5)).toThrow(RangeError);
  });
});

describe("amountToFreeShipping()", () => {
  it("returns the kuruş needed to get strictly above the threshold", () => {
    expect(amountToFreeShipping(FREE_SHIPPING_THRESHOLD_MINOR)).toBe(1);
    expect(amountToFreeShipping(FREE_SHIPPING_THRESHOLD_MINOR - 100)).toBe(101);
    expect(amountToFreeShipping(FREE_SHIPPING_THRESHOLD_MINOR + 1)).toBe(0);
    expect(amountToFreeShipping(0)).toBe(FREE_SHIPPING_THRESHOLD_MINOR + 1);
  });
});

describe("discountAmount()", () => {
  it("computes percent and fixed discounts", () => {
    expect(discountAmount(10000, { type: "PERCENT", value: 10 })).toBe(1000);
    expect(discountAmount(10000, { type: "FIXED", value: 2500 })).toBe(2500);
  });

  it("never exceeds the subtotal", () => {
    expect(discountAmount(1000, { type: "FIXED", value: 5000 })).toBe(1000);
    expect(discountAmount(1000, { type: "PERCENT", value: 100 })).toBe(1000);
  });

  it("respects the minimum subtotal (exact minimum qualifies)", () => {
    const rule = { type: "FIXED", value: 500, minSubtotalMinor: 10000 } as const;
    expect(discountAmount(9999, rule)).toBe(0);
    expect(discountAmount(10000, rule)).toBe(500);
  });
});

describe("computeTotals()", () => {
  it("returns zeros for an empty cart", () => {
    expect(computeTotals({ lines: [] })).toEqual({
      subtotalMinor: 0,
      discountMinor: 0,
      shippingMinor: 0,
      totalMinor: 0,
    });
  });

  it("adds shipping below the threshold", () => {
    const totals = computeTotals({ lines: [{ unitPriceMinor: 10000, qty: 2 }] });
    expect(totals.subtotalMinor).toBe(20000);
    expect(totals.shippingMinor).toBe(SHIPPING_FEE_MINOR);
    expect(totals.totalMinor).toBe(20000 + SHIPPING_FEE_MINOR);
  });

  it("is free just above the threshold", () => {
    const totals = computeTotals({
      lines: [{ unitPriceMinor: FREE_SHIPPING_THRESHOLD_MINOR + 1, qty: 1 }],
    });
    expect(totals.shippingMinor).toBe(0);
    expect(totals.totalMinor).toBe(FREE_SHIPPING_THRESHOLD_MINOR + 1);
  });

  it("decides shipping after the coupon", () => {
    const totals = computeTotals({
      lines: [{ unitPriceMinor: FREE_SHIPPING_THRESHOLD_MINOR + 100, qty: 1 }],
      discount: { type: "FIXED", value: 500 },
    });
    expect(totals.discountMinor).toBe(500);
    expect(totals.shippingMinor).toBe(SHIPPING_FEE_MINOR);
    expect(totals.totalMinor).toBe(FREE_SHIPPING_THRESHOLD_MINOR + 100 - 500 + SHIPPING_FEE_MINOR);
  });

  it("stays integer with an odd-kuruş percent coupon", () => {
    const totals = computeTotals({
      lines: [{ unitPriceMinor: 3333, qty: 3 }],
      discount: { type: "PERCENT", value: 15 },
    });
    expect(totals.subtotalMinor).toBe(9999);
    expect(totals.discountMinor).toBe(1500); // 1499.85 → 1500
    expect(Number.isInteger(totals.totalMinor)).toBe(true);
  });

  it("rejects invalid lines", () => {
    expect(() => computeTotals({ lines: [{ unitPriceMinor: 100, qty: 0 }] })).toThrow(RangeError);
    expect(() => computeTotals({ lines: [{ unitPriceMinor: 99.5, qty: 1 }] })).toThrow(RangeError);
    expect(() => computeTotals({ lines: [{ unitPriceMinor: -1, qty: 1 }] })).toThrow(RangeError);
  });
});

describe("allocateProportionally()", () => {
  it("splits proportionally and always sums to the total", () => {
    const shares = allocateProportionally(1000, [3333, 3333, 3334]);
    expect(shares.reduce((a, b) => a + b, 0)).toBe(1000);
    expect(shares).toEqual([333, 333, 334]);
  });

  it("puts the rounding remainder on the last lines first", () => {
    expect(allocateProportionally(100, [1, 1, 1], [100, 100, 100])).toEqual([33, 33, 34]);
    expect(allocateProportionally(2, [1, 1, 1])).toEqual([0, 1, 1]);
  });

  it("returns zeros for a zero total", () => {
    expect(allocateProportionally(0, [500, 700])).toEqual([0, 0]);
  });

  it("never exceeds the caps and spills the remainder to lines with room", () => {
    const shares = allocateProportionally(50, [10, 90], [3, 100]);
    expect(shares).toEqual([3, 47]);
  });

  it("throws when the total cannot fit under the caps", () => {
    expect(() => allocateProportionally(100, [50, 50], [10, 10])).toThrow(RangeError);
    expect(() => allocateProportionally(1, [0, 0])).toThrow(RangeError);
  });

  it("handles large amounts without precision loss", () => {
    const shares = allocateProportionally(99_999_999, [9_999_999_00, 5_000_000_01]);
    expect(shares.reduce((a, b) => a + b, 0)).toBe(99_999_999);
  });
});
