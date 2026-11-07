import { MAX_LINE_QTY, type CartLine } from "@/lib/cart";
import { applyPercentDiscount, computeTotals } from "@/lib/pricing";
import type { CartIssue, CartPriceDTO, ImageDTO, PricedLineDTO } from "@/server/dto";

/**
 * Sepet fiyatlama (saf, testli). Sunucu DB'den bir `CatalogVariant` haritası kurar ve buraya verir;
 * istemciden gelen HİÇBİR tutar kullanılmaz (`seenPriceMinor` yalnız "fiyat değişti" uyarısıdır).
 */

export type CatalogVariant = {
  id: string;
  sizeLabel: string;
  sku: string;
  stock: number;
  product: {
    id: string;
    slug: string;
    name: string;
    colorName: string | null;
    /** Yalnız `ACTIVE` ürünler sepete girebilir. */
    active: boolean;
    priceMinor: number;
    listPriceMinor: number;
    upsellProductId: string | null;
    upsellDiscountPct: number | null;
    image: ImageDTO | null;
    sizes: { variantId: string; sizeLabel: string; stock: number }[];
  };
};

export type Catalog = ReadonlyMap<string, CatalogVariant>;

/**
 * Çapraz satış indirimi YALNIZ şu koşulda: satır `upsellOf` ile bir ANA varyanta bağlı VE o ana
 * ürünün `upsellProductId`'si bu ürün. İstemci `upsellOf` uydurarak indirim alamaz.
 */
function upsellDiscountFor(line: CartLine, variant: CatalogVariant, catalog: Catalog): number {
  if (!line.upsellOf) return 0;
  const parent = catalog.get(line.upsellOf);
  if (!parent || !parent.product.active) return 0;
  if (parent.product.upsellProductId !== variant.product.id) return 0;
  return parent.product.upsellDiscountPct ?? 0;
}

export function priceCart(lines: readonly CartLine[], catalog: Catalog): CartPriceDTO {
  const priced: PricedLineDTO[] = [];
  const unavailable: CartPriceDTO["unavailable"] = [];

  for (const line of lines) {
    const variant = catalog.get(line.variantId);
    if (!variant || !variant.product.active) {
      unavailable.push({ variantId: line.variantId, upsellOf: line.upsellOf ?? null });
      continue;
    }

    const { product } = variant;
    const discountPct = upsellDiscountFor(line, variant, catalog);
    const isUpsell = discountPct > 0;
    const unitPriceMinor = isUpsell
      ? applyPercentDiscount(product.priceMinor, discountPct)
      : product.priceMinor;
    // Çapraz satışta indirimsiz fiyat ürünün güncel satış fiyatıdır; normalde liste fiyatı.
    const compareAtUnitPriceMinor = Math.max(
      isUpsell ? product.priceMinor : product.listPriceMinor,
      unitPriceMinor,
    );

    const requestedQty = Math.min(Math.max(Math.trunc(line.qty), 1), MAX_LINE_QTY);
    const outOfStock = variant.stock <= 0;
    const qty = outOfStock ? requestedQty : Math.min(requestedQty, variant.stock);

    let issue: CartIssue | null = null;
    if (outOfStock) issue = "OUT_OF_STOCK";
    else if (qty < requestedQty) issue = "QTY_REDUCED";
    else if (line.seenPriceMinor !== undefined && line.seenPriceMinor !== unitPriceMinor) {
      issue = "PRICE_CHANGED";
    }

    priced.push({
      variantId: variant.id,
      upsellOf: line.upsellOf ?? null,
      isUpsell,
      upsellDiscountPct: discountPct,
      slug: product.slug,
      name: product.name,
      image: product.image,
      colorName: product.colorName,
      sizeLabel: variant.sizeLabel,
      sku: variant.sku,
      requestedQty,
      qty,
      stock: variant.stock,
      unitPriceMinor,
      compareAtUnitPriceMinor,
      lineTotalMinor: outOfStock ? 0 : unitPriceMinor * qty,
      issue,
      sizes: product.sizes.map((size) => ({
        variantId: size.variantId,
        sizeLabel: size.sizeLabel,
        inStock: size.stock > 0,
      })),
    });
  }

  const purchasable = priced.filter((line) => line.issue !== "OUT_OF_STOCK");
  const { subtotalMinor } = computeTotals({
    lines: purchasable.map((line) => ({ unitPriceMinor: line.unitPriceMinor, qty: line.qty })),
  });

  return {
    lines: priced,
    unavailable,
    subtotalMinor,
    itemCount: purchasable.reduce((sum, line) => sum + line.qty, 0),
    blocked: priced.some((line) => line.issue === "OUT_OF_STOCK"),
  };
}
