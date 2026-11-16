import { cache, type CSSProperties } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BuyBox } from "@/components/shop/pdp/buy-box";
import { Description } from "@/components/shop/pdp/description";
import { Gallery } from "@/components/shop/pdp/gallery";
import { ProductMusic } from "@/components/shop/pdp/product-music";
import { productMusic } from "@/config/product-audio";
import { Reviews } from "@/components/shop/pdp/reviews";
import { ProductCard } from "@/components/shop/product-card";
import { ProductCarousel } from "@/components/shop/product-carousel";
import { JsonLd } from "@/components/shop/json-ld";
import { Container } from "@/components/ui/container";
import { breadcrumbJsonLd, productCrumbs } from "@/lib/breadcrumbs";
import { getEnv } from "@/lib/env";
import { productJsonLd, productMetadata } from "@/lib/product-seo";
import { getProductBySlug, getRelated } from "@/server/products";
import { getReviews } from "@/server/reviews";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const loadProduct = cache(async (slug: string) => getProductBySlug(decodeURIComponent(slug)));

/** `?yorum=n` → pozitif tam sayı (geçersizse 1). */
function parseReviewPage(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const page = Number.parseInt(raw ?? "", 10);
  return Number.isInteger(page) && page >= 1 && page <= 10_000 ? page : 1;
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const product = await loadProduct((await params).slug);
  if (!product) return {};
  return productMetadata(product, parseReviewPage((await searchParams).yorum));
}

export default async function ProductPage({ params, searchParams }: PageProps) {
  const product = await loadProduct((await params).slug);
  if (!product) notFound();

  const reviewPage = parseReviewPage((await searchParams).yorum);
  const [reviews, related] = await Promise.all([
    getReviews(product.id, reviewPage),
    getRelated(product.id, 4),
  ]);

  return (
    // Ürün vurgusu: butonlar, rozetler ve açıklama vurgusu `--accent`'ten okur (globals.css).
    <div
      style={
        {
          "--accent": product.accentHex,
          // :root'taki türetme inline --accent'i görmez → koyu varyant burada yeniden türetilir.
          "--accent-dark": "color-mix(in srgb, var(--accent) 57%, black)",
        } as CSSProperties
      }
    >
      {productMusic[product.slug] ? <ProductMusic src={productMusic[product.slug].src} /> : null}
      <JsonLd data={productJsonLd(product, reviews)} />
      <JsonLd data={breadcrumbJsonLd(productCrumbs(product), getEnv().NEXT_PUBLIC_SITE_URL)} />

      <Container className="pt-4 pb-10 lg:pt-0 lg:pr-1">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(var(--container-pdp-info),1fr)] lg:gap-10">
          <Gallery images={product.images} productName={product.name} />
          <div className="lg:pt-4">
            <BuyBox product={product} />
            <div className="mt-8">
              <Description
                descriptionHtml={product.descriptionHtml}
                features={product.features}
                sizeNote={product.sizeNote}
              />
            </div>
          </div>
        </div>

        <div className="mt-12">
          <Reviews reviews={reviews} basePath={`/urun/${product.slug}`} />
        </div>
      </Container>

      {related.length > 0 ? (
        <section aria-labelledby="secenekler-baslik" className="mx-auto w-full max-w-content px-3 pb-16">
          <h2 id="secenekler-baslik" className="mb-6 text-32 font-extrabold">
            Seçenekler
          </h2>
          <ProductCarousel label="Benzer ürünler">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} compact />
            ))}
          </ProductCarousel>
        </section>
      ) : null}
    </div>
  );
}
