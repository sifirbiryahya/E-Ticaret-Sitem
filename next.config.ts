import type { NextConfig } from "next";
import { buildSecurityHeaders, originOf } from "./src/lib/security-headers";

/**
 * Yönetim panelinden yüklenen görseller S3 uyumlu depoda (R2) durur; `next/image` yalnız bu alan adını
 * optimize eder. Kaynak `S3_PUBLIC_URL` (build/başlatma anında okunur; yoksa uzak görsel izni verilmez).
 */
function storageImagePatterns(): NonNullable<NextConfig["images"]>["remotePatterns"] {
  const raw = process.env.S3_PUBLIC_URL;
  if (!raw) return [];
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return [];
    return [
      {
        protocol: url.protocol === "https:" ? "https" : "http",
        hostname: url.hostname,
        ...(url.port ? { port: url.port } : {}),
        pathname: `${url.pathname.replace(/\/+$/, "")}/**`,
      },
    ];
  } catch {
    return [];
  }
}

/**
 * Gerçek iyzico sağlayıcısı mı? Demo (`PAYMENT_PROVIDER=demo`) ve e2e sahte kipi iyzico alan adı gerektirmez.
 * Yalnız `IYZIPAY_API_KEY` varlığına bakılır (değer okunmaz/loglanmaz).
 */
function iyzicoEnabled(): boolean {
  return process.env.PAYMENT_PROVIDER !== "demo" && Boolean(process.env.IYZIPAY_API_KEY);
}

// cacheComponents / use cache KAPALI (docs/ARCHITECTURE.md §2).
const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: buildSecurityHeaders({
          isDev: process.env.NODE_ENV !== "production",
          https: originOf(process.env.NEXT_PUBLIC_SITE_URL)?.startsWith("https:") ?? false,
          storageOrigin: originOf(process.env.S3_PUBLIC_URL),
          iyzicoEnabled: iyzicoEnabled(),
          reportOnly: process.env.CSP_REPORT_ONLY === "1",
        }),
      },
    ];
  },
  // Sürüm bilgisini yanıt başlığında vermeyelim.
  poweredByHeader: false,
  // Talimatlar CLAUDE.md'de; `next dev` AGENTS.md üretmesin.
  agentRules: false,
  // iyzipay kaynak dosyalarını çalışma zamanında `fs.readdirSync` + `require` ile yükler: paketlenmemeli.
  serverExternalPackages: ["iyzipay"],
  // 90: vitrin (hero) görselleri yüksek kalitede sunulur; Next 16 yalnız burada listelenen kaliteleri kabul eder.
  images: { remotePatterns: storageImagePatterns(), qualities: [75, 90] },
};

export default nextConfig;
