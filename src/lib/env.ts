import { z } from "zod";

/**
 * Ortam değişkeni doğrulaması (tek kaynak). `process.env` başka yerde okunmaz.
 * Yeni değişken eklenince `.env.example` da güncellenir. Sırlar repoya girmez.
 */
const envSchema = z.object({
  DATABASE_URL: z
    .url({ error: "DATABASE_URL geçerli bir bağlantı dizesi olmalı" })
    .refine((value) => /^postgres(ql)?:\/\//.test(value), {
      error: "DATABASE_URL postgres:// ya da postgresql:// ile başlamalı",
    }),
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
});

export type Env = z.infer<typeof envSchema>;

/** Saf doğrulayıcı (test edilebilir). Hata mesajı değişken adlarını içerir, değerleri değil. */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `${issue.path.join(".") || "(env)"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Geçersiz ortam değişkenleri → ${problems}`);
  }
  return result.data;
}

let cached: Env | undefined;

/** İlk çağrıda doğrular ve önbellekler (build sırasında import yan etkisi yok). */
export function getEnv(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}

/**
 * Kimlik (Better Auth) değişkenleri ayrı doğrulanır: yalnız auth kullanan sunucu kodu ister,
 * böylece vitrin sayfaları `BETTER_AUTH_*` olmadan da çalışır. Google çifti ya birlikte ya hiç.
 */
const authEnvSchema = z
  .object({
    BETTER_AUTH_SECRET: z.string().min(32, { error: "BETTER_AUTH_SECRET en az 32 karakter olmalı" }),
    BETTER_AUTH_URL: z.url().default("http://localhost:3000"),
    /** Oran sınırının istemci IP'sini okuyacağı GÜVENİLİR başlık (barındırıcıya göre: x-vercel-forwarded-for, cf-connecting-ip…). */
    AUTH_IP_HEADER: z.string().min(1).optional(),
    GOOGLE_CLIENT_ID: z.string().optional(),
    GOOGLE_CLIENT_SECRET: z.string().optional(),
  })
  .refine((v) => Boolean(v.GOOGLE_CLIENT_ID) === Boolean(v.GOOGLE_CLIENT_SECRET), {
    error: "GOOGLE_CLIENT_ID ve GOOGLE_CLIENT_SECRET birlikte tanımlanmalı",
    path: ["GOOGLE_CLIENT_ID"],
  });

export type AuthEnv = z.infer<typeof authEnvSchema>;

/** Boş dize ("KEY=") tanımsız sayılır. Hata mesajı değişken adlarını içerir, değerleri değil. */
export function parseAuthEnv(source: Record<string, string | undefined>): AuthEnv {
  const cleaned = Object.fromEntries(
    Object.entries(source).map(([key, value]) => [key, value === "" ? undefined : value]),
  );
  const result = authEnvSchema.safeParse(cleaned);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `${issue.path.join(".") || "(env)"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Geçersiz kimlik ortam değişkenleri → ${problems}`);
  }
  // Production'da varsayılan localhost sessizce kullanılmasın; https zorunlu (localhost hariç: yerel prod testi).
  if (source.NODE_ENV === "production") {
    const url = new URL(result.data.BETTER_AUTH_URL);
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (!cleaned.BETTER_AUTH_URL || (url.protocol !== "https:" && !local)) {
      throw new Error("Geçersiz kimlik ortam değişkenleri → BETTER_AUTH_URL: production'da https adresi gerekli");
    }
  }
  return result.data;
}

let cachedAuth: AuthEnv | undefined;

export function getAuthEnv(): AuthEnv {
  cachedAuth ??= parseAuthEnv(process.env);
  return cachedAuth;
}

/**
 * Ödeme (iyzico) değişkenleri ayrı doğrulanır: yalnız ödeme kodu ister, vitrin sayfaları anahtarsız çalışır.
 * Production'da `IYZIPAY_BASE_URL` AÇIKÇA verilmeli (sandbox'a sessiz düşüş yok) ve https olmalı.
 */
