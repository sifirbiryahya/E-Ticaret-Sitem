import { describe, expect, it } from "vitest";
import {
  isDemoPaymentMode,
  isFakePaymentProviderAllowed,
  isIndexingAllowed,
  parseAuthEnv,
  parseEnv,
  parseIyzicoEnv,
  parsePaymentEnv,
  parseSiteUrl,
  parseStorageEnv,
} from "./env";

const DB = "postgresql://user:pass@localhost:5432/shop";
const SECRET = "x".repeat(32);

describe("parseAuthEnv()", () => {
  it("accepts a secret and defaults the url; Google is optional", () => {
    const env = parseAuthEnv({ BETTER_AUTH_SECRET: SECRET });
    expect(env.BETTER_AUTH_URL).toBe("http://localhost:3000");
    expect(env.GOOGLE_CLIENT_ID).toBeUndefined();
  });

  it("treats empty strings as unset", () => {
    const env = parseAuthEnv({
      BETTER_AUTH_SECRET: SECRET,
      GOOGLE_CLIENT_ID: "",
      GOOGLE_CLIENT_SECRET: "",
    });
    expect(env.GOOGLE_CLIENT_ID).toBeUndefined();
  });

  it("rejects a short secret without echoing it", () => {
    try {
      parseAuthEnv({ BETTER_AUTH_SECRET: "short-secret" });
      expect.unreachable();
    } catch (error) {
      expect(String(error)).toMatch(/BETTER_AUTH_SECRET/);
      expect(String(error)).not.toContain("short-secret");
    }
  });

  it("requires an explicit https BETTER_AUTH_URL in production (localhost allowed)", () => {
    const base = { BETTER_AUTH_SECRET: SECRET, NODE_ENV: "production" };
    expect(() => parseAuthEnv(base)).toThrow(/BETTER_AUTH_URL/);
    expect(() => parseAuthEnv({ ...base, BETTER_AUTH_URL: "http://shop.example.com" })).toThrow(/BETTER_AUTH_URL/);
    expect(() => parseAuthEnv({ ...base, BETTER_AUTH_URL: "https://shop.example.com" })).not.toThrow();
    expect(() => parseAuthEnv({ ...base, BETTER_AUTH_URL: "http://localhost:3001" })).not.toThrow();
  });

  it("requires the Google pair together", () => {
    expect(() => parseAuthEnv({ BETTER_AUTH_SECRET: SECRET, GOOGLE_CLIENT_ID: "id" })).toThrow(
      /GOOGLE_CLIENT/,
    );
  });
});

describe("parseEnv()", () => {
  it("accepts a valid environment and defaults the site url", () => {
    const env = parseEnv({ DATABASE_URL: DB });
    expect(env.DATABASE_URL).toBe(DB);
    expect(env.NEXT_PUBLIC_SITE_URL).toBe("http://localhost:3000");
  });

  it("accepts the postgres:// scheme", () => {
    expect(() => parseEnv({ DATABASE_URL: "postgres://u:p@h/db" })).not.toThrow();
  });

  it("throws when DATABASE_URL is missing", () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
  });

  it("rejects non-postgres urls without echoing the value", () => {
    const secret = "mysql://u:topsecret@h/db";
    try {
      parseEnv({ DATABASE_URL: secret });
      expect.unreachable();
    } catch (error) {
      expect(String(error)).toMatch(/DATABASE_URL/);
      expect(String(error)).not.toContain("topsecret");
    }
  });

  it("rejects an invalid site url", () => {
    expect(() => parseEnv({ DATABASE_URL: DB, NEXT_PUBLIC_SITE_URL: "not a url" })).toThrow(
      /NEXT_PUBLIC_SITE_URL/,
    );
  });
});

const IYZ = { IYZIPAY_API_KEY: "sandbox-key", IYZIPAY_SECRET_KEY: "sandbox-secret" };

