/**
 * Sepet saf mantığı (istemci durumundan bağımsız, testli).
 * Fiyat/stok burada TUTULMAZ — istemciden güvenilmez, sunucu `variantId`'den yeniden hesaplar
 * (`seenPriceMinor` yalnızca "fiyat değişti" uyarısı içindir, toplamı asla etkilemez).
 *
 * Satır kimliği = `variantId` + `upsellOf`: aynı çorap hem normal hem çapraz satış indirimiyle
 * sepette olabilir; bunlar ayrı satırdır (fiyatları farklı).
 */

export type CartLine = {
  variantId: string;
  qty: number;
  /** Çapraz satış satırı: bağlı olduğu ANA ürün varyantının id'si. */
  upsellOf?: string;
  /** Eklendiği andaki birim fiyat (kuruş). Yalnız uyarı için; sunucu fiyatı belirler. */
  seenPriceMinor?: number;
};

export type CartLineInput = {
  variantId: string;
  qty?: number;
  upsellOf?: string;
  seenPriceMinor?: number;
};

/** Tek satırda izin verilen en yüksek adet. */
export const MAX_LINE_QTY = 10;
/** Sepetteki en çok satır sayısı (API de aynı sınırı uygular). */
export const MAX_CART_LINES = 50;

/** Satır anahtarı (React key, uyarı sözlüğü). Kimlik = varyant + bağlı olduğu ana varyant. */
export function lineKey(line: { variantId: string; upsellOf?: string | null }): string {
  return `${line.variantId}|${line.upsellOf ?? ""}`;
}

/** Fiyat çekimini tetikleyen imza: `seenPriceMinor` hariç (yoksa güncelleme döngüsü olur). */
export function linesSignature(lines: readonly CartLine[]): string {
  return lines.map((line) => `${lineKey(line)}x${line.qty}`).join(",");
}

function assertQty(qty: number): void {
  if (!Number.isInteger(qty) || qty < 1) {
    throw new RangeError(`Adet pozitif tam sayı olmalı: ${qty}`);
  }
}

function sameLine(line: CartLine, variantId: string, upsellOf: string | undefined): boolean {
  return line.variantId === variantId && line.upsellOf === upsellOf;
}

function clampQty(qty: number, stock?: number): number {
  const max = stock === undefined ? MAX_LINE_QTY : Math.min(MAX_LINE_QTY, Math.max(stock, 1));
  return Math.min(Math.max(qty, 1), max);
}

/** Aynı kimlikte satır varsa adedi birleştirir (üst sınırda kırpar); yoksa ekler. Girdiyi değiştirmez. */
export function addLine(
  lines: readonly CartLine[],
  variantId: string,
  qty = 1,
  extra: { upsellOf?: string; seenPriceMinor?: number } = {},
): CartLine[] {
  assertQty(qty);
  if (!variantId) throw new RangeError("variantId gerekli");
  const { upsellOf, seenPriceMinor } = extra;
  const existing = lines.find((line) => sameLine(line, variantId, upsellOf));
  if (!existing) {
    if (lines.length >= MAX_CART_LINES) return [...lines];
    const created: CartLine = { variantId, qty: Math.min(qty, MAX_LINE_QTY) };
    if (upsellOf) created.upsellOf = upsellOf;
    if (seenPriceMinor !== undefined) created.seenPriceMinor = seenPriceMinor;
    return [...lines, created];
  }
  return lines.map((line) =>
    line === existing
      ? {
          ...line,
          qty: Math.min(line.qty + qty, MAX_LINE_QTY),
          ...(seenPriceMinor !== undefined ? { seenPriceMinor } : {}),
        }
      : line,
  );
}

/**
 * Birden çok satır ekler. `upsellOf` verilmemiş çapraz satış satırları çağıran tarafın işidir:
 * PDP, ikinci öğeye `upsellOf: ana.variantId` vererek bağlar.
 */
export function addLines(lines: readonly CartLine[], items: readonly CartLineInput[]): CartLine[] {
  return items.reduce(
    (acc, item) =>
      addLine(acc, item.variantId, item.qty ?? 1, {
        upsellOf: item.upsellOf,
        seenPriceMinor: item.seenPriceMinor,
      }),
    [...lines],
  );
}

