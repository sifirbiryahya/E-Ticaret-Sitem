"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { IconButton } from "@/components/ui/icon-button";
import { Select } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { useCart } from "@/lib/cart-store";
import { formatTRY } from "@/lib/money";
import { cn } from "@/lib/utils";
import { ShopImage } from "../shop-image";
import { QtyStepper } from "./qty-stepper";
import type { CartRow, CartRowNotice } from "./use-cart-view";

type CartLineItemProps = {
  row: CartRow;
  /** `drawer` açık yüzey (görsel 43×60) · `page` koyu yüzey (görsel 54×80). */
  variant: "drawer" | "page";
  /** Bağlantıya tıklanınca (çekmeceyi kapatmak için). */
  onNavigate?: () => void;
};

const NOTICE_TEXT: Record<CartRowNotice, string> = {
  OUT_OF_STOCK: "Bu beden tükendi. Sepetten çıkarın ya da başka beden seçin.",
  QTY_REDUCED: "Stok sınırlı olduğu için adet güncellendi.",
  PRICE_CHANGED: "Ürün fiyatı güncellendi.",
};

/**
 * Sepet satırı (PAGES-SPEC C2/D2): görsel · ad · `Fiyat:` · `Ürün Kodu · Renk · Beden` · `Adet − n +` ·
 * çöp · satır toplamı · "Düzenle" (beden değiştirme). Tutarlar yalnız sunucu cevabından gelir.
 */
export function CartLineItem({ row, variant, onNavigate }: CartLineItemProps) {
  const { line, priced, notice } = row;
  const setQty = useCart((state) => state.setQty);
  const remove = useCart((state) => state.remove);
  const replaceVariant = useCart((state) => state.replaceVariant);
  const [editing, setEditing] = useState(false);
  const editId = useId();

  const light = variant === "drawer";
  const muted = light ? "text-drawer-fg/60" : "text-fg-muted";
  const thumb = light
    ? "w-cart-thumb-w h-cart-thumb-h"
    : "w-cart-thumb-page-w h-cart-thumb-page-h";

  // Ayırıcı: sepet sayfasında `--color-line`, çekmecede `--color-drawer-line`.
  const rowClass = cn(
    "flex border-b",
    light
      ? "gap-cart-gap-drawer border-drawer-line pb-5 pl-cart-inset-drawer"
      : "gap-cart-gap-page border-line pb-6 pl-cart-inset-page",
  );

  if (!priced) {
    // Sunucu cevabı gelene dek: boyutlar sabit → yerleşim kaymaz.
    return (
      <li className={cn(rowClass, "pt-4")} aria-busy="true">
        <Skeleton tone={light ? "light" : "dark"} className={cn("shrink-0", thumb)} />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton tone={light ? "light" : "dark"} className="h-4 w-3/4" />
          <Skeleton tone={light ? "light" : "dark"} className="h-3.5 w-1/3" />
          <Skeleton tone={light ? "light" : "dark"} className="h-3.5 w-1/2" />
        </div>
      </li>
    );
  }

  const href = `/urun/${priced.slug}`;
  const soldOut = notice === "OUT_OF_STOCK";
  const sizeOptions = priced.sizes
    .filter((size) => size.inStock || size.variantId === line.variantId)
    .map((size) => ({
      value: size.variantId,
      label: size.sizeLabel,
      disabled: !size.inStock && size.variantId !== line.variantId,
    }));

  return (
    <li className={rowClass}>
      <Link
        href={href}
        onClick={onNavigate}
        tabIndex={-1}
        aria-hidden="true"
        className={cn("relative block shrink-0 overflow-hidden bg-surface-2", thumb)}
      >
        {priced.image ? (
          <ShopImage image={priced.image} alt="" fill sizes="54px" className="object-cover" />
        ) : null}
      </Link>

      <div className="relative min-w-0 flex-1">
        <h3 className={cn("min-w-0 pr-8 leading-snug", light ? "text-sm font-medium" : "text-15")}>
          <Link href={href} onClick={onNavigate} className="hover:underline">
            {priced.name}
          </Link>
        </h3>
        {/* Mutlak konum: 44 px'lik dokunma alanı satır yüksekliğini şişirmez (ref: çöp ad ile aynı hizada). */}
        <IconButton
          aria-label={`${priced.name} ürününü sepetten çıkar`}
          className="absolute -top-2.5 -right-2.5"
          onClick={() => remove(line.variantId, line.upsellOf)}
        >
          <Icon name="trash" className="size-4" />
        </IconButton>

        <p className={cn("mt-1 text-13", muted)}>
          Fiyat:{" "}
          {priced.compareAtUnitPriceMinor > priced.unitPriceMinor ? (
            <del className="mr-1">{formatTRY(priced.compareAtUnitPriceMinor)}</del>
          ) : null}
          <span className={light ? "text-drawer-fg" : "text-fg"}>
            {formatTRY(priced.unitPriceMinor)}
          </span>
          {priced.isUpsell ? (
            <span className="ml-2 font-semibold">{`Birlikte Al %${priced.upsellDiscountPct}`}</span>
          ) : null}
        </p>

        <p className={cn("mt-1 flex flex-wrap gap-x-3 text-13", muted)}>
          {/* Çekmecede ürün kodu yok (ref 07 / wf-07 D2); yalnız /sepet satırında. */}
          {light ? null : <span>Ürün Kodu: {priced.sku}</span>}
          {priced.colorName ? (
            <span>
              Renk: <span className={light ? "text-drawer-fg" : "text-fg"}>{priced.colorName}</span>
            </span>
          ) : null}
          <span>
            Beden: <span className={cn("font-semibold", light ? "text-drawer-fg" : "text-fg")}>{priced.sizeLabel}</span>
          </span>
        </p>

        <div className="flex items-center justify-between gap-2">
          {soldOut ? (
            <span className={cn("text-13", muted)}>Adet: {line.qty}</span>
          ) : (
            <QtyStepper
              qty={line.qty}
              stock={priced.stock}
              name={priced.name}
              tone={light ? "muted-light" : "muted"}
              onChange={(qty) => setQty(line.variantId, qty, line.upsellOf)}
            />
          )}
          <p className={cn("text-13 font-bold", soldOut && "line-through opacity-60")}>
            {formatTRY(priced.unitPriceMinor * line.qty)}
          </p>
        </div>

        {notice ? (
          <p role="status" className="mt-1 text-13 font-medium text-danger">
            {NOTICE_TEXT[notice]}
          </p>
        ) : null}

        <div className="mt-1 flex justify-end">
          <button
            type="button"
            aria-expanded={editing}
            aria-controls={editId}
            onClick={() => setEditing((open) => !open)}
            className="text-13 underline"
          >
            {editing ? "Vazgeç" : "Düzenle"}
          </button>
        </div>

        {editing ? (
          <div id={editId} className="mt-2 flex flex-col gap-2">
            <Select
              label={`${priced.name} bedeni`}
              variant="compact"
              className="w-full max-w-40"
              value={line.variantId}
              options={sizeOptions}
              onChange={(event) => {
                replaceVariant(line.variantId, event.target.value, line.upsellOf);
                setEditing(false);
              }}
            />
            <Link
              href={href}
              onClick={onNavigate}
              className={cn("text-13 underline", muted)}
            >
              Rengi değiştirmek için ürün sayfasına git
            </Link>
          </div>
        ) : null}
      </div>
    </li>
  );
}
