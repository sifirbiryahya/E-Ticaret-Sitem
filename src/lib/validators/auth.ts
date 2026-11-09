import { z } from "zod";

/** Üyelik formlarının saf doğrulayıcıları (istemci + sunucu aynı şemayı kullanır). */

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

export const emailSchema = z
  .string({ error: "E-posta adresi gerekli" })
  .trim()
  .toLowerCase()
  .min(1, { error: "E-posta adresi gerekli" })
  .max(254, { error: "E-posta adresi çok uzun" })
  .pipe(z.email({ error: "Geçerli bir e-posta adresi girin" }));

/** ≥ 8 karakter, en az bir harf ve bir rakam. */
export const passwordSchema = z
  .string({ error: "Şifre gerekli" })
  .min(PASSWORD_MIN, { error: `Şifre en az ${PASSWORD_MIN} karakter olmalı` })
  .max(PASSWORD_MAX, { error: "Şifre çok uzun" })
  .refine((v) => /\p{L}/u.test(v) && /\d/.test(v), {
    error: "Şifre en az bir harf ve bir rakam içermeli",
  });

const nameSchema = (label: string) =>
  z
    .string({ error: `${label} gerekli` })
    .trim()
    .min(1, { error: `${label} gerekli` })
    .max(60, { error: `${label} çok uzun` });

/** Giriş: parola politikası uygulanmaz (eski/dış hesaplar da girebilsin); yalnız boş olmasın. */
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string({ error: "Şifre gerekli" }).min(1, { error: "Şifre gerekli" }).max(PASSWORD_MAX),
});

export const registerSchema = z
  .object({
    firstName: nameSchema("Ad"),
    lastName: nameSchema("Soyad"),
    email: emailSchema,
    password: passwordSchema,
    passwordConfirm: z.string({ error: "Şifreyi tekrar girin" }).min(1, { error: "Şifreyi tekrar girin" }),
    /** KVKK aydınlatma + üyelik sözleşmesi: zorunlu. */
    terms: z.literal(true, { error: "Devam etmek için onaylamanız gerekir" }),
    /** Ticari elektronik ileti: ayrı, isteğe bağlı, varsayılan işaretsiz. */
    marketing: z.boolean().default(false),
  })
  .refine((v) => v.password === v.passwordConfirm, {
    error: "Şifreler eşleşmiyor",
    path: ["passwordConfirm"],
    when: () => true, // diğer alanlarda hata olsa da eşleşme hatası birlikte gösterilsin
  });

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    passwordConfirm: z.string({ error: "Şifreyi tekrar girin" }).min(1, { error: "Şifreyi tekrar girin" }),
  })
  .refine((v) => v.password === v.passwordConfirm, {
    error: "Şifreler eşleşmiyor",
    path: ["passwordConfirm"],
    when: () => true, // diğer alanlarda hata olsa da eşleşme hatası birlikte gösterilsin
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string({ error: "Mevcut şifre gerekli" }).min(1, { error: "Mevcut şifre gerekli" }),
    password: passwordSchema,
    passwordConfirm: z.string({ error: "Şifreyi tekrar girin" }).min(1, { error: "Şifreyi tekrar girin" }),
  })
  .refine((v) => v.password === v.passwordConfirm, {
    error: "Şifreler eşleşmiyor",
    path: ["passwordConfirm"],
    when: () => true, // diğer alanlarda hata olsa da eşleşme hatası birlikte gösterilsin
  });

/** zod hatalarını `{ alan: "ilk mesaj" }` haritasına çevirir (form alanı altında göstermek için). */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    out[key] ??= issue.message;
  }
  return out;
}

/**
 * `?next=` yönlendirmesi: yalnız site içi mutlak yol (`/…`). `//host`, `/\host`, şema ve
 * kontrol karakterleri reddedilir → open redirect yok. Geçersizse `fallback`.
 */
export function safeNextPath(raw: string | null | undefined, fallback = "/hesabim"): string {
  if (!raw || raw.length > 500) return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f\u007f\\]/.test(raw)) return fallback;
  // Giriş sayfalarına geri yönlendirme döngüsü olmasın.
  if (/^\/(giris|uye-ol|parolami-unuttum|parola-sifirla)(\/|\?|$)/.test(raw)) return fallback;
  return raw;
}
