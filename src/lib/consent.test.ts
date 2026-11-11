import { describe, expect, it } from "vitest";
import {
  CONSENT_ALL,
  CONSENT_NONE,
  CONSENT_VERSION,
  buildConsentCookie,
  isCategoryAllowed,
  parseConsent,
  readConsentCookieValue,
  serializeConsent,
} from "./consent";

describe("consent", () => {
  it("serileştirip geri okur", () => {
    const raw = serializeConsent({ analytics: true, marketing: false }, 1_700_000_000_000);
    expect(raw).toBe(`v${CONSENT_VERSION}.a1.m0.1700000000`);
    expect(parseConsent(raw)).toEqual({
      version: CONSENT_VERSION,
      analytics: true,
      marketing: false,
      decidedAt: 1_700_000_000_000,
    });
  });

  it("boş, bozuk ve eski sürüm değeri karar yok sayar", () => {
    expect(parseConsent("")).toBeNull();
    expect(parseConsent(undefined)).toBeNull();
    expect(parseConsent("evet")).toBeNull();
    expect(parseConsent("v1.a2.m0.1")).toBeNull();
    expect(parseConsent(`v${CONSENT_VERSION + 1}.a1.m1.1700000000`)).toBeNull();
    expect(parseConsent("v1.a1.m1.1700000000; Path=/")).toBeNull();
  });

  it("karar yoksa hiçbir kategori izinli değil", () => {
    expect(isCategoryAllowed("", "analytics")).toBe(false);
    expect(isCategoryAllowed(null, "marketing")).toBe(false);
    expect(isCategoryAllowed(serializeConsent(CONSENT_NONE, 0), "analytics")).toBe(false);
  });

  it("kategoriler birbirinden bağımsız", () => {
    const raw = serializeConsent({ analytics: true, marketing: false }, 1000);
    expect(isCategoryAllowed(raw, "analytics")).toBe(true);
    expect(isCategoryAllowed(raw, "marketing")).toBe(false);
    expect(isCategoryAllowed(serializeConsent(CONSENT_ALL, 1000), "marketing")).toBe(true);
  });

  it("document.cookie içinden değeri ayıklar", () => {
    expect(readConsentCookieValue("a=1; consent=v1.a0.m0.5; b=2")).toBe("v1.a0.m0.5");
    expect(readConsentCookieValue("a=1")).toBe("");
    expect(readConsentCookieValue("xconsent=v1.a1.m1.5")).toBe("");
  });

  it("çerez dizesi: Secure yalnız https'te, SameSite=Lax, 180 gün", () => {
    const secure = buildConsentCookie(CONSENT_NONE, 0, true);
    expect(secure).toContain("Secure");
    expect(secure).toContain("SameSite=Lax");
    expect(secure).toContain("Max-Age=15552000");
    expect(buildConsentCookie(CONSENT_NONE, 0, false)).not.toContain("Secure");
  });
});
