import { describe, expect, it } from "vitest";
import {
  IMAGE_MAX_BYTES,
  checkUploadRequest,
  inspectImage,
  isAllowedImageUrl,
  isValidImageKey,
} from "./image-rules";

describe("checkUploadRequest", () => {
  it("izinli tür ve boyutu kabul eder", () => {
    expect(checkUploadRequest("image/webp", 1000)).toEqual({ ok: true, mime: "image/webp", ext: "webp" });
    expect(checkUploadRequest("image/jpeg", IMAGE_MAX_BYTES)).toMatchObject({ ok: true, ext: "jpg" });
  });
  it.each(["image/svg+xml", "image/gif", "application/pdf", "text/html", "", undefined, 5])(
    "tür %j reddedilir (SVG dahil: script taşıyabilir)",
    (type) => {
      expect(checkUploadRequest(type, 1000).ok).toBe(false);
    },
  );
  it("boyut sınırlarını uygular", () => {
    expect(checkUploadRequest("image/png", IMAGE_MAX_BYTES + 1).ok).toBe(false);
    expect(checkUploadRequest("image/png", 0).ok).toBe(false);
    expect(checkUploadRequest("image/png", -1).ok).toBe(false);
    expect(checkUploadRequest("image/png", 1.5).ok).toBe(false);
    expect(checkUploadRequest("image/png", "1000").ok).toBe(false);
  });
});

describe("isValidImageKey", () => {
  const uuid = "3f2b8c1e-9d4a-4b7e-8a6c-1234567890ab";
  it("beklenen biçimi kabul eder", () => {
    expect(isValidImageKey(`products/202611/${uuid}.webp`)).toBe(true);
    expect(isValidImageKey(`collections/202611/${uuid}.jpg`)).toBe(true);
  });
  it.each([
    "../etc/passwd",
    `products/202611/../${uuid}.webp`,
    `products/202611/${uuid}.svg`,
    `other/202611/${uuid}.webp`,
    `products/202611/${uuid}.webp/extra`,
    `/products/202611/${uuid}.webp`,
    `products\\202611\\${uuid}.webp`,
    "",
    null,
  ])("geçersiz anahtar %j reddedilir", (key) => {
    expect(isValidImageKey(key)).toBe(false);
  });
});

describe("inspectImage", () => {
  it("geçerli görseli kabul eder; avif 'heif' olarak gelir", () => {
    expect(inspectImage({ format: "jpeg", width: 800, height: 1200 }, 1000)).toEqual({
      ok: true,
      width: 800,
      height: 1200,
      ext: "jpg",
    });
    expect(inspectImage({ format: "heif", width: 800, height: 800 }, 1000)).toMatchObject({ ok: true, ext: "avif" });
  });
  it("tanınmayan biçimi (svg, gif) ve bozuk dosyayı reddeder", () => {
    expect(inspectImage({ format: "svg", width: 800, height: 800 }, 1000).ok).toBe(false);
    expect(inspectImage({ format: "gif", width: 800, height: 800 }, 1000).ok).toBe(false);
    expect(inspectImage({}, 1000).ok).toBe(false);
  });
  it("çok büyük/çok küçük ölçüleri ve piksel bombasını reddeder", () => {
    expect(inspectImage({ format: "png", width: 9000, height: 500 }, 1000).ok).toBe(false);
    expect(inspectImage({ format: "png", width: 7000, height: 7000 }, 1000).ok).toBe(false);
    expect(inspectImage({ format: "png", width: 100, height: 800 }, 1000).ok).toBe(false);
  });
  it("boyutu aşan dosyayı reddeder", () => {
    expect(inspectImage({ format: "png", width: 800, height: 800 }, IMAGE_MAX_BYTES + 1).ok).toBe(false);
  });
});

describe("isAllowedImageUrl", () => {
  const bases = ["/api/gorsel/yerel/", "https://cdn.ornek.com/", "/placeholders/"];
  it("kendi tabanlarımızı kabul eder", () => {
    expect(isAllowedImageUrl("/placeholders/product-1.svg", bases)).toBe(true);
    expect(isAllowedImageUrl("https://cdn.ornek.com/products/202611/a.webp", bases)).toBe(true);
    expect(isAllowedImageUrl("/api/gorsel/yerel/products/202611/a.webp", bases)).toBe(true);
  });
  it.each([
    "https://evil.example/x.png",
    "https://cdn.ornek.com.evil.example/x.png",
    "//evil.example/x.png",
    "javascript:alert(1)",
    "data:image/svg+xml;base64,AAAA",
    "/placeholders/../secret",
    "/placeholders/a b.png",
    "/placeholders/",
    "https://cdn.ornek.com/",
    "",
  ])("%j reddedilir", (url) => {
    expect(isAllowedImageUrl(url, bases)).toBe(false);
  });
});
