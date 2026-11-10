import "server-only";
import { siteConfig } from "@/config/site";
import type { Prisma } from "@/generated/prisma/client";
import {
  COUPON_LIMIT_ERROR_CODE,
  aggregateStockNeeds,
  failureKindFor,
  failureMessage,
  outcomeFromStoredPayment,
  shouldRetryRefund,
  type PaymentFailureKind,
  type PaymentOutcome,
} from "@/lib/order-payment";
import { getPaymentProvider } from "@/lib/payments/iyzico";
import {
  classifyRetrieve,
  pickStoredRaw,
  verifyRetrieve,
  type IyzicoRetrieveResult,
  type StoredPaymentRaw,
} from "@/lib/payments/iyzico-result";
import { getDb } from "./db";
import { orderConfirmationMail, orderPaymentRefundMail, sendMail, type OrderMailData } from "./mailer";

/**
 * Ödeme sonucu -> sipariş. `markOrderPaid(token)` IDEMPOTENT'tir: callback, webhook ve sayfa yenilemesi
 * aynı token ile defalarca gelebilir; kayıt yalnız bir kez `PAID` olur, stok yalnız bir kez düşer.
 * Kilit: `Payment` satırında koşullu `UPDATE ... WHERE status = 'INIT'` (kazanan tek işlem).
 * Kart verisi hiçbir zaman saklanmaz/loglanmaz.
 */

class PaymentRaceLost extends Error {}
class StockShortage extends Error {
  constructor(readonly variantId: string) {
    super("stock shortage");
  }
}
class OrderNotPayable extends Error {}
class CouponLimitReached extends Error {}

const FALLBACK_IP = "127.0.0.1";

type PaymentWithOrder = Prisma.PaymentGetPayload<{ include: { order: { include: { items: true } } } }>;

async function loadPayment(token: string): Promise<PaymentWithOrder | null> {
  return getDb().payment.findUnique({
    where: { token },
    include: { order: { include: { items: true } } },
  });
}

function mailData(order: PaymentWithOrder["order"]): OrderMailData {
  const address = (order.shippingAddress ?? {}) as Record<string, unknown>;
  const s = (key: string) => (typeof address[key] === "string" ? (address[key] as string) : "");
  return {
    number: order.number,
    email: order.email,
    contactName: order.contactName,
    items: order.items.map((item) => ({
      name: item.nameSnapshot,
      color: item.colorSnapshot,
      size: item.sizeSnapshot,
      qty: item.qty,
      unitPriceMinor: item.unitPriceMinor,
    })),
    subtotalMinor: order.subtotalMinor,
    discountMinor: order.discountMinor,
    shippingMinor: order.shippingMinor,
    totalMinor: order.totalMinor,
    address: {
      line1: s("line1"),
      line2: s("line2") || null,
      postalCode: s("postalCode"),
      district: s("district"),
      city: s("city"),
      phone: s("phone"),
    },
  };
}

/** Kart çekimini geri al: önce aynı gün iptal; olmazsa kalem bazlı iade. Başarısızlık loglanır (elle müdahale). */
async function reversePayment(input: {
  orderNumber: string;
  paymentId: string;
  itemTransactions: StoredPaymentRaw["itemTransactions"];
  ip: string;
}): Promise<"REFUNDED" | "REFUND_FAILED"> {
  const provider = getPaymentProvider();
  try {
    const cancelled = await provider.cancelPayment({
      paymentId: input.paymentId,
      conversationId: input.orderNumber,
      ip: input.ip,
    });
    if (cancelled.ok) return "REFUNDED";
  } catch (error) {
    console.error(
      "[orders] iptal çağrısı başarısız",
      input.orderNumber,
      error instanceof Error ? error.message : "bilinmiyor",
    );
  }

  const refundable = input.itemTransactions.filter(
    (tx): tx is { itemId: string | null; paymentTransactionId: string; paidPriceMinor: number } =>
      tx.paymentTransactionId !== null && (tx.paidPriceMinor ?? 0) > 0,
  );
  if (refundable.length === 0) {
    console.error("[orders] IADE GEREKLI (otomatik yapılamadı): işlem kimliği yok", input.orderNumber);
    return "REFUND_FAILED";
  }
  let allOk = true;
  for (const tx of refundable) {
    try {
      const refunded = await provider.refundPayment({
        paymentTransactionId: tx.paymentTransactionId,
        priceMinor: tx.paidPriceMinor,
        conversationId: input.orderNumber,
        ip: input.ip,
      });
      if (!refunded.ok) allOk = false;
    } catch (error) {
      allOk = false;
      console.error(
        "[orders] iade çağrısı başarısız",
        input.orderNumber,
        error instanceof Error ? error.message : "bilinmiyor",
      );
    }
  }
  if (!allOk) console.error("[orders] IADE GEREKLI (otomatik tamamlanamadı)", input.orderNumber);
  return allOk ? "REFUNDED" : "REFUND_FAILED";
}

