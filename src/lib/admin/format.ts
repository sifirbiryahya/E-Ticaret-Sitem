const DATE_TIME = new Intl.DateTimeFormat("tr-TR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Istanbul",
});

/** "10.11.2026 14:05" — saat dilimi sabit (sunucu/istemci aynı çıktı). */
export function formatAdminDate(date: Date | string): string {
  const value = typeof date === "string" ? new Date(date) : date;
  return Number.isNaN(value.getTime()) ? "" : DATE_TIME.format(value);
}

/** Adres JSON'u (siparişe yazılan snapshot): yalnız string alanlar, bilinmeyen biçimde güvenle boş döner. */
export function addressLines(value: unknown): string[] {
  if (!value || typeof value !== "object") return [];
  const a = value as Record<string, unknown>;
  const s = (key: string) => (typeof a[key] === "string" ? (a[key] as string) : "");
  return [
    `${s("firstName")} ${s("lastName")}`.trim(),
    [s("line1"), s("line2")].filter(Boolean).join(", "),
    `${s("postalCode")} ${s("district")} / ${s("city")}`.trim(),
    s("phone"),
  ].filter(Boolean);
}

/**
 * `datetime-local` değeri ("2026-11-10T14:30") → Date. Mağaza saati Türkiye'dir (UTC+3, yaz saati yok);
 * geçersiz biçim/tarih → null.
 */
export function parseIstanbulLocal(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(`${value}:00+03:00`);
  if (Number.isNaN(date.getTime())) return null;
  // 2026-02-31 gibi taşan günler Date tarafından kaydırılır; geri çevirip doğrula.
  return formatIstanbulLocal(date) === value ? date : null;
}

/** Date → `datetime-local` değeri (Türkiye saati). */
export function formatIstanbulLocal(date: Date): string {
  return new Date(date.getTime() + 3 * 60 * 60 * 1000).toISOString().slice(0, 16);
}
