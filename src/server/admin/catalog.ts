import "server-only";
import { diffFields } from "@/lib/admin/audit-diff";
import {
  type CategoryData,
  type CollectionData,
  wouldCreateCycle,
} from "@/lib/admin/catalog-schema";
import { writeAudit } from "../audit";
import { getDb } from "../db";

/** Yönetim koleksiyon + kategori yönetimi. Çağıran `requireAdmin()` yapmış olmalı. Silme yok (pasifleştirilir). */

export type SaveResult = { ok: true; id: string } | { ok: false; errors: Record<string, string> };

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: unknown }).code === "P2002";
}

/* ── Koleksiyonlar ─────────────────────────────────────────────── */

export async function listAdminCollections() {
  const rows = await getDb().collection.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      sortOrder: true,
      isActive: true,
      parentId: true,
      _count: { select: { products: true } },
    },
  });
  const names = new Map(rows.map((row) => [row.id, row.name]));
  return rows.map((row) => ({ ...row, parentName: row.parentId ? (names.get(row.parentId) ?? null) : null }));
}

export async function getAdminCollection(id: string) {
  return getDb().collection.findUnique({
    where: { id },
    select: {
      id: true,
      slug: true,
      name: true,
      accentHex: true,
      sortOrder: true,
      isActive: true,
      parentId: true,
      tileImage: true,
      wordmark: true,
    },
  });
}

export async function getCollectionParentOptions(excludeId?: string) {
  const rows = await getDb().collection.findMany({
    where: excludeId ? { id: { not: excludeId } } : {},
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true },
  });
  return rows.map((row) => ({ value: row.id, label: row.name }));
}

export async function saveCollection(actorId: string, id: string | null, data: CollectionData): Promise<SaveResult> {
  try {
    return await getDb().$transaction(async (tx): Promise<SaveResult> => {
      const existing = id ? await tx.collection.findUnique({ where: { id } }) : null;
      if (id && !existing) return { ok: false, errors: { _: "Koleksiyon bulunamadı." } };

      const slugOwner = await tx.collection.findUnique({ where: { slug: data.slug }, select: { id: true } });
      if (slugOwner && slugOwner.id !== id) return { ok: false, errors: { slug: "Bu adres başka bir koleksiyonda kullanılıyor." } };

      if (data.parentId) {
        const all = await tx.collection.findMany({ select: { id: true, parentId: true } });
        const parents = new Map(all.map((row) => [row.id, row.parentId]));
        if (!parents.has(data.parentId)) return { ok: false, errors: { parentId: "Üst koleksiyon bulunamadı." } };
        if (id && wouldCreateCycle(id, data.parentId, parents)) {
          return { ok: false, errors: { parentId: "Bir koleksiyon kendisinin ya da alt öğesinin altına taşınamaz." } };
        }
      }

      if (!existing) {
        const created = await tx.collection.create({ data, select: { id: true } });
        await writeAudit(tx, {
          actorId,
          action: "collection.create",
          entity: "Collection",
          entityId: created.id,
          diff: { created: { name: data.name, slug: data.slug } },
        });
        return { ok: true, id: created.id };
      }
      await tx.collection.update({ where: { id: existing.id }, data });
      await writeAudit(tx, {
        actorId,
        action: "collection.update",
        entity: "Collection",
        entityId: existing.id,
        diff: diffFields(
          {
            name: existing.name,
            slug: existing.slug,
            accentHex: existing.accentHex,
            parentId: existing.parentId,
            sortOrder: existing.sortOrder,
            isActive: existing.isActive,
            tileImage: existing.tileImage,
            wordmark: existing.wordmark,
          },
          data,
        ),
      });
      return { ok: true, id: existing.id };
    });
  } catch (error) {
    if (isUniqueViolation(error)) return { ok: false, errors: { slug: "Bu adres başka bir koleksiyonda kullanılıyor." } };
    throw error;
  }
}

/* ── Kategoriler ───────────────────────────────────────────────── */

