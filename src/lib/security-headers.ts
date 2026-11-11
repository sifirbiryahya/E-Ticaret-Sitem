/**
 * Güvenlik başlıkları ve CSP (saf; `next.config.ts` ve testler kullanır). Takma ad (`@/`) KULLANILMAZ:
 * `next.config.ts` bunu göreli içe aktarır.
 *
 * Nonce'suz CSP (karar 2026-11-10): Next'in başlatma betikleri ve iyzico'nun gömülü formu satır içi betik
 * gerektirir; nonce tüm sayfaları dinamik yapıp ISR'yi bozardı. Savunma katmanları: kaynak allow-list'i
 * (`*` yok), `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`, `form-action` kısıtı, ürün açıklaması
 * HTML'inin sunucuda temizlenmesi (`lib/sanitize.ts`). Sıkılaştırma: iyzico sandbox doğrulandıktan sonra
 * `unsafe-eval`in gerçekten gerekip gerekmediği ölçülmeli (CHECKLIST-LAUNCH F).
 */

export type HeaderEntry = { key: string; value: string };

export type SecurityHeaderOptions = {
  /**
   * Site adresi https mi (`NEXT_PUBLIC_SITE_URL`)? Yalnızca o zaman `upgrade-insecure-requests` ve HSTS eklenir:
   * yerel `http://localhost` üstünde çalışan production derlemesi (e2e) https'e zorlanmasın.
   */
  https: boolean;
  /** `next dev`: HMR için `unsafe-eval` + WebSocket gerekir. */
  isDev: boolean;
  /** Görsel depo (R2/S3) kaynağı, ör. `https://img.ornek.com`. Yoksa `img-src`ye eklenmez. */
  storageOrigin?: string;
  /** Gerçek iyzico sağlayıcısı seçili: gömülü form `unsafe-eval` isteyebilir. Demo/yoksa kapalı. */
  iyzicoEnabled: boolean;
  /** `CSP_REPORT_ONLY=1`: ihlalleri engellemeden raporla (ilk canlı doğrulama için). */
  reportOnly: boolean;
};

/** iyzico alan adları (allow-list; `*` değil). Apeks alan adı joker ile eşleşmez → ayrıca yazılır. */
export const IYZICO_SOURCES = [
  "https://*.iyzipay.com",
  "https://iyzipay.com",
  "https://*.iyzico.com",
  "https://iyzico.com",
] as const;

/** Bir URL'nin kaynağı (`origin`); geçersiz/https dışı ise `undefined`. */
export function originOf(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" || url.protocol === "http:" ? url.origin : undefined;
  } catch {
    return undefined;
  }
}

export function buildCsp(options: SecurityHeaderOptions): string {
  const iyzico = options.iyzicoEnabled ? [...IYZICO_SOURCES] : [];
  const scriptSrc = ["'self'", "'unsafe-inline'", ...iyzico];
  if (options.isDev || options.iyzicoEnabled) scriptSrc.push("'unsafe-eval'");

  const connectSrc = ["'self'", ...iyzico];
  if (options.isDev) connectSrc.push("ws://localhost:*", "http://localhost:*");

  const imgSrc = ["'self'", "data:", "blob:", ...iyzico];
  if (options.storageOrigin) imgSrc.push(options.storageOrigin);

  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": scriptSrc,
    "style-src": ["'self'", "'unsafe-inline'", ...iyzico],
    "img-src": imgSrc,
    "font-src": ["'self'", "data:"],
    "connect-src": connectSrc,
    "frame-src": ["'self'", ...iyzico],
    "form-action": ["'self'", ...iyzico],
    "manifest-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "frame-ancestors": ["'none'"],
  };

  const parts = Object.entries(directives).map(([name, sources]) => `${name} ${sources.join(" ")}`);
  if (options.https && !options.isDev) parts.push("upgrade-insecure-requests");
  return parts.join("; ");
}

export function buildSecurityHeaders(options: SecurityHeaderOptions): HeaderEntry[] {
  const headers: HeaderEntry[] = [
    {
      key: options.reportOnly ? "Content-Security-Policy-Report-Only" : "Content-Security-Policy",
      value: buildCsp(options),
    },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
  ];
  // HSTS yalnız production'da (yerel http geliştirmeyi kilitlemesin); tarayıcılar http üstünde zaten yok sayar.
  if (options.https && !options.isDev) {
    headers.push({ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" });
  }
  return headers;
}
