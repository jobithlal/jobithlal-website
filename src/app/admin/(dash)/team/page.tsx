import type { Metadata } from "next";
import { requirePage } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { requireDb } from "@/lib/db";
import { storageConfigured } from "@/lib/media";
import { PageHeader } from "@/components/admin/kit";
import { TeamClient } from "./TeamClient";

export const metadata: Metadata = { title: "Team" };

export default async function AdminTeam() {
  const user = await requirePage("content:view");
  const rows = await requireDb().teamMember.findMany({ orderBy: { order: "asc" }, include: { photo: true } });
  return (
    <>
      <PageHeader
        title="Team"
        description={
          <span>
            People on the{" "}
            <a href="/team" target="_blank" rel="noopener" className="text-accent hover:underline">
              /team page ↗
            </a>
            . Drag order with the arrows; hidden people stay here but aren’t shown.
          </span>
        }
      />
      <TeamClient
        canEdit={can(user.role, "content:publish")}
        storageReady={storageConfigured()}
        initial={rows.map((m) => ({
          id: m.id,
          name: m.name,
          role: m.role,
          focal: m.focal,
          visible: m.visible,
          photo: m.photo ? { id: m.photo.id, url: m.photo.url, posterUrl: m.photo.posterUrl, type: m.photo.type, alt: m.photo.alt } : null,
        }))}
      />
    </>
  );
}
