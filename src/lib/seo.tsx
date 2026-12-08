import type { Metadata } from "next";
import { siteSettings } from "@/content/site";
import { getSeoSettings } from "@/lib/content";

const site = siteSettings;
export type { SiteSettings } from "@/content/schema";

/**
 * The short brand appended to page titles: the last "|" part of the site name
 * ("Creative Content Creator in Doha, Qatar | Jobithlal" → "Jobithlal").
 */
export function brandName(siteName: string) {
  return siteName.split("|").pop()!.trim() || siteName;
}

/** A page title with the brand appended once (never twice when the admin title already ends with it). */
export function fullTitle(title: string, siteName: string) {
  const brand = brandName(siteName);
  return title.toLowerCase().includes(brand.toLowerCase()) ? title : `${title} | ${brand}`;
}

/**
 * Metadata for a page: the admin's SEO overrides for `path` win, then the
 * page's own defaults, then the site-wide defaults from the SEO manager.
 */
export async function seoMetadata(
  path: string,
  fallback: { title?: string; description: string; noindex?: boolean; ogImageUrl?: string },
): Promise<Metadata> {
  const seo = await getSeoSettings();
  const o = seo.pages[path] ?? { noindex: false };
  const title = o.title ?? fallback.title;
  const description = o.description ?? fallback.description;
  const image = o.ogImageUrl ?? fallback.ogImageUrl ?? seo.shareImageUrl ?? "/og";
  const noindex = o.noindex || fallback.noindex || !seo.allowIndexing;
  // `absolute` so the layout's "%s | brand" template is not applied a second time.
  const full = title ? fullTitle(title, seo.siteName) : undefined;
  return {
    ...(full ? { title: { absolute: full } } : {}),
    description,
    alternates: { canonical: path },
    openGraph: {
      title: o.ogTitle ?? full ?? seo.defaultTitle,
      description: o.ogDescription ?? description,
      url: path,
      siteName: seo.siteName,
      type: "website",
      locale: "en_US",
      images: [{ url: image, width: 1200, height: 630, alt: title ?? brandName(seo.siteName) }],
    },
    twitter: { card: "summary_large_image", title: o.ogTitle ?? full ?? seo.defaultTitle, description: o.ogDescription ?? description, images: [image] },
    robots: noindex ? { index: false, follow: true } : undefined,
  };
}

/**
 * Organization (local business) + founder + WebSite structured data. Only facts the
 * site already states: no invented street address, opening hours or reviews.
 */
export function siteJsonLd(
  site: typeof siteSettings = siteSettings,
  opts: { description?: string; image?: string; services?: { title: string; slug: string; description?: string }[] } = {},
) {
  const base = site.url.replace(/\/$/, "");
  const sameAs = site.socials.map((s) => s.url).filter(Boolean);
  const logo = site.logoImageUrl ?? `${base}/icon.png`;
  const services = opts.services ?? [];
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfessionalService",
        "@id": `${base}/#business`,
        name: site.name,
        alternateName: ["Wow World", "JOBITHLAL"],
        description:
          opts.description ??
          "Creative video, photography, motion graphics, AI video and website studio in Doha, Qatar.",
        url: `${base}/`,
        logo: { "@type": "ImageObject", url: logo },
        image: opts.image ?? logo,
        email: site.email,
        telephone: site.whatsapp,
        address: { "@type": "PostalAddress", addressLocality: "Doha", addressCountry: "QA" },
        areaServed: [
          { "@type": "City", name: "Doha" },
          { "@type": "Country", name: "Qatar" },
        ],
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "sales",
          telephone: site.whatsapp,
          email: site.email,
          areaServed: "QA",
        },
        knowsAbout: services.map((s) => s.title),
        ...(services.length
          ? {
              hasOfferCatalog: {
                "@type": "OfferCatalog",
                name: "Creative services",
                itemListElement: services.map((s) => ({
                  "@type": "Offer",
                  itemOffered: {
                    "@type": "Service",
                    name: s.title,
                    url: `${base}/services/${s.slug}`,
                    ...(s.description ? { description: s.description } : {}),
                    areaServed: { "@type": "City", name: "Doha" },
                  },
                })),
              },
            }
          : {}),
        founder: { "@id": `${base}/#person` },
        ...(sameAs.length ? { sameAs } : {}),
      },
      {
        "@type": "Person",
        "@id": `${base}/#person`,
        name: "Jobith Lal",
        jobTitle: "Founder & Creative Director",
        worksFor: { "@id": `${base}/#business` },
        url: `${base}/about`,
        homeLocation: { "@type": "City", name: "Doha" },
        sameAs: ["https://vimeo.com/user33897612", "https://www.instagram.com/your_joepro/"],
      },
      {
        "@type": "WebSite",
        "@id": `${base}/#website`,
        url: `${base}/`,
        name: site.name,
        alternateName: "Wow World Agency Doha",
        inLanguage: "en",
        publisher: { "@id": `${base}/#business` },
      },
    ],
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: new URL(it.path, site.url).toString(),
    })),
  };
}

export function serviceJsonLd(s: { title: string; description: string; slug: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: s.title,
    description: s.description,
    url: new URL(`/services/${s.slug}`, site.url).toString(),
    provider: { "@id": `${site.url}/#business` },
    areaServed: [
      { "@type": "City", name: "Doha" },
      { "@type": "Country", name: "Qatar" },
    ],
  };
}

export function faqJsonLd(faqs: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      // JSON.stringify escaping of "<" prevents breaking out of the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
