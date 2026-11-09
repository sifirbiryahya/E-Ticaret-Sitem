import "server-only";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { siteConfig } from "@/config/site";
import { getAuthEnv } from "@/lib/env";
import { passwordSchema } from "@/lib/validators/auth";
import { getDb } from "@/server/db";
import { resetPasswordMail, sendMail, verificationMail } from "@/server/mailer";

const isProd = process.env.NODE_ENV === "production";

/** Parola politikasının uygulandığı uç noktalar (gövdedeki alan adı → `newPassword` ya da `password`). */
const PASSWORD_POLICY_PATHS: Record<string, "password" | "newPassword"> = {
  "/sign-up/email": "password",
  "/reset-password": "newPassword",
  "/change-password": "newPassword",
};

function createAuth() {
  const env = getAuthEnv();

  return betterAuth({
    appName: siteConfig.name,
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: prismaAdapter(getDb(), { provider: "postgresql" }),

    user: {
      additionalFields: {
        // İstemci bunları ASLA belirleyemez (`input: false`) — rol yükseltme koruması.
        role: { type: "string", defaultValue: "CUSTOMER", input: false },
        phone: { type: "string", required: false, input: false },
        // Yasal onaylar: üyelik/KVKK (sunucuda hook ile zorunlu) ve ayrı ticari ileti izni.
        termsAccepted: { type: "boolean", required: false, defaultValue: false, input: true },
        marketingConsent: { type: "boolean", required: false, defaultValue: false, input: true },
      },
    },

    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 3600,
      sendResetPassword: async ({ user, url }) => {
        // `await` yok: yanıt süresi hesabın varlığını sızdırmasın.
        void sendMail(resetPasswordMail(user.name, user.email, url, siteConfig.name));
      },
      // Kayıtlı e-postayla tekrar kayıt: hesap varlığı sızdırılmaz (yanıt aynı), sahibine bilgi gider.
      onExistingUserSignUp: async ({ user }) => {
        void sendMail({
          to: user.email,
          subject: `${siteConfig.name} — Hesabınız zaten var`,
          text: `Merhaba ${user.name},\n\nBu e-posta adresiyle biri yeniden kayıt olmayı denedi. Siz yaptıysanız "Parolamı Unuttum" ile şifrenizi sıfırlayabilirsiniz; yapmadıysanız bu e-postayı yok sayın.`,
        });
      },
    },

    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      // Kapalı: saldırganın kurbanın e-postasıyla açtığı hesap, kurban bağlantıya tıklayınca
      // otomatik girişle ele geçirilmesin (pre-hijack). Doğrulama sonrası kullanıcı girişe yönlenir.
      autoSignInAfterVerification: false,
      expiresIn: 3600,
      sendVerificationEmail: async ({ user, url }) => {
        void sendMail(verificationMail(user.name, user.email, url, siteConfig.name));
      },
    },

    socialProviders:
      env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
        ? { google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET } }
        : {},

    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
      // Çerez önbelleği kapalı: iptal edilen oturum hemen geçersiz olsun.
      cookieCache: { enabled: false },
    },

    account: { accountLinking: { enabled: true, requireLocalEmailVerified: true } },
    logger: { level: "warn" },

    advanced: {
      // Oran sınırı IP'si yalnız barındırıcının GÜVENİLİR başlığından okunur (AUTH_IP_HEADER);
      // tanımsızsa x-forwarded-for (geliştirme/e2e). Canlıda mutlaka ayarla (CHECKLIST-LAUNCH).
      ipAddress: { ipAddressHeaders: [env.AUTH_IP_HEADER ?? "x-forwarded-for"] },
      useSecureCookies: isProd,
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax", secure: isProd },
    },

    // Geliştirmede de açık (varsayılan kapalı) → davranış prod ile aynı ve test edilebilir.
    // Depolama: veritabanı (sunucusuz ortamda bellek güvenilmez).
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 10,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-up/email": { window: 300, max: 5 },
        "/request-password-reset": { window: 300, max: 3 },
        "/reset-password": { window: 300, max: 5 },
        "/send-verification-email": { window: 300, max: 3 },
        "/change-password": { window: 300, max: 5 },
      },
    },

    databaseHooks: {
      user: {
        // Üyelik/KVKK onayı e-posta kaydında hook'ta zorunlu kılınır; Google ile açılışta
        // butonun altındaki metinle örtük kabul sayılır → tüm yeni kullanıcılar için true.
        create: { before: async (user) => ({ data: { ...user, termsAccepted: true } }) },
      },
    },

    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        const body = (ctx.body ?? {}) as Record<string, unknown>;

        // Profil güncelleme: yalnız makul uzunlukta ad; image/onay alanları bu yoldan değişmez.
        if (ctx.path === "/update-user") {
          const name = body.name;
          if (name !== undefined && (typeof name !== "string" || name.trim().length === 0 || name.length > 120)) {
            throw new APIError("BAD_REQUEST", { message: "Geçersiz ad" });
          }
          if ("image" in body || "termsAccepted" in body || "marketingConsent" in body) {
            throw new APIError("BAD_REQUEST", { message: "Bu alan güncellenemez" });
          }
          return;
        }

        const field = PASSWORD_POLICY_PATHS[ctx.path];
        if (!field) return;

        const parsed = passwordSchema.safeParse(body[field]);
        if (!parsed.success) {
          throw new APIError("BAD_REQUEST", { message: parsed.error.issues[0]?.message ?? "Geçersiz şifre" });
        }
        if (ctx.path === "/sign-up/email") {
          if (body.termsAccepted !== true) {
            throw new APIError("BAD_REQUEST", { message: "Üyelik ve KVKK onayı zorunludur" });
          }
          const name = body.name;
          if (typeof name !== "string" || name.trim().length === 0 || name.length > 120 || "image" in body) {
            throw new APIError("BAD_REQUEST", { message: "Geçersiz ad" });
          }
        }
      }),
    },

    plugins: [nextCookies()], // son eklenti olmalı
  });
}

export type Auth = ReturnType<typeof createAuth>;

const globalForAuth = globalThis as unknown as { auth?: Auth };

/** Tembel tekil: import anında env gerekmez (build/test güvenli); dev HMR'de çoğalmaz. */
export function getAuth(): Auth {
  return (globalForAuth.auth ??= createAuth());
}

/** Google düğmesi yalnız anahtarlar tanımlıysa gösterilir. */
export function isGoogleEnabled(): boolean {
  try {
    const env = getAuthEnv();
    return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
  } catch {
    return false;
  }
}
