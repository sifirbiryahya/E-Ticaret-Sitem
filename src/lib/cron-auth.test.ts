import { describe, expect, it } from "vitest";
import { isAuthorizedCron, pendingOrderCutoff } from "./cron-auth";

const SECRET = "s".repeat(40);

describe("isAuthorizedCron()", () => {
  it("doğru Bearer sırrını kabul eder", () => {
    expect(isAuthorizedCron(`Bearer ${SECRET}`, SECRET)).toBe(true);
  });

  it("yanlış, eksik ve biçimsiz başlığı reddeder", () => {
    expect(isAuthorizedCron(`Bearer ${"x".repeat(40)}`, SECRET)).toBe(false);
    expect(isAuthorizedCron(SECRET, SECRET)).toBe(false);
    expect(isAuthorizedCron(null, SECRET)).toBe(false);
    expect(isAuthorizedCron(`Bearer ${SECRET}x`, SECRET)).toBe(false);
  });

  it("sır tanımsız ya da kısaysa herkesi reddeder", () => {
    expect(isAuthorizedCron("Bearer ", undefined)).toBe(false);
    expect(isAuthorizedCron("Bearer kisa", "kisa")).toBe(false);
  });
});

describe("pendingOrderCutoff()", () => {
  it("varsayılan 24 saat geriye gider", () => {
    const now = new Date("2026-11-10T12:00:00Z");
    expect(pendingOrderCutoff(now).toISOString()).toBe("2026-11-09T12:00:00.000Z");
    expect(pendingOrderCutoff(now, 1).toISOString()).toBe("2026-11-10T11:00:00.000Z");
  });
});
