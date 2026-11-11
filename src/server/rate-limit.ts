import "server-only";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getAuthEnv, isFakePaymentProviderAllowed } from "@/lib/env";
import { pickClientIp } from "@/lib/client-ip";
import { getDb } from "./db";

/**
 * Küçük, veritabanı depolu sabit pencere oran sınırı (kupon denemesi, checkout oturumu).
 * Better Auth'un `rate_limit` tablosunu paylaşır; anahtarlar `co:` önekiyle ayrışır.
 * Bu tabloda `lastRequest` = PENCERE BAŞLANGICI (ms). Tek SQL ifadesi atomiktir (yarış yok).
 * Hata olursa (DB kesintisi) isteği DÜŞÜRMEZ — ödeme akışı sınırlayıcıya bağımlı olarak kırılmasın (fail-open),
 * ama hata loglanır.
 */

export type RateLimitRule = { scope: string; windowSeconds: number; max: number };

export const RATE_RULES = {
  coupon: { scope: "coupon", windowSeconds: 60, max: 10 },
  checkoutSession: { scope: "checkout-session", windowSeconds: 600, max: 10 },
  /** İletişim formu (IP başına 10 dakikada 5 mesaj). */
  contact: { scope: "contact", windowSeconds: 600, max: 5 },
  /** İletişim formu TOPLAM üst sınırı (kimlikten bağımsız ortak kova): IP değiştiren spam tabloyu şişirmesin. */
  contactGlobal: { scope: "contact-global", windowSeconds: 3600, max: 60 },
  /**
   * Herkese açık okuma uçları (arama, liste, sepet fiyatı, beden listesi). Gevşek: botu/kazımayı yavaşlatır,
   * normal gezinmeyi etkilemez (arama kutusu 250 ms debounce'lu). Kimlik güvenilir değilse UYGULANMAZ
   * (bkz. `publicApiLimit`): ortak kovada tüm ziyaretçileri birden kısmayalım.
   */
  publicSearch: { scope: "pub-search", windowSeconds: 60, max: 90 },
  publicList: { scope: "pub-list", windowSeconds: 60, max: 120 },
  publicCart: { scope: "pub-cart", windowSeconds: 60, max: 120 },
  /** Yönetim görsel yükleme (kullanıcı başına; imza + tamamlama istekleri). */
  adminUpload: { scope: "admin-upload", windowSeconds: 60, max: 60 },
} as const satisfies Record<string, RateLimitRule>;

export type RateLimitResult = { allowed: true } | { allowed: false; retryAfterSeconds: number };

function ipHeaderConfig(): { name: string; configured: boolean } {
  try {
    const configured = getAuthEnv().AUTH_IP_HEADER;
    return { name: configured ?? "x-forwarded-for", configured: Boolean(configured) };
  } catch {
    return { name: "x-forwarded-for", configured: false };
  }
}

/** İstek başlıklarından istemci IP'si (en iyi çaba; iyzico `buyer.ip` ve sipariş kaydı için). Yoksa `null`. */
export function clientIpFrom(headers: { get(name: string): string | null }): string | null {
  return pickClientIp(headers, ipHeaderConfig().name);
}

let warnedUntrusted = false;

/**
 * Oran sınırı kimliği. Production'da `AUTH_IP_HEADER` (güvenilir barındırıcı başlığı) yoksa `x-forwarded-for`
 * istemci tarafından sahtelenebilir -> KULLANILMAZ (`null`: sıkı, ortak "untrusted" kovası) ve bir kez uyarılır.
 * Geliştirme ve yerel e2e etkilenmez.
 */
export function rateLimitIdentityFrom(headers: { get(name: string): string | null }): string | null {
  const { name, configured } = ipHeaderConfig();
  if (process.env.NODE_ENV === "production" && !configured && !isFakePaymentProviderAllowed(process.env)) {
    if (!warnedUntrusted) {
      warnedUntrusted = true;
      console.warn(
        "[rate-limit] AUTH_IP_HEADER tanımsız: istemci IP'si güvenilir değil; kupon/checkout sınırı ortak sıkı kovada. Canlıda AUTH_IP_HEADER ayarlayın.",
      );
    }
    return null;
  }
  return pickClientIp(headers, name);
}

/**
 * Herkese açık okuma uçları için sınır. Kimlik yoksa/güvenilmezse (`AUTH_IP_HEADER` tanımsız) sınır UYGULANMAZ ve
 * `null` döner — ortak kovada herkesi birlikte kısmak, kazımadan çok gerçek kullanıcıya zarar verir.
 * Aşılırsa 429 yanıtı döner; çağıran doğrudan döndürür.
 */
export async function publicApiLimit(rule: RateLimitRule, headers: { get(name: string): string | null }) {
  const identity = rateLimitIdentityFrom(headers);
  if (identity === null) return null;
  const result = await checkRateLimit(rule, identity);
  if (result.allowed) return null;
  return NextResponse.json(
    { error: "Çok fazla istek. Lütfen biraz bekleyin." },
    { status: 429, headers: { "Retry-After": String(result.retryAfterSeconds), "Cache-Control": "no-store" } },
  );
}

export async function checkRateLimit(rule: RateLimitRule, identity: string | null): Promise<RateLimitResult> {
  // Kimlik yoksa ya da güvenilmezse ayrı, ORTAK bir kovaya düşer (aynı üst sınır: herkes için toplam -> sıkı).
  const key = `co:${rule.scope}:${identity ?? "untrusted"}`;
  const now = Date.now();
  const windowMs = rule.windowSeconds * 1000;
  const windowStart = now - windowMs;
  try {
    const rows = await getDb().$queryRaw<{ count: number; lastRequest: bigint }[]>`
      INSERT INTO "rate_limit" ("id", "key", "count", "lastRequest")
      VALUES (${randomUUID()}, ${key}, 1, ${now})
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "rate_limit"."lastRequest" <= ${windowStart} THEN 1 ELSE "rate_limit"."count" + 1 END,
        "lastRequest" = CASE WHEN "rate_limit"."lastRequest" <= ${windowStart} THEN ${now} ELSE "rate_limit"."lastRequest" END
      RETURNING "count", "lastRequest"`;
    const row = rows[0];
    if (!row || row.count <= rule.max) return { allowed: true };
    const windowEnd = Number(row.lastRequest) + windowMs;
    return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((windowEnd - now) / 1000)) };
  } catch (error) {
    console.error("[rate-limit] kontrol başarısız", error instanceof Error ? error.message : "bilinmiyor");
    return { allowed: true };
  }
}
