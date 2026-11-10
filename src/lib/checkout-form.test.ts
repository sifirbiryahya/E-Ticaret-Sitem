import { describe, expect, it } from "vitest";
import {
  addressFieldFor,
  buildSessionPayload,
  createAddressFormSchema,
  formatNationalPhone,
  nationalPhoneDigits,
  nationalPhoneFromStored,
  type AddressStepResult,
} from "./checkout-form";
import { checkoutSessionSchema } from "./validators/checkout";

const step: AddressStepResult = {
  address: {
    firstName: "Ayşe",
    lastName: "Yılmaz",
    line1: "Atatürk Cd. 12",
    line2: "",
    postalCode: "34710",
    city: "İstanbul",
    district: "Kadıköy",
    phone: "5321234567",
  },
  email: "ayse@example.com",
  saveAddress: false,
  addressTitle: "",
};

describe("nationalPhoneDigits", () => {
  it("keeps ten national digits and drops +90 / 0 prefixes and punctuation", () => {
    expect(nationalPhoneDigits("0532 123 45 67")).toBe("5321234567");
    expect(nationalPhoneDigits("+90 532 123 45 67")).toBe("5321234567");
    expect(nationalPhoneDigits("532-123-45-67-99")).toBe("5321234567");
    expect(nationalPhoneDigits("abc")).toBe("");
  });
  it("reads a stored +90 number back", () => {
    expect(nationalPhoneFromStored("+905321234567")).toBe("5321234567");
    expect(nationalPhoneFromStored("bozuk")).toBe("");
  });
});

describe("formatNationalPhone", () => {
  it("groups ten digits and leaves partial input alone", () => {
    expect(formatNationalPhone("5321234567")).toBe("532 123 45 67");
    expect(formatNationalPhone("532")).toBe("532");
  });
});

describe("createAddressFormSchema", () => {
  const valid = { ...step.address, email: "ayse@example.com", saveAddress: false, addressTitle: "" };

  it("accepts a valid address (guest) and normalises the phone", () => {
    const parsed = createAddressFormSchema({ requireEmail: true }).safeParse(valid);
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.phone).toBe("+905321234567");
  });

  it("requires an e-mail only for guests", () => {
    const noEmail = { ...valid, email: "" };
    expect(createAddressFormSchema({ requireEmail: true }).safeParse(noEmail).success).toBe(false);
    expect(createAddressFormSchema({ requireEmail: false }).safeParse(noEmail).success).toBe(true);
  });

  it("flags a district that does not belong to the province, and bad postal code / phone", () => {
    const schema = createAddressFormSchema({ requireEmail: false });
    const mismatch = schema.safeParse({ ...valid, district: "Çankaya" });
    expect(mismatch.success).toBe(false);
    if (!mismatch.success) expect(mismatch.error.issues.map((issue) => issue.path.join("."))).toEqual(["district"]);

    // Alan biçim hataları ilçe kontrolünden önce gelir (zod: temel şema hatasında refine çalışmaz).
    const bad = schema.safeParse({ ...valid, postalCode: "123", phone: "123" });
    expect(bad.success).toBe(false);
    if (!bad.success) {
      expect(bad.error.issues.map((issue) => issue.path.join("."))).toEqual(["postalCode", "phone"]);
    }
  });
});

describe("buildSessionPayload", () => {
  it("sends only identifiers, quantities and form data (never prices) and passes the server schema", () => {
    const payload = buildSessionPayload({
      lines: [
        { variantId: "v1", qty: 2, seenPriceMinor: 1, extra: "x" } as never,
        { variantId: "v2", qty: 1, upsellOf: "v1" },
      ],
      step,
      couponCode: "YAZ10",
    });
    expect(JSON.stringify(payload)).not.toMatch(/seenPrice|price|total|shippingMinor|extra/i);
    expect(payload.lines).toEqual([
      { variantId: "v1", qty: 2 },
      { variantId: "v2", qty: 1, upsellOf: "v1" },
    ]);
    expect(payload.address.phone).toBe("+905321234567");
    expect(payload.address.line2).toBeUndefined();
    expect(payload.couponCode).toBe("YAZ10");
    expect(checkoutSessionSchema.safeParse(payload).success).toBe(true);
  });

  it("omits e-mail for signed-in users and the title unless the address is saved", () => {
    const payload = buildSessionPayload({
      lines: [{ variantId: "v1", qty: 1 }],
      step: { ...step, email: null, saveAddress: true, addressTitle: "Ev" },
      couponCode: null,
    });
    expect(payload).not.toHaveProperty("email");
    expect(payload.addressTitle).toBe("Ev");
    expect(payload).not.toHaveProperty("couponCode");
    const unsaved = buildSessionPayload({
      lines: [{ variantId: "v1", qty: 1 }],
      step: { ...step, saveAddress: false, addressTitle: "Ev" },
      couponCode: null,
    });
    expect(unsaved).not.toHaveProperty("addressTitle");
  });
});

describe("addressFieldFor", () => {
  it("maps server paths to form fields", () => {
    expect(addressFieldFor("address.city")).toBe("city");
    expect(addressFieldFor("email")).toBe("email");
    expect(addressFieldFor("couponCode")).toBeNull();
    expect(addressFieldFor("acceptTerms")).toBeNull();
  });
});
