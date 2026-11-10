import type { Metadata } from "next";
import Link from "next/link";
import { CollectionForm } from "@/components/admin/collection-form";
import { PageHeader } from "@/components/admin/page-header";
import { getCollectionParentOptions } from "@/server/admin/catalog";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Yeni koleksiyon" };

export default async function NewCollectionPage() {
  await requireAdmin();
  const parentOptions = await getCollectionParentOptions();
  return (
    <>
      <p className="pb-2 text-sm">
        <Link href="/yonetim/koleksiyonlar" className="underline">
          ‹ Koleksiyonlar
        </Link>
      </p>
      <PageHeader title="Yeni koleksiyon" />
      <CollectionForm
        collectionId={null}
        parentOptions={parentOptions}
        initial={{
          name: "",
          slug: "",
          accentHex: "#842215",
          parentId: "",
          sortOrder: "0",
          isActive: true,
          tileImage: "",
          wordmark: "",
        }}
      />
    </>
  );
}
