"use server";

import { refresh, updateTag } from "next/cache";
import { requireDb } from "@/lib/db";
import { audit } from "@/lib/audit";
import { TAGS } from "@/lib/content";
import { formObject, guarded, type ActionResult } from "@/lib/admin/action";
import { unflatten } from "@/lib/admin/sections";

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Saves the whole team list: order follows the form, removed rows are deleted. */
export async function saveTeam(fd: FormData): Promise<ActionResult> {
  return guarded("content:publish", async (user) => {
    const db = requireDb();
    const u = unflatten(formObject(fd)) as { members?: unknown };
    const raw = Array.isArray(u.members) ? u.members : u.members && typeof u.members === "object" ? Object.values(u.members) : [];
    const rows = raw.map((r) => {
      const o = (r ?? {}) as Record<string, unknown>;
      return {
        id: str(o.id, 40) || null,
        name: str(o.name, 80),
        role: str(o.role, 200),
        photoId: str(o.photo, 40) || null,
        focal: str(o.focal, 20) || "50% 30%",
        visible: o.visible !== "false",
      };
    });

    const fieldErrors: Record<string, string[]> = {};
    rows.forEach((r, i) => {
      if (!r.name) fieldErrors[`members.${i}.name`] = ["Enter a name."];
      if (!r.role) fieldErrors[`members.${i}.role`] = ["Enter a role."];
      if (!/^\d{1,3}% \d{1,3}%$/.test(r.focal)) fieldErrors[`members.${i}.focal`] = ['Use two percentages, e.g. "50% 30%".'];
    });
    if (Object.keys(fieldErrors).length) return { ok: false, error: "Some fields need attention.", fieldErrors };

    const photoIds = [...new Set(rows.map((r) => r.photoId).filter(Boolean))] as string[];
    if (photoIds.length && (await db.mediaAsset.count({ where: { id: { in: photoIds }, type: "IMAGE" } })) !== photoIds.length) {
      return { ok: false, error: "A selected photo no longer exists. Choose it again." };
    }

    const keep = rows.map((r) => r.id).filter(Boolean) as string[];
    await db.$transaction([
      db.teamMember.deleteMany({ where: { id: { notIn: keep } } }),
      ...rows.map((r, order) => {
        const data = { name: r.name, role: r.role, photoId: r.photoId, focal: r.focal, visible: r.visible, order };
        return r.id ? db.teamMember.update({ where: { id: r.id }, data }) : db.teamMember.create({ data });
      }),
    ]);
    await audit("team.updated", { userId: user.id, entity: "TeamMember", details: { count: rows.length } });
    updateTag(TAGS.team);
    refresh();
    const shown = rows.filter((r) => r.visible).length;
    return { ok: true, message: `Team saved — ${shown} ${shown === 1 ? "person" : "people"} on the website.` };
  });
}
