import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { EmptyRow, Table, Td, Th } from "@/components/admin/table";
import { ButtonLink } from "@/components/ui/button";
import { first, type SearchParams } from "@/lib/admin/order-query";
import { listAdminCollections } from "@/server/admin/catalog";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Koleksiyonlar" };

export default async function AdminCollectionsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireAdmin();
  const saved = first((await searchParams).kaydedildi) === "1";
  const collections = await listAdminCollections();
  return (
    <>
      <PageHeader
        title="Koleksiyonlar"
        description={`${collections.length} koleksiyon`}
        actions={<ButtonLink href="/yonetim/koleksiyonlar/yeni" variant="admin">Yeni koleksiyon</ButtonLink>}
      />
      {saved ? (
        <p role="status" className="mb-4 border border-surface-line px-3 py-2 text-sm">
          Koleksiyon kaydedildi.
        </p>
      ) : null}
      <Table label="Koleksiyonlar">
        <thead>
          <tr>
            <Th>Koleksiyon</Th>
            <Th>Adres</Th>
            <Th>Üst koleksiyon</Th>
            <Th className="text-right">Sıra</Th>
            <Th className="text-right">Ürün</Th>
            <Th>Durum</Th>
          </tr>
        </thead>
        <tbody>
          {collections.length === 0 ? (
            <EmptyRow colSpan={6}>Henüz koleksiyon yok.</EmptyRow>
          ) : (
            collections.map((collection) => (
              <tr key={collection.id}>
                <Td>
                  <Link href={`/yonetim/koleksiyonlar/${collection.id}`} className="font-semibold underline">
                    {collection.name}
                  </Link>
                </Td>
                <Td className="text-fg-muted">/{collection.slug}</Td>
                <Td>{collection.parentName ?? "—"}</Td>
                <Td className="text-right">{collection.sortOrder}</Td>
                <Td className="text-right">{collection._count.products}</Td>
                <Td>
                  <StatusBadge tone={collection.isActive ? "strong" : "neutral"}>
                    {collection.isActive ? "Aktif" : "Pasif"}
                  </StatusBadge>
                </Td>
              </tr>
            ))
          )}
        </tbody>
      </Table>
    </>
  );
}
