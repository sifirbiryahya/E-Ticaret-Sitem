import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { ProductForm } from "@/components/admin/product-form";
import type { ProductFormInput } from "@/lib/admin/product-schema";
import { getProductFormOptions } from "@/server/admin/products";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Yeni ürün" };

const EMPTY: ProductFormInput = {
  name: "",
  slug: "",
  categoryId: "",
  collectionId: "",
  status: "DRAFT",
  isFeatured: false,
  price: "",
  listPrice: "",
  groupKey: "",
  colorName: "",
  colorHex: "",
  accentHex: "",
  descriptionHtml: "",
  features: [],
  sizeNote: "",
  upsellProductId: "",
  upsellDiscountPct: null,
  variants: [{ sizeLabel: "", sku: "", stock: 0 }],
  images: [],
};

export default async function NewProductPage() {
  await requireAdmin();
  const options = await getProductFormOptions();
  return (
    <>
      <p className="pb-2 text-sm">
        <Link href="/yonetim/urunler" className="underline">
          ‹ Ürünler
        </Link>
      </p>
      <PageHeader title="Yeni ürün" description="Taslak olarak kaydedin; görsel ve bedenler tamamlanınca yayına alın." />
      <ProductForm productId={null} initial={EMPTY} options={options} />
    </>
  );
}
