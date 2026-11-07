import { tl } from "@/lib/money";

/** Bu tutarın (kuruş) ÜZERİNDEKİ siparişlerde kargo ücretsiz (tam eşitte ücretli). */
export const FREE_SHIPPING_THRESHOLD_MINOR = tl(1500);

/** Standart kargo ücreti (kuruş). Varsayım: ₺49,90 — gerçek değer kullanıcıdan gelir. */
export const SHIPPING_FEE_MINOR = tl(49.9);
