import type { NextConfig } from "next";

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

// cacheComponents / use cache KAPALI (docs/ARCHITECTURE.md §2).
const nextConfig: NextConfig = {
  // Talimatlar CLAUDE.md'de; `next dev` AGENTS.md üretmesin.
  agentRules: false,
  // iyzipay kaynak dosyalarını çalışma zamanında `fs.readdirSync` + `require` ile yükler: paketlenmemeli.
  serverExternalPackages: ["iyzipay"],
  images: { remotePatterns: storageImagePatterns() },
};

export default nextConfig;
