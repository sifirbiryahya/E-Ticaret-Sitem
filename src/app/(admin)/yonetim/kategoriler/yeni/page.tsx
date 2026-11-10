import type { Metadata } from "next";
import Link from "next/link";
import { CategoryForm } from "@/components/admin/category-form";
import { PageHeader } from "@/components/admin/page-header";
import { getCategoryParentOptions } from "@/server/admin/catalog";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Yeni kategori" };

export default async function NewCategoryPage() {
  await requireAdmin();
  const parentOptions = await getCategoryParentOptions();
  return (
    <>
      <p className="pb-2 text-sm">
        <Link href="/yonetim/kategoriler" className="underline">
          ‹ Kategoriler
        </Link>
      </p>
      <PageHeader title="Yeni kategori" />
      <CategoryForm
        categoryId={null}
        parentOptions={parentOptions}
        initial={{ name: "", slug: "", parentId: "", layout: "SIDEBAR", imageAspect: "PORTRAIT", sortOrder: "0" }}
      />
    </>
  );
}
