import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { discountBadgePercent } from "@/lib/pricing";
import type { ImageDTO, ProductCardDTO, VariantDTO } from "./dto";

export const DEFAULT_ACCENT_HEX = "#842215";

/** Kart için gereken en az alan seti (liste, carousel, benzer ürünler). */
export const cardInclude = {
  images: { orderBy: { sortOrder: "asc" }, take: 2 },
  variants: { select: { stock: true, sizeLabel: true } },
  collection: { select: { accentHex: true } },
  category: { select: { slug: true } },
} satisfies Prisma.ProductInclude;

export type CardRow = Prisma.ProductGetPayload<{ include: typeof cardInclude }>;

export function toImage(row: {
  url: string;
  alt: string;
  width: number;
  height: number;
  blurData: string | null;
}): ImageDTO {
  return {
    url: row.url,
    alt: row.alt,
    width: row.width,
    height: row.height,
    blurData: row.blurData,
  };
}

export function toVariant(row: { id: string; sizeLabel: string; stock: number }): VariantDTO {
  return { id: row.id, sizeLabel: row.sizeLabel, stock: row.stock, inStock: row.stock > 0 };
}

export function isSoldOut(variants: readonly { stock: number }[]): boolean {
  return variants.every((variant) => variant.stock <= 0);
}

export function toCard(row: CardRow): ProductCardDTO {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    categorySlug: row.category.slug,
    colorName: row.colorName,
    colorHex: row.colorHex,
    accentHex: row.accentHex ?? row.collection?.accentHex ?? DEFAULT_ACCENT_HEX,
    priceMinor: row.priceMinor,
    listPriceMinor: row.listPriceMinor,
    discountPercent: discountBadgePercent(row.listPriceMinor, row.priceMinor),
    image: row.images[0] ? toImage(row.images[0]) : null,
    hoverImage: row.images[1] ? toImage(row.images[1]) : null,
    ratingAvg: row.ratingAvg ? row.ratingAvg.toNumber() : null,
    ratingCount: row.ratingCount,
    soldOut: isSoldOut(row.variants),
    sizeCount: new Set(row.variants.map((variant) => variant.sizeLabel)).size,
    colorCount: 1,
  };
}
