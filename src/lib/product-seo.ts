import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { getEnv } from "./env";
import { minorToDecimalString } from "./money";
import { htmlToText } from "./sanitize";
import type { ProductDetailDTO, ReviewsPageDTO } from "@/server/dto";

function absolute(path: string): string {
  return new URL(path, getEnv().NEXT_PUBLIC_SITE_URL).toString();
}

/** Meta açıklama: önce açıklama metni, yoksa özellikler; en çok 160 karakter. */
function describe(product: ProductDetailDTO): string {
  const text = htmlToText(product.descriptionHtml) || product.features.join(". ");
  const fallback = `${product.name} — ${siteConfig.name}`;
  const base = text || fallback;
  return base.length > 160 ? `${base.slice(0, 157).trimEnd()}…` : base;
}

/**
 * PDP metadata'sı (PAGES-SPEC P SEO): kanonik her zaman yorum sayfasız temiz URL;
 * `?yorum>1` sayfaları `noindex,follow`. OG görseli ilk ürün görseli.
 */
export function productMetadata(product: ProductDetailDTO, reviewPage: number): Metadata {
  const path = `/urun/${product.slug}`;
  const description = describe(product);
  const image = product.images[0];
  return {
    title: product.name,
    description,
    alternates: { canonical: absolute(path) },
    robots: reviewPage > 1 ? { index: false, follow: true } : undefined,
    openGraph: {
      type: "website",
      title: product.name,
      description,
      url: absolute(path),
      images: image ? [{ url: absolute(image.url), width: image.width, height: image.height, alt: image.alt }] : undefined,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: product.name,
      description,
      images: image ? [absolute(image.url)] : undefined,
    },
  };
}

/** Product JSON-LD (offers + aggregateRating). `aggregateRating` yalnızca onaylı yorum varken yazılır. */
export function productJsonLd(product: ProductDetailDTO, reviews: Pick<ReviewsPageDTO, "total" | "ratingAvg">) {
  const inStock = !product.soldOut && product.variants.some((variant) => variant.inStock);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: describe(product),
    image: product.images.map((image) => absolute(image.url)),
    sku: product.id,
    brand: { "@type": "Brand", name: siteConfig.name },
    ...(product.colorName ? { color: product.colorName } : {}),
    offers: {
      "@type": "Offer",
      url: absolute(`/urun/${product.slug}`),
      priceCurrency: "TRY",
      price: minorToDecimalString(product.priceMinor),
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
    ...(reviews.total > 0 && reviews.ratingAvg !== null
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: reviews.ratingAvg,
            reviewCount: reviews.total,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  };
}
