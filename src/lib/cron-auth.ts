import { timingSafeEqual } from "node:crypto";

/** Zamanlanmış iş sırrı en az bu uzunlukta olmalı (tahmin edilemez, rastgele). */
export const CRON_SECRET_MIN_LENGTH = 32;

/**
 * `Authorization: Bearer <CRON_SECRET>` doğrulaması (Vercel Cron bu başlığı otomatik ekler). Sabit zamanlı karşılaştırma.
 * Sır tanımsız ya da kısaysa HİÇBİR istek yetkili sayılmaz (uç nokta varsayılan kapalı).
 */
export function isAuthorizedCron(authorization: string | null | undefined, secret: string | undefined): boolean {
  if (!secret || secret.length < CRON_SECRET_MIN_LENGTH) return false;
  if (!authorization?.startsWith("Bearer ")) return false;
  const given = Buffer.from(authorization.slice("Bearer ".length));
  const expected = Buffer.from(secret);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Ödenmemiş siparişin iptal sınırı: `hours` saatten eski. */
export const PENDING_ORDER_MAX_AGE_HOURS = 24;

export function pendingOrderCutoff(now: Date, hours: number = PENDING_ORDER_MAX_AGE_HOURS): Date {
  return new Date(now.getTime() - hours * 60 * 60 * 1000);
}
