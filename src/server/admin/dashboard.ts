import "server-only";
import type { OrderStatus } from "@/generated/prisma/client";
import { LOW_STOCK_THRESHOLD } from "@/lib/admin/constants";
import { getDb } from "../db";

export type DashboardData = {
  awaitingPrepare: number;
  preparing: number;
  pendingReviews: number;
  outOfStock: number;
  lowStock: { variantId: string; productId: string; productName: string; size: string; stock: number }[];
  recentOrders: {
    number: string;
    status: OrderStatus;
    totalMinor: number;
    contactName: string;
    createdAt: Date;
  }[];
};

/** Panel özeti: yalnız okuma; çağıran `requireAdmin()` yapmış olmalı. */
export async function getDashboardData(): Promise<DashboardData> {
  const db = getDb();
  const activeVariant = { product: { status: "ACTIVE" as const } };
  const [awaitingPrepare, preparing, pendingReviews, outOfStock, lowStockRows, recentOrders] = await Promise.all([
    db.order.count({ where: { status: "PAID" } }),
    db.order.count({ where: { status: "PREPARING" } }),
    db.review.count({ where: { status: "PENDING" } }),
    db.variant.count({ where: { stock: 0, ...activeVariant } }),
    db.variant.findMany({
      where: { stock: { lte: LOW_STOCK_THRESHOLD }, ...activeVariant },
      orderBy: [{ stock: "asc" }, { product: { name: "asc" } }],
      take: 8,
      select: {
        id: true,
        sizeLabel: true,
        stock: true,
        product: { select: { id: true, name: true } },
      },
    }),
    db.order.findMany({
      where: { status: { not: "PENDING_PAYMENT" } },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { number: true, status: true, totalMinor: true, contactName: true, createdAt: true },
    }),
  ]);
  return {
    awaitingPrepare,
    preparing,
    pendingReviews,
    outOfStock,
    lowStock: lowStockRows.map((row) => ({
      variantId: row.id,
      productId: row.product.id,
      productName: row.product.name,
      size: row.sizeLabel,
      stock: row.stock,
    })),
    recentOrders,
  };
}
