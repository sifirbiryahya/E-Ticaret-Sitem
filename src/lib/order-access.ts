import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Misafir sipariş erişimi: callback başarıyla dönünce tarayıcıya HMAC imzalı, süreli bir çerez verilir;
 * teşekkür sayfası yalnız çerezdeki siparişi gösterir (sipariş numarası tahmin edilebilir olsa da).
 * Çerez değeri: `NO.EXP.SIG` kayıtlarının virgülle birleşimi (en çok 5 sipariş). Saf; sır dışarıdan verilir.
 */

export const ORDER_ACCESS_COOKIE = "order_access";
export const ORDER_ACCESS_TTL_SECONDS = 24 * 60 * 60;
export const ORDER_ACCESS_MAX_ENTRIES = 5;

export const ORDER_NUMBER_PATTERN = /^[A-Za-z0-9-]{1,32}$/;

function sign(number: string, expiresAt: number, secret: string): string {
  return createHmac("sha256", secret).update(`order-access.v1|${number}|${expiresAt}`).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/** Geçerli (imzası doğru, süresi dolmamış) kayıtların sipariş numaraları → bitiş zamanı. */
function parseEntries(value: string | undefined, secret: string, nowSec: number): Map<string, number> {
  const out = new Map<string, number>();
  if (!value) return out;
  for (const entry of value.split(",").slice(0, ORDER_ACCESS_MAX_ENTRIES * 2)) {
    const [number, exp, sig] = entry.split(".");
    if (!number || !exp || !sig || !ORDER_NUMBER_PATTERN.test(number) || !/^\d{1,12}$/.test(exp)) continue;
    const expiresAt = Number(exp);
    if (expiresAt <= nowSec) continue;
    if (!safeEqual(sig, sign(number, expiresAt, secret))) continue;
    out.set(number, expiresAt);
  }
  return out;
}

export function hasOrderAccess(value: string | undefined, number: string, secret: string, nowSec: number): boolean {
  if (!ORDER_NUMBER_PATTERN.test(number)) return false;
  return parseEntries(value, secret, nowSec).has(number);
}

/** Mevcut geçerli kayıtları korur, `number` için yeni (süresi yenilenmiş) kaydı ekler. */
export function addOrderAccess(value: string | undefined, number: string, secret: string, nowSec: number): string {
  if (!ORDER_NUMBER_PATTERN.test(number)) throw new RangeError("invalid order number");
  const entries = parseEntries(value, secret, nowSec);
  entries.delete(number);
  entries.set(number, nowSec + ORDER_ACCESS_TTL_SECONDS);
  return [...entries]
    .slice(-ORDER_ACCESS_MAX_ENTRIES)
    .map(([no, exp]) => `${no}.${exp}.${sign(no, exp, secret)}`)
    .join(",");
}
