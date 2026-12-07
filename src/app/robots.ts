import type { MetadataRoute } from "next";
import { getSeoSettings } from "@/lib/content";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const seo = await getSeoSettings();
  // Indexing can be switched off in the SEO manager; *.vercel.app hosts always get a noindex header (next.config).
  const allow = seo.allowIndexing;
  // When indexing is off, crawling stays open so search engines can read the
  // noindex tag/header on every page and drop it; a "Disallow: /" would hide that
  // tag and could leave bare URLs in results.
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: allow ? ["/admin", "/api", "/og"] : ["/admin", "/api"] }],
    ...(allow ? { sitemap: new URL("/sitemap.xml", seo.canonicalDomain).toString() } : {}),
  };
}
