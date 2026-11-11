import { describe, expect, it } from "vitest";
import { IYZICO_SOURCES, buildCsp, buildSecurityHeaders, originOf } from "./security-headers";

const base = { isDev: false, https: true, iyzicoEnabled: false, reportOnly: false };

function directive(csp: string, name: string): string[] {
  const part = csp.split("; ").find((item) => item.startsWith(`${name} `));
  return part ? part.slice(name.length + 1).split(" ") : [];
}

describe("buildCsp()", () => {
  it("demo/iyzico kapalıyken iyzico alan adı ve unsafe-eval yok", () => {
    const csp = buildCsp(base);
    expect(csp).not.toContain("iyzipay");
    expect(directive(csp, "script-src")).not.toContain("'unsafe-eval'");
    expect(directive(csp, "script-src")).toContain("'unsafe-inline'");
  });

  it("iyzico açıkken script/frame/connect/form-action allow-list içerir, joker * yok", () => {
    const csp = buildCsp({ ...base, iyzicoEnabled: true });
    for (const name of ["script-src", "frame-src", "connect-src", "form-action"]) {
      const sources = directive(csp, name);
      for (const host of IYZICO_SOURCES) expect(sources).toContain(host);
      expect(sources).not.toContain("*");
    }
  });

  it("clickjacking ve eklenti yüzeyini kapatır", () => {
    const csp = buildCsp(base);
    expect(directive(csp, "frame-ancestors")).toEqual(["'none'"]);
    expect(directive(csp, "object-src")).toEqual(["'none'"]);
    expect(directive(csp, "base-uri")).toEqual(["'self'"]);
    expect(directive(csp, "default-src")).toEqual(["'self'"]);
  });

  it("depo kaynağı yalnız img-src'ye eklenir", () => {
    const csp = buildCsp({ ...base, storageOrigin: "https://img.ornek.com" });
    expect(directive(csp, "img-src")).toContain("https://img.ornek.com");
    expect(directive(csp, "script-src")).not.toContain("https://img.ornek.com");
  });

  it("geliştirmede HMR için eval + websocket açık, upgrade-insecure-requests yok", () => {
    const csp = buildCsp({ ...base, isDev: true });
    expect(directive(csp, "script-src")).toContain("'unsafe-eval'");
    expect(directive(csp, "connect-src")).toContain("ws://localhost:*");
    expect(csp).not.toContain("upgrade-insecure-requests");
    expect(buildCsp(base)).toContain("upgrade-insecure-requests");
  });

  it("https olmayan site adresinde upgrade-insecure-requests eklenmez", () => {
    expect(buildCsp({ ...base, https: false })).not.toContain("upgrade-insecure-requests");
  });
});

describe("buildSecurityHeaders()", () => {
  const names = (opts: Parameters<typeof buildSecurityHeaders>[0]) => buildSecurityHeaders(opts).map((h) => h.key);

  it("production: HSTS + X-Frame-Options DENY", () => {
    expect(names(base)).toContain("Strict-Transport-Security");
    const frame = buildSecurityHeaders(base).find((h) => h.key === "X-Frame-Options");
    expect(frame?.value).toBe("DENY");
  });

  it("geliştirmede ve http site adresinde HSTS yok", () => {
    expect(names({ ...base, isDev: true })).not.toContain("Strict-Transport-Security");
    expect(names({ ...base, https: false })).not.toContain("Strict-Transport-Security");
  });

  it("report-only kipinde başlık adı değişir", () => {
    expect(names({ ...base, reportOnly: true })).toContain("Content-Security-Policy-Report-Only");
    expect(names({ ...base, reportOnly: true })).not.toContain("Content-Security-Policy");
  });
});

describe("originOf()", () => {
  it("URL'den kaynağı çıkarır; geçersiz/boş → undefined", () => {
    expect(originOf("https://img.ornek.com/bucket/a.png")).toBe("https://img.ornek.com");
    expect(originOf("not a url")).toBeUndefined();
    expect(originOf(undefined)).toBeUndefined();
    expect(originOf("ftp://x.com")).toBeUndefined();
  });
});
