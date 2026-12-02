-- AlterTable
ALTER TABLE "culinary_items" ADD COLUMN     "user_id" INTEGER;

-- CreateIndex
CREATE INDEX "culinary_items_user_id_idx" ON "culinary_items"("user_id");

-- AddForeignKey
ALTER TABLE "culinary_items" ADD CONSTRAINT "culinary_items_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
