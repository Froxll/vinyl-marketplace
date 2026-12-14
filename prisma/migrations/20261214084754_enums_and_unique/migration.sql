/*
  Warnings:

  - The `status` column on the `offers` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `status` column on the `records` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - A unique constraint covering the columns `[user_id,record_id]` on the table `conversations` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "RecordStatus" AS ENUM ('FOR_SALE', 'SOLD');

-- CreateEnum
CREATE TYPE "OfferStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');

-- AlterTable
ALTER TABLE "offers" DROP COLUMN "status",
ADD COLUMN     "status" "OfferStatus" NOT NULL DEFAULT 'PENDING';

-- AlterTable
ALTER TABLE "records" DROP COLUMN "status",
ADD COLUMN     "status" "RecordStatus" NOT NULL DEFAULT 'FOR_SALE';

-- CreateIndex
CREATE UNIQUE INDEX "conversations_user_id_record_id_key" ON "conversations"("user_id", "record_id");
