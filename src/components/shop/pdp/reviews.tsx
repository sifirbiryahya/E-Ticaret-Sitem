import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { Rating } from "@/components/ui/rating";
import { formatReviewDate, reviewPageWindow, shortenAuthorName } from "@/lib/reviews";
import { cn } from "@/lib/utils";
import type { ReviewsPageDTO } from "@/server/dto";

type ReviewsProps = {
  reviews: ReviewsPageDTO;
  /** Sayfalama bağlantıları için ürün yolu ("/urun/slug"). */
  basePath: string;
};

function pageHref(basePath: string, page: number): string {
  return page <= 1 ? `${basePath}#yorumlar` : `${basePath}?yorum=${page}#yorumlar`;
}

const squareBase = "inline-flex size-8 items-center justify-center border text-sm";

/**
 * PDP "Yorumlar" bölümü (PAGES-SPEC P11, ref 06 s4–s5): başlık + "Yorum Yap" (Faz 9/10'a kadar
 * pasif), özet, tam genişlik dikdörtgen kartlar (1 px beyaz çerçeve, radius 0, beyaz yıldız),
 * sayfalama `‹ 1 2 3 › »` (sunucuda render edilen bağlantılar; JS gerekmez).
 */
export function Reviews({ reviews, basePath }: ReviewsProps) {
  const totalPages = Math.max(1, Math.ceil(reviews.total / reviews.pageSize));
  const pages = reviewPageWindow(reviews.page, totalPages);

  return (
    <section id="yorumlar" aria-labelledby="yorumlar-baslik" className="scroll-mt-header">
      <div className="flex items-center justify-between gap-4">
        <h2 id="yorumlar-baslik" className="text-2xl font-medium">
          Yorumlar
        </h2>
        {/* Faz 9/10'da girişli + satın almış kullanıcıya bağlanır; şimdilik pasif (ref 06: düz metin + ikon). */}
        <button
          type="button"
          disabled
          title="Yorum yazmak için giriş yapıp ürünü satın almış olmanız gerekir"
          className="inline-flex items-center gap-2 text-15 font-semibold disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Icon name="message" className="size-5" />
          Yorum Yap
        </button>
      </div>

      {reviews.total > 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Rating value={reviews.ratingAvg ?? 0} tone="review" size="lg" />
          <p className="text-sm text-fg-muted">{reviews.total} değerlendirmeye göre</p>
        </div>
      ) : (
        <p className="mt-3 text-sm text-fg-muted">Bu ürün için henüz yorum yok.</p>
      )}

      {reviews.items.length > 0 ? (
        <ul className="mt-5 flex flex-col gap-4">
          {reviews.items.map((review) => (
            <li key={review.id}>
              {/* Ref 06 sırası: yıldız → başlık → tarih (italik 12) → ad (italik 12) → metin 14 */}
              <article className="border border-fg p-5.5">
                <Rating value={review.rating} tone="review" size="lg" />
                {review.title ? <h3 className="mt-2 text-15 font-bold">{review.title}</h3> : null}
                <p className="mt-1 text-xs italic">
                  <time dateTime={review.createdAt}>{formatReviewDate(review.createdAt)}</time>
                </p>
                <p className="mt-1 flex items-center gap-3 text-xs italic">
                  <span>{shortenAuthorName(review.authorName)}</span>
                  {review.isVerifiedPurchase ? (
                    <span className="flex items-center gap-1.5 not-italic text-fg-muted">
                      <Icon name="check" className="size-3 rounded-[3px] border border-current p-px" />
                      Satın aldı
                    </span>
                  ) : null}
                </p>
                <p className="mt-3 text-sm leading-relaxed whitespace-pre-line">{review.body}</p>
                {review.imageUrl ? (
                  <div className="relative mt-3 size-24 overflow-hidden bg-surface-2">
                    <Image src={review.imageUrl} alt="Müşteri yorumu görseli" fill sizes="96px" className="object-cover" />
                  </div>
                ) : null}
              </article>
            </li>
          ))}
        </ul>
      ) : null}

      {totalPages > 1 ? (
        <nav aria-label="Yorum sayfaları" className="mt-4 flex justify-end">
          <ul className="flex flex-wrap items-center gap-1">
            <li>
              {reviews.page > 1 ? (
                <Link
                  href={pageHref(basePath, reviews.page - 1)}
                  aria-label="Önceki sayfa"
                  className={cn(squareBase, "border-fg")}
                >
                  <Icon name="chevron-left" className="size-4" />
                </Link>
              ) : (
                <span aria-hidden="true" className={cn(squareBase, "border-fg bg-fg text-header")}>
                  <Icon name="chevron-left" className="size-4" />
                </span>
              )}
            </li>
            {pages.map((page) => (
              <li key={page}>
                {page === reviews.page ? (
                  <span aria-current="page" className={cn(squareBase, "border-transparent text-fg-muted")}>
                    {page}
                  </span>
                ) : (
                  <Link
                    href={pageHref(basePath, page)}
                    aria-label={`Sayfa ${page}`}
                    className={cn(squareBase, "border-fg hover:bg-fg/10")}
                  >
                    {page}
                  </Link>
                )}
              </li>
            ))}
            <li>
              {reviews.page < totalPages ? (
                <Link
                  href={pageHref(basePath, reviews.page + 1)}
                  aria-label="Sonraki sayfa"
                  className={cn(squareBase, "border-fg")}
                >
                  <Icon name="chevron-right" className="size-4" />
                </Link>
              ) : null}
            </li>
            <li>
              {reviews.page < totalPages ? (
                <Link
                  href={pageHref(basePath, totalPages)}
                  aria-label="Son sayfa"
                  className={cn(squareBase, "border-fg")}
                >
                  »
                </Link>
              ) : null}
            </li>
          </ul>
        </nav>
      ) : null}
    </section>
  );
}
