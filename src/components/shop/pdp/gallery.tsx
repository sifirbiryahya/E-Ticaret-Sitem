"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "@/components/icons";
import { IconButton } from "@/components/ui/icon-button";
import { cn } from "@/lib/utils";
import type { ImageDTO } from "@/server/dto";
import { ShopImage } from "../shop-image";
import { useCarousel } from "../use-carousel";

// Lightbox yalnızca ilk tıklamada yüklenir (JS bütçesi).
const Lightbox = dynamic(() => import("./lightbox").then((module) => module.Lightbox), { ssr: false });

type GalleryProps = {
  images: readonly ImageDTO[];
  productName: string;
};

/**
 * PDP galerisi (PAGES-SPEC P1–P2): ≥1024 solda dikey küçük resim şeridi (⌃ ⌄), ana görselde ‹ ›;
 * <1024 kaydırmalı + nokta (REF-YOK, wf-11). Tek Embla örneği tüm genişlikleri sürer (tek DOM,
 * tek `priority` görsel). Klavye: odaktayken ← →; tıklama basit lightbox açar (REF-YOK).
 */
export function Gallery({ images, productName }: GalleryProps) {
  const { emblaRef, selected, canPrev, canNext, scrollPrev, scrollNext, scrollTo } = useCarousel({
    align: "center",
    containScroll: false,
  });
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const first = images[0];
  const aspectRatio = first ? `${first.width} / ${first.height}` : "2 / 3";

  // Aktif küçük resmi şeridin görünür alanına getir (sayfayı kaydırmadan).
  useEffect(() => {
    const strip = thumbsRef.current;
    const active = strip?.children[selected] as HTMLElement | undefined;
    if (!strip || !active) return;
    const top = active.offsetTop;
    const bottom = top + active.offsetHeight;
    if (top < strip.scrollTop) strip.scrollTo({ top, behavior: "smooth" });
    else if (bottom > strip.scrollTop + strip.clientHeight) {
      strip.scrollTo({ top: bottom - strip.clientHeight, behavior: "smooth" });
    }
  }, [selected]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      scrollPrev();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      scrollNext();
    }
  }

  function scrollThumbs(direction: 1 | -1) {
    const strip = thumbsRef.current;
    strip?.scrollBy({ top: direction * strip.clientHeight * 0.8, behavior: "smooth" });
  }

  if (!first) {
    return <div className="aspect-2/3 w-full bg-surface-2" role="img" aria-label={`${productName} (görsel yok)`} />;
  }

  const multiple = images.length > 1;

  return (
    <div className="lg:grid lg:grid-cols-[var(--container-thumbs)_minmax(0,1fr)] lg:gap-2 wide:gap-8 lg:sticky lg:top-header lg:self-start lg:pt-4">
      {multiple ? (
        <div className="relative hidden lg:block" aria-label="Küçük resimler" role="group">
          <div className="absolute inset-0 flex flex-col gap-2">
            <IconButton
              variant="plain"
              aria-label="Küçük resimleri yukarı kaydır"
              className="h-6 w-full shrink-0"
              onClick={() => scrollThumbs(-1)}
            >
              <Icon name="chevron-down" className="rotate-180" />
            </IconButton>
            <div ref={thumbsRef} className="relative flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto [scrollbar-width:none]">
              {images.map((image, index) => (
                <button
                  key={image.url}
                  type="button"
                  aria-label={`Görsel ${index + 1} / ${images.length}`}
                  aria-current={index === selected ? "true" : undefined}
                  onClick={() => scrollTo(index)}
                  className={cn(
                    "relative block w-full shrink-0 transition-opacity",
                    index === selected ? "opacity-100" : "opacity-50 hover:opacity-80",
                  )}
                  // Küçük resim fotoğrafın kendi oranında: yatay fotoğraf kırpılmaz, tamamı görünür.
                  style={{ aspectRatio: `${image.width} / ${image.height}` }}
                >
                  <ShopImage
                    image={image}
                    alt=""
                    fill
                    sizes="220px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
            <IconButton
              variant="plain"
              aria-label="Küçük resimleri aşağı kaydır"
              className="h-6 w-full shrink-0"
              onClick={() => scrollThumbs(1)}
            >
              <Icon name="chevron-down" />
            </IconButton>
          </div>
        </div>
      ) : null}

      <div className="relative min-w-0">
        <div
          ref={emblaRef}
          role="group"
          aria-roledescription="carousel"
          aria-label={`${productName} görselleri`}
          tabIndex={0}
          onKeyDown={onKeyDown}
          className="relative overflow-hidden"
        >
          <div className="flex">
            {images.map((image, index) => (
              <div
                key={image.url}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} / ${images.length}`}
                className="min-w-0 shrink-0 grow-0 basis-full"
              >
                <button
                  type="button"
                  aria-label={`${productName} görselini büyüt`}
                  onClick={() => setLightboxIndex(index)}
                  className="relative block w-full cursor-zoom-in bg-surface-2 lg:max-h-[calc(100dvh-var(--spacing-header)-1rem)]"
                  style={{ aspectRatio }}
                >
                  <ShopImage
                    image={image}
                    fill
                    priority={index === 0}
                    sizes="(min-width: 1024px) 60vw, 100vw"
                    // contain: oranı farklı fotoğraflar kırpılmaz/zoom'lanmaz, tamamı görünür.
                    className="object-contain"
                  />
                </button>
              </div>
            ))}
          </div>
        </div>

        {multiple ? (
          <>
            <IconButton
              variant="gallery"
              aria-label="Önceki görsel"
              disabled={!canPrev}
              onClick={scrollPrev}
              className="absolute top-1/2 left-0 hidden -translate-y-1/2 lg:inline-flex"
            >
              <Icon name="chevron-left" />
            </IconButton>
            <IconButton
              variant="gallery"
              aria-label="Sonraki görsel"
              disabled={!canNext}
              onClick={scrollNext}
              className="absolute top-1/2 right-0 hidden -translate-y-1/2 lg:inline-flex"
            >
              <Icon name="chevron-right" />
            </IconButton>
            <div className="mt-3 flex justify-center gap-2 lg:hidden" role="group" aria-label="Görsel seç">
              {images.map((image, index) => (
                <button
                  key={image.url}
                  type="button"
                  aria-label={`Görsel ${index + 1}`}
                  aria-current={index === selected ? "true" : undefined}
                  onClick={() => scrollTo(index)}
                  className={cn("size-2 rounded-pill", index === selected ? "bg-fg" : "bg-dot-off")}
                />
              ))}
            </div>
          </>
        ) : null}
      </div>

      {lightboxIndex !== null ? (
        <Lightbox
          images={images}
          startIndex={lightboxIndex}
          productName={productName}
          onClose={(lastIndex) => {
            setLightboxIndex(null);
            scrollTo(lastIndex);
          }}
        />
      ) : null}
    </div>
  );
}
