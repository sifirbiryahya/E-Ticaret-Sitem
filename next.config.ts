import type { NextConfig } from "next";

// cacheComponents / use cache KAPALI (docs/ARCHITECTURE.md §2).
const nextConfig: NextConfig = {
  // Talimatlar CLAUDE.md'de; `next dev` AGENTS.md üretmesin.
  agentRules: false,
  // iyzipay kaynak dosyalarını çalışma zamanında `fs.readdirSync` + `require` ile yükler: paketlenmemeli.
  serverExternalPackages: ["iyzipay"],
};

export default nextConfig;
