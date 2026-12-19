import { Suspense } from "react";
import { logoFrom } from "@/components/layout/Logo";
import { Header, HeaderShell } from "./Header";
import { Footer } from "./Footer";
import { Providers, ScrollReset } from "./Providers";
import { getAnalyticsSettings, getAppearance, getMenus, getSeoSettings, getServices, getSiteSettings } from "@/lib/content";
import { resolveMenus } from "./nav";
import { ThemeScript } from "./Theme";
import { getBlogSettings } from "@/lib/blog";
import { Analytics } from "@/components/analytics/Analytics";
import { AttributionCapture } from "@/components/analytics/AttributionCapture";
import { JsonLd, siteJsonLd } from "@/lib/seo";

/** Public-site frame: header, main landmark and footer. The admin has its own layout. */
export async function SiteChrome({ children }: { children: React.ReactNode }) {
  const [site, services, analytics, appearance, blog, seo, saved] = await Promise.all([getSiteSettings(), getServices(), getAnalyticsSettings(), getAppearance(), getBlogSettings(), getSeoSettings(), getMenus()]);
  const menus = resolveMenus(saved, blog.showInHeader);
  const ga = analytics.enabled && analytics.ga4MeasurementId ? analytics.ga4MeasurementId : null;
  const headerProps = {
    logo: logoFrom(site),
    services: services.map((s) => ({ slug: s.slug, title: s.title, subtitle: s.subtitle })),
    themeToggle: appearance.mode === "toggle",
    menu: menus.header,
    cta: menus.cta,
  };
  return (
    <>
      <ThemeScript appearance={appearance} />
      <JsonLd
        data={siteJsonLd(site, {
          description: seo.defaultDescription,
          image: seo.shareImageUrl,
          services: services.map((s) => ({ title: s.title, slug: s.slug, description: s.subtitle })),
        })}
      />
      <Providers>
        <Suspense fallback={null}>
          <ScrollReset />
          <AttributionCapture />
        </Suspense>
        <Suspense fallback={<HeaderShell {...headerProps} pathname={null} />}>
          <Header {...headerProps} />
        </Suspense>
        <main id="main" tabIndex={-1} className="outline-none">
          {children}
        </main>
        <Footer site={site} services={services} links={menus.footer} cookieSettings={Boolean(ga && analytics.requireConsent)} />
        {ga && (
          <Suspense fallback={null}>
            <Analytics measurementId={ga} requireConsent={analytics.requireConsent} />
          </Suspense>
        )}
      </Providers>
    </>
  );
}