/**
 * Satırı siler. Silinen ANA ürünse (başka satır bu varyanta `upsellOf` ile bağlıysa) ve
 * aynı varyantın başka (bağsız) satırı kalmadıysa bağlı çapraz satış satırları da gider.
 */
export function removeLine(
  lines: readonly CartLine[],
  variantId: string,
  upsellOf?: string,
): CartLine[] {
  const rest = lines.filter((line) => !sameLine(line, variantId, upsellOf));
  const parentStillThere = rest.some((line) => line.variantId === variantId);
  return parentStillThere ? rest : rest.filter((line) => line.upsellOf !== variantId);
}

/** Adedi ayarlar (1–10; `stock` verilirse onunla da sınırlı). Satır yoksa girdiyi aynen döner. */
export function setQty(
  lines: readonly CartLine[],
  variantId: string,
  qty: number,
  options: { upsellOf?: string; stock?: number } = {},
): CartLine[] {
  if (!Number.isFinite(qty)) return [...lines];
  const next = clampQty(Math.trunc(qty), options.stock);
  return lines.map((line) =>
    sameLine(line, variantId, options.upsellOf) ? { ...line, qty: next } : line,
  );
}

/**
 * "Düzenle": satırın bedenini değiştirir. Hedef varyant zaten aynı kimlikle varsa adetler birleşir.
 * Bağlı çapraz satış satırlarının `upsellOf` değeri yeni ana varyanta taşınır.
 */
export function replaceVariant(
  lines: readonly CartLine[],
  fromVariantId: string,
  toVariantId: string,
  upsellOf?: string,
): CartLine[] {
  if (fromVariantId === toVariantId || !toVariantId) return [...lines];
  const source = lines.find((line) => sameLine(line, fromVariantId, upsellOf));
  if (!source) return [...lines];

  const without = lines.filter((line) => line !== source);
  const target = without.find((line) => sameLine(line, toVariantId, upsellOf));
  const merged: CartLine = { ...source, variantId: toVariantId };
  delete merged.seenPriceMinor; // yeni varyantın fiyatı değişmiş olabilir; uyarı üretme

  const next = target
    ? without.map((line) =>
        line === target ? { ...line, qty: Math.min(line.qty + source.qty, MAX_LINE_QTY) } : line,
      )
    : lines.map((line) => (line === source ? merged : line));

  // Ana satır taşındıysa ona bağlı çapraz satış satırları yeni varyanta bağlanır.
  return next.map((line) =>
    line.upsellOf === fromVariantId && !upsellOf ? { ...line, upsellOf: toVariantId } : line,
  );
}

export function clearLines(): CartLine[] {
  return [];
}

/** Rozet/başlık sayısı: tüm satırların adet toplamı. */
export function countItems(lines: readonly CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.qty, 0);
}

/**
 * localStorage'dan gelen (elle değiştirilmiş/bozuk olabilir) veriyi güvenli satır listesine çevirir:
 * geçersiz öğeler atılır, adet 1–10'a kırpılır, aynı kimlik birleşir, bilinmeyen alanlar düşer.
 */
export function sanitizeLines(input: unknown): CartLine[] {
  if (!Array.isArray(input)) return [];
  let lines: CartLine[] = [];
  for (const raw of input) {
    if (typeof raw !== "object" || raw === null) continue;
    const item = raw as Record<string, unknown>;
    const variantId = item.variantId;
    if (typeof variantId !== "string" || variantId.length === 0 || variantId.length > 40) continue;
    const qty = typeof item.qty === "number" && Number.isFinite(item.qty) ? Math.trunc(item.qty) : 1;
    const upsellOf =
      typeof item.upsellOf === "string" && item.upsellOf.length > 0 && item.upsellOf.length <= 40
        ? item.upsellOf
        : undefined;
    const seen = item.seenPriceMinor;
    const seenPriceMinor =
      typeof seen === "number" && Number.isSafeInteger(seen) && seen >= 0 ? seen : undefined;
    lines = addLine(lines, variantId, clampQty(qty), { upsellOf, seenPriceMinor });
  }
  // Ana satırı olmayan çapraz satış satırı sahipsizdir.
  const ids = new Set(lines.map((line) => line.variantId));
  return lines.filter((line) => !line.upsellOf || ids.has(line.upsellOf));
}
