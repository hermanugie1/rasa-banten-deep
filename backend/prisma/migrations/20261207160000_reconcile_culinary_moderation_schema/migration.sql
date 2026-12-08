-- Reconcile Prisma schema with the eight previously applied migrations.
-- Additive migration: no existing rows or migration history are rewritten.
ALTER TABLE "culinary_items" ADD COLUMN "rejection_reason" TEXT;
CREATE TABLE "culinary_moderation_history" (
  "id" SERIAL NOT NULL,
  "culinary_item_id" INTEGER NOT NULL,
  "actor_user_id" INTEGER,
  "action" TEXT NOT NULL,
  "from_status" TEXT,
  "to_status" TEXT NOT NULL,
  "reason" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "culinary_moderation_history_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "culinary_moderation_history_culinary_item_id_created_at_idx" ON "culinary_moderation_history"("culinary_item_id", "created_at");
CREATE INDEX "culinary_moderation_history_actor_user_id_idx" ON "culinary_moderation_history"("actor_user_id");
ALTER TABLE "culinary_moderation_history" ADD CONSTRAINT "culinary_moderation_history_culinary_item_id_fkey" FOREIGN KEY ("culinary_item_id") REFERENCES "culinary_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "culinary_moderation_history" ADD CONSTRAINT "culinary_moderation_history_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
