import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/admin/page-header";
import { ProductForm } from "@/components/admin/product-form";
import { PRODUCT_STATUS, StatusBadge } from "@/components/admin/status-badge";
import { first, type SearchParams } from "@/lib/admin/order-query";
import type { ProductFormInput } from "@/lib/admin/product-schema";
import { minorToTlInput } from "@/lib/money";
import { getAdminProduct, getProductFormOptions } from "@/server/admin/products";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Ürün düzenle" };

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) notFound();
  const [product, options] = await Promise.all([getAdminProduct(id), getProductFormOptions(id)]);
  if (!product) notFound();
  const saved = first((await searchParams).kaydedildi) === "1";

  const initial: ProductFormInput = {
    name: product.name,
    slug: product.slug,
    categoryId: product.categoryId,
    collectionId: product.collectionId ?? "",
    status: product.status,
    isFeatured: product.isFeatured,
    price: minorToTlInput(product.priceMinor),
    listPrice: product.listPriceMinor > product.priceMinor ? minorToTlInput(product.listPriceMinor) : "",
    groupKey: product.groupKey ?? "",
    colorName: product.colorName ?? "",
    colorHex: product.colorHex ?? "",
    accentHex: product.accentHex ?? "",
    descriptionHtml: product.descriptionHtml ?? "",
    features: product.features,
    sizeNote: product.sizeNote ?? "",
    upsellProductId: product.upsellProductId ?? "",
    upsellDiscountPct: product.upsellDiscountPct,
    variants: product.variants.map((variant) => ({
      id: variant.id,
      sizeLabel: variant.sizeLabel,
      sku: variant.sku,
      stock: variant.stock,
      originalStock: variant.stock,
    })),
    images: product.images.map((image) => ({
      id: image.id,
      url: image.url,
      alt: image.alt,
      width: image.width,
      height: image.height,
      blurData: image.blurData ?? "",
    })),
  };
  const status = PRODUCT_STATUS[product.status];

  return (
    <>
      <p className="pb-2 text-sm">
        <Link href="/yonetim/urunler" className="underline">
          ‹ Ürünler
        </Link>
      </p>
      <PageHeader
        title={product.name}
        description={product.status === "ACTIVE" ? <Link href={`/urun/${product.slug}`} className="underline">Vitrinde gör</Link> : "Vitrinde görünmüyor"}
        actions={<StatusBadge tone={status.tone}>{status.label}</StatusBadge>}
      />
      {/* Her kayıtta (updatedAt değişir) form güncel veriyle yeniden kurulur: eski stok/"original" değerleri kalmaz. */}
      <ProductForm
        key={product.updatedAt.toISOString()}
        productId={product.id}
        initial={initial}
        options={options}
        saved={saved}
      />
    </>
  );
}
