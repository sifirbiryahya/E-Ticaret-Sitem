import "server-only";
import { getDb } from "./db";

/** Sitemap için dizine girecek ürün/kategori/koleksiyon yolları (yalnız yayındaki/aktif kayıtlar). */
export async function getSitemapEntries() {
  const db = getDb();
  const [products, categories, collections] = await Promise.all([
    db.product.findMany({ where: { status: "ACTIVE" }, select: { slug: true, updatedAt: true }, orderBy: { slug: "asc" } }),
    db.category.findMany({ select: { slug: true }, orderBy: { slug: "asc" } }),
    db.collection.findMany({ where: { isActive: true }, select: { slug: true }, orderBy: { slug: "asc" } }),
  ]);
  return { products, categories, collections };
}
