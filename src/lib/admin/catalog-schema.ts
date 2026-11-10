import { z } from "zod";
import { isAllowedImageUrl } from "./image-rules";
import { SLUG_PATTERN } from "./product-schema";

/** Koleksiyon ve kategori form şemaları (saf, testli). */

const HEX = /^#[0-9a-fA-F]{6}$/;

const nullableId = z
  .string()
  .trim()
  .max(40)
  .transform((value) => (value === "" ? null : value))
  .nullable();

const sortOrder = z
  .number({ error: "Sıra bir sayı olmalı." })
  .int("Sıra tam sayı olmalı.")
  .min(0, "Sıra negatif olamaz.")
  .max(9999, "Sıra çok yüksek.");

const name = z.string().trim().min(2, "Ad gerekli.").max(80, "En fazla 80 karakter.");
const slug = z
  .string()
  .trim()
  .min(2, "Adres (slug) gerekli.")
  .max(80, "En fazla 80 karakter.")
  .regex(SLUG_PATTERN, "Yalnız küçük harf, rakam ve tire kullanın.");

export function createCollectionFormSchema(imageBases: readonly string[]) {
  const imageUrl = z
    .string()
    .trim()
    .refine((url) => isAllowedImageUrl(url, imageBases), "Görsel adresi geçersiz; yükleme aracını kullanın.");
  return z.object({
    name,
    slug,
    accentHex: z.string().trim().regex(HEX, "Renk #RRGGBB biçiminde olmalı."),
    parentId: nullableId,
    sortOrder,
    isActive: z.boolean(),
    tileImage: imageUrl,
    wordmark: z
      .string()
      .trim()
      .refine((url) => url === "" || isAllowedImageUrl(url, imageBases), "Görsel adresi geçersiz; yükleme aracını kullanın.")
      .transform((url) => (url === "" ? null : url))
      .nullable(),
  });
}
export type CollectionFormInput = z.input<ReturnType<typeof createCollectionFormSchema>>;
export type CollectionData = z.output<ReturnType<typeof createCollectionFormSchema>>;

export const categoryFormSchema = z.object({
  name,
  slug,
  parentId: nullableId,
  layout: z.enum(["SIDEBAR", "WIDE"], { error: "Düzen seçin." }),
  imageAspect: z.enum(["SQUARE", "PORTRAIT"], { error: "Görsel oranı seçin." }),
  sortOrder,
});
export type CategoryFormInput = z.input<typeof categoryFormSchema>;
export type CategoryData = z.output<typeof categoryFormSchema>;

/**
 * Üst öğe seçiminde döngü kontrolü (saf): `parentId`, öğenin kendisi ya da torunlarından biri olamaz.
 * `parents` = id → parentId eşlemesi (tüm ağaç).
 */
export function wouldCreateCycle(
  itemId: string,
  newParentId: string | null,
  parents: ReadonlyMap<string, string | null>,
): boolean {
  let current = newParentId;
  const seen = new Set<string>();
  while (current) {
    if (current === itemId) return true;
    if (seen.has(current)) return true; // mevcut veride döngü: güvenli tarafta kal
    seen.add(current);
    current = parents.get(current) ?? null;
  }
  return false;
}
