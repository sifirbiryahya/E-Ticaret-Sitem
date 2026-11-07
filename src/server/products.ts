import "server-only";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { countFacets } from "@/lib/facets";
import { MAX_PAGES, PAGE_SIZE, SORT_OPTIONS, type SortOption } from "@/lib/listing";
import { applyPercentDiscount } from "@/lib/pricing";
import { slugify } from "@/lib/slug";
import { getDb } from "./db";
import type {
  ColorSiblingDTO,
  FacetsDTO,
  ProductCardDTO,
  ProductDetailDTO,
  ProductListDTO,
  UpsellDTO,
} from "./dto";
import {
  DEFAULT_ACCENT_HEX,
  cardInclude,
  isSoldOut,
  toCard,
  toImage,
  toVariant,
} from "./mappers";

export { SORT_OPTIONS, type SortOption } from "@/lib/listing";

const MAX_LIMIT = 48;
/** `?sayfa=n` ile sunucuda tek seferde basılabilecek en çok ürün (n ≤ MAX_PAGES). */
const MAX_LIST_LIMIT = PAGE_SIZE * MAX_PAGES;

const filterSchema = z.object({
  categorySlug: z.string().trim().min(1).max(100).optional(),
  collectionSlug: z.string().trim().min(1).max(100).optional(),
  q: z.string().trim().max(100).optional(),
  sizes: z.array(z.string().trim().min(1).max(20)).max(20).default([]),
  colors: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
});

const listSchema = filterSchema.extend({
  sort: z.enum(SORT_OPTIONS).default("yeni"),
  cursor: z.string().trim().min(1).max(100).optional(),
  limit: z.number().int().min(1).max(MAX_LIST_LIMIT).default(PAGE_SIZE),
});

export type ProductFilters = z.input<typeof filterSchema>;
export type GetProductsParams = z.input<typeof listSchema>;

/** Kök slug'ı + tüm alt dalların id'leri (kategori ağacı küçüktür; bellekte dolaşılır). */
async function categoryTreeIds(slug: string): Promise<string[]> {
  const all = await getDb().category.findMany({ select: { id: true, slug: true, parentId: true } });
  const root = all.find((category) => category.slug === slug);
  if (!root) return [];
  const ids = [root.id];
  for (let i = 0; i < ids.length; i += 1) {
    for (const child of all) if (child.parentId === ids[i]) ids.push(child.id);
  }
  return ids;
}

async function collectionTreeIds(slug: string): Promise<string[]> {
  const all = await getDb().collection.findMany({
    where: { isActive: true },
    select: { id: true, slug: true, parentId: true },
  });
  const root = all.find((collection) => collection.slug === slug);
  if (!root) return [];
  const ids = [root.id];
  for (let i = 0; i < ids.length; i += 1) {
    for (const child of all) if (child.parentId === ids[i]) ids.push(child.id);
  }
  return ids;
}

/** Aksan duyarsız (`unaccent`) + yazım toleranslı (`pg_trgm`) ad araması; migrasyondaki indeksi kullanır. */
async function searchProductIds(q: string): Promise<string[]> {
  const term = q.replace(/[\\%_]/g, " ").trim();
  if (!term) return [];
  const rows = await getDb().$queryRaw<{ id: string }[]>`
    SELECT id FROM "Product"
    WHERE status = 'ACTIVE'
      AND (
        lower(immutable_unaccent(name)) LIKE '%' || lower(immutable_unaccent(${term}::text)) || '%'
        OR lower(immutable_unaccent(${term}::text)) <% lower(immutable_unaccent(name))
      )
    LIMIT 500
  `;
  return rows.map((row) => row.id);
}

type BaseFilters = z.output<typeof filterSchema>;

