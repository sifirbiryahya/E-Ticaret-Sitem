import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderTransitionForm, type TransitionOption } from "@/components/admin/order-transition-form";
import { PageHeader } from "@/components/admin/page-header";
import { ORDER_STATUS_TONE, StatusBadge } from "@/components/admin/status-badge";
import { Table, Td, Th } from "@/components/admin/table";
import { addressLines, formatAdminDate } from "@/lib/admin/format";
import { allowedNextStatuses, type AdminOrderStatus } from "@/lib/admin/order-transitions";
import { formatTRY } from "@/lib/money";
import { ORDER_NUMBER_PATTERN } from "@/lib/order-access";
import { getAdminOrder } from "@/server/admin/orders";
import { ORDER_STATUS_LABEL } from "@/server/orders";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Sipariş" };

const OPTION_LABEL: Partial<Record<AdminOrderStatus, string>> = {
  PREPARING: "Hazırlanıyor",
  SHIPPED: "Kargolandı",
  DELIVERED: "Teslim edildi",
  CANCELLED: "İptal et",
  REFUNDED: "İade edildi olarak işaretle",
};

const OPTION_HINT: Partial<Record<AdminOrderStatus, string>> = {
  CANCELLED: "Stok geri yazılır ve kupon kullanımı iade edilir. Para iadesi iyzico panelinden elle yapılmalıdır.",
  REFUNDED:
    "Bu işlem iyzico'da iade BAŞLATMAZ; yalnızca iadenin yapıldığını kaydeder. Önce iadeyi iyzico panelinden yapın.",
};

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border border-surface-line bg-surface-2 p-4">
      <h2 className="mb-3 text-base font-bold">{title}</h2>
      {children}
    </section>
  );
}

export default async function AdminOrderPage({ params }: { params: Promise<{ no: string }> }) {
  await requireAdmin();
  const { no } = await params;
  if (!ORDER_NUMBER_PATTERN.test(no)) notFound();
  const order = await getAdminOrder(no);
  if (!order) notFound();

  const options: TransitionOption[] = allowedNextStatuses(order.status).map((status) => ({
    value: status,
    label: OPTION_LABEL[status] ?? ORDER_STATUS_LABEL[status],
    hint: OPTION_HINT[status],
  }));
  const shipping = addressLines(order.shippingAddress);
  const billing = addressLines(order.billingAddress);

  return (
    <>
      <p className="pb-2 text-sm">
        <Link href="/yonetim/siparisler" className="underline">
          ‹ Siparişler
        </Link>
      </p>
      <PageHeader
        title={`Sipariş ${order.number}`}
        description={`${formatAdminDate(order.createdAt)}${order.paidAt ? ` · Ödeme: ${formatAdminDate(order.paidAt)}` : ""}`}
        actions={<StatusBadge tone={ORDER_STATUS_TONE[order.status]}>{ORDER_STATUS_LABEL[order.status]}</StatusBadge>}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="grid min-w-0 gap-6">
          <Table label="Sipariş kalemleri">
            <thead>
              <tr>
                <Th>Ürün</Th>
                <Th>Beden</Th>
                <Th className="text-right">Birim</Th>
                <Th className="text-right">Adet</Th>
                <Th className="text-right">Tutar</Th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.id}>
                  <Td>
                    <Link href={`/yonetim/urunler/${item.productId}`} className="underline">
                      {item.nameSnapshot}
                    </Link>
                    <span className="block text-13 text-fg-muted">
                      {[item.colorSnapshot, item.skuSnapshot, item.isUpsell ? "Çapraz satış" : null]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </Td>
                  <Td>{item.sizeSnapshot}</Td>
                  <Td className="text-right whitespace-nowrap">{formatTRY(item.unitPriceMinor)}</Td>
                  <Td className="text-right">{item.qty}</Td>
                  <Td className="text-right whitespace-nowrap">{formatTRY(item.unitPriceMinor * item.qty)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>

          <div className="grid gap-6 md:grid-cols-2">
            <Block title="Teslimat adresi">
              <address className="text-15 not-italic">
                {shipping.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </address>
            </Block>
            <Block title="Fatura adresi">
              <address className="text-15 not-italic">
                {billing.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </address>
            </Block>
          </div>

          {order.adminNote ? (
            <Block title="Yönetici notları">
              <p className="text-15 whitespace-pre-line">{order.adminNote}</p>
            </Block>
          ) : null}
        </div>

        <div className="grid min-w-0 content-start gap-6">
          <Block title="Durumu değiştir">
            <OrderTransitionForm number={order.number} options={options} />
          </Block>

          <Block title="Müşteri">
            <dl className="grid gap-1 text-15">
              <dt className="sr-only">Ad</dt>
              <dd>{order.contactName || "—"}</dd>
              <dt className="sr-only">E-posta</dt>
              <dd className="break-all">{order.email}</dd>
              <dt className="sr-only">Telefon</dt>
              <dd>{order.phone}</dd>
            </dl>
          </Block>

          <Block title="Tutarlar">
            <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-15">
              <dt>Ara toplam</dt>
              <dd className="text-right">{formatTRY(order.subtotalMinor)}</dd>
              {order.discountMinor > 0 ? (
                <>
                  <dt>İndirim{order.discountCode ? ` (${order.discountCode})` : ""}</dt>
                  <dd className="text-right">-{formatTRY(order.discountMinor)}</dd>
                </>
              ) : null}
              <dt>Kargo</dt>
              <dd className="text-right">{order.shippingMinor > 0 ? formatTRY(order.shippingMinor) : "Ücretsiz"}</dd>
              <dt className="font-bold">Toplam</dt>
              <dd className="text-right font-bold">{formatTRY(order.totalMinor)}</dd>
            </dl>
          </Block>

          <Block title="Kargo ve ödeme">
            <dl className="grid gap-1 text-15">
              <dt className="text-13 text-fg-muted">Kargo</dt>
              <dd>
                {order.shippingCarrier || order.trackingNumber
                  ? `${order.shippingCarrier ?? ""} ${order.trackingNumber ?? ""}`.trim()
                  : "Henüz kargolanmadı"}
              </dd>
              <dt className="mt-2 text-13 text-fg-muted">Ödeme</dt>
              <dd>
                {order.payment
                  ? `${order.payment.provider} · ${order.payment.status}${order.payment.refundStatus ? ` · iade: ${order.payment.refundStatus}` : ""}`
                  : "Kayıt yok"}
              </dd>
              {order.payment?.paymentId ? (
                <>
                  <dt className="mt-2 text-13 text-fg-muted">iyzico paymentId</dt>
                  <dd className="break-all">{order.payment.paymentId}</dd>
                </>
              ) : null}
            </dl>
          </Block>
        </div>
      </div>
    </>
  );
}
