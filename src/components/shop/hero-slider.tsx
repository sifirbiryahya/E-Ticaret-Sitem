"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { IconButton } from "@/components/ui/icon-button";
import type { HeroSlide } from "@/config/site";
import { cn } from "@/lib/utils";
import { useCarousel } from "./use-carousel";

const AUTOPLAY_MS = 6000;

type HeroSliderProps = {
  slides: readonly HeroSlide[];
};

/**
 * Hero (PAGES-SPEC H2, wf-02a): tam genişlik, oran ≈ 2.2:1, 6 sn otomatik oynatma
 * (hover/odak ve `prefers-reduced-motion`'da durur), ‹ › kare butonlar, nokta sayfalama
 * (aktif = 32×8 koyu hap). İlk görsel `priority`. Dokunmatik/klavye (← →) desteklenir.
 */
export function HeroSlider({ slides }: HeroSliderProps) {
  const { emblaRef, api, selected, snapCount, scrollPrev, scrollNext, scrollTo } = useCarousel({
    loop: true,
  });
  const [paused, setPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(true);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!api || paused || reduceMotion || slides.length < 2) return;
    const id = window.setInterval(() => api.scrollNext(), AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [api, paused, reduceMotion, slides.length]);

  if (slides.length === 0) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Vitrin"
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") scrollPrev();
        if (event.key === "ArrowRight") scrollNext();
      }}
    >
      <div ref={emblaRef} className="relative overflow-hidden">
        {/* ARIA carousel deseni: slaytlar `role=group` (liste öğesi değil) → boş `ul` semantiği yok. */}
        <div className="flex">
          {slides.map((slide, index) => (
            <div
              key={slide.image}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} / ${slides.length}`}
              inert={index !== selected}
              className="relative aspect-video min-w-0 shrink-0 grow-0 basis-full md:aspect-[2.2/1]"
            >
              <Link href={slide.href} className="absolute inset-0 block">
                <Image
                  src={slide.image}
                  alt={slide.alt}
                  fill
                  sizes="100vw"
                  priority={index === 0}
                  quality={90}
                  className="object-cover"
                />
              </Link>
            </div>
          ))}
        </div>
      </div>

      {slides.length > 1 ? (
        <>
          <IconButton
            variant="hero"
            aria-label="Önceki slayt"
            onClick={scrollPrev}
            className="absolute top-1/2 left-hero-edge hidden -translate-y-1/2 md:inline-flex"
          >
            <Icon name="chevron-left" className="size-6" />
          </IconButton>
          <IconButton
            variant="hero"
            aria-label="Sonraki slayt"
            onClick={scrollNext}
            className="absolute top-1/2 right-hero-edge hidden -translate-y-1/2 md:inline-flex"
          >
            <Icon name="chevron-right" className="size-6" />
          </IconButton>

          <div className="absolute inset-x-0 bottom-3.5 flex justify-center" role="group" aria-label="Slayt seçimi">
            {Array.from({ length: snapCount || slides.length }, (_, index) => (
              <button
                key={index}
                type="button"
                aria-label={`${index + 1}. slayta git`}
                aria-current={index === selected}
                onClick={() => scrollTo(index)}
                className="flex h-6 items-center px-2"
              >
                <span
                  className={cn(
                    "block h-2 rounded-pill transition-[width,background-color]",
                    index === selected ? "w-8 bg-header" : "w-2 bg-fg",
                  )}
                />
              </button>
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
