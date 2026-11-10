import { describe, expect, it } from "vitest";
import { couponFormSchema, type CouponFormInput } from "./coupon-schema";
import { formatIstanbulLocal, parseIstanbulLocal } from "./format";

function input(overrides: Partial<CouponFormInput> = {}): CouponFormInput {
  return {
    code: "yaz10",
    type: "PERCENT",
    value: "10",
    minSubtotal: "",
    usageLimit: "",
    startsAt: "",
    endsAt: "",
    isActive: true,
    ...overrides,
  };
}
function errorsOf(i: CouponFormInput): Record<string, string> {
  const r = couponFormSchema.safeParse(i);
  if (r.success) return {};
  const out: Record<string, string> = {};
  for (const issue of r.error.issues) out[issue.path.join(".")] ??= issue.message;
  return out;
}

describe("couponFormSchema", () => {
  it("kodu büyük harfe çevirir; yüzde kuponunu kabul eder", () => {
    const r = couponFormSchema.safeParse(input());
    expect(r.success && r.data).toMatchObject({
      code: "YAZ10",
      type: "PERCENT",
      value: 10,
      minSubtotalMinor: 0,
      usageLimit: null,
      startsAt: null,
      endsAt: null,
    });
  });
  it("sabit tutarı TL'den kuruşa çevirir", () => {
    const r = couponFormSchema.safeParse(input({ type: "FIXED", value: "100", minSubtotal: "500,50" }));
    expect(r.success && r.data).toMatchObject({ value: 10000, minSubtotalMinor: 50050 });
  });
  it.each(["0", "101", "5.5", "abc", "-1"])("geçersiz yüzde %j reddedilir", (value) => {
    expect(errorsOf(input({ value })).value).toBeTruthy();
  });
  it("sabit indirim asgari sepetten büyük olamaz", () => {
    expect(errorsOf(input({ type: "FIXED", value: "200", minSubtotal: "100" })).value).toMatch(/büyük olamaz/);
  });
  it.each(["ab", "a b", "ÇOK", "x".repeat(33), "kod!"])("geçersiz kod %j reddedilir", (code) => {
    expect(errorsOf(input({ code })).code).toBeTruthy();
  });
  it("kullanım limiti pozitif tam sayı ya da boş", () => {
    expect(errorsOf(input({ usageLimit: "0" })).usageLimit).toBeTruthy();
    expect(errorsOf(input({ usageLimit: "2.5" })).usageLimit).toBeTruthy();
    const r = couponFormSchema.safeParse(input({ usageLimit: "50" }));
    expect(r.success && r.data.usageLimit).toBe(50);
  });
  it("tarihler Türkiye saatiyle okunur; bitiş başlangıçtan sonra olmalı", () => {
    const r = couponFormSchema.safeParse(input({ startsAt: "2026-11-10T00:00", endsAt: "2026-11-11T00:00" }));
    expect(r.success && r.data.startsAt?.toISOString()).toBe("2026-11-09T21:00:00.000Z");
    expect(errorsOf(input({ startsAt: "2026-11-11T00:00", endsAt: "2026-11-10T00:00" })).endsAt).toBeTruthy();
    expect(errorsOf(input({ startsAt: "yarın" })).startsAt).toBeTruthy();
  });
});

describe("Istanbul datetime-local", () => {
  it("gidiş-dönüş", () => {
    const d = parseIstanbulLocal("2026-11-10T14:30");
    expect(d?.toISOString()).toBe("2026-11-10T11:30:00.000Z");
    expect(d && formatIstanbulLocal(d)).toBe("2026-11-10T14:30");
  });
  it("taşan gün ve bozuk biçimi reddeder", () => {
    expect(parseIstanbulLocal("2026-02-31T10:00")).toBeNull();
    expect(parseIstanbulLocal("2026-11-10 14:30")).toBeNull();
    expect(parseIstanbulLocal("")).toBeNull();
  });
});
