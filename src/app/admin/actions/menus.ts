"use server";

import { refresh, updateTag } from "next/cache";
import { requireDb } from "@/lib/db";
import { audit } from "@/lib/audit";
import { TAGS } from "@/lib/content";
import { formObject, guarded, type ActionResult } from "@/lib/admin/action";
import { unflatten } from "@/lib/admin/sections";

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const list = (v: unknown): Record<string, unknown>[] =>
  (Array.isArray(v) ? v : v && typeof v === "object" ? Object.values(v) : []).map((r) => (r ?? {}) as Record<string, unknown>);

/** Site paths, "#section" (made "/#section"), full web links, mailto:, tel:. Nothing else. */
function cleanHref(raw: string): string | null {
  const h = raw.trim();
  if (!h) return null;
  if (/^#[\w-]+$/.test(h)) return `/${h}`;
  if (h.startsWith("/") && !h.startsWith("//") && !/\s/.test(h)) return h;
  if (/^https?:\/\/[^\s]+\.[^\s]+$/i.test(h)) return h;
  if (/^(mailto|tel):[^\s]+$/i.test(h)) return h;
  return null;
}

type Row = { label: string; href: string; visible: boolean; newTab: boolean; heroSide: string; dropdown: boolean };

/** Saves header links, footer links and the header button in one go (order follows the form). */
export async function saveMenus(fd: FormData): Promise<ActionResult> {
  return guarded("content:publish", async (user) => {
    const db = requireDb();
    const u = unflatten(formObject(fd)) as { header?: unknown; footer?: unknown; cta?: Record<string, unknown> };
    const fieldErrors: Record<string, string[]> = {};

    const read = (group: "header" | "footer", raw: unknown): Row[] =>
      list(raw).map((o, i) => {
        const label = str(o.label, 40);
        const href = cleanHref(str(o.href, 300));
        if (!label) fieldErrors[`${group}.${i}.label`] = ["Enter the link text."];
        if (!href) fieldErrors[`${group}.${i}.href`] = ['Use a page path like "/team" or "/#services", or a full https:// link.'];
        const side = str(o.heroSide, 10);
        return {
          label,
          href: href ?? "",
          visible: o.visible !== "false",
          newTab: o.newTab === "true",
          heroSide: group === "header" && ["left", "right", "none"].includes(side) ? side : "left",
          dropdown: group === "header" && o.dropdown === "true",
        };
      });

    const header = read("header", u.header);
    const footer = read("footer", u.footer);
    const c = u.cta ?? {};
    const cta = { label: str(c.label, 30), href: cleanHref(str(c.href, 300)), visible: c.visible !== "false", newTab: c.newTab === "true" };
    if (!cta.label) fieldErrors["cta.label"] = ["Enter the button text."];
    if (!cta.href) fieldErrors["cta.href"] = ['Use a page path like "/contact" or a full https:// link.'];
    if (header.length > 12) return { ok: false, error: "The header menu holds up to 12 links." };
    if (footer.length > 20) return { ok: false, error: "The footer menu holds up to 20 links." };
    if (Object.keys(fieldErrors).length) return { ok: false, error: "Some links need attention.", fieldErrors };

    await db.$transaction([
      db.navigationItem.deleteMany({}),
      db.navigationItem.createMany({
        data: [
          ...header.map((r, order) => ({ location: "HEADER" as const, order, ...r })),
          ...footer.map((r, order) => ({ location: "FOOTER" as const, order, ...r, heroSide: "left", dropdown: false })),
          { location: "HEADER_CTA" as const, order: 0, label: cta.label, href: cta.href!, visible: cta.visible, newTab: cta.newTab },
        ],
      }),
    ]);
    await audit("menus.updated", { userId: user.id, entity: "NavigationItem", details: { header: header.length, footer: footer.length } });
    updateTag(TAGS.nav);
    refresh();
    const shown = header.filter((r) => r.visible).length;
    return { ok: true, message: `Menus saved — ${shown} links in the header, ${footer.filter((r) => r.visible).length} in the footer.` };
  });
}

/** Removes every saved menu so the website goes back to its built-in menus. */
export async function resetMenus(): Promise<ActionResult> {
  return guarded("content:publish", async (user) => {
    await requireDb().navigationItem.deleteMany({});
    await audit("menus.reset", { userId: user.id, entity: "NavigationItem" });
    updateTag(TAGS.nav);
    refresh();
    return { ok: true, message: "Menus reset to the defaults." };
  });
}
