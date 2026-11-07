/**
 * Facet sayım mantığı (saf). DB sorgusu satırları getirir, sayım burada yapılır.
 * Beden sayısı = o bedenden STOKTA varyantı olan ürün sayısı (ürün başına bir kez).
 */

import { slugify } from "./slug";

export type FacetVariantRow = { sizeLabel: string; stock: number };

export type FacetProductRow = {
  id: string;
  colorName: string | null;
  colorHex: string | null;
  variants: readonly FacetVariantRow[];
};

export type SizeFacet = { value: string; count: number };
/** `slug`: URL değeri (`?renk=siyah`); `name`: görünen ad / DB değeri. */
export type ColorFacet = { name: string; slug: string; hex: string | null; count: number };
export type Facets = { sizes: SizeFacet[]; colors: ColorFacet[] };

const LETTER_SIZES = ["XXS", "XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL", "6XL"];

/** Harfli bedenler (XS…6XL) → sayısal/aralıklı ("40-46", "7") → "Std"/diğer. */
export function sizeSortKey(label: string): [number, number, string] {
  const normalized = label.trim().toUpperCase().replace("XXXL", "3XL").replace("XXL", "2XL");
  const letterIndex = LETTER_SIZES.indexOf(normalized);
  if (letterIndex !== -1) return [0, letterIndex, normalized];

  const numeric = /^(\d+(?:[.,]\d+)?)/.exec(normalized);
  if (numeric) return [1, Number(numeric[1].replace(",", ".")), normalized];

  return [2, 0, normalized];
}

export function compareSizes(a: string, b: string): number {
  const [groupA, rankA, textA] = sizeSortKey(a);
  const [groupB, rankB, textB] = sizeSortKey(b);
  return groupA - groupB || rankA - rankB || textA.localeCompare(textB, "tr");
}

export function countFacets(products: readonly FacetProductRow[]): Facets {
  const sizeCounts = new Map<string, number>();
  const colorCounts = new Map<string, ColorFacet>();

  for (const product of products) {
    const inStock = new Set(
      product.variants.filter((variant) => variant.stock > 0).map((variant) => variant.sizeLabel),
    );
    for (const size of inStock) {
      sizeCounts.set(size, (sizeCounts.get(size) ?? 0) + 1);
    }

    if (product.colorName) {
      const existing = colorCounts.get(product.colorName);
      if (existing) existing.count += 1;
      else {
        colorCounts.set(product.colorName, {
          name: product.colorName,
          slug: slugify(product.colorName),
          hex: product.colorHex,
          count: 1,
        });
      }
    }
  }

  return {
    sizes: [...sizeCounts]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => compareSizes(a.value, b.value)),
    colors: [...colorCounts.values()].sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name, "tr"),
    ),
  };
}
