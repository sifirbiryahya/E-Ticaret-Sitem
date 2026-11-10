import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckoutShell } from "@/components/checkout/checkout-shell";
import { ClearCartOnPaid } from "@/components/checkout/clear-cart-on-paid";
import { OrderSummaryPanel, type SummaryItem } from "@/components/checkout/order-summary-panel";
import { PendingRefresh } from "@/components/checkout/pending-refresh";
import { PaymentFailedView, ResultMark } from "@/components/checkout/result-card";
import { SummaryToggle } from "@/components/checkout/summary-toggle";
import { ButtonLink } from "@/components/ui/button";
import { formatTRY } from "@/lib/money";
import { ORDER_NUMBER_PATTERN } from "@/lib/order-access";
import { isJustPaid } from "@/lib/order-payment";
import { getOrderForViewer } from "@/server/order-access";

type PageProps = { params: Promise<{ no: string }> };

export const metadata: Metadata = {
  title: "Siparişiniz",
  robots: { index: false, follow: false },
};

// Sahiplik (oturum ya da imzalı çerez) istek başına kontrol edilir.
export const dynamic = "force-dynamic";

const PAID_STATUSES = new Set(["PAID", "PREPARING", "SHIPPED", "DELIVERED"]);

/** Teslimat adresi JSON'u: yalnız string alanları, bilinmeyen biçimde güvenle boş döner. */
function addressLines(value: unknown): string[] {
  if (!value || typeof value !== "object") return [];
  const a = value as Record<string, unknown>;
  const s = (key: string) => (typeof a[key] === "string" ? (a[key] as string) : "");
  return [
    `${s("firstName")} ${s("lastName")}`.trim(),
    [s("line1"), s("line2")].filter(Boolean).join(", "),
    `${s("postalCode")} ${s("district")} / ${s("city")}`.trim(),
    s("phone"),
  ].filter(Boolean);
}

export default async function ThanksPage({ params }: PageProps) {
  const { no } = await params;
  // Biçim kontrolü ve sahiplik (girişli sahip ya da imzalı çerez): aksi hâlde sipariş varlığı sızdırılmaz → 404.
  if (!ORDER_NUMBER_PATTERN.test(no)) notFound();
  const order = await getOrderForViewer(no);
  if (!order) notFound();

  const paid = PAID_STATUSES.has(order.status);
  const pending = !paid && order.status === "PENDING_PAYMENT" && (!order.payment || order.payment.status === "INIT");

  if (!paid && !pending) {
    return (
      <PaymentFailedView
        orderNumber={order.number}
        message={order.payment?.failureMessage ?? "Bu sipariş tamamlanmadı ya da iptal edildi."}
      />
    );
  }

  const demo = order.payment?.provider === "fake";
  const justPaid = isJustPaid(order.status, order.paidAt);

  const items: SummaryItem[] = order.items.map((item) => ({
    key: item.id,
    imageUrl: item.imageUrl,
    name: item.name,
    variant: [item.color, item.size].filter(Boolean).join(" / "),
    qty: item.qty,
    lineTotalMinor: item.unitPriceMinor * item.qty,
  }));
  const address = addressLines(order.shippingAddress);

  const main = (
    <div className="flex flex-col items-start gap-6 pt-4">
      {justPaid ? <ClearCartOnPaid /> : null}
      <ResultMark tone="success" />
      <div>
        <h1 className="text-28 font-semibold">{paid ? "Siparişiniz alındı" : "Ödemeniz doğrulanıyor"}</h1>
        <p className="mt-2 text-15 text-co-subtle">
          Sipariş no: <span className="font-semibold text-co-primary">{order.number}</span>
        </p>
      </div>

      {demo ? (
        <p data-demo-notice className="rounded-co border border-line bg-co-panel p-4 text-15">
          <span className="font-semibold">TEST MODU:</span> bu bir demo siparişidir. Gerçek ödeme alınmadı;{" "}
          <span className="font-semibold">{order.email}</span> adresine e-posta gönderilmez.
        </p>
      ) : paid ? (
        <p className="text-15">
          Sipariş bilgileriniz <span className="font-semibold">{order.email}</span> adresine iletilecektir.
        </p>
      ) : (
        <PendingRefresh />
      )}

      {address.length > 0 ? (
        <section aria-labelledby="teslimat-baslik" className="w-full rounded-co border border-line bg-co-panel p-4">
          <h2 id="teslimat-baslik" className="text-15 font-semibold">
            Teslimat Adresi
          </h2>
          <address className="mt-2 text-15 text-co-subtle not-italic">
            {address.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </address>
        </section>
      ) : null}

      <ButtonLink variant="checkout" href="/" className="mt-2">
        Alışverişe devam et
      </ButtonLink>
    </div>
  );

  return (
    <CheckoutShell
      main={main}
      aside={
        <SummaryToggle total={formatTRY(order.totalMinor)} defaultOpen>
          <OrderSummaryPanel
            items={items}
            subtotalMinor={order.subtotalMinor}
            shipping={{ state: "known", minor: order.shippingMinor }}
            discountMinor={order.discountMinor}
            discountCode={order.discountCode}
            totalMinor={order.totalMinor}
          />
        </SummaryToggle>
      }
    />
  );
}
