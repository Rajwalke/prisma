/*
  Warnings:

  - The values [maker,taker] on the enum `orderType` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "orderType_new" AS ENUM ('market', 'limit');
ALTER TABLE "order" ALTER COLUMN "type" TYPE "orderType_new" USING ("type"::text::"orderType_new");
ALTER TYPE "orderType" RENAME TO "orderType_old";
ALTER TYPE "orderType_new" RENAME TO "orderType";
DROP TYPE "public"."orderType_old";
COMMIT;
