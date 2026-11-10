import Image from "next/image";
import Link from "next/link";
import { formatTRY } from "@/lib/money";

export type SummaryItem = {
  key: string;
  imageUrl: string | null;
  name: string;
  /** "Siyah / XS" */
  variant: string;
  qty: number;
  lineTotalMinor: number;
  /** Satır uyarısı (fiyat güncellendi, adet güncellendi, tükendi). */
  notice?: string | null;
  /** Sunucu cevabı henüz yok: tutar yerine iskelet. */
  loading?: boolean;
};

export type ShippingDisplay = { state: "pending" } | { state: "known"; minor: number };

type OrderSummaryPanelProps = {
  items: readonly SummaryItem[];
  subtotalMinor: number;
  shipping: ShippingDisplay;
  discountMinor: number;
  discountCode?: string | null;
  totalMinor: number;
  /** Tutarlar tahmindir (sunucu cevabı bekleniyor). */
  busy?: boolean;
  /** Satır fiyatları henüz yok: tutarlar yerine "…" gösterilir (₺ 0.00 yanıp sönmesin). */
  loading?: boolean;
};

/**
 * Sağ özet paneli (wf-09 K5, ref 11): satır (görsel + adet rozeti + ad + `Siyah / XS` + fiyat),
 * Ara Toplam, Kargo, İndirim, **Toplam**; altta yasal bağlantılar. Sunucu bileşeni uyumlu (hook yok):
 * ödeme akışı ve teşekkür sayfası aynı paneli kullanır. "powered by" referanstadır, bizde gösterilmez.
 */
export function OrderSummaryPanel({
  items,
  subtotalMinor,
  shipping,
  discountMinor,
  discountCode,
  totalMinor,
  busy = false,
  loading = false,
}: OrderSummaryPanelProps) {
  return (
    <section aria-labelledby="ozet-baslik" className="flex flex-col px-5 pt-6 pb-8 lg:min-h-[calc(100dvh-var(--spacing-co-header))] lg:px-0 lg:pt-18.5">
      <h2 id="ozet-baslik" className="sr-only">
        Sipariş özeti
      </h2>

      <ul className="flex flex-col gap-4 pb-10">
        {items.map((item) => (
          <li key={item.key} className="flex items-start gap-6.75 pl-2.5">
            <div className="relative h-co-thumb-h w-cart-thumb-w shrink-0">
              {item.imageUrl ? (
                <Image
                  src={item.imageUrl}
                  alt=""
                  fill
                  sizes="43px"
                  className="rounded-box border border-line object-cover"
                />
              ) : (
                <div className="size-full rounded-box border border-line bg-co-bg" aria-hidden="true" />
              )}
              <span className="absolute -top-2.5 -right-5 inline-flex size-5 items-center justify-center rounded-pill bg-co-primary text-11 font-semibold text-fg">
                <span className="sr-only">Adet: </span>
                {item.qty}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-13 leading-snug font-semibold">{item.name}</p>
              {item.variant ? <p className="mt-1 text-13 text-co-subtle">{item.variant}</p> : null}
              {item.notice ? (
                <p role="status" className="mt-1 text-13 font-medium text-co-danger">
                  {item.notice}
                </p>
              ) : null}
            </div>
            <p className="shrink-0 text-13 whitespace-nowrap" aria-busy={item.loading || undefined}>
              {item.loading ? "…" : formatTRY(item.lineTotalMinor)}
            </p>
          </li>
        ))}
      </ul>

      <dl className="border-t border-line" aria-busy={busy}>
        <div className="flex items-baseline justify-between border-b border-line py-6.5 text-15 text-co-subtle">
          <dt>Ara Toplam</dt>
          <dd className="text-co-primary">{loading ? "…" : formatTRY(subtotalMinor)}</dd>
        </div>
        <div className="flex items-baseline justify-between py-4 text-15 text-co-subtle">
          <dt>Kargo</dt>
          <dd className={shipping.state === "pending" ? "text-co-subtle" : "text-co-primary"}>
            {shipping.state === "pending" ? "Sonraki adımda" : shipping.minor === 0 ? "Ücretsiz" : formatTRY(shipping.minor)}
          </dd>
        </div>
        {discountMinor > 0 ? (
          <div className="flex items-baseline justify-between pb-4 text-15 text-co-subtle">
            <dt>{discountCode ? `İndirim (${discountCode})` : "İndirim"}</dt>
            <dd className="text-co-primary">
              −{loading ? "…" : formatTRY(discountMinor)}
            </dd>
          </div>
        ) : null}
        <div className="flex items-baseline justify-between border-t border-line pt-4 text-xl font-semibold">
          <dt>Toplam</dt>
          <dd className="font-bold">{loading ? "…" : formatTRY(totalMinor)}</dd>
        </div>
      </dl>

      <nav aria-label="Yasal bağlantılar" className="mt-auto pt-12 text-13 text-co-subtle lg:pb-4">
        <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1">
          <li>
            <Link href="/mesafeli-satis-sozlesmesi" className="hover:underline" target="_blank" rel="noopener">
              Mesafeli Satış Sözleşmesi
            </Link>
          </li>
          <li>
            <Link href="/on-bilgilendirme-formu" className="hover:underline" target="_blank" rel="noopener">
              Ön Bilgilendirme Formu
            </Link>
          </li>
        </ul>
      </nav>
    </section>
  );
}
