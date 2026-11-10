import { createHash } from "node:crypto";

/**
 * Denetim kaydı (AuditLog) için değişiklik farkı üretir (saf, testli).
 * Yalnızca değişen alanlar `{ alan: { from, to } }` olarak döner; değişiklik yoksa `null`.
 * Uzun metinler kısaltılır (log şişmesin, HTML açıklama gibi alanlar tam kopyalanmasın).
 */
export type AuditChange = { from: unknown; to: unknown };
export type AuditDiff = Record<string, AuditChange>;

const MAX_TEXT = 200;

function summarize(value: unknown): unknown {
  if (typeof value === "string") {
    // Kısaltılan metinde 200. karakterden sonraki değişiklik de görünsün diye kısa özet (hash) eklenir.
    if (value.length <= MAX_TEXT) return value;
    const hash = createHash("sha256").update(value).digest("hex").slice(0, 8);
    return `${value.slice(0, MAX_TEXT)}… (${value.length} karakter, #${hash})`;
  }
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(summarize);
  return value ?? null;
}

function same(a: unknown, b: unknown): boolean {
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (typeof a === "object" && a !== null && typeof b === "object" && b !== null) {
    return JSON.stringify(a) === JSON.stringify(b);
  }
  return (a ?? null) === (b ?? null);
}

export function diffFields<T extends Record<string, unknown>>(
  before: T,
  after: Partial<T>,
  keys?: readonly (keyof T & string)[],
): AuditDiff | null {
  const fields = keys ?? (Object.keys(after) as (keyof T & string)[]);
  const diff: AuditDiff = {};
  for (const key of fields) {
    if (!(key in after)) continue;
    if (!same(before[key], after[key])) {
      diff[key] = { from: summarize(before[key]), to: summarize(after[key]) };
    }
  }
  return Object.keys(diff).length > 0 ? diff : null;
}

export type VariantLike = { id?: string; sizeLabel: string; sku: string; stock: number };

/**
 * Ürün kaydında beden satırı değişikliklerinin özeti (denetim kaydı için).
 * `before` mevcut kayıtlar (id'li), `after` formdan gelenler. Değişiklik yoksa `null`.
 */
export function diffVariants(
  before: readonly (VariantLike & { id: string })[],
  after: readonly VariantLike[],
): Record<string, unknown> | null {
  const beforeById = new Map(before.map((variant) => [variant.id, variant]));
  const keptIds = new Set<string>();
  const added: string[] = [];
  const changed: Record<string, AuditDiff> = {};

  for (const next of after) {
    const prev = next.id ? beforeById.get(next.id) : undefined;
    if (!prev) {
      added.push(`${next.sizeLabel} (stok ${next.stock})`);
      continue;
    }
    keptIds.add(prev.id);
    const change = diffFields(
      { sizeLabel: prev.sizeLabel, sku: prev.sku, stock: prev.stock },
      { sizeLabel: next.sizeLabel, sku: next.sku, stock: next.stock },
    );
    if (change) changed[next.sizeLabel] = change;
  }
  const removed = before.filter((variant) => !keptIds.has(variant.id)).map((variant) => variant.sizeLabel);

  const out: Record<string, unknown> = {};
  if (added.length) out.added = added;
  if (removed.length) out.removed = removed;
  if (Object.keys(changed).length) out.changed = changed;
  return Object.keys(out).length > 0 ? out : null;
}
