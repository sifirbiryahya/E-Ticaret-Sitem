import { z } from "zod";

/**
 * Ortam değişkeni doğrulaması (tek kaynak). `process.env` başka yerde okunmaz.
 * Yeni değişken eklenince `.env.example` da güncellenir. Sırlar repoya girmez.
 */
const envSchema = z.object({
  DATABASE_URL: z
    .url({ error: "DATABASE_URL geçerli bir bağlantı dizesi olmalı" })
    .refine((value) => /^postgres(ql)?:\/\//.test(value), {
      error: "DATABASE_URL postgres:// ya da postgresql:// ile başlamalı",
    }),
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
});

export type Env = z.infer<typeof envSchema>;

/** Saf doğrulayıcı (test edilebilir). Hata mesajı değişken adlarını içerir, değerleri değil. */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `${issue.path.join(".") || "(env)"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Geçersiz ortam değişkenleri → ${problems}`);
  }
  return result.data;
}

let cached: Env | undefined;

/** İlk çağrıda doğrular ve önbellekler (build sırasında import yan etkisi yok). */
export function getEnv(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}

/**
 * Kimlik (Better Auth) değişkenleri ayrı doğrulanır: yalnız auth kullanan sunucu kodu ister,
 * böylece vitrin sayfaları `BETTER_AUTH_*` olmadan da çalışır. Google çifti ya birlikte ya hiç.
 */
const authEnvSchema = z
  .object({
    BETTER_AUTH_SECRET: z.string().min(32, { error: "BETTER_AUTH_SECRET en az 32 karakter olmalı" }),
    BETTER_AUTH_URL: z.url().default("http://localhost:3000"),
    /** Oran sınırının istemci IP'sini okuyacağı GÜVENİLİR başlık (barındırıcıya göre: x-vercel-forwarded-for, cf-connecting-ip…). */
    AUTH_IP_HEADER: z.string().min(1).optional(),
    GOOGLE_CLIENT_ID: z.string().optional(),
    GOOGLE_CLIENT_SECRET: z.string().optional(),
  })
  .refine((v) => Boolean(v.GOOGLE_CLIENT_ID) === Boolean(v.GOOGLE_CLIENT_SECRET), {
    error: "GOOGLE_CLIENT_ID ve GOOGLE_CLIENT_SECRET birlikte tanımlanmalı",
    path: ["GOOGLE_CLIENT_ID"],
  });

export type AuthEnv = z.infer<typeof authEnvSchema>;

/** Boş dize ("KEY=") tanımsız sayılır. Hata mesajı değişken adlarını içerir, değerleri değil. */
export function parseAuthEnv(source: Record<string, string | undefined>): AuthEnv {
  const cleaned = Object.fromEntries(
    Object.entries(source).map(([key, value]) => [key, value === "" ? undefined : value]),
  );
  const result = authEnvSchema.safeParse(cleaned);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `${issue.path.join(".") || "(env)"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Geçersiz kimlik ortam değişkenleri → ${problems}`);
  }
  // Production'da varsayılan localhost sessizce kullanılmasın; https zorunlu (localhost hariç: yerel prod testi).
  if (source.NODE_ENV === "production") {
    const url = new URL(result.data.BETTER_AUTH_URL);
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (!cleaned.BETTER_AUTH_URL || (url.protocol !== "https:" && !local)) {
      throw new Error("Geçersiz kimlik ortam değişkenleri → BETTER_AUTH_URL: production'da https adresi gerekli");
    }
  }
  return result.data;
}

let cachedAuth: AuthEnv | undefined;

export function getAuthEnv(): AuthEnv {
  cachedAuth ??= parseAuthEnv(process.env);
  return cachedAuth;
}
