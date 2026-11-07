"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChipGroup } from "@/components/ui/chip-group";
import { Price } from "@/components/ui/price";
import { Rating } from "@/components/ui/rating";
import { siteConfig } from "@/config/site";
import type { CartLineInput } from "@/lib/cart";
import { useCart } from "@/lib/cart-store";
import { formatTRY } from "@/lib/money";
import { pdpTotal } from "@/lib/pdp-total";
import { cn } from "@/lib/utils";
import type { ProductDetailDTO } from "@/server/dto";
import { UpsellBox } from "./upsell-box";

type BuyBoxProps = {
  product: ProductDetailDTO;
};

type Intent = "cart" | "buy";

/**
 * PDP bilgi paneli (PAGES-SPEC P3–P9). Tek durum kaynağı: seçili beden, çapraz satış anahtarı
 * ve upsell bedeni. Sepet `useCart` store'udur; fiyat/stok istemciden güvenilmez,
 * sunucu (`/api/cart/price`, ödeme öncesi yine) `variantId`'lerden yeniden hesaplar.
 */
export function BuyBox({ product }: BuyBoxProps) {
  const router = useRouter();
  const addToCart = useCart((state) => state.add);

  const [variantId, setVariantId] = useState<string | null>(null);
  const [upsellOn, setUpsellOn] = useState(false);
  const [upsellVariantId, setUpsellVariantId] = useState("");
  const [attempts, setAttempts] = useState(0); // "Beden seçin" denemesi; titreme animasyonunu yeniden tetikler
  const [stickyVisible, setStickyVisible] = useState(false);

  const sizeRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);

  const upsell = product.upsell;
  const soldOut = product.soldOut || product.variants.every((variant) => !variant.inStock);
  const missingSize = attempts > 0 && !variantId;
  const missingUpsellSize = attempts > 0 && upsellOn && !upsellVariantId;

  const total = pdpTotal({
    priceMinor: product.priceMinor,
    listPriceMinor: product.listPriceMinor,
    upsell:
      upsell && upsellOn
        ? { listMinor: upsell.product.priceMinor, priceMinor: upsell.upsellPriceMinor }
        : null,
  });

  // Mobil sabit çubuk: ana butonlar ya da footer ekranda değilken görünür (REF-YOK).
  useEffect(() => {
    const actions = actionsRef.current;
    if (!actions || typeof IntersectionObserver === "undefined") return;
    const footer = document.querySelector("footer");
    let actionsVisible = true;
    let footerVisible = false;
    const update = () => setStickyVisible(!actionsVisible && !footerVisible);
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === actions) actionsVisible = entry.isIntersecting;
        else footerVisible = entry.isIntersecting;
      }
      update();
    });
    observer.observe(actions);
    if (footer) observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  function submit(intent: Intent) {
    if (soldOut) return;
    if (!variantId || (upsell && upsellOn && !upsellVariantId)) {
      setAttempts((n) => n + 1);
      sizeRef.current?.scrollIntoView({ block: "center" });
      return;
    }
    // Çapraz satış satırı ana varyanta bağlanır (ana silinirse o da gider). `seenPriceMinor`
    // yalnız "fiyat değişti" uyarısı içindir; tutarı sunucu belirler.
    const items: CartLineInput[] = [{ variantId, seenPriceMinor: product.priceMinor }];
    if (upsell && upsellOn) {
      items.push({
        variantId: upsellVariantId,
        upsellOf: variantId,
        seenPriceMinor: upsell.upsellPriceMinor,
      });
    }
    addToCart(items, { openDrawer: intent === "cart" });
    if (intent === "buy") router.push("/odeme");
  }

  const sizeOptions = product.variants.map((variant) => ({
    value: variant.id,
    label: variant.sizeLabel,
    soldOut: !variant.inStock,
  }));

  // Çapraz satış varken kutunun içinde (ref 06/07), yokken fiyatın altında.
  const totalRow = (
    <div className="flex items-center justify-between gap-3" aria-live="polite">
      <p className="text-base font-semibold">{total.label}</p>
      <div className="flex items-center gap-2">
        {total.badgePercent > 0 ? <Badge variant="discount-danger">{`%${total.badgePercent}`}</Badge> : null}
        <p className="flex flex-col items-end leading-tight">
          {total.compareAtMinor ? <del className="text-15 text-fg-muted">{formatTRY(total.compareAtMinor)}</del> : null}
          <span className="text-lg font-bold">{formatTRY(total.totalMinor)}</span>
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col">
      <p className="text-base font-bold">{siteConfig.name}</p>
      <h1 className="mt-1 text-xl font-normal">{product.name}</h1>

      {product.ratingCount > 0 && product.ratingAvg !== null ? (
        <a href="#yorumlar" className="mt-2 inline-flex self-start" aria-label={`${product.ratingCount} değerlendirme, yorumlara git`}>
          <Rating value={product.ratingAvg} count={product.ratingCount} parenthesized={false} />
        </a>
      ) : null}

      <Price
        minor={product.priceMinor}
        compareAtMinor={product.listPriceMinor}
        size="pdp"
        className="mt-4"
      />

      {product.colorSiblings.length > 0 ? (
        <div className="mt-5">
          <p className="text-15">
            Renk: <span className="font-semibold">{product.colorName ?? ""}</span>
          </p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {[
              { slug: product.slug, colorName: product.colorName, colorHex: product.colorHex, current: true },
              ...product.colorSiblings.map((sibling) => ({ ...sibling, current: false })),
            ].map((color) => (
              <li key={color.slug}>
                <Link
                  href={`/urun/${color.slug}`}
                  aria-label={`Renk: ${color.colorName ?? "diğer"}`}
                  aria-current={color.current ? "page" : undefined}
                  className={cn(
                    "block size-9 border p-0.5",
                    color.current ? "border-fg" : "border-surface-line hover:border-fg-muted",
                  )}
                >
                  <span
                    className="block size-full"
                    style={{ backgroundColor: color.colorHex ?? "var(--color-surface-2)" }}
                  />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div ref={sizeRef} className="mt-5 scroll-mt-header">
        <p id="beden-etiketi" className="text-15">
          Beden
        </p>
        <div key={attempts} className={cn("mt-2", missingSize && "animate-shake")}>
          <ChipGroup
            options={sizeOptions}
            value={variantId}
            onValueChange={setVariantId}
            aria-labelledby="beden-etiketi"
          />
        </div>
        <p role="alert" className="mt-2 min-h-5 text-13 text-danger">
          {missingSize ? "Beden seçin" : ""}
        </p>
      </div>

      {upsell ? (
        <div className="mt-3">
          <UpsellBox
            upsell={upsell}
            enabled={upsellOn}
            onEnabledChange={setUpsellOn}
            variantId={upsellVariantId}
            onVariantChange={setUpsellVariantId}
            showError={missingUpsellSize}
          >
            {totalRow}
          </UpsellBox>
        </div>
      ) : (
        <div className="mt-5">{totalRow}</div>
      )}

      <div ref={actionsRef} className="mt-4 flex flex-col gap-2.5">
        <Button variant="accent-dark" disabled={soldOut} onClick={() => submit("cart")}>
          {soldOut ? "Tükendi" : "Sepete ekle"}
        </Button>
        <Button variant="accent" disabled={soldOut} onClick={() => submit("buy")}>
          Hemen al
        </Button>
      </div>

      <ul className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <li className="flex items-center gap-2">
          <Icon name="truck" className="size-7" />
          {siteConfig.trustItems[1].text}
        </li>
        <li className="flex items-center gap-2">
          <Icon name="check" className="size-7" />
          {`${siteConfig.name} Özel Tasarımı`}
        </li>
      </ul>

      {!soldOut ? (
        <div
          className={cn(
            "fixed inset-x-0 bottom-0 z-(--z-header) border-t border-header-line bg-bg p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-transform lg:hidden",
            stickyVisible ? "translate-y-0" : "pointer-events-none translate-y-full",
          )}
          aria-hidden={!stickyVisible}
          inert={!stickyVisible}
        >
          <Button variant="accent-dark" onClick={() => submit("cart")}>
            Sepete ekle
          </Button>
        </div>
      ) : null}
    </div>
  );
}
