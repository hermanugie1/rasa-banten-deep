CREATE TABLE "culinary_revisions" (
  "id" SERIAL NOT NULL,
  "culinary_item_id" INTEGER NOT NULL,
  "created_by_user_id" INTEGER,
  "reviewed_by_user_id" INTEGER,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "snapshot" JSONB NOT NULL,
  "reason" TEXT,
  "review_note" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reviewed_at" TIMESTAMP(3),
  CONSTRAINT "culinary_revisions_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "culinary_revisions_culinary_item_id_created_at_idx" ON "culinary_revisions"("culinary_item_id", "created_at");
CREATE INDEX "culinary_revisions_status_created_at_idx" ON "culinary_revisions"("status", "created_at");
CREATE INDEX "culinary_revisions_created_by_user_id_idx" ON "culinary_revisions"("created_by_user_id");
ALTER TABLE "culinary_revisions" ADD CONSTRAINT "culinary_revisions_culinary_item_id_fkey" FOREIGN KEY ("culinary_item_id") REFERENCES "culinary_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "culinary_revisions" ADD CONSTRAINT "culinary_revisions_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "culinary_revisions" ADD CONSTRAINT "culinary_revisions_reviewed_by_user_id_fkey" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
