import { describe, expect, it } from "vitest";
import { ORDER_ACCESS_MAX_ENTRIES, ORDER_ACCESS_TTL_SECONDS, addOrderAccess, hasOrderAccess } from "./order-access";

const SECRET = "s".repeat(32);
const NOW = 1_800_000_000;

describe("order access cookie", () => {
  it("grants access to the order it was issued for only", () => {
    const cookie = addOrderAccess(undefined, "TR-100001", SECRET, NOW);
    expect(hasOrderAccess(cookie, "TR-100001", SECRET, NOW + 10)).toBe(true);
    expect(hasOrderAccess(cookie, "TR-100002", SECRET, NOW + 10)).toBe(false);
  });

  it("expires", () => {
    const cookie = addOrderAccess(undefined, "TR-100001", SECRET, NOW);
    expect(hasOrderAccess(cookie, "TR-100001", SECRET, NOW + ORDER_ACCESS_TTL_SECONDS - 1)).toBe(true);
    expect(hasOrderAccess(cookie, "TR-100001", SECRET, NOW + ORDER_ACCESS_TTL_SECONDS)).toBe(false);
  });

  it("rejects a wrong secret and a tampered signature or expiry", () => {
    const cookie = addOrderAccess(undefined, "TR-100001", SECRET, NOW);
    expect(hasOrderAccess(cookie, "TR-100001", "x".repeat(32), NOW)).toBe(false);
    const [no, exp, sig] = cookie.split(".");
    expect(hasOrderAccess(`${no}.${Number(exp) + 99999}.${sig}`, "TR-100001", SECRET, NOW)).toBe(false);
    expect(hasOrderAccess(`${no}.${exp}.${sig.slice(0, -2)}AA`, "TR-100001", SECRET, NOW)).toBe(false);
    // başka siparişin imzasını kendi numarasına yapıştırma
    const other = addOrderAccess(undefined, "TR-100009", SECRET, NOW).split(".");
    expect(hasOrderAccess(`TR-100001.${other[1]}.${other[2]}`, "TR-100001", SECRET, NOW)).toBe(false);
  });

  it("ignores garbage input", () => {
    for (const junk of [undefined, "", ",,,", "a.b.c", "TR-1.99999999999999.sig", "\u0000.1.2"]) {
      expect(hasOrderAccess(junk, "TR-100001", SECRET, NOW)).toBe(false);
    }
    expect(hasOrderAccess(addOrderAccess(undefined, "TR-1", SECRET, NOW), "../etc", SECRET, NOW)).toBe(false);
    expect(() => addOrderAccess(undefined, "bad number", SECRET, NOW)).toThrow(RangeError);
  });

  it("keeps earlier valid orders, drops expired ones and caps the list", () => {
    let cookie = addOrderAccess(undefined, "TR-100001", SECRET, NOW);
    cookie = addOrderAccess(cookie, "TR-100002", SECRET, NOW + 5);
    expect(hasOrderAccess(cookie, "TR-100001", SECRET, NOW + 6)).toBe(true);
    expect(hasOrderAccess(cookie, "TR-100002", SECRET, NOW + 6)).toBe(true);

    // ilk kayıt süresi dolunca yeni kayıt eklenirken temizlenir
    const later = NOW + ORDER_ACCESS_TTL_SECONDS + 1;
    const renewed = addOrderAccess(cookie, "TR-100003", SECRET, later);
    expect(hasOrderAccess(renewed, "TR-100001", SECRET, later)).toBe(false);
    expect(hasOrderAccess(renewed, "TR-100003", SECRET, later)).toBe(true);

    let many = "";
    for (let i = 0; i < ORDER_ACCESS_MAX_ENTRIES + 3; i++) many = addOrderAccess(many, `TR-2000${i}`, SECRET, NOW + i);
    expect(many.split(",")).toHaveLength(ORDER_ACCESS_MAX_ENTRIES);
    expect(hasOrderAccess(many, "TR-20000", SECRET, NOW + 100)).toBe(false);
    expect(hasOrderAccess(many, `TR-2000${ORDER_ACCESS_MAX_ENTRIES + 2}`, SECRET, NOW + 100)).toBe(true);
  });

  it("refreshing the same order replaces its entry instead of duplicating", () => {
    let cookie = addOrderAccess(undefined, "TR-100001", SECRET, NOW);
    cookie = addOrderAccess(cookie, "TR-100001", SECRET, NOW + 100);
    expect(cookie.split(",")).toHaveLength(1);
  });
});
