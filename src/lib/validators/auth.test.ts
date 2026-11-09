import { describe, expect, it } from "vitest";
import {
  changePasswordSchema,
  fieldErrors,
  loginSchema,
  passwordSchema,
  registerSchema,
  resetPasswordSchema,
  safeNextPath,
} from "./auth";

const validRegister = {
  firstName: " Ayşe ",
  lastName: "Yılmaz",
  email: "  Ayse@Example.COM ",
  password: "Sifre1234",
  passwordConfirm: "Sifre1234",
  terms: true,
  marketing: false,
};

describe("passwordSchema", () => {
  it("requires length, a letter and a digit", () => {
    expect(passwordSchema.safeParse("Sifre1234").success).toBe(true);
    expect(passwordSchema.safeParse("kısa1").success).toBe(false);
    expect(passwordSchema.safeParse("sadeceharflersifre").success).toBe(false);
    expect(passwordSchema.safeParse("123456789").success).toBe(false);
  });
  it("accepts Turkish letters as letters", () => {
    expect(passwordSchema.safeParse("şğüöçıİ12345").success).toBe(true);
  });
  it("rejects absurdly long input", () => {
    expect(passwordSchema.safeParse("a1".repeat(100)).success).toBe(false);
  });
});

describe("registerSchema", () => {
  it("trims and lower-cases the email and names", () => {
    const parsed = registerSchema.parse(validRegister);
    expect(parsed.email).toBe("ayse@example.com");
    expect(parsed.firstName).toBe("Ayşe");
  });
  it("requires the terms checkbox", () => {
    const r = registerSchema.safeParse({ ...validRegister, terms: false });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error).terms).toBeTruthy();
  });
  it("marketing consent defaults to false", () => {
    const { marketing: _drop, ...rest } = validRegister;
    void _drop;
    expect(registerSchema.parse(rest).marketing).toBe(false);
  });
  it("flags a password mismatch on the confirm field", () => {
    const r = registerSchema.safeParse({ ...validRegister, passwordConfirm: "Baska1234" });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error).passwordConfirm).toBe("Şifreler eşleşmiyor");
  });
  it("rejects an invalid email", () => {
    expect(registerSchema.safeParse({ ...validRegister, email: "yok" }).success).toBe(false);
  });
});

describe("loginSchema", () => {
  it("does not apply the password policy", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
  });
  it("needs both fields", () => {
    expect(loginSchema.safeParse({ email: "", password: "" }).success).toBe(false);
  });
});

describe("reset/change password schemas", () => {
  it("apply the policy and match check", () => {
    expect(resetPasswordSchema.safeParse({ password: "Sifre1234", passwordConfirm: "Sifre1234" }).success).toBe(true);
    expect(resetPasswordSchema.safeParse({ password: "zayif", passwordConfirm: "zayif" }).success).toBe(false);
    expect(
      changePasswordSchema.safeParse({ currentPassword: "eski", password: "Sifre1234", passwordConfirm: "Sifre12345" }).success,
    ).toBe(false);
  });
});

describe("safeNextPath", () => {
  it("allows local paths with query strings", () => {
    expect(safeNextPath("/odeme")).toBe("/odeme");
    expect(safeNextPath("/hesabim/adreslerim?x=1")).toBe("/hesabim/adreslerim?x=1");
  });
  it("blocks external and protocol-relative targets", () => {
    for (const bad of ["https://evil.com", "//evil.com", "/\\evil.com", "javascript:alert(1)", "evil.com", "/a\\b", "/a\nb"]) {
      expect(safeNextPath(bad)).toBe("/hesabim");
    }
  });
  it("avoids redirect loops into the auth pages", () => {
    expect(safeNextPath("/giris?next=/x")).toBe("/hesabim");
    expect(safeNextPath("/uye-ol")).toBe("/hesabim");
  });
  it("falls back for empty values and honours a custom fallback", () => {
    expect(safeNextPath(null)).toBe("/hesabim");
    expect(safeNextPath("", "/")).toBe("/");
  });
});
