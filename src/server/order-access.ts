import "server-only";
import { cookies } from "next/headers";
import type { OrderStatus } from "@/generated/prisma/client";
import { getAuthEnv } from "@/lib/env";
import {
  ORDER_ACCESS_COOKIE,
  ORDER_ACCESS_TTL_SECONDS,
  ORDER_NUMBER_PATTERN,
  addOrderAccess,
  hasOrderAccess,
} from "@/lib/order-access";
import { outcomeFromStoredPayment } from "@/lib/order-payment";
import { getDb } from "./db";
import { getSession } from "./session";

/**
 * Teşekkür / sonuç sayfası erişimi. Sipariş numarası tahmin edilebilir (TR-100001…), bu yüzden numara tek
 * başına yetmez: ya (a) girişli SAHİBİ (`userId`) ya da (b) callback'te verilen HMAC imzalı çerezin sahibi (misafir).
 * Aksi halde `null` (sayfa 404 verir; siparişin varlığı sızdırılmaz).
 */

export type OrderView = {
  number: string;
  status: OrderStatus;
  createdAt: Date;
  paidAt: Date | null;
  email: string;
  contactName: string;
  subtotalMinor: number;
  discountMinor: number;
  shippingMinor: number;
  totalMinor: number;
  discountCode: string | null;
  shippingAddress: unknown;
  items: {
    id: string;
    name: string;
    color: string | null;
    size: string;
    imageUrl: string | null;
    unitPriceMinor: number;
    qty: number;
    isUpsell: boolean;
  }[];
  /** Ödeme kaydı: `status` = INIT | SUCCESS | FAILURE | STOCK_FAILED. */
  payment: {
    status: string;
    /** "iyzico" | "fake" (demo/e2e). */
    provider: string;
    refundStatus: string | null;
    /** Başarısız ödemede kullanıcıya gösterilecek Türkçe mesaj; aksi halde `null`. */
    failureMessage: string | null;
  } | null;
};

export async function getOrderForViewer(number: string): Promise<OrderView | null> {
  if (!ORDER_NUMBER_PATTERN.test(number)) return null;

  const row = await getDb().order.findUnique({
    where: { number },
    select: {
      number: true,
      userId: true,
      status: true,
      createdAt: true,
      paidAt: true,
      email: true,
      contactName: true,
      subtotalMinor: true,
      discountMinor: true,
      shippingMinor: true,
      totalMinor: true,
      discountCode: true,
      shippingAddress: true,
      payment: { select: { status: true, provider: true, refundStatus: true, errorCode: true, errorMessage: true } },
      items: {
        select: {
          id: true,
          nameSnapshot: true,
          colorSnapshot: true,
          sizeSnapshot: true,
          imageSnapshot: true,
          unitPriceMinor: true,
          qty: true,
          isUpsell: true,
        },
      },
    },
  });
  if (!row) return null;

  let allowed = false;
  if (row.userId) {
    try {
      const session = await getSession();
      allowed = session?.user.id === row.userId;
    } catch {
      allowed = false;
    }
  }
  if (!allowed) {
    const jar = await cookies();
    const secret = getAuthEnv().BETTER_AUTH_SECRET;
    allowed = hasOrderAccess(jar.get(ORDER_ACCESS_COOKIE)?.value, number, secret, Math.floor(Date.now() / 1000));
  }
  if (!allowed) return null;

  const { items, payment, ...withOwner } = row;
  const rest: Omit<typeof withOwner, "userId"> & { userId?: string | null } = withOwner;
  delete rest.userId; // sahip kimliği görünüme çıkmaz
  const stored = payment ? outcomeFromStoredPayment(row.number, payment) : null;
  return {
    ...rest,
    payment: payment
      ? {
          status: payment.status,
          provider: payment.provider,
          refundStatus: payment.refundStatus,
          failureMessage: stored?.kind === "failed" ? stored.message : null,
        }
      : null,
    items: items.map((item) => ({
      id: item.id,
      name: item.nameSnapshot,
      color: item.colorSnapshot,
      size: item.sizeSnapshot,
      imageUrl: item.imageSnapshot,
      unitPriceMinor: item.unitPriceMinor,
      qty: item.qty,
      isUpsell: item.isUpsell,
    })),
  };
}

export type OrderAccessCookie = {
  name: string;
  value: string;
  httpOnly: true;
  sameSite: "lax";
  secure: boolean;
  /** Yalnız sipariş sayfalarına gider. */
  path: "/siparis";
  maxAge: number;
};

/**
 * Callback yanıtına eklenecek erişim çerezi (mevcut geçerli kayıtlar korunur). `existingValue` istek çerezidir.
 * `SameSite=Lax`: iyzico'dan gelen çapraz-site POST yanıtında set edilir, sonraki üst-düzey GET'te gönderilir.
 */
export function buildOrderAccessCookie(existingValue: string | undefined, number: string): OrderAccessCookie {
  const secret = getAuthEnv().BETTER_AUTH_SECRET;
  return {
    name: ORDER_ACCESS_COOKIE,
    value: addOrderAccess(existingValue, number, secret, Math.floor(Date.now() / 1000)),
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/siparis",
    maxAge: ORDER_ACCESS_TTL_SECONDS,
  };
}
