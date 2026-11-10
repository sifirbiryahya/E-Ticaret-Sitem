import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { AuditDiff } from "@/lib/admin/audit-diff";

/** Denetim kaydı yazılacak işlem istemcisi (yalnız `auditLog` gerekir; testte sahte verilebilir). */
export type AuditClient = Pick<Prisma.TransactionClient, "auditLog">;

export type AuditEntry = {
  actorId: string;
  /** "product.update", "order.ship" … */
  action: string;
  entity: string;
  entityId: string;
  diff?: AuditDiff | Record<string, unknown> | null;
};

/**
 * Yönetim yazımlarının TEK denetim noktası. Değişiklikle AYNI `$transaction` içinde çağrılır:
 * değişiklik yazılıp log yazılamazsa (ya da tersi) ikisi birlikte geri alınır.
 */
export async function writeAudit(tx: AuditClient, entry: AuditEntry): Promise<void> {
  await tx.auditLog.create({
    data: {
      actorId: entry.actorId,
      action: entry.action,
      entity: entry.entity,
      entityId: entry.entityId,
      ...(entry.diff ? { diff: entry.diff as Prisma.InputJsonValue } : {}),
    },
  });
}
