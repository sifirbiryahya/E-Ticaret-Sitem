import "server-only";
import type { Prisma, ProductStatus } from "@/generated/prisma/client";
import { diffFields, diffVariants } from "@/lib/admin/audit-diff";
import { ADMIN_PAGE_SIZE, LOW_STOCK_THRESHOLD } from "@/lib/admin/constants";
import type { ProductData } from "@/lib/admin/product-schema";
import { resolveStock } from "@/lib/admin/stock";
import { htmlToText, sanitizeDescription } from "@/lib/sanitize";
import { writeAudit } from "../audit";
import { getDb } from "../db";

/**
 * Yönetim ürün okuma/yazma. Çağıran `requireAdmin()` yapmış olmalı. Her yazma tek `$transaction` içinde
 * değişiklik + AuditLog. Fiyat kuruş (Int); açıklama kayıtta `sanitizeDescription`'dan geçer.
 */

export type AdminProductListQuery = {
  q: string;
  status: ProductStatus | null;
  lowStock: boolean;
  page: number;
};

export type AdminProductRow = {
  id: string;
  name: string;
  slug: string;
  status: ProductStatus;
  priceMinor: number;
  listPriceMinor: number;
  categoryName: string;
  imageUrl: string | null;
  imageAlt: string | null;
  totalStock: number;
  lowStockSizes: number;
  updatedAt: Date;
};

export async function listAdminProducts(query: AdminProductListQuery): Promise<{
  rows: AdminProductRow[];
  total: number;
}> {
  const where: Prisma.ProductWhereInput = {
    ...(query.status ? { status: query.status } : {}),
    ...(query.lowStock ? { variants: { some: { stock: { lte: LOW_STOCK_THRESHOLD } } } } : {}),
    ...(query.q
      ? {
          OR: [
            { name: { contains: query.q, mode: "insensitive" } },
            { slug: { contains: query.q, mode: "insensitive" } },
            { variants: { some: { sku: { contains: query.q, mode: "insensitive" } } } },
          ],
        }
      : {}),
  };
  const db = getDb();
  const [total, products] = await Promise.all([
    db.product.count({ where }),
    db.product.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
      skip: (query.page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        priceMinor: true,
        listPriceMinor: true,
        updatedAt: true,
        category: { select: { name: true } },
        images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true, alt: true } },
        variants: { select: { stock: true } },
      },
    }),
  ]);
  return {
    total,
    rows: products.map((product) => ({
      id: product.id,
      name: product.name,
      slug: product.slug,
      status: product.status,
      priceMinor: product.priceMinor,
      listPriceMinor: product.listPriceMinor,
      categoryName: product.category.name,
      imageUrl: product.images[0]?.url ?? null,
      imageAlt: product.images[0]?.alt ?? null,
      totalStock: product.variants.reduce((sum, variant) => sum + variant.stock, 0),
      lowStockSizes: product.variants.filter((variant) => variant.stock <= LOW_STOCK_THRESHOLD).length,
      updatedAt: product.updatedAt,
    })),
  };
}

export async function getAdminProduct(id: string) {
  return getDb().product.findUnique({
    where: { id },
    select: {
      id: true,
      slug: true,
      name: true,
      status: true,
      isFeatured: true,
      updatedAt: true,
      categoryId: true,
      collectionId: true,
      groupKey: true,
      colorName: true,
      colorHex: true,
      accentHex: true,
      listPriceMinor: true,
      priceMinor: true,
      descriptionHtml: true,
      features: true,
      sizeNote: true,
      upsellProductId: true,
      upsellDiscountPct: true,
      variants: {
        orderBy: { sortOrder: "asc" },
        select: { id: true, sizeLabel: true, sku: true, stock: true },
      },
      images: {
        orderBy: { sortOrder: "asc" },
        select: { id: true, url: true, alt: true, width: true, height: true, blurData: true },
      },
    },
  });
}

export type ProductFormOptions = {
  categories: { id: string; label: string }[];
  collections: { id: string; label: string }[];
  upsellCandidates: { id: string; label: string }[];
};

