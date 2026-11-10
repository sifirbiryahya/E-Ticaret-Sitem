import { describe, expect, it } from "vitest";
import { PROVINCES, districtsOf, isValidLocation, isValidProvince, locationErrors, provinceNames } from "./locations";

describe("locations", () => {
  it("has 81 provinces with plate codes 1..81 and at least one district each", () => {
    expect(PROVINCES).toHaveLength(81);
    expect(PROVINCES.map((p) => p.plate)).toEqual(Array.from({ length: 81 }, (_, i) => i + 1));
    expect(PROVINCES.every((p) => p.districts.length > 0)).toBe(true);
  });

  it("validates province and district pairs exactly (Turkish letters)", () => {
    expect(isValidProvince("İstanbul")).toBe(true);
    expect(isValidProvince("Istanbul")).toBe(false);
    expect(isValidLocation("İstanbul", "Kadıköy")).toBe(true);
    expect(isValidLocation("İstanbul", "Çankaya")).toBe(false); // Çankaya Ankara'da
    expect(isValidLocation("Ankara", "Çankaya")).toBe(true);
    expect(isValidLocation("Bilinmeyen", "Kadıköy")).toBe(false);
  });

  it("returns empty districts for an unknown province", () => {
    expect(districtsOf("Yok")).toEqual([]);
    expect(provinceNames()).toContain("Adıyaman");
  });
});

describe("locationErrors", () => {
  it("reports the first invalid part and returns null for a valid pair", () => {
    expect(locationErrors("İstanbul", "Kadıköy")).toBeNull();
    expect(locationErrors("Yok", "Kadıköy")).toEqual({ city: "Listeden bir il seçin" });
    expect(locationErrors("Ankara", "Kadıköy")).toEqual({ district: "Listeden bir ilçe seçin" });
    expect(locationErrors("Ankara", "")).toEqual({ district: "Listeden bir ilçe seçin" });
  });
});