/** Başka bir çağrı kararı vermiş: kayıtlı sonucu döndür (iyzico'ya yeniden gitmez). */
async function resolveStored(token: string): Promise<PaymentOutcome> {
  const payment = await loadPayment(token);
  if (!payment) return { kind: "unknown" };
  return outcomeFromStoredPayment(payment.order.number, payment) ?? { kind: "pending", orderNumber: payment.order.number };
}

/**
 * İade/iptali dener ve sonucu yazar (REFUNDED | REFUND_FAILED), siparişi iptal eder, müşteriyi bilgilendirir.
 * REFUND_FAILED güçlü log üretir (elle mutabakat; kişisel veri yok: yalnız sipariş no ve iyzico paymentId).
 */
async function settleReversal(input: {
  paymentRowId: string;
  order: PaymentWithOrder["order"];
  paymentId: string;
  itemTransactions: StoredPaymentRaw["itemTransactions"];
  ip: string;
  /** Yeniden denemede başarısızlık e-postası tekrarlanmaz. */
  mailOnlyWhenRefunded: boolean;
}): Promise<"REFUNDED" | "REFUND_FAILED"> {
  const db = getDb();
  const { order } = input;
  const refundStatus = await reversePayment({
    orderNumber: order.number,
    paymentId: input.paymentId,
    itemTransactions: input.itemTransactions,
    ip: input.ip,
  });
  await db.$transaction([
    db.payment.update({ where: { id: input.paymentRowId }, data: { refundStatus } }),
    db.order.updateMany({
      where: { id: order.id, status: "PENDING_PAYMENT" },
      data: { status: "CANCELLED", cancelledAt: new Date() },
    }),
  ]);
  if (refundStatus === "REFUND_FAILED") {
    console.error(
      "[orders] !!! REFUND_FAILED - ELLE IADE/MUTABAKAT GEREKLI !!! siparis=%s paymentId=%s",
      order.number,
      input.paymentId,
    );
  }
  if (refundStatus === "REFUNDED" || !input.mailOnlyWhenRefunded) {
    void sendMail(
      orderPaymentRefundMail(
        {
          number: order.number,
          email: order.email,
          contactName: order.contactName,
          refunded: refundStatus === "REFUNDED",
        },
        siteConfig.name,
      ),
    );
  }
  return refundStatus;
}

/** Ödeme alınmış ama sipariş tamamlanamıyor: durumu yaz (iade PENDING_REFUND) -> iade/iptal -> sipariş iptali -> bilgilendirme. */
async function failCapturedPayment(
  payment: PaymentWithOrder,
  input: {
    status: "FAILURE" | "STOCK_FAILED";
    errorCode: string;
    errorMessage: string;
    failure: PaymentFailureKind;
    paymentId: string;
    raw: StoredPaymentRaw;
    ip: string;
  },
): Promise<PaymentOutcome> {
  const db = getDb();
  const { order } = payment;
  // Önce talep et: eşzamanlı ikinci çağrı iade çağrısını TEKRARLAMASIN. Süreç iade sırasında ölürse
  // kayıt PENDING_REFUND kalır ve sonraki callback/webhook iadeyi yeniden dener (retryPendingRefund).
  const claimed = await db.payment.updateMany({
    where: { id: payment.id, status: "INIT" },
    data: {
      status: input.status,
      paymentId: input.paymentId,
      paidPriceMinor: input.raw.paidPriceMinor,
      errorCode: input.errorCode,
      errorMessage: input.errorMessage,
      refundStatus: "PENDING_REFUND",
      raw: input.raw as unknown as Prisma.InputJsonValue,
    },
  });
  if (claimed.count === 0) return resolveStored(payment.token as string);

  const refundStatus = await settleReversal({
    paymentRowId: payment.id,
    order,
    paymentId: input.paymentId,
    itemTransactions: input.raw.itemTransactions,
    ip: input.ip,
    mailOnlyWhenRefunded: false,
  });
  return {
    kind: "failed",
    orderNumber: order.number,
    failure: input.failure,
    refundStatus,
    message: failureMessage({ failure: input.failure, refundStatus }),
  };
}

