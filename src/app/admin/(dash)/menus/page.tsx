import type { Metadata } from "next";
import { requirePage } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { requireDb } from "@/lib/db";
import { getProjects, getServices } from "@/lib/content";
import { getBlogPosts, getBlogSettings } from "@/lib/blog";
import { DEFAULT_CTA, defaultFooter, headerNav, type NavItem } from "@/components/layout/nav";
import { PageHeader } from "@/components/admin/kit";
import { MenusClient, type MenuRow } from "./MenusClient";

export const metadata: Metadata = { title: "Menus" };

const toRow = (n: NavItem): MenuRow => ({
  label: n.label,
  href: n.href,
  visible: true,
  newTab: Boolean(n.newTab),
  heroSide: n.side ?? "left",
  dropdown: Boolean(n.dropdown),
});

export default async function AdminMenus() {
  const user = await requirePage("content:view");
  const [rows, blog, services, projects, posts] = await Promise.all([
    requireDb().navigationItem.findMany({ orderBy: [{ location: "asc" }, { order: "asc" }] }),
    getBlogSettings(),
    getServices(),
    getProjects(),
    getBlogPosts(),
  ]);

  const defaults = { header: headerNav(blog.showInHeader).map(toRow), footer: defaultFooter.map(toRow), cta: { ...DEFAULT_CTA, visible: true, newTab: false } };
  const saved = (loc: "HEADER" | "FOOTER") =>
    rows
      .filter((r) => r.location === loc)
      .map((r) => ({ label: r.label, href: r.href, visible: r.visible, newTab: r.newTab, heroSide: (["left", "right", "none"].includes(r.heroSide) ? r.heroSide : "left") as MenuRow["heroSide"], dropdown: r.dropdown }));
  const header = saved("HEADER");
  const footer = saved("FOOTER");
  const ctaRow = rows.find((r) => r.location === "HEADER_CTA");

  const suggestions = [
    { href: "/", label: "Homepage" },
    { href: "/#top", label: "Homepage — top" },
    { href: "/#services", label: "Homepage — services" },
    { href: "/#work", label: "Homepage — work" },
    { href: "/#process", label: "Homepage — process" },
    { href: "/#about", label: "Homepage — about" },
    { href: "/#contact", label: "Homepage — contact" },
    { href: "/work", label: "Work page" },
    { href: "/about", label: "About page" },
    { href: "/team", label: "Team page" },
    { href: "/blog", label: "Blog" },
    { href: "/contact", label: "Contact page" },
    ...services.map((s) => ({ href: `/services/${s.slug}`, label: `Service — ${s.title}` })),
    ...projects.map((p) => ({ href: `/work/${p.slug}`, label: `Project — ${p.title}` })),
    ...posts.map((p) => ({ href: `/blog/${p.slug}`, label: `Article — ${p.title}` })),
    { href: "/privacy-policy", label: "Privacy policy" },
    { href: "/terms", label: "Terms & conditions" },
  ];

  return (
    <>
      <PageHeader
        title="Menus"
        description="Links in the header, the mobile menu, the homepage hero and the footer. Reorder with the arrows; hidden links stay here but aren’t shown."
      />
      <MenusClient
        canEdit={can(user.role, "content:publish")}
        usingDefaults={rows.length === 0}
        header={header.length ? header : defaults.header}
        footer={footer.length ? footer : defaults.footer}
        cta={ctaRow ? { label: ctaRow.label, href: ctaRow.href, visible: ctaRow.visible, newTab: ctaRow.newTab } : defaults.cta}
        defaults={defaults}
        suggestions={suggestions}
      />
    </>
  );
}
