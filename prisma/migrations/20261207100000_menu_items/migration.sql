-- Menus admin: header/footer links, the header button, and per-link options.
ALTER TYPE "NavLocation" ADD VALUE IF NOT EXISTS 'HEADER_CTA';

ALTER TABLE "NavigationItem" ADD COLUMN IF NOT EXISTS "newTab" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "NavigationItem" ADD COLUMN IF NOT EXISTS "heroSide" TEXT NOT NULL DEFAULT 'left';
ALTER TABLE "NavigationItem" ADD COLUMN IF NOT EXISTS "dropdown" BOOLEAN NOT NULL DEFAULT false;

-- The rows seeded earlier were placeholders the site never read (it used built-in menus).
-- Clear them so the website keeps showing exactly what it shows today until menus are edited.
DELETE FROM "NavigationItem";
