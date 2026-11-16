import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Price } from "@/components/ui/price";
import { Rating } from "@/components/ui/rating";
import { siteConfig } from "@/config/site";
import { variantSummaryText } from "@/lib/listing";
import { cn } from "@/lib/utils";
import type { ProductCardDTO } from "@/server/dto";
import { ShopImage } from "./shop-image";

export type ListingLayout = "SIDEBAR" | "WIDE";
export type ListingImageAspect = "SQUARE" | "PORTRAIT";

type ListingCardProps = {
  product: ProductCardDTO;
  layout: ListingLayout;
  imageAspect: ListingImageAspect;
  /** İlk ekran görseli (LCP adayı). */
  priority?: boolean;
  className?: string;
};

/**
 * Liste kartı (PAGES-SPEC L3, REFERENCE-NOTES 02–05): görsel kutusu (SQUARE: ≈ 1:1 + contain,
 * PORTRAIT: 2:3 + cover; hover'da 2. görsel) · marka · ad (sidebar ≤ 2 satır, wide 1 satır) ·
 * `[rozet] eski yeni` · "N Beden" özeti · varsa yıldız. "SEPETE EKLE" düğmesi listede YOK.
 * Tükendi: gri yıkama + sağ üst siyah etiket; kart tıklanabilir kalır.
 */
export function ListingCard({
  product,
  layout,
  imageAspect,
  priority = false,
  className,
}: ListingCardProps) {
  const href = `/urun/${product.slug}`;
  const square = imageAspect === "SQUARE";
  // Her iki oranda da contain: oranı farklı gerçek fotoğraflar kırpılmaz (yer tutucular zaten 2:3).
  const fit = "object-contain";
  const summary = variantSummaryText(product);

  return (
    <article className={cn("group flex w-full min-w-0 flex-col", className)}>
      <Link
        href={href}
        tabIndex={-1}
        aria-hidden="true"
        className={cn(
          "relative block overflow-hidden bg-surface-2",
          square ? "aspect-square" : "aspect-2/3",
        )}
      >
        {product.image ? (
          <ShopImage
            image={product.image}
            alt=""
            fill
            sizes="(min-width: 1024px) 25vw, 50vw"
            priority={priority}
            className={fit}
          />
        ) : null}
        {product.hoverImage ? (
          <ShopImage
            image={product.hoverImage}
            alt=""
            fill
            sizes="(min-width: 1024px) 25vw, 50vw"
            className={cn("opacity-0 transition-opacity duration-300 hover:opacity-100 group-hover:opacity-100", fit)}
          />
        ) : null}
        {product.soldOut ? (
          <>
            <span className="absolute inset-0 bg-soldout-wash/50" />
            <Badge variant="soldout" className="absolute top-0 right-0">
              Tükendi
            </Badge>
          </>
        ) : null}
      </Link>

      <div className="mt-1.5 flex flex-col gap-0.5">
        <p className="text-15 font-bold">{siteConfig.name}</p>
        <h3
          className={cn(
            "text-15 leading-[21px]!",
            layout === "WIDE" ? "truncate" : "line-clamp-2",
          )}
        >
          <Link href={href} className="hover:underline">
            {product.name}
            {product.soldOut ? <span className="sr-only"> (tükendi)</span> : null}
          </Link>
        </h3>
        {product.ratingAvg !== null && product.ratingCount > 0 ? (
          <Rating
            value={product.ratingAvg}
            count={product.ratingCount}
            size="md"
            parenthesized={false}
          />
        ) : null}
        <Price
          size="card" /* ekran görüntüsü kazanır: ≈ 97 px genişlik → 18/800 (Faz 5 ile aynı) */
          minor={product.priceMinor}
          compareAtMinor={product.discountPercent > 0 ? product.listPriceMinor : null}
          className="mt-1"
        />
        {summary ? <p className="text-sm">{summary}</p> : null}
      </div>
    </article>
  );
}
