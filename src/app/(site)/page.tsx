import { HomeSections } from "@/components/sections/HomeSections";
import { logoFrom } from "@/components/layout/Logo";
import { getAppearance, getFeaturedProjects, getHero, getHome, getHomeLayout, getMenus, getServices, getSiteSettings, getTicker } from "@/lib/content";
import { resolveMenus } from "@/components/layout/nav";
import { getBlogSettings } from "@/lib/blog";
import type { HeroNavData } from "@/components/sections/Hero";

export default async function HomePage() {
  const [site, hero, ticker, home, services, projects, layout, appearance, blog, saved] = await Promise.all([
    getSiteSettings(),
    getHero(),
    getTicker(),
    getHome(),
    getServices(),
    getFeaturedProjects(),
    getHomeLayout(),
    getAppearance(),
    getBlogSettings(),
    getMenus(),
  ]);
  const menus = resolveMenus(saved, blog.showInHeader);
  const nav: HeroNavData = {
    logo: logoFrom(site),
    services: services.map((s) => ({ slug: s.slug, title: s.title, subtitle: s.subtitle })),
    themeToggle: appearance.mode === "toggle",
    menu: menus.header,
    cta: menus.cta,
  };
  return <HomeSections site={site} hero={hero} ticker={ticker} home={home} services={services} projects={projects} visible={layout.visible} order={layout.order} nav={nav} />;
}