const iyzicoEnvSchema = z.object({
  IYZIPAY_API_KEY: z.string().min(1, { error: "IYZIPAY_API_KEY gerekli" }),
  IYZIPAY_SECRET_KEY: z.string().min(1, { error: "IYZIPAY_SECRET_KEY gerekli" }),
  IYZIPAY_BASE_URL: z.url().default("https://sandbox-api.iyzipay.com"),
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
});

export type IyzicoEnv = {
  apiKey: string;
  secretKey: string;
  /** Sonunda `/` yok. */
  baseUrl: string;
  /** Callback adresinin tabanı (sonunda `/` yok). */
  siteUrl: string;
  /** Canlı iyzico (`api.iyzipay.com`) mi? Sandbox'ta `false`. */
  live: boolean;
};

const LIVE_IYZICO_HOST = "api.iyzipay.com";

function cleanSource(source: Record<string, string | undefined>): Record<string, string | undefined> {
  return Object.fromEntries(Object.entries(source).map(([key, value]) => [key, value === "" ? undefined : value]));
}

function isLocalUrl(value: string): boolean {
  try {
    const host = new URL(value).hostname;
    return host === "localhost" || host === "127.0.0.1";
  } catch {
    return false;
  }
}

function stripTrailingSlashes(value: string): string {
  return value.replace(/\/+$/, "");
}

export function parseIyzicoEnv(source: Record<string, string | undefined>): IyzicoEnv {
  const cleaned = cleanSource(source);
  const result = iyzicoEnvSchema.safeParse(cleaned);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `${issue.path.join(".") || "(env)"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Geçersiz ödeme ortam değişkenleri → ${problems}`);
  }
  const baseUrl = stripTrailingSlashes(result.data.IYZIPAY_BASE_URL);
  const siteUrl = stripTrailingSlashes(result.data.NEXT_PUBLIC_SITE_URL);

  if (source.NODE_ENV === "production") {
    if (!cleaned.IYZIPAY_BASE_URL || new URL(baseUrl).protocol !== "https:") {
      throw new Error("Geçersiz ödeme ortam değişkenleri → IYZIPAY_BASE_URL: production'da https adresi gerekli");
    }
    if (!cleaned.NEXT_PUBLIC_SITE_URL || (new URL(siteUrl).protocol !== "https:" && !isLocalUrl(siteUrl))) {
      throw new Error("Geçersiz ödeme ortam değişkenleri → NEXT_PUBLIC_SITE_URL: production'da https adresi gerekli");
    }
  }

  return {
    apiKey: result.data.IYZIPAY_API_KEY,
    secretKey: result.data.IYZIPAY_SECRET_KEY,
    baseUrl,
    siteUrl,
    live: new URL(baseUrl).hostname === LIVE_IYZICO_HOST,
  };
}

/** Bu değişkenlerden biri doluysa süreç bir barındırıcıda (yerel makine değil) çalışıyordur. */
const HOSTING_MARKERS = [
  "VERCEL",
  "VERCEL_ENV",
  "NETLIFY",
  "RENDER",
  "FLY_APP_NAME",
  "K_SERVICE",
  "RAILWAY_ENVIRONMENT",
  "CF_PAGES",
  "AWS_LAMBDA_FUNCTION_NAME",
] as const;

/**
 * Sahte ödeme sağlayıcısı YALNIZ e2e için. Hepsi birden gerekir:
 *  - `E2E_TEST_MODE=1`
 *  - `NEXT_PUBLIC_SITE_URL` ve `BETTER_AUTH_URL` AÇIKÇA tanımlı ve yerel (varsayılana düşülmez)
 *  - barındırıcı işareti yok (Vercel, Netlify, Render, Fly, Cloud Run, Railway, Cloudflare Pages, Lambda)
 *  - canlı iyzico adresi seçili değil.
 * `NODE_ENV`'e bağlı DEĞİL: e2e `next start` (production) üstünde koşar.
 */
