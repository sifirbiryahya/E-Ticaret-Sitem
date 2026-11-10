import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/admin/pagination";
import { ORDER_STATUS_TONE, StatusBadge } from "@/components/admin/status-badge";
import { EmptyRow, Table, Td, Th } from "@/components/admin/table";
import { Button } from "@/components/ui/button";
import { ADMIN_PAGE_SIZE } from "@/lib/admin/constants";
import { formatAdminDate } from "@/lib/admin/format";
import { ORDER_STATUSES } from "@/lib/admin/order-transitions";
import { pageCountOf, parseOrderListQuery, type SearchParams } from "@/lib/admin/order-query";
import { formatTRY } from "@/lib/money";
import { listAdminOrders } from "@/server/admin/orders";
import { ORDER_STATUS_LABEL } from "@/server/orders";
import { requireAdmin } from "@/server/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Siparişler" };

function href(params: { durum?: string | null; q?: string; sayfa?: number }) {
  const search = new URLSearchParams();
  if (params.durum) search.set("durum", params.durum);
  if (params.q) search.set("q", params.q);
  if (params.sayfa && params.sayfa > 1) search.set("sayfa", String(params.sayfa));
  const query = search.toString();
  return query ? `/yonetim/siparisler?${query}` : "/yonetim/siparisler";
}

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireAdmin();
  const query = parseOrderListQuery(await searchParams);
  const { rows, total } = await listAdminOrders(query);
  const pageCount = pageCountOf(total, ADMIN_PAGE_SIZE);
  const page = Math.min(query.page, pageCount);

  return (
    <>
      <PageHeader title="Siparişler" description={`${total} sipariş`} />

      <nav aria-label="Durum filtresi" className="-mx-4 overflow-x-auto px-4 pb-4">
        <ul className="flex min-w-max gap-2">
          {[null, ...ORDER_STATUSES].map((status) => {
            const active = query.status === status;
            return (
              <li key={status ?? "all"}>
                <Link
                  href={href({ durum: status, q: query.q })}
                  aria-current={active ? "true" : undefined}
                  className={cn(
                    "inline-flex min-h-hit items-center border px-3 text-sm",
                    active ? "border-fg bg-fg font-bold text-header" : "border-surface-line hover:border-fg",
                  )}
                >
                  {status ? ORDER_STATUS_LABEL[status] : "Tümü"}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <form action="/yonetim/siparisler" method="get" role="search" className="mb-4 flex flex-wrap gap-3">
        {query.status ? <input type="hidden" name="durum" value={query.status} /> : null}
        <label htmlFor="siparis-ara" className="sr-only">
          Sipariş no, e-posta veya ad ara
        </label>
        <input
          id="siparis-ara"
          type="search"
          name="q"
          defaultValue={query.q}
          maxLength={64}
          placeholder="Sipariş no, e-posta veya ad"
          className="h-admin-field min-w-0 flex-1 border border-field-line bg-surface-2 px-3 text-15 text-fg placeholder:text-fg-muted focus:border-fg sm:max-w-sm"
        />
        <Button type="submit" variant="admin-outline">
          Ara
        </Button>
        {query.q ? (
          <Link href={href({ durum: query.status })} className="inline-flex min-h-hit items-center text-sm underline">
            Temizle
          </Link>
        ) : null}
      </form>

      <Table label="Siparişler">
        <thead>
          <tr>
            <Th>Sipariş</Th>
            <Th>Müşteri</Th>
            <Th>Durum</Th>
            <Th className="text-right">Adet</Th>
            <Th className="text-right">Toplam</Th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <EmptyRow colSpan={5}>Bu filtreyle eşleşen sipariş yok.</EmptyRow>
          ) : (
            rows.map((order) => (
              <tr key={order.number}>
                <Td>
                  <Link href={`/yonetim/siparisler/${order.number}`} className="font-semibold underline">
                    {order.number}
                  </Link>
                  <span className="block text-13 text-fg-muted">{formatAdminDate(order.createdAt)}</span>
                </Td>
                <Td>
                  {order.contactName || "—"}
                  <span className="block text-13 text-fg-muted">{order.email}</span>
                </Td>
                <Td>
                  <StatusBadge tone={ORDER_STATUS_TONE[order.status]}>{ORDER_STATUS_LABEL[order.status]}</StatusBadge>
                </Td>
                <Td className="text-right">{order.itemCount}</Td>
                <Td className="text-right whitespace-nowrap">{formatTRY(order.totalMinor)}</Td>
              </tr>
            ))
          )}
        </tbody>
      </Table>
      <Pagination
        page={page}
        pageCount={pageCount}
        hrefFor={(next) => href({ durum: query.status, q: query.q, sayfa: next })}
      />
    </>
  );
}
