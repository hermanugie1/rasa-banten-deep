-- RASA BANTEN DEEP CMS Navigation & Page Management integration v1.1.0
-- Incremental migration. Existing MenuItem/Page rows and identifiers are preserved.
-- This migration targets the main project validation database after review.
BEGIN;

CREATE TYPE "MenuDestinationType" AS ENUM ('PAGE', 'CUSTOM_URL', 'NONE');
CREATE TYPE "MenuInteractionType" AS ENUM ('TOGGLE', 'NAVIGATE_AND_TOGGLE', 'NAVIGATE');

ALTER TABLE public."MenuItem"
  ADD COLUMN "parentId" INTEGER,
  ADD COLUMN "destinationType" "MenuDestinationType" NOT NULL DEFAULT 'CUSTOM_URL',
  ADD COLUMN "pageId" INTEGER,
  ADD COLUMN "customUrl" TEXT,
  ADD COLUMN "interactionType" "MenuInteractionType" NOT NULL DEFAULT 'NAVIGATE',
  ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE public."Page"
  ADD COLUMN "status" TEXT NOT NULL DEFAULT 'DRAFT';

-- Align the database default with the reconciled Prisma schema.
ALTER TABLE public."Page"
  ALTER COLUMN "updatedAt" SET DEFAULT CURRENT_TIMESTAMP;

-- Preserve old destinations for ordinary root menus.
UPDATE public."MenuItem"
SET "customUrl" = COALESCE(NULLIF(BTRIM("path"), ''), '/'),
    "destinationType" = 'CUSTOM_URL'::"MenuDestinationType",
    "interactionType" = 'NAVIGATE'::"MenuInteractionType";

-- Approved mapping: Tentang is a dropdown parent, not a direct destination.
UPDATE public."MenuItem"
SET "customUrl" = NULL,
    "destinationType" = 'NONE'::"MenuDestinationType",
    "interactionType" = 'TOGGLE'::"MenuInteractionType"
WHERE LOWER(BTRIM("label")) = 'tentang' AND "parentId" IS NULL;

-- Existing pages remain public after the publication gate is introduced.
UPDATE public."Page" SET "status" = 'PUBLISHED';

DO $$
DECLARE
  legacy_index_definition TEXT;
  about_parent_id INTEGER;
  about_page_id INTEGER;
BEGIN
  IF EXISTS (
    SELECT 1 FROM public."MenuItem"
    WHERE "parentId" IS NULL
    GROUP BY LOWER(BTRIM("label")) HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate case-insensitive root menu labels; resolve before CMS migration';
  END IF;

  SELECT id INTO about_parent_id
  FROM public."MenuItem"
  WHERE LOWER(BTRIM(label)) = 'tentang' AND "parentId" IS NULL
  ORDER BY id LIMIT 1;

  SELECT id INTO about_page_id
  FROM public."Page"
  WHERE slug = 'tentang'
  ORDER BY id LIMIT 1;

  IF about_parent_id IS NULL OR about_page_id IS NULL THEN
    RAISE EXCEPTION 'Expected legacy Tentang root menu and Page slug=tentang were not found; aborting safe backfill';
  END IF;

  SELECT indexdef INTO legacy_index_definition
  FROM pg_indexes
  WHERE schemaname = 'public' AND indexname = 'MenuItem_label_key';

  IF legacy_index_definition IS NOT NULL THEN
    IF LOWER(legacy_index_definition) NOT LIKE '%create unique index%'
       OR LOWER(legacy_index_definition) NOT LIKE '%(label)%' THEN
      RAISE EXCEPTION 'MenuItem_label_key has an unexpected definition: %', legacy_index_definition;
    END IF;
    DROP INDEX public."MenuItem_label_key";
  END IF;

  -- Create the child entry only if it does not already exist.
  IF NOT EXISTS (
    SELECT 1 FROM public."MenuItem"
    WHERE "parentId" = about_parent_id
      AND LOWER(BTRIM(label)) = 'tentang rasa banten'
  ) THEN
    INSERT INTO public."MenuItem"
      (label, path, "parentId", "destinationType", "pageId", "customUrl", "interactionType", "order", "isActive", "createdAt", "updatedAt")
    VALUES
      ('Tentang RASA BANTEN', '/halaman/tentang', about_parent_id, 'PAGE', about_page_id, NULL, 'NAVIGATE', 1, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
  END IF;
END $$;

CREATE UNIQUE INDEX "MenuItem_root_label_ci_key"
  ON public."MenuItem" (LOWER(BTRIM("label")))
  WHERE "parentId" IS NULL;
CREATE UNIQUE INDEX "MenuItem_parent_label_ci_key"
  ON public."MenuItem" ("parentId", LOWER(BTRIM("label")))
  WHERE "parentId" IS NOT NULL;

CREATE INDEX "MenuItem_parentId_order_idx"
  ON public."MenuItem" ("parentId", "order");
CREATE INDEX "MenuItem_pageId_idx"
  ON public."MenuItem" ("pageId");
CREATE INDEX "Page_status_idx" ON public."Page" ("status");

ALTER TABLE public."MenuItem"
  ADD CONSTRAINT "MenuItem_parentId_fkey"
  FOREIGN KEY ("parentId") REFERENCES public."MenuItem"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE public."MenuItem"
  ADD CONSTRAINT "MenuItem_pageId_fkey"
  FOREIGN KEY ("pageId") REFERENCES public."Page"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE public."MenuItem"
  ADD CONSTRAINT "MenuItem_destination_check"
  CHECK (
    ("destinationType" = 'PAGE' AND "pageId" IS NOT NULL AND "customUrl" IS NULL)
    OR ("destinationType" = 'CUSTOM_URL' AND "pageId" IS NULL AND "customUrl" IS NOT NULL AND LENGTH(BTRIM("customUrl")) > 0)
    OR ("destinationType" = 'NONE' AND "pageId" IS NULL AND "customUrl" IS NULL)
  );

ALTER TABLE public."Page"
  ADD CONSTRAINT "Page_status_check"
  CHECK ("status" IN ('DRAFT', 'PUBLISHED'));

COMMIT;
