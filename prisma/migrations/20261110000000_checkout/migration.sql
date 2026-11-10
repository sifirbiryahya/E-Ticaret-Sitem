-- Faz 10 (ödeme akışı): additive. Geri alma (down) için karşılık gelen DROP COLUMN'lar en altta.

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "buyerIp" TEXT,
ADD COLUMN     "cancelledAt" TIMESTAMP(3),
ADD COLUMN     "contactName" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "termsAcceptedAt" TIMESTAMP(3),
ADD COLUMN     "termsVersion" TEXT;

-- AlterTable
ALTER TABLE "OrderItem" ADD COLUMN     "isUpsell" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "skuSnapshot" TEXT;

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "errorCode" TEXT,
ADD COLUMN     "errorMessage" TEXT,
ADD COLUMN     "paymentId" TEXT,
ADD COLUMN     "refundStatus" TEXT,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Rollback (elle):
-- ALTER TABLE "Payment" DROP COLUMN "errorCode", DROP COLUMN "errorMessage", DROP COLUMN "paymentId", DROP COLUMN "refundStatus", DROP COLUMN "updatedAt";
-- ALTER TABLE "OrderItem" DROP COLUMN "isUpsell", DROP COLUMN "skuSnapshot";
-- ALTER TABLE "Order" DROP COLUMN "buyerIp", DROP COLUMN "cancelledAt", DROP COLUMN "contactName", DROP COLUMN "termsAcceptedAt", DROP COLUMN "termsVersion";