/** `withVariantFilters=false`: facet sayımı için beden/renk seçimi hariç taban küme. */
async function buildWhere(
  filters: BaseFilters,
  withVariantFilters: boolean,
): Promise<Prisma.ProductWhereInput | null> {
  const and: Prisma.ProductWhereInput[] = [{ status: "ACTIVE" }];

  if (filters.categorySlug) {
    const ids = await categoryTreeIds(filters.categorySlug);
    if (ids.length === 0) return null;
    and.push({ categoryId: { in: ids } });
  }
  if (filters.collectionSlug) {
    const ids = await collectionTreeIds(filters.collectionSlug);
    if (ids.length === 0) return null;
    and.push({ collectionId: { in: ids } });
  }
  if (filters.q) {
    const ids = await searchProductIds(filters.q);
    if (ids.length === 0) return null;
    and.push({ id: { in: ids } });
  }
  if (withVariantFilters) {
    if (filters.sizes.length > 0) {
      and.push({ variants: { some: { sizeLabel: { in: filters.sizes }, stock: { gt: 0 } } } });
    }
    if (filters.colors.length > 0) {
      // URL renk slug'ı (`siyah`) → DB ad değeri ("Siyah"); bilinmeyen slug boş sonuç verir.
      const rows = await getDb().product.findMany({
        where: { status: "ACTIVE", colorName: { not: null } },
        distinct: ["colorName"],
        select: { colorName: true },
      });
      const wanted = new Set(filters.colors.map((color) => slugify(color)));
      const names = rows
        .map((row) => row.colorName)
        .filter((name): name is string => name !== null && wanted.has(slugify(name)));
      and.push({ colorName: { in: names } });
    }
  }
  return { AND: and };
}

function orderByFor(sort: SortOption): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case "fiyat-artan":
      return [{ priceMinor: "asc" }, { id: "asc" }];
    case "fiyat-azalan":
      return [{ priceMinor: "desc" }, { id: "asc" }];
    case "cok-satan": // MVP: satış verisi yok → değerlendirme adedi vekil ölçüt
      return [{ ratingCount: "desc" }, { id: "asc" }];
    default:
      return [{ createdAt: "desc" }, { id: "asc" }];
  }
}

const EMPTY_LIST: ProductListDTO = { items: [], nextCursor: null, total: 0 };

/** İmleç tabanlı sayfalama; yalnız ACTIVE ürünler. */
export async function getProducts(params: GetProductsParams = {}): Promise<ProductListDTO> {
  const parsed = listSchema.parse(params);
  const where = await buildWhere(parsed, true);
  if (!where) return EMPTY_LIST;

  const db = getDb();
  const [rows, total] = await Promise.all([
    db.product.findMany({
      where,
      include: cardInclude,
      orderBy: orderByFor(parsed.sort),
      take: parsed.limit + 1,
      ...(parsed.cursor ? { cursor: { id: parsed.cursor }, skip: 1 } : {}),
    }),
    db.product.count({ where }),
  ]);

  const hasMore = rows.length > parsed.limit;
  const page = hasMore ? rows.slice(0, parsed.limit) : rows;

  // Renk kardeşleri (aynı groupKey) → kart alt satırında "2 Renk 10 Beden".
  const groupKeys = [...new Set(page.map((row) => row.groupKey).filter((key): key is string => key !== null))];
  const groupCounts = new Map<string, number>();
  if (groupKeys.length > 0) {
    const groups = await db.product.groupBy({
      by: ["groupKey"],
      where: { groupKey: { in: groupKeys }, status: "ACTIVE" },
      _count: { _all: true },
    });
    for (const group of groups) {
      if (group.groupKey) groupCounts.set(group.groupKey, group._count._all);
    }
  }

  return {
    items: page.map((row) => ({
      ...toCard(row),
      colorCount: row.groupKey ? (groupCounts.get(row.groupKey) ?? 1) : 1,
    })),
    nextCursor: hasMore ? page[page.length - 1].id : null,
    total,
  };
}

/** Beden (stokta olan) ve renk sayıları. Seçili beden/renk filtreleri sayıma katılmaz. */
export async function getFacets(params: ProductFilters = {}): Promise<FacetsDTO> {
  const parsed = filterSchema.parse(params);
  const where = await buildWhere(parsed, false);
  if (!where) return { sizes: [], colors: [] };

  const rows = await getDb().product.findMany({
    where,
    select: {
      id: true,
      colorName: true,
      colorHex: true,
      variants: { select: { sizeLabel: true, stock: true } },
    },
  });
  return countFacets(rows);
}

