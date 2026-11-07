export type ChipNavKey = "next" | "prev" | "first" | "last";

/**
 * ChipGroup klavye gezintisi: bir sonraki/önceki ETKİN çipin indeksini verir
 * (tükenmiş/devre dışı çipler atlanır; uçlarda başa/sona sarar).
 * Hiç etkin çip yoksa `current` döner. `current` -1 olabilir (henüz odak yok).
 */
export function nextEnabledIndex(
  enabled: readonly boolean[],
  current: number,
  key: ChipNavKey,
): number {
  const n = enabled.length;
  if (n === 0 || !enabled.some(Boolean)) return current;

  if (key === "first") return enabled.findIndex(Boolean);
  if (key === "last") return n - 1 - [...enabled].reverse().findIndex(Boolean);

  const step = key === "next" ? 1 : -1;
  const start = current < 0 ? (step === 1 ? -1 : 0) : current;
  for (let i = 1; i <= n; i++) {
    const idx = (((start + step * i) % n) + n) % n;
    if (enabled[idx]) return idx;
  }
  return current;
}
