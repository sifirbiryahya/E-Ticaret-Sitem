import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryForm } from "@/components/admin/category-form";
import { PageHeader } from "@/components/admin/page-header";
import { isValidId } from "@/lib/admin/form-data";
import { getAdminCategory, getCategoryParentOptions } from "@/server/admin/catalog";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Kategori düzenle" };

export default async function EditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!isValidId(id)) notFound();
  const [category, parentOptions] = await Promise.all([getAdminCategory(id), getCategoryParentOptions(id)]);
  if (!category) notFound();
  return (
    <>
      <p className="pb-2 text-sm">
        <Link href="/yonetim/kategoriler" className="underline">
          ‹ Kategoriler
        </Link>
      </p>
      <PageHeader title={category.name} />
      <CategoryForm
        categoryId={category.id}
        parentOptions={parentOptions}
        initial={{
          name: category.name,
          slug: category.slug,
          parentId: category.parentId ?? "",
          layout: category.layout,
          imageAspect: category.imageAspect,
          sortOrder: String(category.sortOrder),
        }}
      />
    </>
  );
}
