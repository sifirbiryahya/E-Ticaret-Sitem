import type { Metadata } from "next";
import { CollectionGrid } from "@/components/shop/collection-grid";
import { HeroSlider } from "@/components/shop/hero-slider";
import { ProductCard } from "@/components/shop/product-card";
import { ProductCarousel } from "@/components/shop/product-carousel";
import { ReviewSection } from "@/components/shop/review-section";
import { StorySection } from "@/components/shop/story-section";
import { TrustRow } from "@/components/shop/trust-row";
import { Container } from "@/components/ui/container";
import { Marquee } from "@/components/ui/marquee";
import { siteConfig } from "@/config/site";
import { getEnv } from "@/lib/env";
import { getCollections } from "@/server/collections";
import { getHomeReviews, getReviewSummary } from "@/server/home";
import { getFeatured } from "@/server/products";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// ISR (docs/ARCHITECTURE.md §1): ürün/stok değişince ilgili aksiyonlar `revalidatePath("/")` çağırır.
export const revalidate = 300;

export default async function HomePage() {
  const [featuredAll, collections, reviews, summary] = await Promise.all([
    getFeatured(24),
    getCollections(),
    getHomeReviews(12),
    getReviewSummary(),
  ]);

  // Şerit sırası: önce siteConfig.featuredOrder (listedeki sıra), kalanlar getFeatured'ın (en yeni önce) sırasıyla.
  const rank = (slug: string) => {
    const at = siteConfig.featuredOrder.indexOf(slug);
    return at === -1 ? siteConfig.featuredOrder.length : at;
  };
  const featured = [...featuredAll].sort((a, b) => rank(a.slug) - rank(b.slug)).slice(0, 8);

  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteConfig.name,
    url: getEnv().NEXT_PUBLIC_SITE_URL,
    logo: new URL(siteConfig.logo.onLight.src, getEnv().NEXT_PUBLIC_SITE_URL).toString(),
  };

  return (
    <>
      <h1 className="sr-only">{siteConfig.name}</h1>

      {/* H1 duyuru şeridi · H2 hero · H3 promosyon şeridi (yalnız ana sayfada) */}
      {siteConfig.announcements.length > 0 ? (
        <Marquee items={siteConfig.announcements} separator={false} />
      ) : null}
      <HeroSlider slides={siteConfig.heroSlides} />
      {siteConfig.promoMarquee.length > 0 ? (
        <Marquee items={siteConfig.promoMarquee} separator={false} />
      ) : null}

      {/* H4 ürün carousel */}
      {featured.length > 0 ? (
        <section aria-labelledby="one-cikanlar-baslik" className="pt-11 pb-24">
          <h2 id="one-cikanlar-baslik" className="sr-only">
            {siteConfig.featuredTitle}
          </h2>
          <Container variant="wide" className="sm:px-3">
            <ProductCarousel label="Öne çıkan ürünler">
              {featured.map((product, index) => (
                <ProductCard key={product.id} product={product} priority={index < 4} />
              ))}
            </ProductCarousel>
          </Container>
        </section>
      ) : null}

      {/* H5 yorumlar · H6 hikâye · H7 koleksiyonlar · güven satırı */}
      <ReviewSection reviews={reviews} summary={summary} />
      <StorySection />
      <CollectionGrid collections={collections} />
      <TrustRow />

      <script
        type="application/ld+json"
        // JSON.stringify çıktısı; "<" kaçırılarak </script> enjeksiyonu önlenir.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organizationJsonLd).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}
