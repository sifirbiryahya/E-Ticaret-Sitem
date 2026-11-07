import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { Rating } from "@/components/ui/rating";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";
import type { ProductCardDTO } from "@/server/dto";
import { ShopImage } from "./shop-image";

type ProductCardProps = {
  product: ProductCardDTO;
  /** Kart görseli LCP adayıysa (ilk ekran) `priority`. */
  priority?: boolean;
  /** PDP "Seçenekler" (ref 06 s4–s5): SEPETE EKLE çubuğu ve yıldız satırı yok. */
  compact?: boolean;
  className?: string;
};

/**
 * Ana sayfa ürün kartı (PAGES-SPEC H4, wf-02a): görsel 2:3 · hemen altında tam genişlik beyaz
 * "SEPETE EKLE" · marka · ad · yıldız + sayı · `[rozet] eski yeni`.
 * Faz 8'e kadar düğme PDP'ye gider (hızlı beden seçici Faz 8'de).
 */
export function ProductCard({ product, priority = false, compact = false, className }: ProductCardProps) {
  const href = `/urun/${product.slug}`;
  return (
    <article className={cn("flex w-full flex-col", className)}>
      <Link href={href} className="relative block aspect-2/3 overflow-hidden bg-surface-2" tabIndex={-1} aria-hidden="true">
        {product.image ? (
          <ShopImage
            image={product.image}
            alt=""
            fill
            sizes="(min-width: 1024px) 260px, 70vw"
            priority={priority}
            className="object-cover"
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

      {compact ? null : (
        <ButtonLink
          variant="overlay"
          href={href}
          className="mt-px"
          aria-label={`Sepete ekle: ${product.name}`}
        >
          SEPETE EKLE
        </ButtonLink>
      )}

      <div className="mt-3 flex flex-col gap-1">
        <p className="text-base font-bold">{siteConfig.name}</p>
        <h3 className="line-clamp-2 text-15 leading-[21px]!">
          <Link href={href} className="hover:underline">
            {product.name}
          </Link>
        </h3>
        {!compact && product.ratingAvg !== null && product.ratingCount > 0 ? (
          <Rating
            value={product.ratingAvg}
            count={product.ratingCount}
            size="md"
            parenthesized={false}
          />
        ) : null}
        <Price
          size="card"
          minor={product.priceMinor}
          compareAtMinor={product.discountPercent > 0 ? product.listPriceMinor : null}
          className="mt-1"
        />
      </div>
    </article>
  );
}
