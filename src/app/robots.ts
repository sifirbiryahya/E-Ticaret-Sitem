import type { MetadataRoute } from "next";
import { getSiteUrl, isIndexingAllowed } from "@/lib/env";

/** Dizinlemeye kapalı ortamlar (yerel, demo ödemeli test sitesi) için her şeyi engeller; bkz. `isIndexingAllowed`. */
export default function robots(): MetadataRoute.Robots {
  const site = getSiteUrl();
  if (!isIndexingAllowed(process.env)) {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Arama sonuçları, hesap, ödeme ve yönetim dizine girmez (sayfalarda ayrıca noindex var).
        disallow: [
          "/yonetim",
          "/api/",
          "/hesabim",
          "/odeme",
          "/siparis",
          "/sepet",
          "/ara",
          "/giris",
          "/uye-ol",
          "/parolami-unuttum",
          "/parola-sifirla",
          "/styleguide",
        ],
      },
    ],
    sitemap: `${site}/sitemap.xml`,
    host: site,
  };
}
