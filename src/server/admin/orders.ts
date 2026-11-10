import "server-only";
import type { OrderStatus, Prisma } from "@/generated/prisma/client";
import { ADMIN_PAGE_SIZE } from "@/lib/admin/constants";
import {
  type TransitionInput,
  appendAdminNote,
  canTransition,
  shouldRestock,
} from "@/lib/admin/order-transitions";
import type { OrderListQuery } from "@/lib/admin/order-query";
import { aggregateStockNeeds } from "@/lib/order-payment";
import { writeAudit } from "../audit";
import { getDb } from "../db";

/**
 * Yönetim sipariş okuma/yazma. Çağıran `requireAdmin()` yapmış olmalı (action/sayfa). Müşteri tarafı
 * sorguları (`server/orders.ts`) `userId` ile sınırlıdır; buradakiler bilerek tüm siparişleri görür.
 */

export type AdminOrderRow = {
  number: string;
  status: OrderStatus;
  contactName: string;
  email: string;
  totalMinor: number;
  createdAt: Date;
  itemCount: number;
};

export async function listAdminOrders(query: OrderListQuery): Promise<{
  rows: AdminOrderRow[];
  total: number;
}> {
  const where: Prisma.OrderWhereInput = {
    // Ödeme bekleyen kayıtlar (terk edilmiş sepetler) yalnız açıkça seçilince listelenir.
    status: query.status ?? { not: "PENDING_PAYMENT" },
    ...(query.q
      ? {
          OR: [
            { number: { contains: query.q, mode: "insensitive" } },
            { email: { contains: query.q, mode: "insensitive" } },
            { contactName: { contains: query.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const db = getDb();
  const [total, rows] = await Promise.all([
    db.order.count({ where }),
    db.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
      select: {
        number: true,
        status: true,
        contactName: true,
        email: true,
        totalMinor: true,
        createdAt: true,
        items: { select: { qty: true } },
      },
    }),
  ]);
  return {
    total,
    rows: rows.map(({ items, ...order }) => ({
      ...order,
      itemCount: items.reduce((sum, item) => sum + item.qty, 0),
    })),
  };
}

export async function getAdminOrder(number: string) {
  return getDb().order.findUnique({
    where: { number },
    select: {
      id: true,
      number: true,
      status: true,
      email: true,
      phone: true,
      contactName: true,
      subtotalMinor: true,
      discountMinor: true,
      shippingMinor: true,
      totalMinor: true,
      discountCode: true,
      shippingAddress: true,
      billingAddress: true,
      shippingCarrier: true,
      trackingNumber: true,
      adminNote: true,
      createdAt: true,
      paidAt: true,
      cancelledAt: true,
      items: {
        orderBy: { id: "asc" },
        select: {
          id: true,
          productId: true,
          nameSnapshot: true,
          colorSnapshot: true,
          sizeSnapshot: true,
          skuSnapshot: true,
          imageSnapshot: true,
          unitPriceMinor: true,
          qty: true,
          isUpsell: true,
        },
      },
      payment: {
        select: { provider: true, status: true, paymentId: true, paidPriceMinor: true, refundStatus: true, errorMessage: true },
      },
    },
  });
}

export type TransitionResult =
  | { ok: true; status: OrderStatus }
  | { ok: false; reason: "NOT_FOUND" | "INVALID_TRANSITION" | "CONFLICT"; message: string };

/**
 * Durum geçişi: tek transaction'da koşullu güncelleme (`status = from` → eşzamanlı çift tıklama/ikinci
 * yönetici yarışında yalnız biri kazanır), gerekirse stok/kupon iadesi ve AuditLog.
 */
export async function transitionOrder(
  actorId: string,
  number: string,
  input: TransitionInput,
): Promise<TransitionResult> {
  return getDb().$transaction(async (tx): Promise<TransitionResult> => {
    const order = await tx.order.findUnique({
      where: { number },
      select: {
        id: true,
        status: true,
        adminNote: true,
        discountCode: true,
        items: { select: { variantId: true, qty: true } },
      },
    });
    if (!order) return { ok: false, reason: "NOT_FOUND", message: "Sipariş bulunamadı." };
    if (!canTransition(order.status, input.to)) {
      return {
        ok: false,
        reason: "INVALID_TRANSITION",
        message: "Bu sipariş artık bu duruma geçirilemez. Sayfayı yenileyip güncel durumu kontrol edin.",
      };
    }

    const now = new Date();
    const note = "note" in input ? input.note : null;
    const data: Prisma.OrderUpdateManyMutationInput = {
      status: input.to,
      ...(input.to === "SHIPPED" ? { shippingCarrier: input.carrier, trackingNumber: input.tracking } : {}),
      ...(input.to === "CANCELLED" ? { cancelledAt: now } : {}),
      ...(note ? { adminNote: appendAdminNote(order.adminNote, `${input.to}: ${note}`, now) } : {}),
    };
    const updated = await tx.order.updateMany({ where: { id: order.id, status: order.status }, data });
    if (updated.count !== 1) {
      return {
        ok: false,
        reason: "CONFLICT",
        message: "Sipariş başka bir işlemle değişti. Sayfayı yenileyip tekrar deneyin.",
      };
    }

    let restocked = false;
    if (shouldRestock(order.status, input.to)) {
      restocked = true;
      // Ödemede düşen stok geri yazılır (sıralı: variantId; ödeme akışıyla aynı sıra → kilitlenme riski az).
      for (const need of aggregateStockNeeds(order.items)) {
        await tx.variant.updateMany({ where: { id: need.variantId }, data: { stock: { increment: need.qty } } });
      }
      // Kupon sayacı ödemede artmıştı; iptalde bir kullanım geri verilir (0'ın altına inmez).
      if (order.discountCode) {
        await tx.discountCode.updateMany({
          where: { code: order.discountCode, usedCount: { gt: 0 } },
          data: { usedCount: { decrement: 1 } },
        });
      }
    }

    await writeAudit(tx, {
      actorId,
      action: `order.${input.to.toLowerCase()}`,
      entity: "Order",
      entityId: order.id,
      diff: {
        status: { from: order.status, to: input.to },
        ...(input.to === "SHIPPED" ? { carrier: input.carrier, tracking: input.tracking } : {}),
        ...(note ? { note } : {}),
        ...(restocked ? { restocked: true } : {}),
      },
    });
    return { ok: true, status: input.to };
  });
}
