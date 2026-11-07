import "server-only";
import { getDb } from "./db";
import type { CollectionDTO } from "./dto";

type Row = {
  id: string;
  slug: string;
  name: string;
  tileImage: string;
  wordmark: string | null;
  accentHex: string;
};

function toCollection(row: Row, children: CollectionDTO[]): CollectionDTO {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tileImage: row.tileImage,
    wordmark: row.wordmark,
    accentHex: row.accentHex,
    children,
  };
}

/** Aktif üst koleksiyonlar (sortOrder) ve aktif alt koleksiyonları. */
export async function getCollections(): Promise<CollectionDTO[]> {
  const rows = await getDb().collection.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
  });
  const childrenOf = (parentId: string) =>
    rows.filter((row) => row.parentId === parentId).map((row) => toCollection(row, []));
  return rows
    .filter((row) => row.parentId === null)
    .map((row) => toCollection(row, childrenOf(row.id)));
}
