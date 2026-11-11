import { defineConfig } from "@playwright/test";

// `E2E_BASE_URL` verilirse (ör. `next start -p 3001`) o sunucu kullanılır, dev sunucu başlatılmaz.
const externalBaseURL = process.env.E2E_BASE_URL;

// Referans genişlikler: 1919 (geniş masaüstü) · 1138 (dizüstü) · 413 (mobil).
export default defineConfig({
  testDir: "./e2e",
  outputDir: "./test-results",
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: externalBaseURL ?? "http://localhost:3000",
    trace: "on-first-retry",
    // Çerez bandı sabit alt çubukların/butonların üstüne binmesin: testler "reddedilmiş" karar çerezi ile
    // başlar. Bandın kendisini sınayan `consent.spec.ts` çerezleri temizler.
    storageState: {
      cookies: [
        {
          name: "consent",
          value: "v1.a0.m0.1700000000",
          domain: "localhost",
          path: "/",
          expires: -1,
          httpOnly: false,
          secure: false,
          sameSite: "Lax",
        },
      ],
      origins: [],
    },
  },
  projects: [
    { name: "wide", use: { viewport: { width: 1919, height: 1080 } } },
    { name: "laptop", use: { viewport: { width: 1138, height: 900 } } },
    { name: "mobile", use: { viewport: { width: 413, height: 900 } } },
  ],
  webServer: externalBaseURL
    ? undefined
    : {
        command: "npm run dev",
        url: "http://localhost:3000",
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
