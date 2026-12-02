/*
  Warnings:

  - A unique constraint covering the columns `[label]` on the table `MenuItem` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "MenuItem_label_key" ON "MenuItem"("label");
