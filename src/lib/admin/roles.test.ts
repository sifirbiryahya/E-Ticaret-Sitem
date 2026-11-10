import { describe, expect, it } from "vitest";
import { isAdminRole } from "./roles";

describe("isAdminRole", () => {
  it("yalnız tam 'ADMIN' değerini kabul eder", () => {
    expect(isAdminRole("ADMIN")).toBe(true);
  });
  it("müşteri, boş, küçük harf ve tür dışı değerleri reddeder", () => {
    for (const role of ["CUSTOMER", "", "admin", " ADMIN", "ADMIN ", undefined, null, 1, true, {}]) {
      expect(isAdminRole(role)).toBe(false);
    }
  });
});
