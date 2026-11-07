import "server-only";
import { z } from "zod";
import { shortenAuthorName } from "@/lib/reviews";
import { getDb } from "./db";
import type { HomeReviewDTO, ReviewSummaryDTO } from "./dto";

const limitSchema = z.number().int().min(1).max(24);

/**
 * Ana sayfa yorum carousel'i: yalnız ONAYLI, 4–5 yıldız; görselli olanlar önde, sonra en yeni.
 * Ad "Yasemin A." biçiminde kısaltılır (KVKK: soyadı DTO'ya çıkmaz).
 */
export async function getHomeReviews(limit = 12): Promise<HomeReviewDTO[]> {
  const take = limitSchema.parse(limit);
  const rows = await getDb().review.findMany({
    where: { status: "APPROVED", rating: { gte: 4 } },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    take: 80,
  });
  return rows
    .map((row, order) => ({ row, order }))
    .sort((a, b) => Number(b.row.imageUrl !== null) - Number(a.row.imageUrl !== null) || a.order - b.order)
    .slice(0, take)
    .map(({ row }) => ({
      id: row.id,
      authorName: shortenAuthorName(row.authorName),
      rating: row.rating,
      body: row.body,
      imageUrl: row.imageUrl,
      isVerifiedPurchase: row.isVerifiedPurchase,
    }));
}

/** Tüm onaylı yorumların ortalaması (puan hapı). Yorum yoksa `ratingAvg: null`. */
export async function getReviewSummary(): Promise<ReviewSummaryDTO> {
  const result = await getDb().review.aggregate({
    where: { status: "APPROVED" },
    _avg: { rating: true },
    _count: { _all: true },
  });
  return { ratingAvg: result._avg.rating, total: result._count._all };
}
