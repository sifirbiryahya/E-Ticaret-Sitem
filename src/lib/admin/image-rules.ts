/**
 * Görsel yükleme kuralları (saf, testli). Tür/boyut hem imza isteğinde hem tamamlamada (sharp ile
 * GERÇEK içerik doğrulaması) uygulanır; istemcinin bildirdiği Content-Type'a tek başına güvenilmez.
 */

export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
/** Çözülmüş piksel sınırı (decompression bomb): 40 MP. */
export const IMAGE_MAX_PIXELS = 40_000_000;
export const IMAGE_MAX_SIDE = 8000;
export const IMAGE_MIN_SIDE = 200;

export const IMAGE_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
} as const;
export type ImageMime = keyof typeof IMAGE_TYPES;
export type ImageExt = (typeof IMAGE_TYPES)[ImageMime];

/** sharp `metadata().format` → uzantı. */
const FORMAT_EXT: Record<string, ImageExt> = {
  jpeg: "jpg",
  png: "png",
  webp: "webp",
  heif: "avif", // sharp AVIF'i "heif" olarak bildirir
  avif: "avif",
};

export function isImageMime(value: unknown): value is ImageMime {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(IMAGE_TYPES, value);
}

export type UploadRequestCheck =
  | { ok: true; mime: ImageMime; ext: ImageExt }
  | { ok: false; message: string };

export function checkUploadRequest(contentType: unknown, size: unknown): UploadRequestCheck {
  if (!isImageMime(contentType)) {
    return { ok: false, message: "Yalnızca JPEG, PNG, WebP veya AVIF görsel yüklenebilir." };
  }
  if (typeof size !== "number" || !Number.isInteger(size) || size <= 0) {
    return { ok: false, message: "Dosya boyutu geçersiz." };
  }
  if (size > IMAGE_MAX_BYTES) {
    return { ok: false, message: `Dosya en fazla ${IMAGE_MAX_BYTES / (1024 * 1024)} MB olabilir.` };
  }
  return { ok: true, mime: contentType, ext: IMAGE_TYPES[contentType] };
}

/** Nesne anahtarı biçimi: `products/202611/<uuid>.<ext>` — yol gezinmesi (`..`, `/`, `\`) imkânsız. */
export const IMAGE_KEY_PATTERN =
  /^(products|collections)\/\d{6}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|avif)$/;

export function isValidImageKey(key: unknown): key is string {
  return typeof key === "string" && key.length <= 100 && IMAGE_KEY_PATTERN.test(key);
}

export function extOfKey(key: string): string {
  return key.slice(key.lastIndexOf(".") + 1);
}

export type ImageInspection =
  | { ok: true; width: number; height: number; ext: ImageExt }
  | { ok: false; message: string };

/** sharp metadata sonucu + bayt sayısı → kabul/ret (sharp çağrısı sunucu tarafında; burası saf karar). */
export function inspectImage(
  meta: { format?: string; width?: number; height?: number },
  bytes: number,
): ImageInspection {
  if (bytes > IMAGE_MAX_BYTES) return { ok: false, message: "Dosya çok büyük." };
  const ext = meta.format ? FORMAT_EXT[meta.format] : undefined;
  if (!ext) return { ok: false, message: "Desteklenmeyen ya da bozuk görsel dosyası." };
  const { width, height } = meta;
  if (!width || !height || width < 1 || height < 1) return { ok: false, message: "Görsel boyutu okunamadı." };
  if (width > IMAGE_MAX_SIDE || height > IMAGE_MAX_SIDE || width * height > IMAGE_MAX_PIXELS) {
    return { ok: false, message: `Görsel en fazla ${IMAGE_MAX_SIDE} px olabilir.` };
  }
  if (width < IMAGE_MIN_SIDE || height < IMAGE_MIN_SIDE) {
    return { ok: false, message: `Görsel en az ${IMAGE_MIN_SIDE} px olmalı.` };
  }
  return { ok: true, width, height, ext };
}

/** LQIP: yalnız küçük webp data URL'i. */
export const BLUR_DATA_PATTERN = /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/;
export const BLUR_DATA_MAX = 2000;

/**
 * Ürüne yazılabilecek görsel adresleri: kendi yükleme tabanlarımız ya da yer tutucular. Dış site adresi,
 * `javascript:`/`data:` şemaları ve `//host` reddedilir (hotlink/SSRF/XSS yüzeyi yok).
 */
export function isAllowedImageUrl(url: string, publicBases: readonly string[]): boolean {
  if (url.length > 600 || /[\u0000-\u001f\s\\]/.test(url) || url.includes("..")) return false;
  if (url.startsWith("//")) return false;
  return publicBases.some((base) => url.startsWith(base) && url.length > base.length);
}

export const LOCAL_IMAGE_BASE = "/api/gorsel/yerel/";
export const PLACEHOLDER_IMAGE_BASE = "/placeholders/";
