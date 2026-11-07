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

/** Puan hapında gösterilen tek ondalıklı değer: 4.83 → "4.8". */
export function formatRatingValue(value: number): string {
  return (Math.round(value * 10) / 10).toFixed(1);
}
