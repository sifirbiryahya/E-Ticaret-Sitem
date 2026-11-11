import { z } from "zod";
import { emailSchema } from "./auth";

/** İletişim formu (istemci + sunucu aynı şema). `website` = bal küpü: insan görmez, bot doldurur. */
export const CONTACT_MESSAGE_MIN = 10;
export const CONTACT_MESSAGE_MAX = 2000;

export const contactSchema = z.object({
  name: z
    .string({ error: "Ad Soyad gerekli" })
    .trim()
    .min(2, { error: "Ad Soyad gerekli" })
    .max(80, { error: "Ad Soyad çok uzun" }),
  email: emailSchema,
  subject: z
    .string()
    .trim()
    .max(120, { error: "Konu çok uzun" })
    .optional()
    .transform((value) => (value ? value : undefined)),
  message: z
    .string({ error: "Mesaj gerekli" })
    .trim()
    .min(CONTACT_MESSAGE_MIN, { error: `Mesaj en az ${CONTACT_MESSAGE_MIN} karakter olmalı` })
    .max(CONTACT_MESSAGE_MAX, { error: `Mesaj en fazla ${CONTACT_MESSAGE_MAX} karakter olabilir` }),
  consent: z.literal(true, { error: "KVKK Aydınlatma Metni'ni okuduğunuzu onaylamalısınız" }),
  website: z.string().max(0).optional(),
});

export type ContactInput = z.infer<typeof contactSchema>;
