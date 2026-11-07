"use client";

import { useEffect } from "react";
import { Container } from "@/components/ui/container";
import { Loading } from "@/components/ui/spinner";
import { useCart } from "@/lib/cart-store";
import { CartEmpty } from "./cart-empty";
import { CartLineItem } from "./cart-line-item";
import { OrderSummary } from "./order-summary";
import { useCartPricing, useCartView } from "./use-cart-view";

/**
 * `/sepet` (PAGES-SPEC C1–C4, ref 08): solda satırlar, sağda yapışkan özet kutusu; <1024'te alt alta
 * (REF-YOK, türetildi). Sayfa açılışında ve satırlar değişince sunucuda fiyat/stok yeniden doğrulanır.
 */
export function CartPageView() {
  const view = useCartView();
  useCartPricing(true);

  // Sayfadan ayrılırken satır uyarıları temizlenir.
  useEffect(() => () => useCart.getState().dismissNotices(), []);

  const hasLines = view.rows.length > 0;

  return (
    <Container className="px-cart-gutter pt-8 pb-16">
      <h1 className="text-2xl font-bold">{view.hydrated ? `Sepetim ( ${view.badgeCount} )` : "Sepetim"}</h1>

      {!view.hydrated ? (
        <Loading className="min-h-60" />
      ) : view.empty ? (
        <CartEmpty variant="page" />
      ) : (
        <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1fr)_var(--container-cart-summary)] lg:gap-10">
          <div>
            <ul>
              {view.rows.map((row) => (
                <CartLineItem key={row.key} row={row} variant="page" />
              ))}
            </ul>
            {view.status === "error" && hasLines ? (
              <div role="alert" className="py-4 text-13">
                <p className="font-medium text-danger">Sepet bilgileri alınamadı.</p>
                <button
                  type="button"
                  className="mt-1 underline"
                  onClick={() => void useCart.getState().refreshPrice()}
                >
                  Tekrar dene
                </button>
              </div>
            ) : null}
          </div>
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <OrderSummary
              subtotalMinor={view.subtotalMinor}
              pending={view.pending}
              blocked={view.blocked}
            />
          </aside>
        </div>
      )}
    </Container>
  );
}
