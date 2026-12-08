import type { Metadata, Viewport } from "next";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/inter";
import "./globals.css";
import { getSeoSettings, getSiteSettings } from "@/lib/content";
import { brandName } from "@/lib/seo";
import { VercelAnalytics } from "@/components/analytics/VercelAnalytics";

export async function generateMetadata(): Promise<Metadata> {
  const [site, seo] = await Promise.all([getSiteSettings(), getSeoSettings()]);
  const indexable = seo.allowIndexing;
  const image = seo.shareImageUrl ?? "/og";
  return {
    metadataBase: new URL(seo.canonicalDomain || site.url),
    title: { default: seo.defaultTitle, template: `%s | ${brandName(seo.siteName)}` },
    description: seo.defaultDescription,
    applicationName: brandName(seo.siteName),
    authors: [{ name: "Jobith Lal", url: site.url }],
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      siteName: seo.siteName,
      locale: "en_US",
      url: "/",
      title: seo.defaultTitle,
      description: seo.defaultDescription,
      images: [{ url: image, width: 1200, height: 630, alt: seo.siteName }],
    },
    twitter: { card: "summary_large_image", images: [image] },
    robots: indexable ? { index: true, follow: true } : { index: false, follow: false },
    verification: {
      ...(seo.verification.google ? { google: seo.verification.google } : {}),
      ...(seo.verification.bing ? { other: { "msvalidate.01": seo.verification.bing } } : {}),
    },
    formatDetection: { telephone: false },
    category: "Creative agency",
    other: { "geo.region": "QA-DA", "geo.placename": "Doha, Qatar" },
  };
}

export const viewport: Viewport = {
  themeColor: "#080A08",
  colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        {children}
        <VercelAnalytics />
      </body>
    </html>
  );
}
