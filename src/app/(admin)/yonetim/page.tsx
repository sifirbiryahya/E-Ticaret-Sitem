import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { ORDER_STATUS_TONE, StatusBadge } from "@/components/admin/status-badge";
import { EmptyRow, Table, Td, Th } from "@/components/admin/table";
import { formatAdminDate } from "@/lib/admin/format";
import { LOW_STOCK_THRESHOLD } from "@/lib/admin/constants";
import { formatTRY } from "@/lib/money";
import { getDashboardData } from "@/server/admin/dashboard";
import { ORDER_STATUS_LABEL } from "@/server/orders";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Panel" };

export default async function AdminDashboardPage() {
  await requireAdmin();
  const data = await getDashboardData();
  const stats = [
    { label: "Hazırlanmayı bekleyen", value: data.awaitingPrepare, href: "/yonetim/siparisler?durum=PAID" },
    { label: "Hazırlanıyor", value: data.preparing, href: "/yonetim/siparisler?durum=PREPARING" },
    { label: "Onay bekleyen yorum", value: data.pendingReviews, href: "/yonetim/yorumlar?durum=PENDING" },
    { label: "Tükenen beden", value: data.outOfStock, href: "/yonetim/urunler?stok=uyari" },
  ];
  return (
    <>
      <PageHeader title="Panel" description="Mağazanın anlık durumu." />

      <section aria-label="Özet">
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((stat) => (
            <li key={stat.label}>
              <Link
                href={stat.href}
                className="block border border-surface-line bg-surface-2 p-4 hover:border-fg"
              >
                <span className="block text-32 leading-none font-extrabold">{stat.value}</span>
                <span className="mt-2 block text-sm text-fg-muted">{stat.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-10 grid gap-10 xl:grid-cols-2">
        <section aria-labelledby="son-siparisler" className="min-w-0">
          <h2 id="son-siparisler" className="mb-3 text-xl font-bold">
            Son siparişler
          </h2>
          <Table label="Son siparişler">
            <thead>
              <tr>
                <Th>Sipariş</Th>
                <Th>Müşteri</Th>
                <Th>Durum</Th>
                <Th className="text-right">Toplam</Th>
              </tr>
            </thead>
            <tbody>
              {data.recentOrders.length === 0 ? (
                <EmptyRow colSpan={4}>Henüz sipariş yok.</EmptyRow>
              ) : (
                data.recentOrders.map((order) => (
                  <tr key={order.number}>
                    <Td>
                      <Link href={`/yonetim/siparisler/${order.number}`} className="font-semibold underline">
                        {order.number}
                      </Link>
                      <span className="block text-13 text-fg-muted">{formatAdminDate(order.createdAt)}</span>
                    </Td>
                    <Td>{order.contactName || "—"}</Td>
                    <Td>
                      <StatusBadge tone={ORDER_STATUS_TONE[order.status]}>{ORDER_STATUS_LABEL[order.status]}</StatusBadge>
                    </Td>
                    <Td className="text-right whitespace-nowrap">{formatTRY(order.totalMinor)}</Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </section>

        <section aria-labelledby="dusuk-stok" className="min-w-0">
          <h2 id="dusuk-stok" className="mb-3 text-xl font-bold">
            Düşük stok
          </h2>
          <Table label={`Stoğu ${LOW_STOCK_THRESHOLD} ve altı olan bedenler`}>
            <thead>
              <tr>
                <Th>Ürün</Th>
                <Th>Beden</Th>
                <Th className="text-right">Stok</Th>
              </tr>
            </thead>
            <tbody>
              {data.lowStock.length === 0 ? (
                <EmptyRow colSpan={3}>Stoğu azalan yayında ürün yok.</EmptyRow>
              ) : (
                data.lowStock.map((row) => (
                  <tr key={row.variantId}>
                    <Td>
                      <Link href={`/yonetim/urunler/${row.productId}`} className="underline">
                        {row.productName}
                      </Link>
                    </Td>
                    <Td>{row.size}</Td>
                    <Td className="text-right font-semibold">{row.stock === 0 ? "Tükendi" : row.stock}</Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </section>
      </div>
    </>
  );
}
