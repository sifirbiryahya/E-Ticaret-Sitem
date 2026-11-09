import "server-only";
import type { OrderStatus } from "@/generated/prisma/client";
import { getDb } from "./db";

/**
 * Hesap alanı için sipariş okuma. IDOR koruması: sorgular `userId` ile sınırlı; başkasının
 * siparişi `null` döner (sayfa 404 verir). Ödeme bekleyen (PENDING_PAYMENT) kayıtlar listelenmez —
 * müşteri açısından henüz sipariş değildir. Siparişi oluşturan akış Faz 10'dadır.
 */
export type OrderListItem = {
  number: string;
  status: OrderStatus;
  totalMinor: number;
  createdAt: Date;
  itemCount: number;
};

export type OrderDetail = OrderListItem & {
  subtotalMinor: number;
  discountMinor: number;
  shippingMinor: number;
  shippingCarrier: string | null;
  trackingNumber: string | null;
  shippingAddress: unknown;
  items: {
    id: string;
    name: string;
    color: string | null;
    size: string;
    imageUrl: string | null;
    unitPriceMinor: number;
    qty: number;
  }[];
};

const VISIBLE: OrderStatus[] = ["PAID", "PREPARING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"];

export async function listOrdersForUser(userId: string): Promise<OrderListItem[]> {
  const rows = await getDb().order.findMany({
    where: { userId, status: { in: VISIBLE } },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      number: true,
      status: true,
      totalMinor: true,
      createdAt: true,
      items: { select: { qty: true } },
    },
  });
  return rows.map(({ items, ...order }) => ({
    ...order,
    itemCount: items.reduce((sum, item) => sum + item.qty, 0),
  }));
}

export async function getOrderForUser(userId: string, number: string): Promise<OrderDetail | null> {
  const row = await getDb().order.findFirst({
    where: { number, userId, status: { in: VISIBLE } },
    select: {
      number: true,
      status: true,
      totalMinor: true,
      subtotalMinor: true,
      discountMinor: true,
      shippingMinor: true,
      shippingCarrier: true,
      trackingNumber: true,
      shippingAddress: true,
      createdAt: true,
      items: {
        select: {
          id: true,
          nameSnapshot: true,
          colorSnapshot: true,
          sizeSnapshot: true,
          imageSnapshot: true,
          unitPriceMinor: true,
          qty: true,
        },
      },
    },
  });
  if (!row) return null;
  const { items, ...order } = row;
  return {
    ...order,
    itemCount: items.reduce((sum, item) => sum + item.qty, 0),
    items: items.map((item) => ({
      id: item.id,
      name: item.nameSnapshot,
      color: item.colorSnapshot,
      size: item.sizeSnapshot,
      imageUrl: item.imageSnapshot,
      unitPriceMinor: item.unitPriceMinor,
      qty: item.qty,
    })),
  };
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "Ödeme bekleniyor",
  PAID: "Ödendi",
  PREPARING: "Hazırlanıyor",
  SHIPPED: "Kargoda",
  DELIVERED: "Teslim edildi",
  CANCELLED: "İptal edildi",
  REFUNDED: "İade edildi",
};
