/**
 * Listeleme sayfaları için saf mantık: URL parametreleri ↔ durum, kart özeti, tekilleştirme.
 * Sunucu ve istemciden ortak kullanılır (server-only import YOK).
 *
 * URL: `?beden=S,M&renk=siyah,beyaz&sirala=fiyat-artan&sayfa=2` · arama sayfasında `?q=`.
 */

export const SORT_OPTIONS = ["yeni", "cok-satan", "fiyat-artan", "fiyat-azalan"] as const;
export type SortOption = (typeof SORT_OPTIONS)[number];
export const DEFAULT_SORT: SortOption = "yeni";

export const SORT_LABELS: Record<SortOption, string> = {
  yeni: "Öne çıkan",
  "cok-satan": "Çok satanlar",
  "fiyat-artan": "Fiyat: Artan",
  "fiyat-azalan": "Fiyat: Azalan",
};

export const PAGE_SIZE = 24;
/** `?sayfa=` üst sınırı: tek istekte en çok 10 × 24 ürün sunucuda basılır. */
export const MAX_PAGES = 10;
const MAX_VALUES = 20;
const MAX_VALUE_LENGTH = 40;
const MAX_QUERY_LENGTH = 100;

export type ListingState = {
  sizes: string[];
  /** Renk slug'ları (`siyah`). */
  colors: string[];
  sort: SortOption;
  page: number;
  q: string;
};

type RawParams = URLSearchParams | Record<string, string | string[] | undefined>;

function firstValue(params: RawParams, key: string): string | undefined {
  if (params instanceof URLSearchParams) return params.get(key) ?? undefined;
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

function parseList(raw: string | undefined): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  for (const part of raw.split(",")) {
    const value = part.trim();
    if (value && value.length <= MAX_VALUE_LENGTH) seen.add(value);
    if (seen.size >= MAX_VALUES) break;
  }
  return [...seen];
}

/** Güvenilmeyen URL girdisini doğrulanmış duruma çevirir (geçersiz değerler sessizce atılır). */
export function parseListingParams(params: RawParams): ListingState {
  const sortRaw = firstValue(params, "sirala");
  const sort = SORT_OPTIONS.find((option) => option === sortRaw) ?? DEFAULT_SORT;

  const pageRaw = Number.parseInt(firstValue(params, "sayfa") ?? "1", 10);
  const page = Number.isFinite(pageRaw) ? Math.min(Math.max(pageRaw, 1), MAX_PAGES) : 1;

  return {
    sizes: parseList(firstValue(params, "beden")),
    colors: parseList(firstValue(params, "renk")).map((value) => value.toLowerCase()),
    sort,
    page,
    q: (firstValue(params, "q") ?? "").trim().slice(0, MAX_QUERY_LENGTH),
  };
}

/** Varsayılan değerler yazılmaz → temiz, paylaşılabilir URL. */
export function serializeListingParams(state: Partial<ListingState>): string {
  const search = new URLSearchParams();
  if (state.q) search.set("q", state.q);
  if (state.sizes?.length) search.set("beden", state.sizes.join(","));
  if (state.colors?.length) search.set("renk", state.colors.join(","));
  if (state.sort && state.sort !== DEFAULT_SORT) search.set("sirala", state.sort);
  if (state.page && state.page > 1) search.set("sayfa", String(state.page));
  // Virgülü okunur bırak (`beden=S,M`); URLSearchParams %2C üretir.
  return search.toString().replaceAll("%2C", ",");
}

export function hasActiveFilters(state: Pick<ListingState, "sizes" | "colors">): boolean {
  return state.sizes.length > 0 || state.colors.length > 0;
}

/** Filtreli / sıralı / sayfalı URL'ler indekslenmez (`noindex,follow`). */
export function isNonCanonicalState(state: ListingState): boolean {
  return hasActiveFilters(state) || state.sort !== DEFAULT_SORT || state.page > 1;
}

/** Çoklu seçimde bir değeri aç/kapa; sayfa 1'e döner. */
export function toggleValue(list: readonly string[], value: string): string[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

/** Kart alt satırı: "10 Beden" / "2 Renk 10 Beden". Beden yoksa boş. */
export function variantSummaryText(summary: { sizeCount: number; colorCount: number }): string {
  if (summary.sizeCount <= 0) return "";
  const colors = summary.colorCount > 1 ? `${summary.colorCount} Renk ` : "";
  return `${colors}${summary.sizeCount} Beden`;
}

/** Sonsuz kaydırmada gelen sayfayı ekler; aynı `id` iki kez görünmez. */
export function mergeUnique<T extends { id: string }>(current: readonly T[], incoming: readonly T[]): T[] {
  const seen = new Set(current.map((item) => item.id));
  const added = incoming.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
  return added.length === 0 ? [...current] : [...current, ...added];
}
