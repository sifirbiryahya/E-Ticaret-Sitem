import { describe, expect, it } from "vitest";
import { fieldErrors } from "./auth";
import { checkoutSessionSchema, couponCodeSchema, couponQuoteSchema } from "./checkout";

const valid = {
  lines: [{ variantId: "v1", qty: 2 }],
  email: "Ayse@Example.com",
  address: {
    firstName: "Ayşe",
    lastName: "Yılmaz",
    line1: "Atatürk Cd. No:1",
    postalCode: "34710",
    city: "İstanbul",
    district: "Kadıköy",
    phone: "0532 123 45 67",
  },
  shippingMethod: "standard" as const,
  acceptTerms: true as const,
  acceptPreInfo: true as const,
};

describe("checkoutSessionSchema", () => {
  it("accepts a valid payload and normalizes email and phone", () => {
    const parsed = checkoutSessionSchema.parse(valid);
    expect(parsed.email).toBe("ayse@example.com");
    expect(parsed.address.phone).toBe("+905321234567");
    expect(parsed.saveAddress).toBe(false);
  });

  it("drops client-supplied money fields", () => {
    const parsed = checkoutSessionSchema.parse({
      ...valid,
      totalMinor: 1,
      shippingMinor: 0,
      discountMinor: 99999,
      lines: [{ variantId: "v1", qty: 1, unitPriceMinor: 1, seenPriceMinor: 1 }],
    });
    expect(parsed).not.toHaveProperty("totalMinor");
    expect(parsed).not.toHaveProperty("shippingMinor");
    expect(parsed).not.toHaveProperty("discountMinor");
    expect(parsed.lines[0]).toEqual({ variantId: "v1", qty: 1 });
  });

  it("requires both consents", () => {
    for (const key of ["acceptTerms", "acceptPreInfo"] as const) {
      expect(checkoutSessionSchema.safeParse({ ...valid, [key]: false }).success).toBe(false);
      const rest: Record<string, unknown> = { ...valid };
      delete rest[key];
      expect(checkoutSessionSchema.safeParse(rest).success).toBe(false);
    }
  });

  it("rejects an empty cart, bad qty and an unknown shipping method", () => {
    expect(checkoutSessionSchema.safeParse({ ...valid, lines: [] }).success).toBe(false);
    expect(checkoutSessionSchema.safeParse({ ...valid, lines: [{ variantId: "v1", qty: 0 }] }).success).toBe(false);
    expect(checkoutSessionSchema.safeParse({ ...valid, lines: [{ variantId: "v1", qty: 11 }] }).success).toBe(false);
    expect(checkoutSessionSchema.safeParse({ ...valid, shippingMethod: "express" }).success).toBe(false);
  });

  it("cross-validates province and district", () => {
    const result = checkoutSessionSchema.safeParse({ ...valid, address: { ...valid.address, district: "Çankaya" } });
    expect(result.success).toBe(false);
    if (!result.success) expect(fieldErrors(result.error)["address.district"]).toBe("İl ve ilçe eşleşmiyor");
  });

  it("validates the postal code and phone with Turkish messages", () => {
    const result = checkoutSessionSchema.safeParse({
      ...valid,
      address: { ...valid.address, postalCode: "123", phone: "12" },
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = fieldErrors(result.error);
      expect(errors["address.postalCode"]).toMatch(/5 haneli/);
      expect(errors["address.phone"]).toMatch(/telefon/i);
    }
  });
});

describe("couponCodeSchema / couponQuoteSchema", () => {
  it("trims and uppercases", () => {
    expect(couponCodeSchema.parse("  yaz10 ")).toBe("YAZ10");
  });
  it("rejects odd characters", () => {
    expect(couponCodeSchema.safeParse("a b").success).toBe(false);
    expect(couponCodeSchema.safeParse("x'; --").success).toBe(false);
  });
  it("requires lines for a quote", () => {
    expect(couponQuoteSchema.safeParse({ code: "YAZ10", lines: [] }).success).toBe(false);
    expect(couponQuoteSchema.safeParse({ code: "YAZ10", lines: [{ variantId: "v", qty: 1 }] }).success).toBe(true);
  });
});
