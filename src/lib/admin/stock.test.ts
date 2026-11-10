import { describe, expect, it } from "vitest";
import { resolveStock } from "./stock";

describe("resolveStock", () => {
  it("değişmeyen stok, arada satış olsa da DB değerini korur (hayalet stok yok)", () => {
    // Form 10 ile açıldı, müşteri 3 aldı (DB 7), yönetici yalnız açıklamayı değiştirdi.
    expect(resolveStock(7, 10, 10)).toEqual({ ok: true, stock: 7 });
  });
  it("değişen stok fark olarak uygulanır", () => {
    // 10 → 15 (+5); arada 3 satıldı → 7 + 5 = 12
    expect(resolveStock(7, 15, 10)).toEqual({ ok: true, stock: 12 });
    // 10 → 4 (-6); arada satış yok
    expect(resolveStock(10, 4, 10)).toEqual({ ok: true, stock: 4 });
  });
  it("fark negatif sonuç üretirse reddeder", () => {
    // 10 → 0 (-10) ama arada 3 satıldı (DB 7) → -3
    const result = resolveStock(7, 0, 10);
    expect(result.ok).toBe(false);
  });
  it("tükenene kadar düşürmeye izin verir", () => {
    expect(resolveStock(7, 3, 10)).toEqual({ ok: true, stock: 0 });
  });
  it("original yoksa mutlak ayar", () => {
    expect(resolveStock(7, 20, undefined)).toEqual({ ok: true, stock: 20 });
  });
  it("geçersiz girdi reddedilir", () => {
    expect(resolveStock(-1, 1, 1).ok).toBe(false);
    expect(resolveStock(1, 1.5, 1).ok).toBe(false);
    expect(resolveStock(1, -2, 1).ok).toBe(false);
  });
});
