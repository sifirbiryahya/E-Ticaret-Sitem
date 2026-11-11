import "server-only";
import { pendingOrderCutoff } from "@/lib/cron-auth";
import { getDb } from "./db";

export type CleanupReport = {
  cancelledPending: number;
  deletedMessages: number;
  refundAttention: number;
};

/** Okunmuş iletişim mesajları bu süreden sonra silinir (KVKK: gereksiz saklama yok). */
export const READ_MESSAGE_RETENTION_DAYS = 180;
/** Ödeme denemesi bu kadar yakınsa (INIT) sipariş iptal edilmez: callback gelmek üzere olabilir. */
const RECENT_ATTEMPT_HOURS = 2;

/**
 * Günlük bakım (CHECKLIST-LAUNCH F, G):
 *  1) Süresi dolan (> 24 saat) ödenmemiş siparişleri iptal eder. Stok ödeme ONAYINDA düşüldüğü ve kupon sayacı yalnız
 *     ödenmişte arttığı için iade gerekmez. TEK atomik SQL: `status='PENDING_PAYMENT'` koşulu ve ödeme kontrolü aynı
 *     ifadede olduğundan, aynı anda `markOrderPaid` siparişi PAID yaparsa bu ifade o satırı eşleştirmez (araya girme
 *     penceresi yok). Başarılı ya da son 2 saatte denenmiş ödemesi olan sipariş iptal edilmez; tekrar çalıştırmak güvenlidir.
 *  2) 180 günden eski OKUNMUŞ iletişim mesajlarını siler.
 *  3) İadesi takılan ödemeleri sayar ve loglar (elle iyzico panelinden iade edilir).
 */
export async function runOrderMaintenance(now: Date = new Date()): Promise<CleanupReport> {
  const db = getDb();
  const orderCutoff = pendingOrderCutoff(now);
  const recentAttempt = new Date(now.getTime() - RECENT_ATTEMPT_HOURS * 60 * 60 * 1000);

  const cancelledPending = await db.$executeRaw`
    UPDATE "Order" o
    SET "status" = 'CANCELLED', "cancelledAt" = ${now}
    WHERE o."status" = 'PENDING_PAYMENT'
      AND o."createdAt" < ${orderCutoff}
      AND NOT EXISTS (
        SELECT 1 FROM "Payment" p
        WHERE p."orderId" = o."id"
          AND (p."status" = 'SUCCESS' OR p."updatedAt" > ${recentAttempt})
      )`;

  const messageCutoff = new Date(now.getTime() - READ_MESSAGE_RETENTION_DAYS * 24 * 60 * 60 * 1000);
  const deleted = await db.contactMessage.deleteMany({ where: { readAt: { not: null, lt: messageCutoff } } });

  const refundAttention = await db.payment.count({
    where: { refundStatus: { in: ["REFUND_FAILED", "PENDING_REFUND"] } },
  });
  if (refundAttention > 0) {
    // Kart/kişi verisi yok; yalnız adet. Ayrıntı yönetim panelinde / iyzico panelinde.
    console.error(`[maintenance] REFUND_FAILED - ELLE IADE: ${refundAttention} ödeme iade bekliyor`);
  }
  return { cancelledPending, deletedMessages: deleted.count, refundAttention };
}
