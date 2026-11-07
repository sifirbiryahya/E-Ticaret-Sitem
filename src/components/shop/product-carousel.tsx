"use client";

import { Children, type ReactNode } from "react";
import { useCarousel } from "./use-carousel";

type ProductCarouselProps = {
  /** Sunucuda çizilmiş kartlar (her çocuk bir slayt). */
  children: ReactNode;
  /** Erişilebilir bölge adı. */
  label: string;
};

/**
 * Ürün satırı (PAGES-SPEC H4): ≥1024'te 4 kart (boşluk 25 px), md'de 3, mobilde kaydırmalı.
 * Fare/dokunmatik sürükleme + klavye (kartların bağlantıları odaklanınca slayt görünür olur).
 */
export function ProductCarousel({ children, label }: ProductCarouselProps) {
  const { emblaRef } = useCarousel({ containScroll: "trimSnaps", slidesToScroll: 1 });
  return (
    <section aria-roledescription="carousel" aria-label={label}>
      <div ref={emblaRef} className="relative overflow-hidden">
        <ul className="flex gap-card-gap">
          {Children.map(children, (child) => (
            <li className="min-w-0 shrink-0 grow-0 basis-[70%] sm:basis-[calc((100%-var(--spacing-card-gap))/2)] md:basis-[calc((100%-2*var(--spacing-card-gap))/3)] lg:basis-[calc((100%-3*var(--spacing-card-gap))/4)]">
              {child}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
