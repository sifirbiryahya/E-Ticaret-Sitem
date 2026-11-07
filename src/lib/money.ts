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
