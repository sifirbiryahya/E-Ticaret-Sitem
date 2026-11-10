import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/admin/pagination";
import { PRODUCT_STATUS, StatusBadge } from "@/components/admin/status-badge";
import { EmptyRow, Table, Td, Th } from "@/components/admin/table";
import { Button, ButtonLink } from "@/components/ui/button";
import { ADMIN_PAGE_SIZE, LOW_STOCK_THRESHOLD } from "@/lib/admin/constants";
import { pageCountOf, type SearchParams, first } from "@/lib/admin/order-query";
import { PRODUCT_STATUSES, parseProductListQuery } from "@/lib/admin/product-query";
import { formatTRY } from "@/lib/money";
import { cn } from "@/lib/utils";
import { listAdminProducts } from "@/server/admin/products";
import { requireAdmin } from "@/server/session";
import { setProductStatusAction } from "./actions";

export const metadata: Metadata = { title: "Ürünler" };

const ERRORS: Record<string, string> = {
  "yayin-sarti": "Yayına almak için ürünün en az bir görseli ve bir bedeni olmalı.",
  gecersiz: "Geçersiz istek.",
};

function href(params: { durum?: string | null; q?: string; stok?: boolean; sayfa?: number }) {
  const search = new URLSearchParams();
  if (params.durum) search.set("durum", params.durum);
  if (params.q) search.set("q", params.q);
  if (params.stok) search.set("stok", "uyari");
  if (params.sayfa && params.sayfa > 1) search.set("sayfa", String(params.sayfa));
  const query = search.toString();
  return query ? `/yonetim/urunler?${query}` : "/yonetim/urunler";
}

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireAdmin();
  const sp = await searchParams;
  const query = parseProductListQuery(sp);
  const { rows, total } = await listAdminProducts(query);
  const pageCount = pageCountOf(total, ADMIN_PAGE_SIZE);
  const page = Math.min(query.page, pageCount);
  const errorKey = first(sp.hata) ?? "";
  const error = Object.hasOwn(ERRORS, errorKey) ? ERRORS[errorKey] : undefined;

  const filters = [
    { label: "Tümü", durum: null, stok: false },
    ...PRODUCT_STATUSES.map((status) => ({ label: PRODUCT_STATUS[status].label, durum: status, stok: false })),
    { label: "Düşük stok", durum: null, stok: true },
  ];

  return (
    <>
      <PageHeader
        title="Ürünler"
        description={`${total} ürün`}
        actions={<ButtonLink href="/yonetim/urunler/yeni" variant="admin">Yeni ürün</ButtonLink>}
      />

      {error ? (
        <p role="alert" className="mb-4 border border-danger px-3 py-2 text-sm text-danger">
          {error}
        </p>
      ) : null}

      <nav aria-label="Ürün filtresi" className="-mx-4 overflow-x-auto px-4 pb-4">
        <ul className="flex min-w-max gap-2">
          {filters.map((filter) => {
            const active = query.status === filter.durum && query.lowStock === filter.stok;
            return (
              <li key={filter.label}>
                <Link
                  href={href({ durum: filter.durum, stok: filter.stok, q: query.q })}
                  aria-current={active ? "true" : undefined}
                  className={cn(
                    "inline-flex min-h-hit items-center border px-3 text-sm",
                    active ? "border-fg bg-fg font-bold text-header" : "border-surface-line hover:border-fg",
                  )}
                >
                  {filter.label}
                  {filter.stok ? ` (≤ ${LOW_STOCK_THRESHOLD})` : ""}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <form action="/yonetim/urunler" method="get" role="search" className="mb-4 flex flex-wrap gap-3">
        {query.status ? <input type="hidden" name="durum" value={query.status} /> : null}
        {query.lowStock ? <input type="hidden" name="stok" value="uyari" /> : null}
        <label htmlFor="urun-ara" className="sr-only">
          Ürün adı, adres veya SKU ara
        </label>
        <input
          id="urun-ara"
          type="search"
          name="q"
          defaultValue={query.q}
          maxLength={64}
          placeholder="Ürün adı, adres veya SKU"
          className="h-admin-field min-w-0 flex-1 border border-field-line bg-surface-2 px-3 text-15 text-fg placeholder:text-fg-muted focus:border-fg sm:max-w-sm"
        />
        <Button type="submit" variant="admin-outline">
          Ara
        </Button>
        {query.q ? (
          <Link href={href({ durum: query.status, stok: query.lowStock })} className="inline-flex min-h-hit items-center text-sm underline">
            Temizle
          </Link>
        ) : null}
      </form>

      <Table label="Ürünler">
        <thead>
          <tr>
            <Th>Ürün</Th>
            <Th>Kategori</Th>
            <Th>Durum</Th>
            <Th className="text-right">Fiyat</Th>
            <Th className="text-right">Stok</Th>
            <Th>İşlem</Th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <EmptyRow colSpan={6}>Bu filtreyle eşleşen ürün yok.</EmptyRow>
          ) : (
            rows.map((product) => {
              const status = PRODUCT_STATUS[product.status];
              return (
                <tr key={product.id}>
                  <Td>
                    <div className="flex items-center gap-3">
                      {product.imageUrl ? (
                        <Image
                          src={product.imageUrl}
                          alt={product.imageAlt ?? ""}
                          width={40}
                          height={50}
                          unoptimized
                          className="h-12 w-10 shrink-0 border border-surface-line object-contain"
                        />
                      ) : (
                        <span aria-hidden="true" className="h-12 w-10 shrink-0 border border-dashed border-surface-line" />
                      )}
                      <div className="min-w-0">
                        <Link href={`/yonetim/urunler/${product.id}`} className="font-semibold underline">
                          {product.name}
                        </Link>
                        <span className="block text-13 text-fg-muted">/{product.slug}</span>
                      </div>
                    </div>
                  </Td>
                  <Td>{product.categoryName}</Td>
                  <Td>
                    <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                  </Td>
                  <Td className="text-right whitespace-nowrap">
                    {formatTRY(product.priceMinor)}
                    {product.listPriceMinor > product.priceMinor ? (
                      <span className="block text-13 text-fg-muted line-through">{formatTRY(product.listPriceMinor)}</span>
                    ) : null}
                  </Td>
                  <Td className="text-right whitespace-nowrap">
                    {product.totalStock}
                    {product.lowStockSizes > 0 ? (
                      <span className="block text-13 text-star">{product.lowStockSizes} beden az/tükendi</span>
                    ) : null}
                  </Td>
                  <Td>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/yonetim/urunler/${product.id}`} className="inline-flex min-h-hit items-center text-sm underline">
                        Düzenle
                      </Link>
                      {product.status === "ACTIVE" ? (
                        <Link href={`/urun/${product.slug}`} className="inline-flex min-h-hit items-center text-sm underline">
                          Vitrinde gör
                        </Link>
                      ) : null}
                      <form action={setProductStatusAction}>
                        <input type="hidden" name="id" value={product.id} />
                        <input type="hidden" name="geri" value={href({ durum: query.status, stok: query.lowStock, q: query.q, sayfa: page })} />
                        <input type="hidden" name="status" value={product.status === "ACTIVE" ? "DRAFT" : "ACTIVE"} />
                        <Button type="submit" variant="admin-outline">
                          {product.status === "ACTIVE" ? "Taslağa al" : "Yayınla"}
                        </Button>
                      </form>
                    </div>
                  </Td>
                </tr>
              );
            })
          )}
        </tbody>
      </Table>
      <Pagination
        page={page}
        pageCount={pageCount}
        hrefFor={(next) => href({ durum: query.status, stok: query.lowStock, q: query.q, sayfa: next })}
      />
    </>
  );
}
