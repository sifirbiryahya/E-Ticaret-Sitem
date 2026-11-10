import { describe, expect, it } from "vitest";
import { FREE_SHIPPING_THRESHOLD_MINOR, SHIPPING_FEE_MINOR } from "@/config/shipping";
import {
  basketTotal,
  computeCheckoutTotals,
  distributeBasket,
  findOverStock,
  toIyzicoPrice,
  type CheckoutLine,
} from "./checkout";

const line = (id: string, unitPriceMinor: number, qty = 1): CheckoutLine => ({
  id,
  name: `Ürün ${id}`,
  unitPriceMinor,
  qty,
});

describe("computeCheckoutTotals()", () => {
  it("adds shipping below the free threshold and none above it", () => {
    const small = computeCheckoutTotals({ lines: [line("a", 100_00)] });
    expect(small).toEqual({
      subtotalMinor: 100_00,
      discountMinor: 0,
      shippingMinor: SHIPPING_FEE_MINOR,
      totalMinor: 100_00 + SHIPPING_FEE_MINOR,
    });
    const big = computeCheckoutTotals({ lines: [line("a", FREE_SHIPPING_THRESHOLD_MINOR + 1)] });
    expect(big.shippingMinor).toBe(0);
  });

  it("computes the shipping fee on the post-coupon amount", () => {
    const totals = computeCheckoutTotals({
      lines: [line("a", FREE_SHIPPING_THRESHOLD_MINOR + 100)],
      discount: { type: "PERCENT", value: 10 },
    });
    expect(totals.shippingMinor).toBe(SHIPPING_FEE_MINOR);
    expect(totals.totalMinor).toBe(totals.subtotalMinor - totals.discountMinor + SHIPPING_FEE_MINOR);
  });

  it("caps the discount so every line keeps at least 1 kuruş", () => {
    const lines = [line("a", 500), line("b", 300)];
    const totals = computeCheckoutTotals({ lines, discount: { type: "PERCENT", value: 100 } });
    expect(totals.discountMinor).toBe(800 - 2);
    expect(totals.subtotalMinor - totals.discountMinor).toBe(2);
  });
});

describe("distributeBasket()", () => {
  it("sums to subtotal − discount + shipping for odd splits", () => {
    const lines = [line("a", 33_33, 3), line("b", 12_34), line("c", 99_99, 2)];
    const totals = computeCheckoutTotals({ lines, discount: { type: "PERCENT", value: 17 } });
    const items = distributeBasket({
      lines,
      discountMinor: totals.discountMinor,
      shippingMinor: totals.shippingMinor,
    });
    expect(basketTotal(items)).toBe(totals.totalMinor);
    expect(items.every((item) => item.priceMinor >= 1)).toBe(true);
  });

  it("adds a VIRTUAL shipping item only when shipping is charged", () => {
    const paid = distributeBasket({ lines: [line("a", 100_00)], discountMinor: 0, shippingMinor: SHIPPING_FEE_MINOR });
    expect(paid.at(-1)).toMatchObject({ id: "SHIPPING", itemType: "VIRTUAL", priceMinor: SHIPPING_FEE_MINOR });
    const free = distributeBasket({ lines: [line("a", 100_00)], discountMinor: 0, shippingMinor: 0 });
    expect(free).toHaveLength(1);
    expect(free[0].itemType).toBe("PHYSICAL");
  });

  it("puts the rounding remainder on the last product line, not on shipping", () => {
    const items = distributeBasket({
      lines: [line("a", 10_00), line("b", 10_00), line("c", 10_00)],
      discountMinor: 100,
      shippingMinor: 4990,
    });
    expect(items.map((item) => item.priceMinor)).toEqual([967, 967, 966, 4990]);
  });

  it("rejects an empty basket and zero-priced lines", () => {
    expect(() => distributeBasket({ lines: [], discountMinor: 0, shippingMinor: 0 })).toThrow(RangeError);
    expect(() => distributeBasket({ lines: [line("a", 0)], discountMinor: 0, shippingMinor: 0 })).toThrow(RangeError);
  });
});

describe("toIyzicoPrice()", () => {
  it("formats kuruş as a decimal string", () => {
    expect(toIyzicoPrice(124900)).toBe("1249.00");
    expect(toIyzicoPrice(5)).toBe("0.05");
  });
});

describe("findOverStock()", () => {
  it("merges lines of the same variant before comparing with stock", () => {
    const lines = [
      { variantId: "v1", qty: 2, stock: 3 },
      { variantId: "v1", qty: 2, stock: 3 },
      { variantId: "v2", qty: 1, stock: 1 },
    ];
    expect(findOverStock(lines)).toEqual(["v1"]);
  });

  it("returns nothing when every variant fits", () => {
    expect(findOverStock([{ variantId: "v1", qty: 3, stock: 3 }])).toEqual([]);
    expect(findOverStock([])).toEqual([]);
  });
});