/** Form seçenekleri: kategori "Ebeveyn › Alt" etiketiyle; çapraz satış adayı = yayındaki ürünler. */
export async function getProductFormOptions(excludeProductId?: string): Promise<ProductFormOptions> {
  const db = getDb();
  const [categories, collections, upsell] = await Promise.all([
    db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true, parentId: true } }),
    db.collection.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true } }),
    db.product.findMany({
      where: { status: "ACTIVE", ...(excludeProductId ? { id: { not: excludeProductId } } : {}) },
      orderBy: { name: "asc" },
      take: 500,
      select: { id: true, name: true },
    }),
  ]);
  const byId = new Map(categories.map((category) => [category.id, category]));
  const label = (id: string): string => {
    const category = byId.get(id);
    if (!category) return "";
    return category.parentId && byId.has(category.parentId)
      ? `${label(category.parentId)} › ${category.name}`
      : category.name;
  };
  return {
    categories: categories.map((category) => ({ id: category.id, label: label(category.id) })),
    collections: collections.map((collection) => ({ id: collection.id, label: collection.name })),
    upsellCandidates: upsell.map((product) => ({ id: product.id, label: product.name })),
  };
}

export type SaveProductResult =
  | { ok: true; id: string; slug: string }
  | { ok: false; errors: Record<string, string> };

class ValidationFailure extends Error {
  constructor(readonly errors: Record<string, string>) {
    super("validation");
  }
}

function descriptionOrNull(html: string): string | null {
  const clean = sanitizeDescription(html);
  return htmlToText(clean).trim() === "" ? null : clean;
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: unknown }).code === "P2002";
}

/**
 * Oluştur (`id = null`) ya da güncelle. Başvurular (kategori, koleksiyon, çapraz satış), slug/SKU benzersizliği
 * ve siparişte geçen bedenin silinmesi transaction içinde denetlenir; ihlal `errors` ile döner (kısmi yazım yok).
 */
