import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Demo/sahte ödeme token'ı (saf, testli). Durumsuzdur: sipariş no, tutar ve sonuç imzalı token'ın İÇİNDEDİR.
 * Barındırıcıda (birden çok örnek/sunucusuz) bellek tabanlı oturum kaybolurdu; imza sayesinde her örnek doğrular.
 * İmza anahtarı `BETTER_AUTH_SECRET`; `demo-payment|` öneki başka HMAC kullanımlarıyla karışmayı önler.
 * Gerçek para/kart yoktur: token yalnız "bu sipariş için demo ödeme başlatıldı" kanıtıdır.
 */

export type DemoSession = { orderNumber: string; priceMinor: number; fail: boolean };

const PREFIX = "demo_";

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(`demo-payment|${payload}`).digest("base64url");
}

export function createDemoToken(session: DemoSession, secret: string): string {
  const payload = Buffer.from(
    JSON.stringify({ n: session.orderNumber, p: session.priceMinor, f: session.fail ? 1 : 0 }),
  ).toString("base64url");
  return `${PREFIX}${payload}.${sign(payload, secret)}`;
}

/** Geçerli imzalı token → oturum; biçim/imza bozuksa `null`. */
export function readDemoToken(token: string, secret: string): DemoSession | null {
  if (!token.startsWith(PREFIX) || token.length > 200) return null;
  const body = token.slice(PREFIX.length);
  const dot = body.lastIndexOf(".");
  if (dot < 1) return null;
  const payload = body.slice(0, dot);
  const provided = Buffer.from(body.slice(dot + 1));
  const expected = Buffer.from(sign(payload, secret));
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Record<string, unknown>;
    if (typeof data.n !== "string" || typeof data.p !== "number" || !Number.isInteger(data.p) || data.p < 0) return null;
    return { orderNumber: data.n, priceMinor: data.p, fail: data.f === 1 };
  } catch {
    return null;
  }
}
