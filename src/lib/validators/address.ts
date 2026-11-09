import { z } from "zod";

/** Adres ve profil doğrulayıcıları (saf; sunucu action'ları ve formlar aynı şemayı kullanır). */

/** Türkiye numarasını `+90XXXXXXXXXX` biçimine çevirir; geçersizse `null`. */
export function normalizePhoneTR(raw: string): string | null {
  let digits = raw.replace(/[\s\-().]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  if (!/^\d+$/.test(digits)) return null;
  if (digits.startsWith("90") && digits.length === 12) digits = digits.slice(2);
  else if (digits.startsWith("0") && digits.length === 11) digits = digits.slice(1);
  // 10 hane; alan kodu/operatör 2–5 ile başlar (5xx cep).
  return /^[2-5]\d{9}$/.test(digits) ? `+90${digits}` : null;
}

const phoneSchema = z
  .string({ error: "Telefon gerekli" })
  .trim()
  .min(1, { error: "Telefon gerekli" })
  .transform((value, ctx) => {
    const normalized = normalizePhoneTR(value);
    if (!normalized) {
      ctx.addIssue({ code: "custom", message: "Geçerli bir telefon numarası girin (ör. 05xx xxx xx xx)" });
      return z.NEVER;
    }
    return normalized;
  });

const text = (label: string, max: number) =>
  z
    .string({ error: `${label} gerekli` })
    .trim()
    .min(1, { error: `${label} gerekli` })
    .max(max, { error: `${label} çok uzun` });

export const addressSchema = z.object({
  title: text("Adres başlığı", 40),
  firstName: text("Ad", 60),
  lastName: text("Soyad", 60),
  line1: text("Adres", 200),
  line2: z
    .string()
    .trim()
    .max(100, { error: "Apartman/daire çok uzun" })
    .optional()
    .transform((v) => (v ? v : null)),
  postalCode: z
    .string({ error: "Posta kodu gerekli" })
    .trim()
    .regex(/^\d{5}$/, { error: "Posta kodu 5 haneli olmalı" }),
  city: text("İl", 60),
  district: text("İlçe", 60),
  phone: phoneSchema,
  isDefault: z.boolean().default(false),
});

export type AddressInput = z.infer<typeof addressSchema>;

/** Profil: ad-soyad tek `User.name` alanında tutulur; telefon isteğe bağlı. */
export const profileSchema = z.object({
  name: text("Ad Soyad", 120),
  phone: z
    .string()
    .trim()
    .optional()
    .transform((value, ctx) => {
      if (!value) return null;
      const normalized = normalizePhoneTR(value);
      if (!normalized) {
        ctx.addIssue({ code: "custom", message: "Geçerli bir telefon numarası girin (ör. 05xx xxx xx xx)" });
        return z.NEVER;
      }
      return normalized;
    }),
});

/** Kayıt id'leri (cuid) — yol/gövdeden gelen kimlik için kaba biçim kontrolü. */
export const idSchema = z
  .string()
  .min(1)
  .max(40)
  .regex(/^[a-z0-9]+$/i);
