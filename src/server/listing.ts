import "server-only";
import { z } from "zod";
import { getDb } from "./db";
import type { ListingContextDTO, ProductCardDTO } from "./dto";
import { getProducts } from "./products";

const slugSchema = z.string().trim().min(1).max(100);

/** Kategori sayfası bağlamı (başlık, yerleşim, görsel oranı); yoksa null. */
export async function getCategoryContext(slug: string): Promise<ListingContextDTO | null> {
  const parsed = slugSchema.safeParse(slug);
  if (!parsed.success) return null;
  const row = await getDb().category.findUnique({
    where: { slug: parsed.data },
    select: {
      slug: true,
      name: true,
      layout: true,
      imageAspect: true,
      parent: { select: { slug: true, name: true } },
    },
  });
  if (!row) return null;
  return {
    kind: "category",
    slug: row.slug,
    title: row.name,
    layout: row.layout,
    imageAspect: row.imageAspect,
    parent: row.parent,
  };
}

/** Koleksiyon sayfası bağlamı: filtre sütunlu (SIDEBAR), 2:3 görsel (REF-YOK, türetildi). */
export async function getCollectionContext(slug: string): Promise<ListingContextDTO | null> {
  const parsed = slugSchema.safeParse(slug);
  if (!parsed.success) return null;
  const row = await getDb().collection.findFirst({
    where: { slug: parsed.data, isActive: true },
    select: { slug: true, name: true, parent: { select: { slug: true, name: true } } },
  });
  if (!row) return null;
  return {
    kind: "collection",
    slug: row.slug,
    title: row.name,
    layout: "SIDEBAR",
    imageAspect: "PORTRAIT",
    parent: row.parent,
  };
}

export const SUGGESTION_LIMIT = 8;
export const MIN_QUERY_LENGTH = 2;

/** Arama paneli: en çok 8 ürün + toplam sonuç adedi. Aksan duyarsız (ı/i, ş/s…) — `getProducts` aramasıyla aynı. */
export async function getSearchSuggestions(
  q: string,
): Promise<{ items: ProductCardDTO[]; total: number }> {
  const term = q.trim();
  if (term.length < MIN_QUERY_LENGTH) return { items: [], total: 0 };
  const result = await getProducts({ q: term, limit: SUGGESTION_LIMIT, sort: "cok-satan" });
  return { items: result.items, total: result.total };
}