describe("parseIyzicoEnv()", () => {
  it("defaults to the sandbox and local site", () => {
    const env = parseIyzicoEnv(IYZ);
    expect(env.baseUrl).toBe("https://sandbox-api.iyzipay.com");
    expect(env.siteUrl).toBe("http://localhost:3000");
    expect(env.live).toBe(false);
  });

  it("requires both keys", () => {
    expect(() => parseIyzicoEnv({ IYZIPAY_API_KEY: "k" })).toThrow(/IYZIPAY_SECRET_KEY/);
    expect(() => parseIyzicoEnv({})).toThrow(/IYZIPAY_API_KEY/);
  });

  it("strips trailing slashes and detects the live host", () => {
    const env = parseIyzicoEnv({
      ...IYZ,
      IYZIPAY_BASE_URL: "https://api.iyzipay.com/",
      NEXT_PUBLIC_SITE_URL: "https://shop.example/",
    });
    expect(env.baseUrl).toBe("https://api.iyzipay.com");
    expect(env.siteUrl).toBe("https://shop.example");
    expect(env.live).toBe(true);
  });

  it("requires explicit https urls in production", () => {
    expect(() => parseIyzicoEnv({ ...IYZ, NODE_ENV: "production" })).toThrow(/IYZIPAY_BASE_URL/);
    expect(() =>
      parseIyzicoEnv({ ...IYZ, NODE_ENV: "production", IYZIPAY_BASE_URL: "https://sandbox-api.iyzipay.com" }),
    ).toThrow(/NEXT_PUBLIC_SITE_URL/);
    expect(() =>
      parseIyzicoEnv({
        ...IYZ,
        NODE_ENV: "production",
        IYZIPAY_BASE_URL: "http://api.iyzipay.com",
        NEXT_PUBLIC_SITE_URL: "https://shop.example",
      }),
    ).toThrow(/IYZIPAY_BASE_URL/);
    expect(
      parseIyzicoEnv({
        ...IYZ,
        NODE_ENV: "production",
        IYZIPAY_BASE_URL: "https://sandbox-api.iyzipay.com",
        NEXT_PUBLIC_SITE_URL: "https://shop.example",
      }).siteUrl,
    ).toBe("https://shop.example");
  });
});

describe("isFakePaymentProviderAllowed() / parsePaymentEnv()", () => {
  it("is off without E2E_TEST_MODE", () => {
    expect(isFakePaymentProviderAllowed({})).toBe(false);
    expect(isFakePaymentProviderAllowed({ E2E_TEST_MODE: "0" })).toBe(false);
  });

  const LOCAL = { E2E_TEST_MODE: "1", NEXT_PUBLIC_SITE_URL: "http://localhost:3001", BETTER_AUTH_URL: "http://localhost:3001" };

  it("is on only when both urls are EXPLICITLY local", () => {
    expect(isFakePaymentProviderAllowed(LOCAL)).toBe(true);
    expect(isFakePaymentProviderAllowed({ ...LOCAL, NODE_ENV: "production" })).toBe(true); // yerel `next start`
    // varsayılana düşme yok: açıkça tanımlı olmalı
    expect(isFakePaymentProviderAllowed({ E2E_TEST_MODE: "1" })).toBe(false);
    expect(isFakePaymentProviderAllowed({ ...LOCAL, NEXT_PUBLIC_SITE_URL: undefined })).toBe(false);
    expect(isFakePaymentProviderAllowed({ ...LOCAL, BETTER_AUTH_URL: "" })).toBe(false);
    expect(isFakePaymentProviderAllowed({ ...LOCAL, NEXT_PUBLIC_SITE_URL: "https://shop.example" })).toBe(false);
    expect(isFakePaymentProviderAllowed({ ...LOCAL, BETTER_AUTH_URL: "https://shop.example" })).toBe(false);
  });

  it("is refused on hosting platforms even with local-looking urls", () => {
    for (const marker of ["VERCEL_ENV", "VERCEL", "NETLIFY", "RENDER", "FLY_APP_NAME", "K_SERVICE", "RAILWAY_ENVIRONMENT"]) {
      expect(isFakePaymentProviderAllowed({ ...LOCAL, [marker]: "production" })).toBe(false);
    }
  });

  it("never combines with the live iyzico host", () => {
    const live = { ...LOCAL, IYZIPAY_BASE_URL: "https://api.iyzipay.com" };
    expect(isFakePaymentProviderAllowed(live)).toBe(false);
    expect(parsePaymentEnv({ ...live, ...IYZ }).mode).toBe("iyzico");
  });

  it("returns fake mode without keys, iyzico mode otherwise", () => {
    expect(parsePaymentEnv(LOCAL)).toEqual({ mode: "fake", siteUrl: "http://localhost:3001", demo: false });
    expect(parsePaymentEnv(IYZ).mode).toBe("iyzico");
    expect(() => parsePaymentEnv({})).toThrow(/IYZIPAY_API_KEY/);
  });
});

describe("demo payment mode", () => {
  it("is off unless PAYMENT_PROVIDER is exactly demo", () => {
    for (const value of [undefined, "", "iyzico", "DEMO", "demo ", "1"]) {
      expect(isDemoPaymentMode({ PAYMENT_PROVIDER: value })).toBe(false);
    }
    expect(isDemoPaymentMode({ PAYMENT_PROVIDER: "demo" })).toBe(true);
  });

  it("works on a hosted production site WITHOUT any provider keys or local urls", () => {
    const hosted = { PAYMENT_PROVIDER: "demo", NODE_ENV: "production", NEXT_PUBLIC_SITE_URL: "https://demo.example", VERCEL: "1" };
    expect(parsePaymentEnv(hosted)).toEqual({ mode: "fake", siteUrl: "https://demo.example", demo: true });
  });

  it("does not turn on the e2e fake provider (that stays gated by E2E_TEST_MODE)", () => {
    expect(isFakePaymentProviderAllowed({ PAYMENT_PROVIDER: "demo", VERCEL: "1" })).toBe(false);
  });
});

