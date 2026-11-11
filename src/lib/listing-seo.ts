import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { getEnv } from "./env";
import { DEFAULT_SHARE_IMAGE } from "./page-seo";
import { isNonCanonicalState, type ListingState } from "./listing";

/**
 * Liste sayfası metadata'sı (PAGES-SPEC L SEO): kanonik her zaman filtresiz/sayfasız temiz URL;
 * filtreli · sıralı · `?sayfa>1` · arama URL'leri `noindex,follow`.
 */
export function listingMetadata(options: {
  title: string;
  path: string;
  state: ListingState;
  description?: string;
  /** Arama sonuçları her zaman indekslenmez. */
  alwaysNoindex?: boolean;
}): Metadata {
  const canonical = new URL(options.path, getEnv().NEXT_PUBLIC_SITE_URL).toString();
  const noindex = options.alwaysNoindex || isNonCanonicalState(options.state);
  const description = options.description ?? `${options.title} ürünleri — ${siteConfig.name}`;
  return {
    title: options.title,
    description,
    alternates: { canonical },
    robots: noindex ? { index: false, follow: true } : undefined,
    openGraph: { type: "website", title: options.title, description, url: canonical, images: [DEFAULT_SHARE_IMAGE] },
    twitter: { card: "summary_large_image", title: options.title, description, images: [DEFAULT_SHARE_IMAGE] },
  };
}
