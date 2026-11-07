import { defineConfig } from "@playwright/test";

// Referans genişlikler: 1919 (geniş masaüstü) · 1138 (dizüstü) · 413 (mobil).
export default defineConfig({
  testDir: "./e2e",
  outputDir: "./test-results",
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [
    { name: "wide", use: { viewport: { width: 1919, height: 1080 } } },
    { name: "laptop", use: { viewport: { width: 1138, height: 900 } } },
    { name: "mobile", use: { viewport: { width: 413, height: 900 } } },
  ],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
