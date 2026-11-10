import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyRow, Table, Td, Th } from "@/components/admin/table";
import { ButtonLink } from "@/components/ui/button";
import { first, type SearchParams } from "@/lib/admin/order-query";
import { listAdminCategories } from "@/server/admin/catalog";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Kategoriler" };

const LAYOUT = { SIDEBAR: "Yan filtre", WIDE: "Geniş ızgara" } as const;
const ASPECT = { SQUARE: "Kare", PORTRAIT: "Dikey 2:3" } as const;

export default async function AdminCategoriesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireAdmin();
  const saved = first((await searchParams).kaydedildi) === "1";
  const categories = await listAdminCategories();
  return (
    <>
      <PageHeader
        title="Kategoriler"
        description={`${categories.length} kategori`}
        actions={<ButtonLink href="/yonetim/kategoriler/yeni" variant="admin">Yeni kategori</ButtonLink>}
      />
      {saved ? (
        <p role="status" className="mb-4 border border-surface-line px-3 py-2 text-sm">
          Kategori kaydedildi.
        </p>
      ) : null}
      <Table label="Kategoriler">
        <thead>
          <tr>
            <Th>Kategori</Th>
            <Th>Adres</Th>
            <Th>Düzen</Th>
            <Th>Görsel oranı</Th>
            <Th className="text-right">Sıra</Th>
            <Th className="text-right">Ürün</Th>
          </tr>
        </thead>
        <tbody>
          {categories.length === 0 ? (
            <EmptyRow colSpan={6}>Henüz kategori yok.</EmptyRow>
          ) : (
            categories.map((category) => (
              <tr key={category.id}>
                <Td>
                  <span style={{ paddingInlineStart: `${category.depth * 1.25}rem` }} className="inline-block">
                    <Link href={`/yonetim/kategoriler/${category.id}`} className="font-semibold underline">
                      {category.name}
                    </Link>
                  </span>
                </Td>
                <Td className="text-fg-muted">/{category.slug}</Td>
                <Td>{LAYOUT[category.layout]}</Td>
                <Td>{ASPECT[category.imageAspect]}</Td>
                <Td className="text-right">{category.sortOrder}</Td>
                <Td className="text-right">{category.productCount}</Td>
              </tr>
            ))
          )}
        </tbody>
      </Table>
    </>
  );
}
