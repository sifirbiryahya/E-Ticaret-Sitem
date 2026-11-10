import { first, parsePage, parseSearch, type SearchParams } from "./order-query";

export const PRODUCT_STATUSES = ["DRAFT", "ACTIVE", "ARCHIVED"] as const;
export type ProductStatusValue = (typeof PRODUCT_STATUSES)[number];

export type ProductListQuery = {
  q: string;
  status: ProductStatusValue | null;
  lowStock: boolean;
  page: number;
};

/** `/yonetim/urunler?q=…&durum=ACTIVE&stok=uyari&sayfa=2` → güvenli filtre (bilinmeyen değerler yok sayılır). */
export function parseProductListQuery(sp: SearchParams): ProductListQuery {
  const rawStatus = first(sp.durum);
  return {
    q: parseSearch(sp.q),
    status: PRODUCT_STATUSES.find((s) => s === rawStatus) ?? null,
    lowStock: first(sp.stok) === "uyari",
    page: parsePage(sp.sayfa),
  };
}