export type CategoryRow = {
  id: string;
  slug: string;
  name: string;
  depth: number;
  layout: "SIDEBAR" | "WIDE";
  imageAspect: "SQUARE" | "PORTRAIT";
  sortOrder: number;
  productCount: number;
};

/** Ağaç sırasıyla (ebeveyn → çocuklar, kardeşler `sortOrder`'a göre) düz liste. */
export async function listAdminCategories(): Promise<CategoryRow[]> {
  const rows = await getDb().category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      parentId: true,
      layout: true,
      imageAspect: true,
      sortOrder: true,
      _count: { select: { products: true } },
    },
  });
  const children = new Map<string | null, typeof rows>();
  for (const row of rows) {
    const key = row.parentId && rows.some((r) => r.id === row.parentId) ? row.parentId : null;
    children.set(key, [...(children.get(key) ?? []), row]);
  }
  const out: CategoryRow[] = [];
  const walk = (parentId: string | null, depth: number, seen: Set<string>) => {
    for (const row of children.get(parentId) ?? []) {
      if (seen.has(row.id)) continue;
      seen.add(row.id);
      out.push({
        id: row.id,
        slug: row.slug,
        name: row.name,
        depth,
        layout: row.layout,
        imageAspect: row.imageAspect,
        sortOrder: row.sortOrder,
        productCount: row._count.products,
      });
      walk(row.id, depth + 1, seen);
    }
  };
  walk(null, 0, new Set());
  return out;
}

export async function getAdminCategory(id: string) {
  return getDb().category.findUnique({
    where: { id },
    select: { id: true, slug: true, name: true, parentId: true, layout: true, imageAspect: true, sortOrder: true },
  });
}

export async function getCategoryParentOptions(excludeId?: string) {
  const rows = await listAdminCategories();
  return rows
    .filter((row) => row.id !== excludeId)
    .map((row) => ({ value: row.id, label: `${"— ".repeat(row.depth)}${row.name}` }));
}

export async function saveCategory(actorId: string, id: string | null, data: CategoryData): Promise<SaveResult> {
  try {
    return await getDb().$transaction(async (tx): Promise<SaveResult> => {
      const existing = id ? await tx.category.findUnique({ where: { id } }) : null;
      if (id && !existing) return { ok: false, errors: { _: "Kategori bulunamadı." } };

      const slugOwner = await tx.category.findUnique({ where: { slug: data.slug }, select: { id: true } });
      if (slugOwner && slugOwner.id !== id) return { ok: false, errors: { slug: "Bu adres başka bir kategoride kullanılıyor." } };

      if (data.parentId) {
        const all = await tx.category.findMany({ select: { id: true, parentId: true } });
        const parents = new Map(all.map((row) => [row.id, row.parentId]));
        if (!parents.has(data.parentId)) return { ok: false, errors: { parentId: "Üst kategori bulunamadı." } };
        if (id && wouldCreateCycle(id, data.parentId, parents)) {
          return { ok: false, errors: { parentId: "Bir kategori kendisinin ya da alt öğesinin altına taşınamaz." } };
        }
      }

      if (!existing) {
        const created = await tx.category.create({ data, select: { id: true } });
        await writeAudit(tx, {
          actorId,
          action: "category.create",
          entity: "Category",
          entityId: created.id,
          diff: { created: { name: data.name, slug: data.slug } },
        });
        return { ok: true, id: created.id };
      }
      await tx.category.update({ where: { id: existing.id }, data });
      await writeAudit(tx, {
        actorId,
        action: "category.update",
        entity: "Category",
        entityId: existing.id,
        diff: diffFields(
          {
            name: existing.name,
            slug: existing.slug,
            parentId: existing.parentId,
            layout: existing.layout,
            imageAspect: existing.imageAspect,
            sortOrder: existing.sortOrder,
          },
          data,
        ),
      });
      return { ok: true, id: existing.id };
    });
  } catch (error) {
    if (isUniqueViolation(error)) return { ok: false, errors: { slug: "Bu adres başka bir kategoride kullanılıyor." } };
    throw error;
  }
}
