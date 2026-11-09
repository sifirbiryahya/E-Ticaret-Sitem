import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatTRY } from "@/lib/money";
import { ORDER_STATUS_LABEL, getOrderForUser } from "@/server/orders";
import { requireUser } from "@/server/session";

type PageProps = { params: Promise<{ no: string }> };

export const metadata: Metadata = { title: "Sipariş" };

const dateFormat = new Intl.DateTimeFormat("tr-TR", { dateStyle: "long" });

/** Teslimat adresi JSON'u (Faz 10'da yazılır) — bilinmeyen biçimde güvenle yalnız string alanları gösterir. */
function addressLines(value: unknown): string[] {
  if (!value || typeof value !== "object") return [];
  const a = value as Record<string, unknown>;
  const s = (k: string) => (typeof a[k] === "string" ? (a[k] as string) : "");
  return [
    `${s("firstName")} ${s("lastName")}`.trim(),
    s("line1"),
    s("line2"),
    `${s("postalCode")} ${s("district")} / ${s("city")}`.trim(),
    s("phone"),
  ].filter(Boolean);
}

export default async function OrderDetailPage({ params }: PageProps) {
  const { no } = await params;
  // Biçim kontrolü: bozuk %-dizisi (URIError → 500) ve beklenmeyen değerler → 404.
  if (!/^[A-Za-z0-9-]{1,32}$/.test(no)) notFound();
  const number = no;
  const session = await requireUser(`/hesabim/siparis/${encodeURIComponent(number)}`);
  // IDOR: sorgu userId ile sınırlı; başkasının (ya da olmayan) siparişi aynı 404.
  const order = await getOrderForUser(session.user.id, number);
  if (!order) notFound();
  const address = addressLines(order.shippingAddress);

  return (
    <article aria-labelledby="order-title">
      <Link href="/hesabim" className="text-13 text-fg-muted hover:underline">
        ‹ Siparişlerim
      </Link>
      <h2 id="order-title" className="mt-2 text-xl font-bold">
        Sipariş {order.number}
      </h2>
      <p className="mt-1 text-15 text-fg-muted">
        {dateFormat.format(order.createdAt)} · {ORDER_STATUS_LABEL[order.status]}
        {order.trackingNumber ? ` · Takip no: ${order.trackingNumber}` : ""}
      </p>

      <ul className="mt-6 flex flex-col">
        {order.items.map((item) => (
          <li key={item.id} className="flex justify-between gap-4 border-b border-header-line py-3 text-15">
            <span>
              {item.name}
              <span className="block text-13 text-fg-muted">
                {[item.color, item.size].filter(Boolean).join(" / ")} · {item.qty} adet
              </span>
            </span>
            <span className="font-semibold">{formatTRY(item.unitPriceMinor * item.qty)}</span>
          </li>
        ))}
      </ul>

      <dl className="mt-6 ml-auto flex max-w-xs flex-col gap-1 text-15">
        <div className="flex justify-between">
          <dt>Ara Toplam</dt>
          <dd>{formatTRY(order.subtotalMinor)}</dd>
        </div>
        {order.discountMinor > 0 ? (
          <div className="flex justify-between">
            <dt>İndirim</dt>
            <dd>-{formatTRY(order.discountMinor)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between">
          <dt>Kargo</dt>
          <dd>{order.shippingMinor === 0 ? "Ücretsiz" : formatTRY(order.shippingMinor)}</dd>
        </div>
        <div className="flex justify-between text-lg font-bold">
          <dt>Toplam</dt>
          <dd>{formatTRY(order.totalMinor)}</dd>
        </div>
      </dl>

      {address.length > 0 ? (
        <section aria-labelledby="ship-title" className="mt-8">
          <h3 id="ship-title" className="text-15 font-bold">
            Teslimat Adresi
          </h3>
          <address className="mt-2 text-15 not-italic">
            {address.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </address>
        </section>
      ) : null}
    </article>
  );
}