export async function saveProduct(
  actorId: string,
  id: string | null,
  data: ProductData,
): Promise<SaveProductResult> {
  try {
    return await getDb().$transaction(async (tx): Promise<SaveProductResult> => {
      const errors: Record<string, string> = {};

      if (!(await tx.category.findUnique({ where: { id: data.categoryId }, select: { id: true } }))) {
        errors.categoryId = "Kategori bulunamadı.";
      }
      if (data.collectionId && !(await tx.collection.findUnique({ where: { id: data.collectionId }, select: { id: true } }))) {
        errors.collectionId = "Koleksiyon bulunamadı.";
      }
      if (data.upsellProductId) {
        if (data.upsellProductId === id) {
          errors.upsellProductId = "Ürün kendisini çapraz satış olarak seçemez.";
        } else {
          const target = await tx.product.findUnique({ where: { id: data.upsellProductId }, select: { status: true } });
          if (!target) errors.upsellProductId = "Çapraz satış ürünü bulunamadı.";
          else if (target.status !== "ACTIVE") errors.upsellProductId = "Çapraz satış ürünü yayında olmalı.";
        }
      }

      const slugOwner = await tx.product.findUnique({ where: { slug: data.slug }, select: { id: true } });
      if (slugOwner && slugOwner.id !== id) errors.slug = "Bu adres (slug) başka bir üründe kullanılıyor.";

      const skuOwners = await tx.variant.findMany({
        where: { sku: { in: data.variants.map((variant) => variant.sku) } },
        select: { id: true, sku: true, productId: true },
      });
      for (const owner of skuOwners) {
        if (owner.productId === id) continue;
        const index = data.variants.findIndex((variant) => variant.sku === owner.sku);
        errors[`variants.${index}.sku`] = "Bu SKU başka bir üründe kullanılıyor.";
      }

      const existing = id
        ? await tx.product.findUnique({
            where: { id },
            select: {
              id: true,
              slug: true,
              name: true,
              status: true,
              isFeatured: true,
              categoryId: true,
              collectionId: true,
              groupKey: true,
              colorName: true,
              colorHex: true,
              accentHex: true,
              listPriceMinor: true,
              priceMinor: true,
              descriptionHtml: true,
              features: true,
              sizeNote: true,
              upsellProductId: true,
              upsellDiscountPct: true,
              variants: { select: { id: true, sizeLabel: true, sku: true, stock: true } },
              images: { orderBy: { sortOrder: "asc" }, select: { id: true, url: true, alt: true } },
            },
          })
        : null;
      if (id && !existing) return { ok: false, errors: { _: "Ürün bulunamadı." } };

      // Formdan gelen varyant id'leri bu ürüne ait olmalı (başka ürünün bedenini ele geçirme yok).
      const ownedVariantIds = new Set(existing?.variants.map((variant) => variant.id) ?? []);
      data.variants.forEach((variant, index) => {
        if (variant.id && !ownedVariantIds.has(variant.id)) errors[`variants.${index}.sizeLabel`] = "Geçersiz beden satırı.";
      });

      // Mevcut bedenlerde stok FARK olarak uygulanır (form açıkken olan satışlar ezilmesin; bkz. lib/admin/stock.ts).
      const stockById = new Map(existing?.variants.map((variant) => [variant.id, variant.stock]) ?? []);
      const resolvedStock = new Map<number, number>();
      data.variants.forEach((variant, index) => {
        const current = variant.id ? stockById.get(variant.id) : undefined;
        if (!variant.id || current === undefined) return;
        const resolved = resolveStock(current, variant.stock, variant.originalStock);
        if (resolved.ok) resolvedStock.set(index, resolved.stock);
        else errors[`variants.${index}.stock`] = resolved.message;
      });

      // Siparişte geçen beden silinemez (sipariş kalemi variantId taşır); stoğu 0 yapılabilir.
      const keptIds = new Set(data.variants.flatMap((variant) => (variant.id ? [variant.id] : [])));
      const removed = (existing?.variants ?? []).filter((variant) => !keptIds.has(variant.id));
      if (removed.length > 0) {
        const used = await tx.orderItem.findFirst({
          where: { variantId: { in: removed.map((variant) => variant.id) } },
          select: { sizeSnapshot: true },
        });
        if (used) {
          errors.variants = `"${used.sizeSnapshot}" bedeni siparişlerde geçtiği için silinemez; stoğunu 0 yapın.`;
        }
      }

      if (Object.keys(errors).length > 0) throw new ValidationFailure(errors);

      const scalar = {
        slug: data.slug,
        name: data.name,
        status: data.status,
        isFeatured: data.isFeatured,
        categoryId: data.categoryId,
        collectionId: data.collectionId,
        groupKey: data.groupKey,
        colorName: data.colorName,
        colorHex: data.colorHex,
        accentHex: data.accentHex,
        listPriceMinor: data.listPriceMinor,
        priceMinor: data.priceMinor,
        descriptionHtml: descriptionOrNull(data.descriptionHtml),
        features: data.features,
        sizeNote: data.sizeNote,
        upsellProductId: data.upsellProductId,
        upsellDiscountPct: data.upsellDiscountPct,
      };
      const imageRows = data.images.map((image, index) => ({
        url: image.url,
        alt: image.alt,
        width: image.width,
        height: image.height,
        blurData: image.blurData,
        sortOrder: index,
      }));

      if (!existing) {
        const created = await tx.product.create({
          data: {
            ...scalar,
            variants: {
              create: data.variants.map((variant, index) => ({
                sizeLabel: variant.sizeLabel,
                sku: variant.sku,
                stock: variant.stock,
                sortOrder: index,
              })),
            },
            images: { create: imageRows },
          },
          select: { id: true, slug: true },
        });
        await writeAudit(tx, {
          actorId,
          action: "product.create",
          entity: "Product",
          entityId: created.id,
          diff: {
            created: { name: data.name, slug: data.slug, status: data.status, priceMinor: data.priceMinor },
            variants: data.variants.length,
            images: data.images.length,
          },
        });
        return { ok: true, id: created.id, slug: created.slug };
      }

      await tx.product.update({ where: { id: existing.id }, data: scalar });

      // Önce silinenler (SKU/beden adı çakışması çözülsün), sonra güncelle, sonra ekle.
      if (removed.length > 0) {
        await tx.variant.deleteMany({ where: { id: { in: removed.map((variant) => variant.id) } } });
      }
      for (const [index, variant] of data.variants.entries()) {
        if (variant.id) {
          const current = stockById.get(variant.id) ?? 0;
          const target = resolvedStock.get(index) ?? current;
          const updated = await tx.variant.update({
            where: { id: variant.id },
            // Atomik fark: arada gelen satış bu güncellemeyle çakışsa bile kaybolmaz.
            data: {
              sizeLabel: variant.sizeLabel,
              sku: variant.sku,
              sortOrder: index,
              ...(target !== current ? { stock: { increment: target - current } } : {}),
            },
            select: { stock: true },
          });
          if (updated.stock < 0) {
            throw new ValidationFailure({ [`variants.${index}.stock`]: "Stok bu arada değişti; formu yenileyip tekrar deneyin." });
          }
        }
      }
      for (const [index, variant] of data.variants.entries()) {
        if (!variant.id) {
          await tx.variant.create({
            data: {
              productId: existing.id,
              sizeLabel: variant.sizeLabel,
              sku: variant.sku,
              stock: variant.stock,
              sortOrder: index,
            },
          });
        }
      }
      await tx.productImage.deleteMany({ where: { productId: existing.id } });
      if (imageRows.length > 0) {
        await tx.productImage.createMany({ data: imageRows.map((row) => ({ ...row, productId: existing.id })) });
      }

      const before = {
        slug: existing.slug,
        name: existing.name,
        status: existing.status,
        isFeatured: existing.isFeatured,
        categoryId: existing.categoryId,
        collectionId: existing.collectionId,
        groupKey: existing.groupKey,
        colorName: existing.colorName,
        colorHex: existing.colorHex,
        accentHex: existing.accentHex,
        listPriceMinor: existing.listPriceMinor,
        priceMinor: existing.priceMinor,
        descriptionHtml: existing.descriptionHtml,
        features: existing.features,
        sizeNote: existing.sizeNote,
        upsellProductId: existing.upsellProductId,
        upsellDiscountPct: existing.upsellDiscountPct,
      };
      const fields = diffFields(before, scalar) ?? {};
      const imageChange = diffFields(
        { images: existing.images.map((image) => `${image.url}|${image.alt}`) },
        { images: data.images.map((image) => `${image.url}|${image.alt}`) },
      );
      const variantChanges = diffVariants(
        existing.variants,
        data.variants.map((variant, index) => ({ ...variant, stock: resolvedStock.get(index) ?? variant.stock })),
      );
      await writeAudit(tx, {
        actorId,
        action: "product.update",
        entity: "Product",
        entityId: existing.id,
        diff: {
          ...fields,
          ...(variantChanges ? { variants: variantChanges } : {}),
          ...(imageChange ? { images: imageChange } : {}),
        },
      });
      return { ok: true, id: existing.id, slug: scalar.slug };
    });
  } catch (error) {
    if (error instanceof ValidationFailure) return { ok: false, errors: error.errors };
    // Eşzamanlı yazımda benzersizlik yarışı (slug/SKU): kısmi yazım yok (transaction geri alındı).
    if (isUniqueViolation(error)) {
      return { ok: false, errors: { _: "Adres (slug) ya da SKU başka bir kayıtla çakıştı. Değerleri değiştirip tekrar deneyin." } };
    }
    throw error;
  }
}

export type SetStatusResult = { ok: true } | { ok: false; message: string };

/** Listeden hızlı yayınla / taslağa al / arşivle. Yayına alırken görsel ve beden şartı aranır. */
export async function setProductStatus(actorId: string, id: string, status: ProductStatus): Promise<SetStatusResult> {
  return getDb().$transaction(async (tx): Promise<SetStatusResult> => {
    const product = await tx.product.findUnique({
      where: { id },
      select: { status: true, _count: { select: { images: true, variants: true } } },
    });
    if (!product) return { ok: false, message: "Ürün bulunamadı." };
    if (product.status === status) return { ok: true };
    if (status === "ACTIVE" && (product._count.images === 0 || product._count.variants === 0)) {
      return { ok: false, message: "Yayına almak için en az bir görsel ve bir beden gerekli." };
    }
    await tx.product.update({ where: { id }, data: { status } });
    await writeAudit(tx, {
      actorId,
      action: "product.status",
      entity: "Product",
      entityId: id,
      diff: { status: { from: product.status, to: status } },
    });
    return { ok: true };
  });
}
