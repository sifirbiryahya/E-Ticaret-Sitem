import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CollectionForm } from "@/components/admin/collection-form";
import { PageHeader } from "@/components/admin/page-header";
import { isValidId } from "@/lib/admin/form-data";
import { getAdminCollection, getCollectionParentOptions } from "@/server/admin/catalog";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Koleksiyon düzenle" };

export default async function EditCollectionPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!isValidId(id)) notFound();
  const [collection, parentOptions] = await Promise.all([getAdminCollection(id), getCollectionParentOptions(id)]);
  if (!collection) notFound();
  return (
    <>
      <p className="pb-2 text-sm">
        <Link href="/yonetim/koleksiyonlar" className="underline">
          ‹ Koleksiyonlar
        </Link>
      </p>
      <PageHeader title={collection.name} />
      <CollectionForm
        collectionId={collection.id}
        parentOptions={parentOptions}
        initial={{
          name: collection.name,
          slug: collection.slug,
          accentHex: collection.accentHex,
          parentId: collection.parentId ?? "",
          sortOrder: String(collection.sortOrder),
          isActive: collection.isActive,
          tileImage: collection.tileImage,
          wordmark: collection.wordmark ?? "",
        }}
      />
    </>
  );
}
