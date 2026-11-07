"use client";

import { Icon } from "@/components/icons";
import { Button, ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { formatTRY } from "@/lib/money";

type OrderSummaryProps = {
  subtotalMinor: number;
  /** Sunucu cevabı güncel değil: tutar tahmindir (`aria-busy`). */
  pending: boolean;
  /** Tükenmiş satır var → ödeme adımı kapalı. */
  blocked: boolean;
};

/**
 * Sipariş özeti kutusu (PAGES-SPEC C3/C4, ref 08): 1 px çerçeve, `Ara Toplam`, `Toplam`,
 * "Kargo sonraki adımda hesaplanacaktır.", `ALIŞVERİŞİ TAMAMLA ›` ve güven satırları.
 * Kargo ve kupon Faz 10'da; bu adımda Toplam = Ara Toplam.
 */
export function OrderSummary({ subtotalMinor, pending, blocked }: OrderSummaryProps) {
  const trust = [siteConfig.trustItems[0], siteConfig.trustItems[1]];
  return (
    <section aria-labelledby="siparis-ozeti" className="border border-line-strong px-7.5 pt-10 pb-7.5">
      <h2 id="siparis-ozeti" className="text-xl font-bold">
        Sipariş Özeti
      </h2>

      <dl className="mt-5 space-y-2" aria-busy={pending}>
        <div className="flex items-baseline justify-between">
          <dt className="text-15">Ara Toplam</dt>
          <dd className="text-15">{formatTRY(subtotalMinor)}</dd>
        </div>
        <div className="flex items-baseline justify-between">
          <dt className="text-15">Toplam</dt>
          <dd className="text-xl font-bold">{formatTRY(subtotalMinor)}</dd>
        </div>
      </dl>

      <p className="mt-12 text-sm">Kargo sonraki adımda hesaplanacaktır.</p>

      {blocked ? (
        <p role="alert" className="mt-4 text-13 font-medium text-danger">
          Tükenen ürünleri sepetten çıkarın veya başka beden seçin.
        </p>
      ) : null}

      <div className="mt-7 flex justify-center">
        {blocked ? (
          <Button variant="cta-text" disabled>
            Alışverişi tamamla
          </Button>
        ) : (
          <ButtonLink variant="cta-text" href="/odeme">
            Alışverişi tamamla
          </ButtonLink>
        )}
      </div>

      <ul className="mt-9 flex flex-col items-center gap-2.5 text-xs">
        {trust.map((item) => (
          <li key={item.text} className="flex items-center gap-2">
            <Icon name={item.icon} className="size-5" />
            {item.text}
          </li>
        ))}
      </ul>
    </section>
  );
}
