import type { Metadata } from "next";

/** Dosya tabanlı kök paylaşım görseli (`src/app/opengraph-image.tsx`); `openGraph` ezildiğinde düşmesin diye açıkça verilir. */
export const DEFAULT_SHARE_IMAGE = "/opengraph-image";

/**
 * Statik sayfa metadata'sı: başlık + açıklama + kanonik + OG/Twitter (sayfaya özgü). `metadataBase` kök layout'tadır.
 * Yer tutucu/yasal sayfalar `noindex` ile çağrılır (gerçek metin gelince kaldırılır).
 */
export function pageMetadata(options: {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
}): Metadata {
  const { title, description, path } = options;
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: options.noindex ? { index: false, follow: true } : undefined,
    openGraph: { type: "website", title, description, url: path, images: [DEFAULT_SHARE_IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [DEFAULT_SHARE_IMAGE] },
  };
}
