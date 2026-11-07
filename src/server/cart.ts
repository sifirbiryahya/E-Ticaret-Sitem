import "server-only";
import { z } from "zod";
import { MAX_CART_LINES, MAX_LINE_QTY, type CartLine } from "@/lib/cart";
import { priceCart, type Catalog } from "@/lib/cart-pricing";
import { getDb } from "./db";
import type { CartPriceDTO, VariantOptionsDTO } from "./dto";
import { toImage, toVariant } from "./mappers";

const idSchema = z.string().trim().min(1).max(40);

/** `/api/cart/price` gövdesi. Fazladan alanlar (istemcinin yolladığı "fiyat" vb.) zod tarafından atılır. */
export const cartPriceRequestSchema = z.object({
  lines: z
    .array(
      z.object({
        variantId: idSchema,
        qty: z.number().int().min(1).max(MAX_LINE_QTY),
        upsellOf: idSchema.optional(),
        seenPriceMinor: z.number().int().min(0).max(100_000_000).optional(),
      }),
    )
    .max(MAX_CART_LINES),
});

/**
 * Sepeti DB'den yeniden fiyatlar. İstemciden yalnız `variantId`/`qty`/`upsellOf` alınır; ad, görsel,
 * fiyat, stok, çapraz satış indirimi hep DB'den gelir. Çapraz satış ana varyantı da katalogla yüklenir.
 */
export async function getCartPricing(lines: readonly CartLine[]): Promise<CartPriceDTO> {
  if (lines.length === 0) return priceCart([], new Map());

  const ids = [
    ...new Set(lines.flatMap((line) => (line.upsellOf ? [line.variantId, line.upsellOf] : [line.variantId]))),
  ];
  const rows = await getDb().variant.findMany({
    where: { id: { in: ids } },
    select: {
      id: true,
      sizeLabel: true,
      sku: true,
      stock: true,
      product: {
        select: {
          id: true,
          slug: true,
          name: true,
          colorName: true,
          status: true,
          priceMinor: true,
          listPriceMinor: true,
          upsellProductId: true,
          upsellDiscountPct: true,
          images: { orderBy: { sortOrder: "asc" }, take: 1 },
          variants: {
            orderBy: { sortOrder: "asc" },
            select: { id: true, sizeLabel: true, stock: true },
          },
        },
      },
    },
  });

  const catalog: Catalog = new Map(
    rows.map((row) => [
      row.id,
      {
        id: row.id,
        sizeLabel: row.sizeLabel,
        sku: row.sku,
        stock: row.stock,
        product: {
          id: row.product.id,
          slug: row.product.slug,
          name: row.product.name,
          colorName: row.product.colorName,
          active: row.product.status === "ACTIVE",
          priceMinor: row.product.priceMinor,
          listPriceMinor: row.product.listPriceMinor,
          upsellProductId: row.product.upsellProductId,
          upsellDiscountPct: row.product.upsellDiscountPct,
          image: row.product.images[0] ? toImage(row.product.images[0]) : null,
          sizes: row.product.variants.map((variant) => ({
            variantId: variant.id,
            sizeLabel: variant.sizeLabel,
            stock: variant.stock,
          })),
        },
      },
    ]),
  );

  return priceCart(lines, catalog);
}

const slugSchema = z.string().trim().min(1).max(200);

/** Hızlı "Sepete ekle" paneli için bedenler (yalnız ACTIVE ürün). */
export async function getVariantOptions(slug: string): Promise<VariantOptionsDTO | null> {
  const parsed = slugSchema.safeParse(slug);
  if (!parsed.success) return null;
  const row = await getDb().product.findFirst({
    where: { slug: parsed.data, status: "ACTIVE" },
    select: {
      name: true,
      variants: { orderBy: { sortOrder: "asc" }, select: { id: true, sizeLabel: true, stock: true } },
    },
  });
  if (!row) return null;
  return { productName: row.name, variants: row.variants.map(toVariant) };
}
