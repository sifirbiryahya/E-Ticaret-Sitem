import { z } from "zod";
import { parseTlInput } from "@/lib/money";
import { BLUR_DATA_MAX, BLUR_DATA_PATTERN, isAllowedImageUrl } from "./image-rules";

/**
 * Ürün formu doğrulaması (saf, testli). İstemci JSON (`payload`) gönderir; BURADA yeniden doğrulanır —
 * fiyat TL metninden kuruşa çevrilir, görsel adresleri yalnız kendi depomuzdan kabul edilir, açıklama
 * kaydedilirken ayrıca `sanitizeDescription`'dan geçer (servis katmanı).
 */

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HEX = /^#[0-9a-fA-F]{6}$/;

export const MAX_VARIANTS = 30;
export const MAX_IMAGES = 12;
export const MAX_FEATURES = 20;
export const DESCRIPTION_MAX = 20_000;
export const ALT_MIN = 3;
export const ALT_MAX = 160;

/** Boş metin → null. */
const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `En fazla ${max} karakter olabilir.`)
    .transform((value) => (value === "" ? null : value))
    .nullable();

const optionalHex = z
  .string()
  .trim()
  .transform((value) => (value === "" ? null : value))
  .refine((value) => value === null || HEX.test(value), "Renk #RRGGBB biçiminde olmalı.")
  .nullable();

const variantSchema = z.object({
  id: z.string().max(40).optional(),
  sizeLabel: z.string().trim().min(1, "Beden adı gerekli.").max(20, "En fazla 20 karakter."),
  sku: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9._-]{2,40}$/, "SKU 2–40 karakter; harf, rakam, nokta, tire, alt çizgi."),
  stock: z
    .number({ error: "Stok bir sayı olmalı." })
    .int("Stok tam sayı olmalı.")
    .min(0, "Stok negatif olamaz.")
    .max(100_000, "Stok çok yüksek."),
  /** Form açıldığındaki stok (yalnız mevcut bedenlerde): eşzamanlı satışın üzerine yazılmasın diye fark hesaplanır. */
  originalStock: z.number().int().min(0).max(100_000).optional(),
});

export function createProductFormSchema(imageBases: readonly string[]) {
  const imageSchema = z.object({
    id: z.string().max(40).optional(),
    url: z
      .string()
      .trim()
      .refine((url) => isAllowedImageUrl(url, imageBases), "Görsel adresi geçersiz; yükleme aracını kullanın."),
    alt: z
      .string()
      .trim()
      .min(ALT_MIN, "Görsel için alt metin zorunlu.")
      .max(ALT_MAX, `Alt metin en fazla ${ALT_MAX} karakter olabilir.`),
    width: z.number().int().min(1).max(20_000),
    height: z.number().int().min(1).max(20_000),
    blurData: z
      .string()
      .max(BLUR_DATA_MAX)
      .refine((value) => value === "" || BLUR_DATA_PATTERN.test(value), "Blur verisi geçersiz.")
      .transform((value) => (value === "" ? null : value))
      .nullable(),
  });

  return z
    .object({
      name: z.string().trim().min(2, "Ürün adı gerekli.").max(120, "En fazla 120 karakter."),
      slug: z
        .string()
        .trim()
        .min(2, "Adres (slug) gerekli.")
        .max(120, "En fazla 120 karakter.")
        .regex(SLUG_PATTERN, "Yalnız küçük harf, rakam ve tire kullanın."),
      categoryId: z.string().trim().min(1, "Kategori seçin.").max(40),
      collectionId: z
        .string()
        .trim()
        .max(40)
        .transform((v) => (v === "" ? null : v))
        .nullable(),
      status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"], { error: "Durum seçin." }),
      isFeatured: z.boolean(),
      price: z
        .string()
        .trim()
        .refine((v) => parseTlInput(v) !== null, "Geçerli bir fiyat girin (ör. 1249,90)."),
      listPrice: z
        .string()
        .trim()
        .refine((v) => v === "" || parseTlInput(v) !== null, "Geçerli bir fiyat girin (ör. 1499,90)."),
      groupKey: optional(60),
      colorName: optional(40),
      colorHex: optionalHex,
      accentHex: optionalHex,
      descriptionHtml: z.string().max(DESCRIPTION_MAX, "Açıklama çok uzun."),
      features: z
        .array(z.string().trim().min(1).max(200, "Madde en fazla 200 karakter."))
        .max(MAX_FEATURES, `En fazla ${MAX_FEATURES} madde.`),
      sizeNote: optional(300),
      upsellProductId: z
        .string()
        .trim()
        .max(40)
        .transform((v) => (v === "" ? null : v))
        .nullable(),
      upsellDiscountPct: z
        .number({ error: "İndirim yüzdesi sayı olmalı." })
        .int("Tam sayı olmalı.")
        .min(1, "En az %1.")
        .max(90, "En fazla %90.")
        .nullable(),
      variants: z.array(variantSchema).min(1, "En az bir beden satırı gerekli.").max(MAX_VARIANTS),
      images: z.array(imageSchema).max(MAX_IMAGES, `En fazla ${MAX_IMAGES} görsel.`),
    })
    .transform((data, ctx) => {
      // Biçim hataları alan düzeyinde yakalandı (refine); burada dönüşüm + çapraz kontrol.
      const priceMinor = parseTlInput(data.price);
      const listPriceMinor = data.listPrice === "" ? priceMinor : parseTlInput(data.listPrice);
      if (priceMinor === null || listPriceMinor === null) return z.NEVER;
      if (listPriceMinor < priceMinor) {
        ctx.addIssue({
          code: "custom",
          path: ["listPrice"],
          message: "Liste fiyatı satış fiyatından düşük olamaz (indirim yoksa boş bırakın).",
        });
      }

      if ((data.upsellProductId === null) !== (data.upsellDiscountPct === null)) {
        ctx.addIssue({
          code: "custom",
          path: [data.upsellProductId === null ? "upsellProductId" : "upsellDiscountPct"],
          message: "Çapraz satış için ürün ve indirim yüzdesi birlikte girilmeli.",
        });
      }

      const sizes = new Set<string>();
      const skus = new Set<string>();
      data.variants.forEach((variant, index) => {
        const sizeKey = variant.sizeLabel.toLocaleLowerCase("tr-TR");
        if (sizes.has(sizeKey)) {
          ctx.addIssue({ code: "custom", path: ["variants", index, "sizeLabel"], message: "Bu beden zaten var." });
        }
        sizes.add(sizeKey);
        const skuKey = variant.sku.toLowerCase();
        if (skus.has(skuKey)) {
          ctx.addIssue({ code: "custom", path: ["variants", index, "sku"], message: "Bu SKU zaten var." });
        }
        skus.add(skuKey);
      });

      if (data.status === "ACTIVE" && data.images.length === 0) {
        ctx.addIssue({ code: "custom", path: ["images"], message: "Yayına almak için en az bir görsel ekleyin." });
      }

      const { price: _price, listPrice: _listPrice, ...rest } = data;
      void _price;
      void _listPrice;
      return { ...rest, priceMinor, listPriceMinor };
    });
}

export type ProductFormSchema = ReturnType<typeof createProductFormSchema>;
/** İstemcinin gönderdiği ham biçim. */
export type ProductFormInput = z.input<ProductFormSchema>;
/** Doğrulanmış, kaydedilmeye hazır veri. */
export type ProductData = z.output<ProductFormSchema>;
