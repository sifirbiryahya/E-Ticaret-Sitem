import { describe, expect, it } from "vitest";
import { addressSchema, normalizePhoneTR, profileSchema } from "./address";

describe("normalizePhoneTR", () => {
  it("normalizes common Turkish formats", () => {
    for (const raw of ["0532 123 45 67", "532 123 45 67", "+90 532 123 45 67", "905321234567", "(0532) 123-4567"]) {
      expect(normalizePhoneTR(raw)).toBe("+905321234567");
    }
  });
  it("rejects bad numbers", () => {
    for (const raw of ["", "abc", "12345", "0132 123 45 67", "+1 202 555 0100", "53212345678"]) {
      expect(normalizePhoneTR(raw)).toBeNull();
    }
  });
});

const base = {
  title: "Ev",
  firstName: "Ayşe",
  lastName: "Yılmaz",
  line1: "Atatürk Cad. No:1",
  postalCode: "34000",
  city: "İstanbul",
  district: "Kadıköy",
  phone: "0532 123 45 67",
};

describe("addressSchema", () => {
  it("accepts a valid address, normalizes the phone and defaults isDefault", () => {
    const parsed = addressSchema.parse(base);
    expect(parsed.phone).toBe("+905321234567");
    expect(parsed.isDefault).toBe(false);
    expect(parsed.line2).toBeNull();
  });
  it("rejects a bad postal code and an empty required field", () => {
    expect(addressSchema.safeParse({ ...base, postalCode: "3400" }).success).toBe(false);
    expect(addressSchema.safeParse({ ...base, city: " " }).success).toBe(false);
  });
});

describe("profileSchema", () => {
  it("allows an empty phone (stored as null)", () => {
    expect(profileSchema.parse({ name: " Ayşe Yılmaz ", phone: "" })).toEqual({ name: "Ayşe Yılmaz", phone: null });
  });
  it("rejects an invalid phone", () => {
    expect(profileSchema.safeParse({ name: "A", phone: "123" }).success).toBe(false);
  });
});
