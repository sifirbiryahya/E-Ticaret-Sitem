import { describe, expect, it } from "vitest";
import { contactSchema } from "./contact";

const valid = {
  name: "Ayşe Yılmaz",
  email: "Ayse@Example.com",
  subject: "  Sipariş  ",
  message: "Merhaba, siparişim hakkında bilgi almak istiyorum.",
  consent: true as const,
};

describe("contactSchema", () => {
  it("geçerli girdiyi kırpar ve e-postayı küçültür", () => {
    const parsed = contactSchema.parse(valid);
    expect(parsed.email).toBe("ayse@example.com");
    expect(parsed.subject).toBe("Sipariş");
  });

  it("boş konuyu undefined yapar", () => {
    expect(contactSchema.parse({ ...valid, subject: "   " }).subject).toBeUndefined();
  });

  it("kısa mesajı ve geçersiz e-postayı reddeder", () => {
    expect(contactSchema.safeParse({ ...valid, message: "kısa" }).success).toBe(false);
    expect(contactSchema.safeParse({ ...valid, email: "yanlis" }).success).toBe(false);
  });

  it("KVKK onayı olmadan reddeder", () => {
    expect(contactSchema.safeParse({ ...valid, consent: false }).success).toBe(false);
    expect(contactSchema.safeParse({ ...valid, consent: undefined }).success).toBe(false);
  });

  it("bal küpü doluysa reddeder", () => {
    expect(contactSchema.safeParse({ ...valid, website: "http://spam" }).success).toBe(false);
    expect(contactSchema.safeParse({ ...valid, website: "" }).success).toBe(true);
  });

  it("çok uzun mesajı reddeder", () => {
    expect(contactSchema.safeParse({ ...valid, message: "a".repeat(2001) }).success).toBe(false);
  });
});