export function isFakePaymentProviderAllowed(source: Record<string, string | undefined>): boolean {
  const cleaned = cleanSource(source);
  if (cleaned.E2E_TEST_MODE !== "1") return false;
  if (HOSTING_MARKERS.some((key) => cleaned[key])) return false;
  if (!cleaned.NEXT_PUBLIC_SITE_URL || !isLocalUrl(cleaned.NEXT_PUBLIC_SITE_URL)) return false;
  if (!cleaned.BETTER_AUTH_URL || !isLocalUrl(cleaned.BETTER_AUTH_URL)) return false;
  if (cleaned.IYZIPAY_BASE_URL) {
    try {
      if (new URL(cleaned.IYZIPAY_BASE_URL).hostname === LIVE_IYZICO_HOST) return false;
    } catch {
      return false;
    }
  }
  return true;
}

/**
 * Demo ödeme: `PAYMENT_PROVIDER=demo` ile AÇIKÇA açılır (varsayılan değil). Gerçek ödeme ALMAZ, kart bilgisi istemez;
 * test/portföy sitesi içindir ve canlı bir mağazada tanımsız olmalıdır (CHECKLIST-LAUNCH F). Barındırıcıda da çalışır
 * (e2e sahte sağlayıcısının aksine), çünkü tokenlar durumsuz ve imzalıdır (`lib/payments/demo-token.ts`).
 */
export function isDemoPaymentMode(source: Record<string, string | undefined>): boolean {
  return cleanSource(source).PAYMENT_PROVIDER === "demo";
}

/** `demo`: sitede gösterilecek "TEST MODU" uyarısı; e2e sahte kipinde de `mode: fake` (demo=false). */
export type PaymentEnv = { mode: "fake"; siteUrl: string; demo: boolean } | ({ mode: "iyzico" } & IyzicoEnv);

