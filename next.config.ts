import type { NextConfig } from "next";

// cacheComponents / use cache KAPALI (docs/ARCHITECTURE.md §2).
const nextConfig: NextConfig = {
  // Talimatlar CLAUDE.md'de; `next dev` AGENTS.md üretmesin.
  agentRules: false,
};

export default nextConfig;
