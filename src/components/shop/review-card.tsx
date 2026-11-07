import Image from "next/image";
import { Icon } from "@/components/icons";
import { Rating } from "@/components/ui/rating";
import type { HomeReviewDTO } from "@/server/dto";

/** Ana sayfa yorum kartı (DESIGN-SYSTEM §4): 340 px, #151717, 1 px çerçeve, radius 14, metin 2 satır. */
export function ReviewCard({ review }: { review: HomeReviewDTO }) {
  return (
    <article className="flex h-full flex-col gap-1 rounded-review border border-surface-line bg-surface-2 p-5">
      <h3 className="text-15 font-semibold">{review.authorName}</h3>
      <Rating value={review.rating} size="sm" />
      {review.isVerifiedPurchase ? (
        <p className="flex items-center gap-1.5 text-xs">
          <Icon name="check" className="size-3 rounded-[3px] border border-fg p-px" />
          Satın aldı
        </p>
      ) : null}
      {review.imageUrl ? (
        <div className="relative mt-2 h-review-img w-full overflow-hidden rounded-media bg-pill">
          <Image
            src={review.imageUrl}
            alt="Müşteri yorumu görseli"
            fill
            sizes="298px"
            className="object-cover"
          />
        </div>
      ) : null}
      <p className="mt-2 line-clamp-2 text-13/5 text-review-text">{review.body}</p>
    </article>
  );
}
