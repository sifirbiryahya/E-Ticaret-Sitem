/**
 * Sepet saf mantığı (istemci durumundan bağımsız, testli). Faz 7: yalnızca ekleme/sayma;
 * adet değiştirme, silme ve sunucu doğrulaması Faz 8'de eklenir.
 * Fiyat/stok burada TUTULMAZ — istemciden güvenilmez, sunucu variantId'den yeniden hesaplar.
 */

export type CartLine = { variantId: string; qty: number };

/** Tek satırda izin verilen en yüksek adet. */
export const MAX_LINE_QTY = 10;

function assertQty(qty: number): void {
  if (!Number.isInteger(qty) || qty < 1) {
    throw new RangeError(`Adet pozitif tam sayı olmalı: ${qty}`);
  }
}

/** Aynı varyant varsa adedi birleştirir (üst sınırda kırpar); yoksa satır ekler. Girdiyi değiştirmez. */
export function addLine(lines: readonly CartLine[], variantId: string, qty = 1): CartLine[] {
  assertQty(qty);
  if (!variantId) throw new RangeError("variantId gerekli");
  const existing = lines.find((line) => line.variantId === variantId);
  if (!existing) return [...lines, { variantId, qty: Math.min(qty, MAX_LINE_QTY) }];
  return lines.map((line) =>
    line.variantId === variantId
      ? { variantId, qty: Math.min(line.qty + qty, MAX_LINE_QTY) }
      : line,
  );
}

/** Rozet/başlık sayısı: tüm satırların adet toplamı. */
export function countItems(lines: readonly CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.qty, 0);
}
