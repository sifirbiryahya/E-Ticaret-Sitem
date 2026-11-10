/**
 * Para yardımcıları. Tüm tutarlar `Int` kuruş (minor unit); float yok.
 * Biçimlendirme (`toFixed` dahil) yalnızca bu dosyada yapılır.
 */

/** "ref": `₺ 1,249.00` (referansla aynı) · "tr": `1.249,00 ₺` */
export type MoneyLocaleStyle = "ref" | "tr";

export const MONEY_LOCALE_STYLE: MoneyLocaleStyle = "ref";

/** TL (ondalıklı olabilir) → kuruş. En yakın kuruşa yuvarlar, .5 sıfırdan uzağa. */
export function tl(amount: number): number {
  if (!Number.isFinite(amount)) {
    throw new RangeError("tl(): amount must be a finite number");
  }
  const sign = amount < 0 ? -1 : 1;
  // Number.EPSILON, 1.005 * 100 = 100.49999… gibi ikili kayma hatalarını giderir.
  return sign * Math.round((Math.abs(amount) + Number.EPSILON) * 100);
}

/** Yönetim formunda kabul edilen en yüksek tutar (TL). Yanlışlıkla fazladan sıfır girişini engeller. */
export const MAX_TL_INPUT = 1_000_000;

/**
 * Yönetim paneli fiyat girişi (metin) → kuruş. Kabul: `1249`, `1249,5`, `1.249,50`, `1249.50`, `₺ 1.249`.
 * Belirsiz ya da geçersiz giriş (`1,249.50`, negatif, harf, 3+ ondalık, 0, üst sınır) → `null`.
 * `.` yalnız binlik (`1.249`, her grup 3 hane) ya da 1–2 haneli ondalık (`12.5`) olarak okunur.
 */
export function parseTlInput(text: string): number | null {
  const raw = text.replace(/[₺\s]/g, "");
  if (raw === "") return null;
  let normalized: string;
  if (raw.includes(",")) {
    if (!/^\d{1,3}(\.\d{3})*,\d{1,2}$|^\d+,\d{1,2}$/.test(raw)) return null;
    normalized = raw.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(raw)) {
    normalized = raw.replace(/\./g, "");
  } else if (/^\d+(\.\d{1,2})?$/.test(raw)) {
    normalized = raw;
  } else {
    return null;
  }
  const amount = Number(normalized);
  if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_TL_INPUT) return null;
  return tl(amount);
}

/** Kuruş → form girdisi ("124950" → "1249,50"; tam liralarda "1249"). Binlik ayracı yok (düzenlemeyi kolaylaştırır). */
export function minorToTlInput(minor: number): string {
  if (!Number.isInteger(minor) || minor < 0) {
    throw new RangeError("minorToTlInput(): minor must be a non-negative integer (kuruş)");
  }
  const whole = Math.trunc(minor / 100);
  const cents = minor % 100;
  return cents === 0 ? String(whole) : `${whole},${String(cents).padStart(2, "0")}`;
}

function groupThousands(digits: string, separator: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}

/**
 * Görüntü amaçlı indirim yüzdesi (tam sayı, en yakına yuvarlanır).
 * Eski fiyat yoksa/yeni fiyattan küçük-eşitse 0 döner (rozet gösterilmez).
 */
export function discountPercent(compareAtMinor: number, priceMinor: number): number {
  if (!Number.isInteger(compareAtMinor) || !Number.isInteger(priceMinor)) {
    throw new RangeError("discountPercent(): amounts must be integers (kuruş)");
  }
  if (compareAtMinor <= 0 || priceMinor >= compareAtMinor) return 0;
  return Math.round(((compareAtMinor - priceMinor) * 100) / compareAtMinor);
}

/** Kuruş → görüntü metni. Negatifte işaret başta: `-₺ 12.50`. */
export function formatTRY(
  minor: number,
  style: MoneyLocaleStyle = MONEY_LOCALE_STYLE,
): string {
  if (!Number.isInteger(minor)) {
    throw new RangeError("formatTRY(): minor must be an integer (kuruş)");
  }
  const negative = minor < 0;
  const abs = Math.abs(minor);
  const whole = Math.trunc(abs / 100);
  const cents = String(abs % 100).padStart(2, "0");

  if (style === "tr") {
    return `${negative ? "-" : ""}${groupThousands(String(whole), ".")},${cents} ₺`;
  }
  return `${negative ? "-" : ""}₺ ${groupThousands(String(whole), ",")}.${cents}`;
}

/** Kuruş → makine okunur ondalık metin ("124900" → "1249.00"); JSON-LD / ödeme sağlayıcı için. */
export function minorToDecimalString(minor: number): string {
  if (!Number.isInteger(minor) || minor < 0) {
    throw new RangeError("minorToDecimalString(): minor must be a non-negative integer (kuruş)");
  }
  return `${Math.trunc(minor / 100)}.${String(minor % 100).padStart(2, "0")}`;
}
