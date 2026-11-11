"use client";

import { Icon } from "@/components/icons";
import { IconButton } from "@/components/ui/icon-button";
import { cn } from "@/lib/utils";
import type { HomeReviewDTO } from "@/server/dto";
import { ReviewCard } from "./review-card";
import { useCarousel } from "./use-carousel";

/**
 * Yorum carousel'i (PAGES-SPEC H5): 3 kart (340 px, boşluk 20), altta 44 px yuvarlak oklar + nokta
 * sayfalama (aktif beyaz 12 px, pasif `--color-dot-off`). Sayfa başına görünen kart kadar ilerler.
 */
export function ReviewCarousel({ reviews }: { reviews: readonly HomeReviewDTO[] }) {
  const { emblaRef, selected, snapCount, canPrev, canNext, scrollPrev, scrollNext, scrollTo } =
    useCarousel({ slidesToScroll: "auto", containScroll: "trimSnaps" });

  return (
    <section aria-roledescription="carousel" aria-label="Müşteri yorumları">
      <div className="mx-auto max-w-[calc(3*var(--container-review-card)+2.5rem)]">
        <div ref={emblaRef} className="relative overflow-hidden">
          <div className="flex gap-5">
            {reviews.map((review, index) => (
              <div
                key={review.id}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} / ${reviews.length}`}
                className="min-w-0 shrink-0 grow-0 basis-[min(100%,var(--container-review-card))]"
              >
                <ReviewCard review={review} />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-reviews-nav flex items-center justify-center gap-3">
        <IconButton variant="round" aria-label="Önceki yorumlar" onClick={scrollPrev} disabled={!canPrev}>
          <Icon name="chevron-left" className="size-5" />
        </IconButton>
        <div className="flex items-center" role="group" aria-label="Yorum sayfası">
          {Array.from({ length: snapCount }, (_, index) => (
            <button
              key={index}
              type="button"
              aria-label={`${index + 1}. yorum sayfası`}
              aria-current={index === selected}
              onClick={() => scrollTo(index)}
              className="flex size-6 items-center justify-center"
            >
              <span
                className={cn(
                  "block rounded-pill",
                  index === selected ? "size-3 bg-fg" : "size-2 bg-dot-off",
                )}
              />
            </button>
          ))}
        </div>
        <IconButton variant="round" aria-label="Sonraki yorumlar" onClick={scrollNext} disabled={!canNext}>
          <Icon name="chevron-right" className="size-5" />
        </IconButton>
      </div>
    </section>
  );
}
