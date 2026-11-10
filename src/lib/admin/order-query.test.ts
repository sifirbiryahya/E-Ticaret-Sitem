import { describe, expect, it } from "vitest";
import { parseProductListQuery } from "./product-query";
import { pageCountOf, parseOrderListQuery, parsePage, parseSearch } from "./order-query";
import { appendAdminNote } from "./order-transitions";

describe("parseOrderListQuery", () => {
  it("geçerli durumu kabul eder, bilinmeyeni yok sayar", () => {
    expect(parseOrderListQuery({ durum: "PAID" }).status).toBe("PAID");
    expect(parseOrderListQuery({ durum: "paid" }).status).toBeNull();
    expect(parseOrderListQuery({ durum: "DROP TABLE" }).status).toBeNull();
    expect(parseOrderListQuery({}).status).toBeNull();
  });
  it("dizi değerde ilkini alır", () => {
    expect(parseOrderListQuery({ durum: ["SHIPPED", "PAID"] }).status).toBe("SHIPPED");
  });
});

describe("parsePage", () => {
  it.each([
    [undefined, 1],
    ["", 1],
    ["abc", 1],
    ["0", 1],
    ["-3", 1],
    ["2", 2],
    ["99999999", 1],
    ["99999", 10000],
  ])("%j → %i", (input, expected) => {
    expect(parsePage(input)).toBe(expected);
  });
});

describe("parseSearch", () => {
  it("kırpar, kontrol karakterlerini atar, uzunluğu sınırlar", () => {
    expect(parseSearch("  TR-100001 ")).toBe("TR-100001");
    expect(parseSearch("a\u0000b\nc")).toBe("a b c");
    expect(parseSearch("x".repeat(200))).toHaveLength(64);
    expect(parseSearch(undefined)).toBe("");
  });
});

describe("pageCountOf", () => {
  it("en az 1 sayfa", () => {
    expect(pageCountOf(0, 20)).toBe(1);
    expect(pageCountOf(20, 20)).toBe(1);
    expect(pageCountOf(21, 20)).toBe(2);
  });
});

describe("appendAdminNote", () => {
  const at = new Date("2026-11-10T14:05:00Z");
  it("tarih damgalı satır ekler", () => {
    expect(appendAdminNote(null, " Müşteri istedi ", at)).toBe("[2026-11-10 14:05] Müşteri istedi");
    expect(appendAdminNote("eski", "yeni", at)).toBe("eski\n[2026-11-10 14:05] yeni");
  });
  it("toplam uzunluğu sınırlar ve en yeni notu korur", () => {
    const result = appendAdminNote("x".repeat(5000), "SON", at);
    expect(result.length).toBe(2000);
    expect(result.endsWith("SON")).toBe(true);
  });
});

describe("parseProductListQuery", () => {
  it("durum, düşük stok ve sayfayı güvenle ayrıştırır", () => {
    expect(parseProductListQuery({ durum: "ACTIVE", stok: "uyari", sayfa: "3", q: " ceket " })).toEqual({
      q: "ceket",
      status: "ACTIVE",
      lowStock: true,
      page: 3,
    });
    expect(parseProductListQuery({ durum: "DELETED", stok: "hepsi", sayfa: "-1" })).toEqual({
      q: "",
      status: null,
      lowStock: false,
      page: 1,
    });
  });
});
