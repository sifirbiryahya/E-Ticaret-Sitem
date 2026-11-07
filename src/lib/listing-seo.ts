import type { Metadata } from "next";
import { getEnv } from "./env";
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
  return {
    title: options.title,
    description: options.description,
    alternates: { canonical },
    robots: noindex ? { index: false, follow: true } : undefined,
  };
}
