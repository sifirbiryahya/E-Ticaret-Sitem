import { z } from "zod";
import type { CartLine } from "@/lib/cart";
import { locationErrors } from "@/lib/locations";
import { normalizePhoneTR } from "@/lib/validators/address";
import { emailSchema } from "@/lib/validators/auth";
import { checkoutAddressSchema, type CheckoutSessionInput } from "@/lib/validators/checkout";

/**
 * Ödeme formu (istemci) yardımcıları — saf, testli. Sunucu yine `checkoutSessionSchema` ile doğrular;
 * buradaki şema yalnız hataları alanın yanında erken göstermek içindir.
 */

/** Telefon alanında kullanıcı yalnız ulusal 10 haneyi yazar; `+90` sabit önek. */
export function nationalPhoneDigits(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("90") && digits.length > 10) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = digits.slice(1);
  return digits.slice(0, 10);
}

/** Kayıtlı adresin `+90…` telefonundan ulusal 10 hane (geçersizse boş). */
export function nationalPhoneFromStored(phone: string): string {
  const normalized = normalizePhoneTR(phone);
  return normalized ? normalized.slice(3) : "";
}

/** 10 hane ulusal numarayı "532 123 45 67" biçiminde gösterir (yalnız görüntü; değer değişmez). */
export function formatNationalPhone(digits: string): string {
  return digits.length === 10 ? `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 8)} ${digits.slice(8)}` : digits;
}

export function createAddressFormSchema(options: { requireEmail: boolean }) {
  return checkoutAddressSchema
    .extend({
      email: z.string().trim(),
      saveAddress: z.boolean(),
      addressTitle: z.string().trim().max(40, { error: "Adres başlığı çok uzun" }),
    })
    .superRefine((value, ctx) => {
      if (options.requireEmail) {
        const email = emailSchema.safeParse(value.email);
        if (!email.success) {
          ctx.addIssue({ code: "custom", path: ["email"], message: email.error.issues[0]?.message ?? "Geçerli bir e-posta adresi girin" });
        }
      }
      const location = locationErrors(value.city, value.district);
      if (location?.city) ctx.addIssue({ code: "custom", path: ["city"], message: location.city });
      else if (location?.district) ctx.addIssue({ code: "custom", path: ["district"], message: location.district });
    });
}

export type AddressFormSchema = ReturnType<typeof createAddressFormSchema>;
export type AddressFormInput = z.input<AddressFormSchema>;
export type AddressFormOutput = z.output<AddressFormSchema>;

/** Adım 1'in sonucu: sunucuya gidecek adres alanları (telefon ulusal 10 hane). */
export type AddressSelection = {
  firstName: string;
  lastName: string;
  line1: string;
  line2: string;
  postalCode: string;
  city: string;
  district: string;
  phone: string;
};

export type AddressStepResult = {
  address: AddressSelection;
  /** Misafir e-postası (girişli kullanıcıda null: oturumdaki e-posta kullanılır). */
  email: string | null;
  saveAddress: boolean;
  addressTitle: string;
};

/**
 * Ödeme oturumu isteği. YALNIZ satır kimlikleri/adet, adres, e-posta, kupon KODU ve onaylar gönderilir;
 * `seenPriceMinor`, fiyat, kargo, indirim ve toplam alanları bilerek yoktur (sunucu DB'den hesaplar).
 */
export function buildSessionPayload(input: {
  lines: readonly CartLine[];
  step: AddressStepResult;
  couponCode: string | null;
}): CheckoutSessionInput {
  const { step } = input;
  return {
    lines: input.lines.map((line) => ({
      variantId: line.variantId,
      qty: line.qty,
      ...(line.upsellOf ? { upsellOf: line.upsellOf } : {}),
    })),
    ...(step.email ? { email: step.email } : {}),
    address: {
      firstName: step.address.firstName,
      lastName: step.address.lastName,
      line1: step.address.line1,
      ...(step.address.line2 ? { line2: step.address.line2 } : {}),
      postalCode: step.address.postalCode,
      city: step.address.city,
      district: step.address.district,
      phone: `+90${step.address.phone}`,
    },
    saveAddress: step.saveAddress,
    ...(step.saveAddress && step.addressTitle ? { addressTitle: step.addressTitle } : {}),
    shippingMethod: "standard",
    ...(input.couponCode ? { couponCode: input.couponCode } : {}),
    acceptTerms: true,
    acceptPreInfo: true,
  };
}

/**
 * Sunucu `fieldErrors` anahtarı → form alanı. `address.city` → `city`, `email` → `email`; adres dışı
 * (`couponCode`, `acceptTerms`…) alanlar `null` döner.
 */
export function addressFieldFor(path: string): keyof AddressFormInput | null {
  const name = path.startsWith("address.") ? path.slice("address.".length) : path;
  const known = [
    "firstName",
    "lastName",
    "line1",
    "line2",
    "postalCode",
    "city",
    "district",
    "phone",
    "email",
  ] as const;
  return (known as readonly string[]).includes(name) ? (name as keyof AddressFormInput) : null;
}
