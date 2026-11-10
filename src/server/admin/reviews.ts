import "server-only";
import type { ReviewStatus } from "@/generated/prisma/client";
import { ADMIN_PAGE_SIZE } from "@/lib/admin/constants";
import { ratingStats } from "@/lib/reviews";
import { writeAudit } from "../audit";
import { getDb } from "../db";

/** Yönetim yorum moderasyonu. Çağıran `requireAdmin()` yapmış olmalı. */

export async function listAdminReviews(query: { status: ReviewStatus | null; page: number }) {
  const where = query.status ? { status: query.status } : {};
  const db = getDb();
  const [total, rows] = await Promise.all([
    db.review.count({ where }),
    db.review.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
      select: {
        id: true,
        authorName: true,
        rating: true,
        title: true,
        body: true,
        status: true,
        isVerifiedPurchase: true,
        createdAt: true,
        product: { select: { id: true, name: true } },
      },
    }),
  ]);
  return { total, rows };
}

export type ModerateResult = { ok: true } | { ok: false; message: string };

/**
 * Onayla / reddet / beklemeye al. Ürünün `ratingAvg/ratingCount` önbelleği AYNI transaction'da onaylı
 * yorumlardan yeniden hesaplanır (vitrin puanı yorumla tutarlı kalır).
 */
export async function setReviewStatus(actorId: string, id: string, status: ReviewStatus): Promise<ModerateResult> {
  return getDb().$transaction(async (tx): Promise<ModerateResult> => {
    const review = await tx.review.findUnique({ where: { id }, select: { status: true, productId: true } });
    if (!review) return { ok: false, message: "Yorum bulunamadı." };
    if (review.status === status) return { ok: true };

    await tx.review.update({ where: { id }, data: { status } });
    const approved = await tx.review.findMany({
      where: { productId: review.productId, status: "APPROVED" },
      select: { rating: true },
    });
    const stats = ratingStats(approved.map((row) => row.rating));
    await tx.product.update({ where: { id: review.productId }, data: stats });

    await writeAudit(tx, {
      actorId,
      action: `review.${status.toLowerCase()}`,
      entity: "Review",
      entityId: id,
      diff: { status: { from: review.status, to: status }, rating: { count: stats.ratingCount, avg: stats.ratingAvg } },
    });
    return { ok: true };
  });
}