export function parsePaymentEnv(source: Record<string, string | undefined>): PaymentEnv {
  const demo = isDemoPaymentMode(source);
  if (demo || isFakePaymentProviderAllowed(source)) {
    const siteUrl = stripTrailingSlashes(cleanSource(source).NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000");
    return { mode: "fake", siteUrl, demo };
  }
  return { mode: "iyzico", ...parseIyzicoEnv(source) };
}

let cachedPayment: PaymentEnv | undefined;

/** Sağlayıcı kipi + yapılandırma (ilk çağrıda doğrulanır ve önbelleklenir). Sahte kip açılırsa bir kez UYARIR. */
export function getPaymentEnv(): PaymentEnv {
  if (!cachedPayment) {
    cachedPayment = parsePaymentEnv(process.env);
    if (cachedPayment.mode === "fake") {
      console.warn(
        cachedPayment.demo
          ? "[payments] DEMO ödeme AKTİF (PAYMENT_PROVIDER=demo): gerçek ödeme alınmaz. Canlı mağazada bu değişken tanımsız olmalı."
          : "[payments] UYARI: SAHTE ödeme sağlayıcısı AKTİF (E2E_TEST_MODE=1). Canlıda bu değişken tanımsız olmalı.",
      );
    }
  }
  return cachedPayment;
}

/** Yalnız gerçek iyzico yapılandırması (webhook imzası vb.); anahtarlar yoksa fırlatır. */
export function getIyzicoEnv(): IyzicoEnv {
  return parseIyzicoEnv(process.env);
}

/**
 * Görsel depolama (Faz 11). Üç kip:
 *  - `r2`: S3 uyumlu (Cloudflare R2) — 5 değişkenin HEPSİ tanımlı. Bir kısmı tanımlıysa fırlatır (yarım yapılandırma).
 *  - `local`: yerel disk (`.uploads/`) — yalnız geliştirme ve yerel e2e (aynı sıkı koruma: `isFakePaymentProviderAllowed`).
 *  - `disabled`: production'da anahtar yoksa; yükleme 503 verir (yerel diske ASLA düşmez).
 */
const S3_KEYS = ["S3_ENDPOINT", "S3_BUCKET", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY", "S3_PUBLIC_URL"] as const;

const storageSchema = z.object({
  S3_ENDPOINT: z.url({ error: "S3_ENDPOINT geçerli bir adres olmalı" }),
  S3_BUCKET: z
    .string()
    .regex(/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/, { error: "S3_BUCKET geçerli bir kova adı olmalı" }),
  S3_ACCESS_KEY_ID: z.string().min(1),
  S3_SECRET_ACCESS_KEY: z.string().min(1),
  S3_PUBLIC_URL: z.url({ error: "S3_PUBLIC_URL geçerli bir adres olmalı" }),
});

export type StorageEnv =
  | {
      mode: "r2";
      /** Sonunda `/` yok. */
      endpoint: string;
      bucket: string;
      accessKeyId: string;
      secretAccessKey: string;
      /** Sonunda `/` yok; yüklenen nesnelerin herkese açık tabanı. */
      publicUrl: string;
    }
  | { mode: "local" }
  | { mode: "disabled" };

export function parseStorageEnv(source: Record<string, string | undefined>): StorageEnv {
  const cleaned = cleanSource(source);
  const present = S3_KEYS.filter((key) => cleaned[key]);
  if (present.length === 0) {
    const localOk = source.NODE_ENV !== "production" || isFakePaymentProviderAllowed(source);
    return localOk ? { mode: "local" } : { mode: "disabled" };
  }
  if (present.length !== S3_KEYS.length) {
    const missing = S3_KEYS.filter((key) => !cleaned[key]).join(", ");
    throw new Error(`Geçersiz depolama ortam değişkenleri → yarım yapılandırma, eksik: ${missing}`);
  }
  const result = storageSchema.safeParse(cleaned);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
    throw new Error(`Geçersiz depolama ortam değişkenleri → ${problems}`);
  }
  const endpoint = stripTrailingSlashes(result.data.S3_ENDPOINT);
  const publicUrl = stripTrailingSlashes(result.data.S3_PUBLIC_URL);
  if (source.NODE_ENV === "production") {
    if (new URL(endpoint).protocol !== "https:" || new URL(publicUrl).protocol !== "https:") {
      throw new Error("Geçersiz depolama ortam değişkenleri → S3_ENDPOINT / S3_PUBLIC_URL: production'da https gerekli");
    }
  }
  return {
    mode: "r2",
    endpoint,
    bucket: result.data.S3_BUCKET,
    accessKeyId: result.data.S3_ACCESS_KEY_ID,
    secretAccessKey: result.data.S3_SECRET_ACCESS_KEY,
    publicUrl,
  };
}

let cachedStorage: StorageEnv | undefined;

export function getStorageEnv(): StorageEnv {
  cachedStorage ??= parseStorageEnv(process.env);
  return cachedStorage;
}

/**
 * Yalnız site adresi (DB gerektirmez): metadata, robots, sitemap. Biçim: `https://alan.com` (sondaki `/` atılır).
 * Tanımsızsa yerel varsayılan; geçersizse hata fırlatır (yanlış kanonik adres yayımlamaktansa build kırılsın).
 */
export function parseSiteUrl(source: Record<string, string | undefined>): string {
  const raw = cleanSource(source).NEXT_PUBLIC_SITE_URL;
  if (!raw) return "http://localhost:3000";
  return new URL(raw).origin;
}

export function getSiteUrl(): string {
  return parseSiteUrl(process.env);
}

/**
 * Arama motorlarına açık mı? KAPALI: site adresi yerelse ya da demo ödeme açıkken (`PAYMENT_PROVIDER=demo`:
 * sahte ödemeli test sitesi dizine girmesin). Demo sitesini bilerek dizine açmak için `SEO_INDEXING=on`;
 * her koşulda kapatmak için `SEO_INDEXING=off`.
 */
export function isIndexingAllowed(source: Record<string, string | undefined>): boolean {
  const cleaned = cleanSource(source);
  if (cleaned.SEO_INDEXING === "off") return false;
  if (isLocalUrl(parseSiteUrl(source))) return false;
  if (isDemoPaymentMode(source)) return cleaned.SEO_INDEXING === "on";
  return true;
}
