import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { formatTRY } from "@/lib/money";
import { ORDER_STATUS_LABEL, listOrdersForUser } from "@/server/orders";
import { requireUser } from "@/server/session";

const dateFormat = new Intl.DateTimeFormat("tr-TR", { dateStyle: "long" });

export default async function OrdersPage() {
  const session = await requireUser("/hesabim");
  const orders = await listOrdersForUser(session.user.id);

  if (orders.length === 0) {
    return (
      <section aria-labelledby="orders-title" className="flex flex-col items-start gap-4">
        <h2 id="orders-title" className="text-xl font-bold">
          Siparişlerim
        </h2>
        <p className="text-15 text-fg-muted">Henüz siparişiniz yok.</p>
        <ButtonLink href="/" variant="inverse" className="max-w-xs">
          Alışverişe başla
        </ButtonLink>
      </section>
    );
  }

  return (
    <section aria-labelledby="orders-title">
      <h2 id="orders-title" className="text-xl font-bold">
        Siparişlerim
      </h2>
      <ul className="mt-4 flex flex-col">
        {orders.map((order) => (
          <li key={order.number} className="border-b border-header-line">
            <Link
              href={`/hesabim/siparis/${encodeURIComponent(order.number)}`}
              className="grid grid-cols-2 gap-x-4 gap-y-1 py-4 sm:grid-cols-[1fr_1fr_1fr_auto]"
            >
              <span className="text-15 font-semibold">{order.number}</span>
              <span className="text-15 text-fg-muted">{dateFormat.format(order.createdAt)}</span>
              <span className="text-15">{ORDER_STATUS_LABEL[order.status]}</span>
              <span className="text-15 font-bold sm:text-right">
                {formatTRY(order.totalMinor)}{" "}
                <span className="font-light text-fg-muted">({order.itemCount} ürün)</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
