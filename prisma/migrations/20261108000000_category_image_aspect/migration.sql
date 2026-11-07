-- CreateEnum
CREATE TYPE "CategoryImageAspect" AS ENUM ('SQUARE', 'PORTRAIT');

-- AlterTable
ALTER TABLE "Category" ADD COLUMN     "imageAspect" "CategoryImageAspect" NOT NULL DEFAULT 'PORTRAIT';
