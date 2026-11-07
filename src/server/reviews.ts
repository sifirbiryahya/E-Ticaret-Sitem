import "server-only";
import { z } from "zod";
import { getDb } from "./db";
import type { ReviewsPageDTO } from "./dto";

// Ref 06: sayfa başına 5 yorum, sayfalama kareleri 1 2 3 › ».
export const REVIEWS_PAGE_SIZE = 5;

const argsSchema = z.object({
  productId: z.string().trim().min(1).max(100),
  page: z.number().int().min(1).max(10_000).default(1),
});

/** Yalnız ONAYLI yorumlar; en yeni önce. Sayfa 1'den başlar. */
export async function getReviews(productId: string, page = 1): Promise<ReviewsPageDTO> {
  const args = argsSchema.parse({ productId, page });
  const where = { productId: args.productId, status: "APPROVED" as const };
  const db = getDb();

  const [rows, grouped] = await Promise.all([
    db.review.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (args.page - 1) * REVIEWS_PAGE_SIZE,
      take: REVIEWS_PAGE_SIZE,
    }),
    db.review.groupBy({ by: ["rating"], where, _count: { _all: true } }),
  ]);

  const distribution: ReviewsPageDTO["distribution"] = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let total = 0;
  let weighted = 0;
  for (const group of grouped) {
    if (group.rating >= 1 && group.rating <= 5) {
      distribution[group.rating as 1 | 2 | 3 | 4 | 5] = group._count._all;
    }
    total += group._count._all;
    weighted += group.rating * group._count._all;
  }

  return {
    items: rows.map((row) => ({
      id: row.id,
      authorName: row.authorName,
      rating: row.rating,
      title: row.title,
      body: row.body,
      imageUrl: row.imageUrl,
      isVerifiedPurchase: row.isVerifiedPurchase,
      createdAt: row.createdAt.toISOString(),
    })),
    page: args.page,
    pageSize: REVIEWS_PAGE_SIZE,
    total,
    hasMore: args.page * REVIEWS_PAGE_SIZE < total,
    ratingAvg: total > 0 ? Math.round((weighted / total) * 100) / 100 : null,
    distribution,
  };
}
