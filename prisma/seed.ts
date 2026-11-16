import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { buildCatalog, type SeedProduct } from "./seed-data/catalog";

/**
 * İdempotent seed: slug / sku / (productId,sizeLabel) üzerinden upsert; görseller ve
 * yorumlar ürün başına silinip yeniden yazılır. Sadece geliştirme verisi içindir.
 */

if (process.env.NODE_ENV === "production") {
  console.error("Seed production ortamında çalıştırılmaz.");
  process.exit(1);
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL tanımlı değil (.env dosyasını kontrol et).");
  process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

function ratingStats(reviews: SeedProduct["reviews"]) {
  const approved = reviews.filter((review) => review.status === "APPROVED");
  if (approved.length === 0) return { ratingAvg: null, ratingCount: 0 };
  const sum = approved.reduce((total, review) => total + review.rating, 0);
  return {
    ratingAvg: Math.round((sum / approved.length) * 100) / 100,
    ratingCount: approved.length,
  };
}

async function main() {
  const catalog = buildCatalog();

  // Koleksiyonlar (üst → alt; liste bu sırada).
  const collectionIds = new Map<string, string>();
  for (const collection of [...catalog.collections].sort(
    (a, b) => Number(a.parentSlug !== null) - Number(b.parentSlug !== null),
  )) {
    const data = {
      name: collection.name,
      tileImage: collection.tileImage,
      wordmark: collection.wordmark,
      accentHex: collection.accentHex,
      sortOrder: collection.sortOrder,
      isActive: collection.isActive ?? true,
      parentId: collection.parentSlug ? (collectionIds.get(collection.parentSlug) ?? null) : null,
    };
    const row = await prisma.collection.upsert({
      where: { slug: collection.slug },
      create: { slug: collection.slug, ...data },
      update: data,
    });
    collectionIds.set(collection.slug, row.id);
  }

  // Kategoriler (liste zaten üst → alt sıralı).
  const categoryIds = new Map<string, string>();
  for (const category of catalog.categories) {
    const data = {
      name: category.name,
      layout: category.layout,
      imageAspect: category.imageAspect,
      sortOrder: category.sortOrder,
      parentId: category.parentSlug ? (categoryIds.get(category.parentSlug) ?? null) : null,
    };
    const row = await prisma.category.upsert({
      where: { slug: category.slug },
      create: { slug: category.slug, ...data },
      update: data,
    });
    categoryIds.set(category.slug, row.id);
  }

  // Ürünler.
  const productIds = new Map<string, string>();
  for (const product of catalog.products) {
    const categoryId = categoryIds.get(product.categorySlug);
    if (!categoryId) throw new Error(`Unknown category: ${product.categorySlug}`);

    const data = {
      name: product.name,
      descriptionHtml: product.descriptionHtml,
      features: product.features,
      sizeNote: product.sizeNote,
      categoryId,
      collectionId: product.collectionSlug ? (collectionIds.get(product.collectionSlug) ?? null) : null,
      groupKey: product.groupKey,
      colorName: product.colorName,
      colorHex: product.colorHex,
      accentHex: product.accentHex,
      listPriceMinor: product.listPriceMinor,
      priceMinor: product.priceMinor,
      status: product.status,
      isFeatured: product.isFeatured,
      upsellDiscountPct: product.upsellDiscountPct,
      ...ratingStats(product.reviews),
    };
    const row = await prisma.product.upsert({
      where: { slug: product.slug },
      create: { slug: product.slug, ...data },
      update: data,
    });
    productIds.set(product.slug, row.id);

    await prisma.productImage.deleteMany({ where: { productId: row.id } });
    await prisma.productImage.createMany({
      data: product.images.map((image) => ({ ...image, productId: row.id })),
    });

    for (const variant of product.variants) {
      await prisma.variant.upsert({
        where: { productId_sizeLabel: { productId: row.id, sizeLabel: variant.sizeLabel } },
        create: { ...variant, productId: row.id },
        update: { sku: variant.sku, stock: variant.stock, sortOrder: variant.sortOrder },
      });
    }
    await prisma.variant.deleteMany({
      where: { productId: row.id, sizeLabel: { notIn: product.variants.map((v) => v.sizeLabel) } },
    });

    await prisma.review.deleteMany({ where: { productId: row.id } });
    if (product.reviews.length > 0) {
      await prisma.review.createMany({
        data: product.reviews.map((review) => ({ ...review, productId: row.id })),
      });
    }
  }

  // Çapraz satış bağlantıları (hedef ürün id'si ancak şimdi biliniyor).
  for (const product of catalog.products) {
    const upsellProductId = product.upsellSlug ? (productIds.get(product.upsellSlug) ?? null) : null;
    await prisma.product.update({
      where: { slug: product.slug },
      data: { upsellProductId },
    });
  }

  const [collections, categories, products, variants, images, reviews] = await Promise.all([
    prisma.collection.count(),
    prisma.category.count(),
    prisma.product.count(),
    prisma.variant.count(),
    prisma.productImage.count(),
    prisma.review.count(),
  ]);
  console.log(
    JSON.stringify({ collections, categories, products, variants, images, reviews }, null, 2),
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
