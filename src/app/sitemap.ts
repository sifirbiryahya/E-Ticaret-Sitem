import type { MetadataRoute } from "next";
import { getSiteUrl, isIndexingAllowed } from "@/lib/env";
import { getSitemapEntries } from "@/server/sitemap";

// Her istekte güncel liste; build sırasında veritabanı gerekmez (arama motoru istekleri seyrektir, sorgu 3 hafif okuma).
export const dynamic = "force-dynamic";

/**
 * Yalnız dizine girebilen sayfalar: ana sayfa, ürünler, kategoriler, koleksiyonlar. Yasal/blog yer tutucu
 * sayfalar `noindex` olduğundan YOKTUR (gerçek içerik gelince `robots`ları açılıp buraya eklenir).
 * Dizinlemeye kapalı ortamda boş liste.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!isIndexingAllowed(process.env)) return [];
  const site = getSiteUrl();
  const { products, categories, collections } = await getSitemapEntries();
  return [
    { url: `${site}/`, changeFrequency: "daily", priority: 1 },
    ...categories.map((category) => ({
      url: `${site}/kategori/${encodeURIComponent(category.slug)}`,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    ...collections.map((collection) => ({
      url: `${site}/koleksiyon/${encodeURIComponent(collection.slug)}`,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    ...products.map((product) => ({
      url: `${site}/urun/${encodeURIComponent(product.slug)}`,
      lastModified: product.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