/**
 * Nihai ama iadesi tamamlanmamış ödeme (REFUND_FAILED ya da bayat PENDING_REFUND) için iadeyi yeniden dener.
 * İyimser kilit: yalnız `updatedAt` değişmediyse devralınır -> eşzamanlı iki çağrı çift iade yapmaz.
 */
async function retryPendingRefund(payment: PaymentWithOrder, ip: string): Promise<void> {
  if (!shouldRetryRefund(payment, new Date()) || !payment.paymentId) return;
  const db = getDb();
  const claimed = await db.payment.updateMany({
    where: {
      id: payment.id,
      status: payment.status,
      refundStatus: payment.refundStatus,
      updatedAt: payment.updatedAt,
    },
    data: { refundStatus: "PENDING_REFUND" },
  });
  if (claimed.count === 0) return;
  const raw = payment.raw as Partial<StoredPaymentRaw> | null;
  await settleReversal({
    paymentRowId: payment.id,
    order: payment.order,
    paymentId: payment.paymentId,
    itemTransactions: Array.isArray(raw?.itemTransactions) ? raw.itemTransactions : [],
    ip,
    mailOnlyWhenRefunded: true,
  });
}

export async function markOrderPaid(token: string, options: { ip?: string | null } = {}): Promise<PaymentOutcome> {
  const payment = await loadPayment(token);
  if (!payment) return { kind: "unknown" };
  const { order } = payment;

  // Idempotent kısa devre: karar zaten verilmişse iyzico'ya hiç gitme.
  const stored = outcomeFromStoredPayment(order.number, payment);
  if (stored) {
    if (shouldRetryRefund(payment, new Date())) {
      await retryPendingRefund(payment, options.ip ?? order.buyerIp ?? FALLBACK_IP);
      return resolveStored(token);
    }
    return stored;
  }

  let result: IyzicoRetrieveResult;
  try {
    result = await getPaymentProvider().retrieveCheckoutForm({ token, conversationId: order.number });
  } catch (error) {
    console.error("[orders] iyzico sorgusu başarısız", order.number, error instanceof Error ? error.message : "bilinmiyor");
    return { kind: "pending", orderNumber: order.number };
  }
  // Yalnız KESİN sonuçlar işlenir; belirsiz yanıtlarda Payment INIT kalır (webhook / yeniden callback tekrar sorar).
  const decision = classifyRetrieve(result, Date.now() - payment.createdAt.getTime());
  if (decision === "UNKNOWN") {
    console.warn("[orders] iyzico sonucu belirsiz, bekleniyor", order.number, result.status, result.errorCode ?? "-");
    return { kind: "pending", orderNumber: order.number };
  }

  const ip = options.ip ?? order.buyerIp ?? FALLBACK_IP;
  const db = getDb();
  const raw = pickStoredRaw(result);
  const verdict = verifyRetrieve(result, {
    number: order.number,
    totalMinor: order.totalMinor,
    currency: order.currency,
    token,
  });

  if (!verdict.ok) {
    if (verdict.captured && verdict.paymentId) {
      // Para çekilmiş ama doğrulama tutmuyor (tutar/konuşma uyuşmazlığı): geri al.
      console.error("[orders] ödeme doğrulaması reddedildi", order.number, verdict.reason);
      return failCapturedPayment(payment, {
        status: "FAILURE",
        errorCode: `VERIFY_${verdict.reason}`,
        errorMessage: verdict.reason,
        failure: "VERIFY",
        paymentId: verdict.paymentId,
        raw,
        ip,
      });
    }
    if (verdict.captured) {
      console.error("[orders] ELLE MUDAHALE: çekim var ama paymentId yok", order.number);
    }
    // Para çekilmedi (kart reddi, 3DS iptali, süresi dolmuş token): sipariş PENDING_PAYMENT kalır, tekrar denenir.
    const claimed = await db.payment.updateMany({
      where: { id: payment.id, status: "INIT" },
      data: {
        status: "FAILURE",
        errorCode: verdict.errorCode ?? verdict.reason,
        errorMessage: verdict.errorMessage,
        paymentId: verdict.paymentId,
        refundStatus: "NONE",
        raw: raw as unknown as Prisma.InputJsonValue,
      },
    });
    if (claimed.count === 0) return resolveStored(token);
    const failure = failureKindFor(verdict.reason);
    return {
      kind: "failed",
      orderNumber: order.number,
      failure,
      refundStatus: "NONE",
      message: failureMessage({ failure, refundStatus: "NONE", gatewayMessage: verdict.errorMessage }),
    };
  }

  // Başarılı ödeme: tek işlemde kilit + stok düşümü + kupon sayacı + sipariş PAID.
  try {
    await db.$transaction(
      async (tx) => {
        const claimed = await tx.payment.updateMany({
          where: { id: payment.id, status: "INIT" },
          data: {
            status: "SUCCESS",
            paymentId: verdict.paymentId,
            paidPriceMinor: verdict.paidPriceMinor,
            refundStatus: "NONE",
            errorCode: null,
            errorMessage: null,
            raw: raw as unknown as Prisma.InputJsonValue,
          },
        });
        if (claimed.count === 0) throw new PaymentRaceLost();

        for (const need of aggregateStockNeeds(order.items)) {
          // Koşullu düşüm: stok yetmezse 0 satır etkilenir -> tüm işlem geri alınır.
          const affected = await tx.$executeRaw`
            UPDATE "Variant" SET "stock" = "stock" - ${need.qty}
            WHERE "id" = ${need.variantId} AND "stock" >= ${need.qty}`;
          if (affected === 0) throw new StockShortage(need.variantId);
        }

        if (order.discountCode) {
          // Koşullu artış: limit yoksa ya da dolmadıysa. 0 satır + kupon hâlâ varsa limit dolmuş demektir.
          const affected = await tx.$executeRaw`
            UPDATE "DiscountCode" SET "usedCount" = "usedCount" + 1
            WHERE LOWER("code") = LOWER(${order.discountCode})
              AND ("usageLimit" IS NULL OR "usedCount" < "usageLimit")`;
          if (affected === 0) {
            const exists = await tx.discountCode.findFirst({
              where: { code: { equals: order.discountCode, mode: "insensitive" } },
              select: { id: true },
            });
            if (exists) throw new CouponLimitReached();
          }
        }

        const paid = await tx.order.updateMany({
          where: { id: order.id, status: "PENDING_PAYMENT" },
          data: { status: "PAID", paidAt: new Date() },
        });
        if (paid.count === 0) throw new OrderNotPayable();
      },
      { timeout: 15_000, maxWait: 10_000 },
    );
  } catch (error) {
    if (error instanceof PaymentRaceLost) return resolveStored(token);
    if (error instanceof CouponLimitReached) {
      console.error("[orders] ödeme alındı ama kupon limiti doldu", order.number);
      return failCapturedPayment(payment, {
        status: "FAILURE",
        errorCode: COUPON_LIMIT_ERROR_CODE,
        errorMessage: "Kupon kullanım limiti doldu",
        failure: "COUPON",
        paymentId: verdict.paymentId,
        raw,
        ip,
      });
    }
    if (error instanceof StockShortage || error instanceof OrderNotPayable) {
      const stock = error instanceof StockShortage;
      console.error("[orders] ödeme alındı ama sipariş tamamlanamadı", order.number, stock ? "stok" : "sipariş durumu");
      return failCapturedPayment(payment, {
        status: stock ? "STOCK_FAILED" : "FAILURE",
        errorCode: stock ? "OUT_OF_STOCK" : "VERIFY_ORDER_STATE",
        errorMessage: stock ? "Stok yetersiz" : "Sipariş ödenebilir durumda değil",
        failure: stock ? "STOCK" : "VERIFY",
        paymentId: verdict.paymentId,
        raw,
        ip,
      });
    }
    // Beklenmeyen hata (bağlantı vb.): işlem geri alındı, Payment hâlâ INIT -> webhook/yeniden deneme tamamlar.
    console.error("[orders] ödeme kaydı yazılamadı", order.number, error instanceof Error ? error.message : "bilinmiyor");
    return { kind: "pending", orderNumber: order.number };
  }

  void sendMail(orderConfirmationMail(mailData(order), siteConfig.name));
  return { kind: "paid", orderNumber: order.number, alreadyPaid: false };
}