describe("parseStorageEnv", () => {
  const full = {
    S3_ENDPOINT: "https://acc.r2.cloudflarestorage.com/",
    S3_BUCKET: "magaza-gorseller",
    S3_ACCESS_KEY_ID: "id",
    S3_SECRET_ACCESS_KEY: "secret",
    S3_PUBLIC_URL: "https://cdn.ornek.com/",
  };
  it("geliştirmede anahtar yoksa yerel kip", () => {
    expect(parseStorageEnv({ NODE_ENV: "development" })).toEqual({ mode: "local" });
    expect(parseStorageEnv({})).toEqual({ mode: "local" });
  });
  it("production'da anahtar yoksa yükleme kapalı (yerel diske düşmez)", () => {
    expect(parseStorageEnv({ NODE_ENV: "production" })).toEqual({ mode: "disabled" });
  });
  it("production'da yerel e2e (sıkı koruma sağlanıyorsa) yerel kip", () => {
    expect(
      parseStorageEnv({
        NODE_ENV: "production",
        E2E_TEST_MODE: "1",
        NEXT_PUBLIC_SITE_URL: "http://localhost:3001",
        BETTER_AUTH_URL: "http://localhost:3001",
      }),
    ).toEqual({ mode: "local" });
    expect(parseStorageEnv({ NODE_ENV: "production", E2E_TEST_MODE: "1", VERCEL: "1" })).toEqual({ mode: "disabled" });
  });
  it("tam yapılandırma r2 kipi; sondaki / atılır", () => {
    const env = parseStorageEnv({ ...full, NODE_ENV: "production" });
    expect(env).toMatchObject({
      mode: "r2",
      endpoint: "https://acc.r2.cloudflarestorage.com",
      publicUrl: "https://cdn.ornek.com",
      bucket: "magaza-gorseller",
    });
  });
  it("yarım yapılandırma değişken adlarını söyler, değerleri değil", () => {
    expect(() => parseStorageEnv({ S3_BUCKET: "magaza-gorseller", S3_ACCESS_KEY_ID: "gizli-id" })).toThrow(/S3_ENDPOINT/);
    try {
      parseStorageEnv({ S3_BUCKET: "magaza-gorseller", S3_ACCESS_KEY_ID: "gizli-id" });
    } catch (error) {
      expect(String(error)).not.toContain("gizli-id");
    }
  });
  it("production'da http endpoint reddedilir", () => {
    expect(() =>
      parseStorageEnv({ ...full, S3_ENDPOINT: "http://acc.example.com", NODE_ENV: "production" }),
    ).toThrow(/https/);
  });
  it("geçersiz kova adı reddedilir", () => {
    expect(() => parseStorageEnv({ ...full, S3_BUCKET: "Büyük Harf" })).toThrow(/S3_BUCKET/);
  });
});

describe("parseSiteUrl() / isIndexingAllowed()", () => {
  it("varsayılan yerel; sondaki yol atılır", () => {
    expect(parseSiteUrl({})).toBe("http://localhost:3000");
    expect(parseSiteUrl({ NEXT_PUBLIC_SITE_URL: "https://ornek.com/" })).toBe("https://ornek.com");
  });

  it("geçersiz adreste hata verir", () => {
    expect(() => parseSiteUrl({ NEXT_PUBLIC_SITE_URL: "ornek" })).toThrow();
  });

  it("yerel adres dizinlenmez", () => {
    expect(isIndexingAllowed({})).toBe(false);
    expect(isIndexingAllowed({ NEXT_PUBLIC_SITE_URL: "http://localhost:3001" })).toBe(false);
  });

  it("canlı adres dizinlenir; demo ödeme varsayılan KAPALI, SEO_INDEXING=on ile açılır", () => {
    const site = { NEXT_PUBLIC_SITE_URL: "https://ornek.com" };
    expect(isIndexingAllowed(site)).toBe(true);
    expect(isIndexingAllowed({ ...site, PAYMENT_PROVIDER: "demo" })).toBe(false);
    expect(isIndexingAllowed({ ...site, PAYMENT_PROVIDER: "demo", SEO_INDEXING: "on" })).toBe(true);
    expect(isIndexingAllowed({ ...site, SEO_INDEXING: "off" })).toBe(false);
  });
});
