import { describe, expect, it } from "vitest";
import { couponRejectionMessage, evaluateCoupon, type CouponRecord } from "./coupon";

const NOW = new Date("2026-11-10T12:00:00Z");
const base: CouponRecord = {
  code: "YAZ10",
  type: "PERCENT",
  value: 10,
  minSubtotalMinor: 0,
  usageLimit: null,
  usedCount: 0,
  startsAt: null,
  endsAt: null,
  isActive: true,
};

describe("evaluateCoupon()", () => {
  it("applies a percent coupon", () => {
    expect(evaluateCoupon(base, 100_00, NOW)).toMatchObject({ ok: true, discountMinor: 10_00, code: "YAZ10" });
  });

  it("applies a fixed coupon and never exceeds the subtotal", () => {
    const fixed = { ...base, type: "FIXED" as const, value: 500_00 };
    expect(evaluateCoupon(fixed, 100_00, NOW)).toMatchObject({ ok: true, discountMinor: 100_00 });
  });

  it("rejects an unknown or inactive coupon", () => {
    expect(evaluateCoupon(null, 100_00, NOW)).toEqual({ ok: false, reason: "NOT_FOUND" });
    expect(evaluateCoupon({ ...base, isActive: false }, 100_00, NOW)).toEqual({ ok: false, reason: "INACTIVE" });
  });

  it("respects the validity window (boundaries inclusive)", () => {
    expect(evaluateCoupon({ ...base, startsAt: new Date("2026-11-11T00:00:00Z") }, 100_00, NOW)).toEqual({
      ok: false,
      reason: "NOT_STARTED",
    });
    expect(evaluateCoupon({ ...base, endsAt: new Date("2026-11-09T00:00:00Z") }, 100_00, NOW)).toEqual({
      ok: false,
      reason: "EXPIRED",
    });
    expect(evaluateCoupon({ ...base, startsAt: NOW, endsAt: NOW }, 100_00, NOW).ok).toBe(true);
  });

  it("rejects when the usage limit is reached", () => {
    expect(evaluateCoupon({ ...base, usageLimit: 5, usedCount: 5 }, 100_00, NOW)).toEqual({
      ok: false,
      reason: "LIMIT_REACHED",
    });
    expect(evaluateCoupon({ ...base, usageLimit: 5, usedCount: 4 }, 100_00, NOW).ok).toBe(true);
  });

  it("enforces the minimum subtotal (equal is enough)", () => {
    const coupon = { ...base, minSubtotalMinor: 500_00 };
    expect(evaluateCoupon(coupon, 499_99, NOW)).toEqual({ ok: false, reason: "MIN_SUBTOTAL", minSubtotalMinor: 500_00 });
    expect(evaluateCoupon(coupon, 500_00, NOW).ok).toBe(true);
  });

  it("treats a zero discount as invalid", () => {
    expect(evaluateCoupon({ ...base, value: 0 }, 100_00, NOW)).toEqual({ ok: false, reason: "INACTIVE" });
  });
});

describe("couponRejectionMessage()", () => {
  it("is generic except for the minimum subtotal", () => {
    const generic = "Kupon kodu geçersiz ya da süresi dolmuş";
    for (const reason of ["NOT_FOUND", "INACTIVE", "NOT_STARTED", "EXPIRED", "LIMIT_REACHED"] as const) {
      expect(couponRejectionMessage({ ok: false, reason })).toBe(generic);
    }
    expect(couponRejectionMessage({ ok: false, reason: "MIN_SUBTOTAL", minSubtotalMinor: 500_00 })).toBe(
      "Bu kupon için sepet tutarı en az ₺ 500.00 olmalı",
    );
  });
});
