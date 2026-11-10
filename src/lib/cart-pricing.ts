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

function effectiveQty(line: CartLine, variant: CatalogVariant): number {
  const requestedQty = Math.min(Math.max(Math.trunc(line.qty), 1), MAX_LINE_QTY);
  return variant.stock <= 0 ? requestedQty : Math.min(requestedQty, variant.stock);
}

/**
 * Çapraz satış indirimi YALNIZ şu koşullarda: (1) satır `upsellOf` ile bir ANA varyanta bağlı, (2) o ana
 * ürünün `upsellProductId`'si bu ürün, (3) ana varyant AYNI sepette çapraz satış olmayan bir satır olarak
 * var ve stokta, (4) bu ana varyanta bağlı indirimli adetlerin toplamı ana satırın adedini aşmıyor.
 * Aksi halde satır normal fiyatlanır. İstemci `upsellOf` uydurarak ya da adet şişirerek indirim alamaz.
 */
function upsellDiscountFor(
  line: CartLine,
  variant: CatalogVariant,
  qty: number,
  catalog: Catalog,
  parentQty: ReadonlyMap<string, number>,
  discountedUsed: Map<string, number>,
): number {
  if (!line.upsellOf) return 0;
  const parent = catalog.get(line.upsellOf);
  if (!parent || !parent.product.active) return 0;
  if (parent.product.upsellProductId !== variant.product.id) return 0;
  const pct = parent.product.upsellDiscountPct ?? 0;
  if (pct <= 0) return 0;
  const allowance = (parentQty.get(line.upsellOf) ?? 0) - (discountedUsed.get(line.upsellOf) ?? 0);
  if (qty > allowance) return 0;
  discountedUsed.set(line.upsellOf, (discountedUsed.get(line.upsellOf) ?? 0) + qty);
  return pct;
}

export function priceCart(lines: readonly CartLine[], catalog: Catalog): CartPriceDTO {
  const priced: PricedLineDTO[] = [];
  const unavailable: CartPriceDTO["unavailable"] = [];

  // Ana (çapraz satış olmayan) satırların geçerli adetleri: indirim hakkının üst sınırı.
  const parentQty = new Map<string, number>();
  for (const line of lines) {
    if (line.upsellOf) continue;
    const variant = catalog.get(line.variantId);
    if (!variant || !variant.product.active || variant.stock <= 0) continue;
    parentQty.set(line.variantId, (parentQty.get(line.variantId) ?? 0) + effectiveQty(line, variant));
  }
  const discountedUsed = new Map<string, number>();

  for (const line of lines) {
    const variant = catalog.get(line.variantId);
    if (!variant || !variant.product.active) {
      unavailable.push({ variantId: line.variantId, upsellOf: line.upsellOf ?? null });
      continue;
    }

    const { product } = variant;
    const requestedQty = Math.min(Math.max(Math.trunc(line.qty), 1), MAX_LINE_QTY);
    const outOfStock = variant.stock <= 0;
    const qty = effectiveQty(line, variant);
    const discountPct = outOfStock ? 0 : upsellDiscountFor(line, variant, qty, catalog, parentQty, discountedUsed);
    const isUpsell = discountPct > 0;
    const unitPriceMinor = isUpsell
      ? applyPercentDiscount(product.priceMinor, discountPct)
      : product.priceMinor;
    // Çapraz satışta indirimsiz fiyat ürünün güncel satış fiyatıdır; normalde liste fiyatı.
    const compareAtUnitPriceMinor = Math.max(
      isUpsell ? product.priceMinor : product.listPriceMinor,
      unitPriceMinor,
    );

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
