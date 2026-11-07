import Image, { type ImageProps } from "next/image";
import type { ImageDTO } from "@/server/dto";

type ShopImageProps = Omit<ImageProps, "src" | "alt" | "width" | "height" | "placeholder" | "blurDataURL"> & {
  image: Pick<ImageDTO, "url" | "alt" | "width" | "height" | "blurData">;
  /** Verilirse DTO'daki alt metnin yerine geçer (dekoratif görsel için ""). */
  alt?: string;
  /** `fill` kullanılırsa kapsayıcı `relative` + oranlı olmalı (CLS 0). */
  fill?: boolean;
};

/**
 * `next/image` + blur placeholder (DESIGN-SYSTEM §4 "Görsel yer tutucu"). `.svg` kaynaklar
 * Next tarafından otomatik `unoptimized` işlenir (yer tutucular). Yalnız tip içe aktarır
 * (`server/dto` salt tip dosyasıdır; istemci paketine girmez).
 */
export function ShopImage({ image, alt, fill, ...rest }: ShopImageProps) {
  const blur = image.blurData ? ({ placeholder: "blur", blurDataURL: image.blurData } as const) : {};
  return fill ? (
    <Image src={image.url} alt={alt ?? image.alt} fill {...blur} {...rest} />
  ) : (
    <Image
      src={image.url}
      alt={alt ?? image.alt}
      width={image.width}
      height={image.height}
      {...blur}
      {...rest}
    />
  );
}
