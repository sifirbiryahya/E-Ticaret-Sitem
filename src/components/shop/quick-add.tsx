"use client";

import { useEffect, useId, useRef, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useCart } from "@/lib/cart-store";
import { cn } from "@/lib/utils";
import type { ProductCardDTO, VariantOptionsDTO } from "@/server/dto";

type QuickAddProps = {
  product: Pick<ProductCardDTO, "slug" | "name" | "priceMinor" | "soldOut">;
};

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "choose"; options: VariantOptionsDTO }
  | { status: "error" };

// Aynı sayfada tekrar tekrar aynı ürünü sormamak için (sunucu yine her eklemede fiyatı doğrular).
const cache = new Map<string, VariantOptionsDTO>();

/**
 * Ana sayfa kartındaki hızlı "SEPETE EKLE" (REF-YOK, DESIGN-SYSTEM'den türetildi): tıklayınca bedenler
 * `/api/varyantlar`'dan gelir; tek bedenli ürün doğrudan eklenir, değilse küçük beden seçici panel açılır.
 * Beden seçilince sepete eklenir ve çekmece açılır. Fiyat sunucuda yeniden hesaplanır.
 */
export function QuickAdd({ product }: QuickAddProps) {
  const add = useCart((state) => state.add);
  const [state, setState] = useState<State>({ status: "idle" });
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  const open = state.status === "choose" || state.status === "error";

  // Dışarı tıklayınca / Esc ile kapanır; Esc odağı düğmeye geri verir.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setState({ status: "idle" });
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setState({ status: "idle" });
      buttonRef.current?.focus();
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function addVariant(variantId: string) {
    add([{ variantId, seenPriceMinor: product.priceMinor }]);
    setState({ status: "idle" });
  }

  async function onClick() {
    if (open) {
      setState({ status: "idle" });
      return;
    }
    if (state.status === "loading") return;

    let options = cache.get(product.slug);
    if (!options) {
      setState({ status: "loading" });
      try {
        const response = await fetch(`/api/varyantlar?slug=${encodeURIComponent(product.slug)}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        options = (await response.json()) as VariantOptionsDTO;
        cache.set(product.slug, options);
      } catch {
        setState({ status: "error" });
        return;
      }
    }

    const inStock = options.variants.filter((variant) => variant.inStock);
    if (options.variants.length === 1 && inStock.length === 1) {
      addVariant(inStock[0].id);
      return;
    }
    setState({ status: "choose", options });
  }

  return (
    <div ref={rootRef} className="relative mt-px">
      <button
        ref={buttonRef}
        type="button"
        disabled={product.soldOut}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={`Sepete ekle: ${product.name}`}
        onClick={() => void onClick()}
        className={cn(buttonVariants({ variant: "overlay" }))}
      >
        {state.status === "loading" ? <Spinner className="size-4" /> : null}
        SEPETE EKLE
      </button>

      {open ? (
        <div
          id={panelId}
          role="group"
          aria-label={`${product.name} için beden seçin`}
          data-surface="light"
          className="absolute inset-x-0 top-full z-10 border border-drawer-line bg-drawer-bg p-3 text-drawer-fg"
        >
          {state.status === "error" ? (
            <p role="alert" className="text-13">
              Bedenler alınamadı.{" "}
              <button type="button" className="underline" onClick={() => void onClick()}>
                Tekrar dene
              </button>
            </p>
          ) : (
            <>
              <p className="text-13 font-semibold">Beden seçin</p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {state.options.variants.map((variant) => (
                  <li key={variant.id}>
                    <button
                      type="button"
                      disabled={!variant.inStock}
                      onClick={() => addVariant(variant.id)}
                      aria-label={variant.inStock ? variant.sizeLabel : `${variant.sizeLabel} (tükendi)`}
                      className="h-10 min-w-10 border border-drawer-fg px-2 text-13 font-semibold hover:bg-drawer-bar disabled:cursor-not-allowed disabled:border-drawer-line disabled:bg-chip-soldout disabled:text-drawer-fg/40 disabled:line-through"
                    >
                      {variant.sizeLabel}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
