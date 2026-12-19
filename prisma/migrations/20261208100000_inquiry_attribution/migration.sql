-- Enquiry attribution (first landing page, referrer host, UTM) and manual qualification.
ALTER TABLE "Inquiry" ADD COLUMN "landingPage" TEXT;
ALTER TABLE "Inquiry" ADD COLUMN "referrer" TEXT;
ALTER TABLE "Inquiry" ADD COLUMN "utmSource" TEXT;
ALTER TABLE "Inquiry" ADD COLUMN "utmMedium" TEXT;
ALTER TABLE "Inquiry" ADD COLUMN "utmCampaign" TEXT;
ALTER TABLE "Inquiry" ADD COLUMN "qualified" BOOLEAN;
CREATE INDEX "Inquiry_landingPage_idx" ON "Inquiry"("landingPage");
