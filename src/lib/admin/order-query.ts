import type { AdminOrderStatus } from "./order-transitions";
import { ORDER_STATUSES } from "./order-transitions";

export type SearchParams = Record<string, string | string[] | undefined>;

export type OrderListQuery = {
  status: AdminOrderStatus | null;
  q: string;
  page: number;
};

export const SEARCH_MAX = 64;
export const PAGE_MAX = 10_000;

export function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Sayfa numarası: tam sayı ≥ 1, üst sınırlı; bozuk giriş → 1. */
export function parsePage(value: string | string[] | undefined): number {
  const raw = first(value);
  if (!raw || !/^\d{1,5}$/.test(raw)) return 1;
  return Math.min(Math.max(Number(raw), 1), PAGE_MAX);
}

/** Arama metni: kırpılır, kontrol karakterleri atılır, uzunluk sınırlanır. */
export function parseSearch(value: string | string[] | undefined): string {
  const raw = first(value) ?? "";
  return raw.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, SEARCH_MAX);
}

/** `/yonetim/siparisler?durum=PAID&q=…&sayfa=2` → güvenli filtre nesnesi (bilinmeyen durum yok sayılır). */
export function parseOrderListQuery(sp: SearchParams): OrderListQuery {
  const rawStatus = first(sp.durum);
  const status = ORDER_STATUSES.find((s) => s === rawStatus) ?? null;
  return { status, q: parseSearch(sp.q), page: parsePage(sp.sayfa) };
}

/** Sayfa sayısı (en az 1). */
export function pageCountOf(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize));
}
