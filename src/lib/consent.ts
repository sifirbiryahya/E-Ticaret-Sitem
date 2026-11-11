/**
 * Çerez onayı — saf mantık (KVKK / ePrivacy). Zorunlu çerezler (oturum, sipariş erişimi) her zaman açıktır;
 * analitik ve pazarlama YALNIZ açık onayla çalışır. Varsayılan: ikisi de KAPALI, karar yoksa hiçbir
 * üçüncü taraf betik yüklenmez.
 */
export const CONSENT_COOKIE = "consent";
/** Metin/kapsam değişirse artır: eski kararlar geçersiz sayılır ve bant yeniden sorar. */
export const CONSENT_VERSION = 1;
/** Kararın saklanma süresi (sn): 180 gün. */
export const CONSENT_MAX_AGE_SECONDS = 60 * 60 * 24 * 180;

export type ConsentChoice = { analytics: boolean; marketing: boolean };
export type StoredConsent = ConsentChoice & { version: number; decidedAt: number };

export const CONSENT_NONE: ConsentChoice = { analytics: false, marketing: false };
export const CONSENT_ALL: ConsentChoice = { analytics: true, marketing: true };

/** Çerez değeri biçimi: `v1.a1.m0.<unix sn>` (JSON/özel karakter yok → kodlama gerekmez). */
export function serializeConsent(choice: ConsentChoice, nowMs: number): string {
  return `v${CONSENT_VERSION}.a${choice.analytics ? 1 : 0}.m${choice.marketing ? 1 : 0}.${Math.floor(nowMs / 1000)}`;
}

const PATTERN = /^v(\d+)\.a([01])\.m([01])\.(\d{1,12})$/;

/** Geçersiz, bozuk ya da eski sürüm değer → `null` (karar yok sayılır). */
export function parseConsent(raw: string | null | undefined): StoredConsent | null {
  if (!raw) return null;
  const match = PATTERN.exec(raw);
  if (!match) return null;
  const version = Number(match[1]);
  if (version !== CONSENT_VERSION) return null;
  return {
    version,
    analytics: match[2] === "1",
    marketing: match[3] === "1",
    decidedAt: Number(match[4]) * 1000,
  };
}

/** `document.cookie` dizesinden ham onay değerini çıkarır. */
export function readConsentCookieValue(cookieString: string): string {
  for (const part of cookieString.split(";")) {
    const trimmed = part.trim();
    if (trimmed.startsWith(`${CONSENT_COOKIE}=`)) return trimmed.slice(CONSENT_COOKIE.length + 1);
  }
  return "";
}

/** İstemcide yazılacak çerez dizesi (JS erişimi gerekli → HttpOnly yok; hassas veri içermez). */
export function buildConsentCookie(choice: ConsentChoice, nowMs: number, secure: boolean): string {
  const attributes = [
    `${CONSENT_COOKIE}=${serializeConsent(choice, nowMs)}`,
    "Path=/",
    `Max-Age=${CONSENT_MAX_AGE_SECONDS}`,
    "SameSite=Lax",
  ];
  if (secure) attributes.push("Secure");
  return attributes.join("; ");
}

export type ConsentCategory = "analytics" | "marketing";

/** Üçüncü taraf betik yalnız karar VAR ve ilgili kategori AÇIK ise yüklenebilir. */
export function isCategoryAllowed(raw: string | null | undefined, category: ConsentCategory): boolean {
  const parsed = parseConsent(raw);
  return parsed !== null && parsed[category];
}
