/**
 * Site menus. The header and footer links are edited in Admin → Menus (NavigationItem
 * table); the lists below are the defaults used until that table has rows.
 */
export type HeroSide = "left" | "right" | "none";

export type NavItem = {
  label: string;
  href: string;
  /** Homepage section id for scroll-spy (derived from "/#id" links). */
  section?: string;
  /** Path prefix that marks the link active on inner pages. */
  match?: string;
  newTab?: boolean;
  /** Homepage hero: which pill the link sits in. */
  side?: HeroSide;
  /** Show the services list as a dropdown under this link. */
  dropdown?: boolean;
};

export type NavCta = { label: string; href: string; newTab?: boolean; hidden?: boolean };

export type Menus = { header: NavItem[]; footer: NavItem[]; cta: NavCta };

/** Fills in scroll-spy section and active-page prefix from the link itself. */
export function navItem(label: string, href: string, extra: Partial<NavItem> = {}): NavItem {
  const hash = href.match(/^\/?#([\w-]+)$/)?.[1];
  const section = hash;
  let match: string | undefined;
  if (hash) match = hash === "top" ? "/" : `/${hash}`;
  else if (href.startsWith("/")) match = href.split(/[?#]/)[0] || "/";
  return { label, href, section, match, ...extra };
}

export const DEFAULT_CTA: NavCta = { label: "Start a project", href: "/contact" };

export const defaultHeader: NavItem[] = [
  navItem("Home", "/#top", { side: "left" }),
  navItem("Services", "/#services", { side: "left", dropdown: true }),
  navItem("Work", "/#work", { side: "left" }),
  navItem("Process", "/#process", { side: "right" }),
  navItem("About", "/#about", { side: "right" }),
  navItem("Team", "/team", { side: "right" }),
  navItem("Contact", "/#contact", { side: "none" }),
];

/** Blog link. Before menus are edited it shows in the header only when Admin → Blog asked for it. */
export const blogNavItem: NavItem = navItem("Blog", "/blog", { side: "left" });

/** Default header, with Blog before Contact when enabled. */
export const headerNav = (showBlog: boolean): NavItem[] =>
  showBlog ? [...defaultHeader.slice(0, -1), blogNavItem, defaultHeader[defaultHeader.length - 1]] : defaultHeader;

export const defaultFooter: NavItem[] = [
  navItem("Home", "/"),
  navItem("Services", "/#services"),
  navItem("Work", "/work"),
  navItem("About", "/about"),
  navItem("Team", "/team"),
  navItem("Blog", "/blog"),
  navItem("Contact", "/contact"),
];

/** Saved menus where they exist, otherwise the defaults. */
export function resolveMenus(saved: Partial<Menus> | null, showBlog: boolean): Menus {
  return {
    header: saved?.header ?? headerNav(showBlog),
    footer: saved?.footer ?? defaultFooter,
    cta: saved?.cta ?? DEFAULT_CTA,
  };
}

/** Link attributes for "open in new tab". */
export const newTabProps = (newTab?: boolean) => (newTab ? { target: "_blank", rel: "noopener noreferrer" } : {});
