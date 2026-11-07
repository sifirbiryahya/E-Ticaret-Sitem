"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { Icon } from "@/components/icons";
import { IconButton } from "@/components/ui/icon-button";
import type { ImageDTO } from "@/server/dto";
import { ShopImage } from "../shop-image";

type LightboxProps = {
  images: readonly ImageDTO[];
  startIndex: number;
  productName: string;
  /** Kapanırken son görülen görselin sırası (galeriyi senkronlamak için). */
  onClose: (lastIndex: number) => void;
};

/**
 * Basit lightbox (REF-YOK): native `<dialog>` modal — odak tuzağı, Esc ve odağın tetikleyiciye
 * dönüşü tarayıcıdan gelir. ← → ile gezinme, örtüye tıklayınca kapanma, body scroll kilidi.
 */
export function Lightbox({ images, startIndex, productName, onClose }: LightboxProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(startIndex);
  const image = images[index];

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    // StrictMode effect'i iki kez çalıştırır: açıksa tekrar açma, temizlikte `close()` ÇAĞIRMA
    // (close olayı `onClose`'u tetikleyip lightbox'u hemen kapatır; unmount zaten üst katmandan kaldırır).
    if (!dialog.open) dialog.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const go = (delta: number) => setIndex((i) => (i + delta + images.length) % images.length);

  function onKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key === "ArrowLeft") go(-1);
    else if (event.key === "ArrowRight") go(1);
  }

  function onBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) ref.current?.close();
  }

  if (!image) return null;

  return (
    <dialog
      ref={ref}
      aria-label={`${productName} görselleri`}
      onClose={() => onClose(index)}
      onKeyDown={onKeyDown}
      onClick={onBackdropClick}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-header/95 p-0 text-fg backdrop:bg-transparent"
    >
      <div className="relative h-full w-full">
        <ShopImage
          key={image.url}
          image={image}
          fill
          sizes="100vw"
          className="pointer-events-none object-contain p-4 sm:p-10"
        />
        <IconButton
          aria-label="Kapat"
          className="absolute top-2 right-2"
          onClick={() => ref.current?.close()}
        >
          <Icon name="close" />
        </IconButton>
        {images.length > 1 ? (
          <>
            <IconButton
              variant="gallery"
              aria-label="Önceki görsel"
              className="absolute top-1/2 left-2 -translate-y-1/2"
              onClick={() => go(-1)}
            >
              <Icon name="chevron-left" />
            </IconButton>
            <IconButton
              variant="gallery"
              aria-label="Sonraki görsel"
              className="absolute top-1/2 right-2 -translate-y-1/2"
              onClick={() => go(1)}
            >
              <Icon name="chevron-right" />
            </IconButton>
            <p className="absolute bottom-3 left-1/2 -translate-x-1/2 text-13" aria-live="polite">
              {index + 1} / {images.length}
            </p>
          </>
        ) : null}
      </div>
    </dialog>
  );
}
