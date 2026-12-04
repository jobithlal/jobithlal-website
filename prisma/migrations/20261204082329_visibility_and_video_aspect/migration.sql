-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "hiddenParts" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "ProjectMedia" ADD COLUMN     "aspect" TEXT NOT NULL DEFAULT 'auto',
ADD COLUMN     "hidden" BOOLEAN NOT NULL DEFAULT false;
