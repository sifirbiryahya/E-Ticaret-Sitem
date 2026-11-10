-- Faz 11 (yönetim paneli): additive. Geri alma (down) için karşılık gelen DROP'lar en altta.

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "adminNote" TEXT;

-- CreateIndex
CREATE INDEX "Order_status_createdAt_idx" ON "Order"("status", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_actorId_createdAt_idx" ON "AuditLog"("actorId", "createdAt");

-- Rollback (elle):
-- DROP INDEX "AuditLog_actorId_createdAt_idx";
-- DROP INDEX "Order_status_createdAt_idx";
-- ALTER TABLE "Order" DROP COLUMN "adminNote";