const detailInclude = {
  ...cardInclude,
  images: { orderBy: { sortOrder: "asc" } },
  variants: { orderBy: { sortOrder: "asc" } },
  category: { select: { slug: true, name: true, parent: { select: { slug: true, name: true } } } },
  collection: { select: { slug: true, name: true, accentHex: true } },
} satisfies Prisma.ProductInclude;

const slugSchema = z.string().trim().min(1).max(200);

export async function getProductBySlug(slug: string): Promise<ProductDetailDTO | null> {
  const parsedSlug = slugSchema.safeParse(slug);
  if (!parsedSlug.success) return null;

  const db = getDb();
  const row = await db.product.findFirst({
    where: { slug: parsedSlug.data, status: "ACTIVE" },
    include: detailInclude,
  });
  if (!row) return null;

  const [siblings, upsellRow] = await Promise.all([
    row.groupKey
      ? db.product.findMany({
          where: { groupKey: row.groupKey, status: "ACTIVE", id: { not: row.id } },
          include: cardInclude,
          orderBy: { createdAt: "asc" },
        })
      : Promise.resolve([]),
    row.upsellProductId
      ? db.product.findFirst({
          where: { id: row.upsellProductId, status: "ACTIVE" },
          include: { ...cardInclude, variants: { orderBy: { sortOrder: "asc" } } },
        })
      : Promise.resolve(null),
  ]);

  const colorSiblings: ColorSiblingDTO[] = siblings.map((sibling) => ({
    slug: sibling.slug,
    colorName: sibling.colorName,
    colorHex: sibling.colorHex,
    image: sibling.images[0] ? toImage(sibling.images[0]) : null,
    soldOut: isSoldOut(sibling.variants),
  }));

  let upsell: UpsellDTO | null = null;
  if (upsellRow && row.upsellDiscountPct) {
    upsell = {
      product: toCard(upsellRow),
      variants: upsellRow.variants.map(toVariant),
      discountPct: row.upsellDiscountPct,
      upsellPriceMinor: applyPercentDiscount(upsellRow.priceMinor, row.upsellDiscountPct),
    };
  }

  return {
    ...toCard(row),
    accentHex: row.accentHex ?? row.collection?.accentHex ?? DEFAULT_ACCENT_HEX,
    descriptionHtml: row.descriptionHtml,
    features: row.features,
    sizeNote: row.sizeNote,
    images: row.images.map(toImage),
    variants: row.variants.map(toVariant),
    category: {
      slug: row.category.slug,
      name: row.category.name,
      parent: row.category.parent,
    },
    collection: row.collection ? { slug: row.collection.slug, name: row.collection.name } : null,
    colorSiblings,
    upsell,
  };
}

export async function getFeatured(limit = 8): Promise<ProductCardDTO[]> {
  const take = z.number().int().min(1).max(MAX_LIMIT).parse(limit);
  const rows = await getDb().product.findMany({
    where: { status: "ACTIVE", isFeatured: true },
    include: cardInclude,
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    take,
  });
  return rows.map(toCard);
}

/** Aynı kategoriden, yetmezse aynı üst kategorinin kardeşlerinden; kendisi hariç. */
export async function getRelated(productId: string, limit = 8): Promise<ProductCardDTO[]> {
  const take = z.number().int().min(1).max(MAX_LIMIT).parse(limit);
  const db = getDb();
  const current = await db.product.findUnique({
    where: { id: productId },
    select: { categoryId: true, category: { select: { parentId: true } } },
  });
  if (!current) return [];

  const order: Prisma.ProductOrderByWithRelationInput[] = [{ ratingCount: "desc" }, { id: "asc" }];
  const same = await db.product.findMany({
    where: { status: "ACTIVE", categoryId: current.categoryId, id: { not: productId } },
    include: cardInclude,
    orderBy: order,
    take,
  });
  if (same.length >= take || !current.category.parentId) return same.map(toCard);

  const more = await db.product.findMany({
    where: {
      status: "ACTIVE",
      id: { notIn: [productId, ...same.map((row) => row.id)] },
      category: { parentId: current.category.parentId },
    },
    include: cardInclude,
    orderBy: order,
    take: take - same.length,
  });
  return [...same, ...more].map(toCard);
}
