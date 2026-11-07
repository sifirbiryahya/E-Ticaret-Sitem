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
