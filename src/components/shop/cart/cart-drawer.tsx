"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { Drawer } from "@/components/ui/drawer";
import { useCart } from "@/lib/cart-store";
import { formatTRY } from "@/lib/money";
import { CartEmpty } from "./cart-empty";
import { CartLineItem } from "./cart-line-item";
import { useCartPricing, useCartView } from "./use-cart-view";

/**
 * Sepet çekmecesi (PAGES-SPEC D1–D5, wf-07): başlık + ✕ · satırlar · `ÖDEME ADIMINA GİT` çubuğu ·
 * siyah `Toplam / SEPETE GİT ›` çubuğu · boş durum. Odak tuzağı, Esc, örtü ve scroll kilidi `Drawer`'dan.
 * Header'daki ilk boyama JS'ini şişirmemek için dinamik yüklenir (bkz. `header-actions.tsx`).
 */
export function CartDrawer() {
  const open = useCart((state) => state.drawerOpen);
  const justAdded = useCart((state) => state.justAdded);
  const closeDrawer = useCart((state) => state.closeDrawer);
  const view = useCartView();
  const [announcement, setAnnouncement] = useState("");

  useCartPricing(open);

  // Canlı bölge açılıştan SONRA doldurulur; ekran okuyucu "Sepete eklendi" der.
  useEffect(() => {
    if (!open || !justAdded) {
      const reset = window.setTimeout(() => setAnnouncement(""), 0);
      return () => window.clearTimeout(reset);
    }
    const timer = window.setTimeout(() => setAnnouncement("Sepete eklendi"), 150);
    return () => window.clearTimeout(timer);
  }, [open, justAdded]);

  const hasLines = view.rows.length > 0;
  const barClass =
    "flex h-drawer-bar w-full items-center justify-center gap-2 bg-drawer-bar text-sm font-bold tracking-btn text-drawer-fg uppercase";

  const footer = hasLines ? (
    <>
      {view.blocked ? (
        <button type="button" disabled className={`${barClass} cursor-not-allowed opacity-40`}>
          <Icon name="shield" className="size-5" />
          Ödeme adımına git
        </button>
      ) : (
        <Link href="/odeme" onClick={closeDrawer} className={`${barClass} hover:brightness-95`}>
          <Icon name="shield" className="size-5" />
          Ödeme adımına git
        </Link>
      )}
      <div
        data-surface="dark"
        className="flex h-drawer-total items-center justify-between bg-drawer-fg px-4 text-drawer-bg"
      >
        <p aria-busy={view.pending} aria-live="polite">
          <span className="block text-sm">Toplam</span>
          <span className="block text-xl leading-tight font-bold">{formatTRY(view.subtotalMinor)}</span>
        </p>
        <Link
          href="/sepet"
          onClick={closeDrawer}
          className="inline-flex items-center gap-1 text-16 font-extrabold tracking-btn uppercase hover:underline"
        >
          Sepete git
          <Icon name="chevron-right" className="size-4" />
        </Link>
      </div>
    </>
  ) : null;

  return (
    <Drawer open={open} onClose={closeDrawer} title={`Sepetim ( ${view.badgeCount} )`} footer={footer}>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {hasLines ? (
        <>
          <ul>
            {view.rows.map((row) => (
              <CartLineItem key={row.key} row={row} variant="drawer" onNavigate={closeDrawer} />
            ))}
          </ul>
          {view.status === "error" ? (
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
        </>
      ) : (
        <CartEmpty variant="drawer" onNavigate={closeDrawer} />
      )}
    </Drawer>
  );
}
