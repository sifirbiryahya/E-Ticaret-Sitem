"use client";

import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Select, Switch } from "@/components/ui/field";
import { formatTRY } from "@/lib/money";
import type { UpsellDTO } from "@/server/dto";
import { ShopImage } from "../shop-image";

type UpsellBoxProps = {
  upsell: UpsellDTO;
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  variantId: string;
  onVariantChange: (variantId: string) => void;
  /** Anahtar açıkken beden seçilmeden ekleme denendi. */
  showError: boolean;
  /** Kutunun altı: "Toplam" satırı (ref 06/07'de kutunun içinde). */
  children?: ReactNode;
};

/**
 * Çapraz satış kutusu (PAGES-SPEC P6, ref 06): 1 px `card-border` (radius 4) dış kutu, iç boşluk 24,
 * içte beyaz `card` (radius 8). Sol sütun: küçük görsel + beden listesi; sağ sütun: ad + anahtar,
 * rozet, eski/yeni fiyat. Anahtar kapalı başlar. Gösterim amaçlıdır; fiyat sunucuda yeniden hesaplanır.
 */
export function UpsellBox({
  upsell,
  enabled,
  onEnabledChange,
  variantId,
  onVariantChange,
  showError,
  children,
}: UpsellBoxProps) {
  const { product, variants, discountPct, upsellPriceMinor } = upsell;
  const available = variants.some((variant) => variant.inStock);

  return (
    <section aria-label="Çapraz satış" className="rounded-box border border-card-border p-6">
      <h2 className="text-2xl font-medium">{`Birlikte Al, %${discountPct} İndirim!`}</h2>
      <div className="mt-3 rounded-inner bg-card p-3 text-drawer-fg" data-surface="light">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2">
          <div className="relative size-20 border border-card-border bg-co-bg">
            {product.image ? (
              <ShopImage image={product.image} alt="" fill sizes="80px" className="object-cover" />
            ) : null}
          </div>

          <div className="flex min-w-0 flex-col items-start gap-2">
            <div className="flex w-full items-start justify-between gap-2">
              <p className="min-w-0 text-sm leading-snug">{product.name}</p>
              <Switch
                label={`${product.name} ürününü de ekle`}
                checked={enabled}
                disabled={!available}
                onChange={(event) => onEnabledChange(event.target.checked)}
              />
            </div>
            <Badge variant="accent">{`%${discountPct}`}</Badge>
            <p className="flex flex-col leading-tight">
              <span className="sr-only">Eski fiyat</span>
              <del className="text-15 text-drawer-fg/70">{formatTRY(product.priceMinor)}</del>
              <span className="sr-only">Yeni fiyat</span>
              <ins className="text-17 font-bold no-underline">{formatTRY(upsellPriceMinor)}</ins>
            </p>
          </div>

          {available ? (
            <div className="col-start-1 w-25">
              <p className="mb-1 text-13 text-drawer-fg/70" aria-hidden="true">
                Beden
              </p>
              <Select
                label={`${product.name} bedeni`}
                variant="compact"
                value={variantId}
                onChange={(event) => onVariantChange(event.target.value)}
                placeholder="Seçin"
                error={enabled && showError && !variantId ? "Beden seçin" : undefined}
                options={variants.map((variant) => ({
                  value: variant.id,
                  label: variant.inStock ? variant.sizeLabel : `${variant.sizeLabel} (tükendi)`,
                  disabled: !variant.inStock,
                }))}
              />
            </div>
          ) : (
            <p className="col-span-2 text-13 text-drawer-fg/70">Tükendi</p>
          )}
        </div>
      </div>

      <div aria-live="polite">
        {enabled ? (
          <p className="mt-3 flex items-start gap-2 text-13 text-fg-muted">
            <Icon name="info" className="mt-0.5 size-4" />
            İncelediğiniz ürün ile birlikte bu ürün eklenecektir!
          </p>
        ) : null}
      </div>

      {children ? <div className="mt-4">{children}</div> : null}
    </section>
  );
}
