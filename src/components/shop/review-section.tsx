import { Rating } from "@/components/ui/rating";
import { Container } from "@/components/ui/container";
import { siteConfig } from "@/config/site";
import { formatRatingValue } from "@/lib/reviews";
import type { HomeReviewDTO, ReviewSummaryDTO } from "@/server/dto";
import { ReviewCarousel } from "./review-carousel";

type ReviewSectionProps = {
  reviews: readonly HomeReviewDTO[];
  summary: ReviewSummaryDTO;
};

/** "Savaşçıların Tercihi" tarzı bölüm: başlık + puan hapı (220×54) + carousel. Yorum yoksa render edilmez. */
export function ReviewSection({ reviews, summary }: ReviewSectionProps) {
  if (reviews.length === 0 || summary.ratingAvg === null) return null;
  return (
    <section aria-labelledby="yorumlar-baslik" className="py-10">
      <Container variant="wide">
        <div className="flex flex-col items-center gap-0.5">
          <h2 id="yorumlar-baslik" className="text-xl font-bold">
            {siteConfig.reviewsTitle}
          </h2>
          <div className="flex h-rating-pill w-(--container-rating-pill) max-w-full items-center justify-center gap-3 rounded-pill bg-pill">
            <Rating value={summary.ratingAvg} size="lg" />
            <span aria-hidden="true" className="h-6 w-px bg-fg" />
            <p className="text-2xl font-bold">
              <span className="sr-only">Ortalama puan </span>
              {formatRatingValue(summary.ratingAvg)}
            </p>
          </div>
        </div>
        <div className="mt-reviews-top">
          <ReviewCarousel reviews={reviews} />
        </div>
      </Container>
    </section>
  );
}
