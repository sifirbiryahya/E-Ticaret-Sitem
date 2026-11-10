import { z } from "zod";
import { MAX_CART_LINES, MAX_LINE_QTY } from "@/lib/cart";
import { isValidLocation } from "@/lib/locations";
import { addressSchema } from "./address";
import { emailSchema } from "./auth";

/**
 * Ödeme doğrulayıcıları (saf; sunucu action'ı ve formlar aynı şemayı kullanır).
 * İstemciden YALNIZ `variantId/qty/upsellOf`, adres, e-posta, kupon KODU ve onaylar gelir;
 * fiyat, indirim, kargo, toplam alanları şemada yoktur (zod fazlalıkları atar).
 */

/** Yayındaki mesafeli satış / ön bilgilendirme metni sürümü (siparişe kanıt olarak yazılır). */
export const TERMS_VERSION = "taslak-1";

const id = z.string().trim().min(1).max(40);

export const checkoutLineSchema = z.object({
  variantId: id,
  qty: z.number().int().min(1).max(MAX_LINE_QTY),
  upsellOf: id.optional(),
});

export const couponCodeSchema = z
  .string({ error: "Kupon kodu girin" })
  .trim()
  .min(2, { error: "Kupon kodu girin" })
  .max(32, { error: "Kupon kodu çok uzun" })
  .regex(/^[A-Za-z0-9_-]+$/, { error: "Kupon kodu yalnızca harf, rakam, - ve _ içerebilir" })
  .transform((value) => value.toUpperCase());

/** Teslimat adresi: hesap adresiyle aynı kurallar; başlık/varsayılan checkout'ta istenmez. */
export const checkoutAddressSchema = addressSchema.omit({ title: true, isDefault: true });

export const checkoutSessionSchema = z
  .object({
    lines: z
      .array(checkoutLineSchema)
      .min(1, { error: "Sepetiniz boş" })
      .max(MAX_CART_LINES, { error: "Sepette çok fazla ürün var" }),
    /** Girişli kullanıcıda yok sayılır (oturumdaki e-posta kullanılır); misafirde zorunlu. */
    email: emailSchema.optional(),
    address: checkoutAddressSchema,
    saveAddress: z.boolean().default(false),
    addressTitle: z
      .string()
      .trim()
      .max(40, { error: "Adres başlığı çok uzun" })
      .optional()
      .transform((value) => (value ? value : undefined)),
    shippingMethod: z.literal("standard", { error: "Kargo yöntemi geçersiz" }),
    couponCode: couponCodeSchema.optional(),
    acceptTerms: z.literal(true, { error: "Mesafeli satış sözleşmesini onaylamalısınız" }),
    acceptPreInfo: z.literal(true, { error: "Ön bilgilendirme formunu onaylamalısınız" }),
  })
  .superRefine((value, ctx) => {
    if (!isValidLocation(value.address.city, value.address.district)) {
      ctx.addIssue({
        code: "custom",
        path: ["address", "district"],
        message: "İl ve ilçe eşleşmiyor",
      });
    }
  });

export type CheckoutSessionInput = z.input<typeof checkoutSessionSchema>;
export type CheckoutSessionData = z.output<typeof checkoutSessionSchema>;

/** `/api/checkout/coupon` gövdesi: kod + sepet satırları (tutar yok; sunucu DB'den hesaplar). */
export const couponQuoteSchema = z.object({
  code: couponCodeSchema,
  lines: z.array(checkoutLineSchema).min(1).max(MAX_CART_LINES),
});

export type CouponQuoteInput = z.input<typeof couponQuoteSchema>;
