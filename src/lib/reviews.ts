/** Yorum gösterimi için saf yardımcılar (sunucu/istemci güvenli). */

/** "Yasemin Arslan" → "Yasemin A."; tek kelime ya da zaten kısaltılmış ad aynen kalır. */
export function shortenAuthorName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return parts[0] ?? "";
  const last = parts[parts.length - 1];
  if (/^\p{L}\.$/u.test(last)) return parts.join(" ");
  const initial = last.charAt(0).toLocaleUpperCase("tr-TR");
  return `${parts.slice(0, -1).join(" ")} ${initial}.`;
}

const REVIEW_DATE = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/Istanbul",
});

/** ISO tarih → "10 Aralık 2025" (sunucu/istemci aynı çıktı için saat dilimi sabit). */
export function formatReviewDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : REVIEW_DATE.format(date);
}

/** Puan hapında gösterilen tek ondalıklı değer: 4.83 → "4.8". */
export function formatRatingValue(value: number): string {
  return (Math.round(value * 10) / 10).toFixed(1);
}

/**
 * Sayfalama penceresi: `‹ 1 2 3 › »` için en çok `size` ardışık sayfa numarası,
 * geçerli sayfa mümkünse ortada (ref 06: 1 2 3).
 */
export function reviewPageWindow(current: number, totalPages: number, size = 3): number[] {
  if (totalPages < 1) return [];
  const count = Math.min(size, totalPages);
  const start = Math.min(Math.max(current - Math.floor(count / 2), 1), totalPages - count + 1);
  return Array.from({ length: count }, (_, i) => start + i);
}

/** Onaylı yorum puanlarından ürün özeti (`Product.ratingAvg/ratingCount`); 2 ondalık. Yorum yoksa ortalama `null`. */
export function ratingStats(ratings: readonly number[]): { ratingAvg: number | null; ratingCount: number } {
  if (ratings.length === 0) return { ratingAvg: null, ratingCount: 0 };
  const sum = ratings.reduce((total, rating) => total + rating, 0);
  return { ratingAvg: Math.round((sum / ratings.length) * 100) / 100, ratingCount: ratings.length };
}
