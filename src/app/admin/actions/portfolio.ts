"use server";

import { z } from "zod";
import { PROJECT_PARTS, parseHiddenParts } from "@/content/visibility";

import { parseVideoLink } from "@/lib/video-embed";
import { refresh, updateTag, revalidatePath } from "next/cache";
import { requireDb } from "@/lib/db";
import { audit } from "@/lib/audit";
import { TAGS } from "@/lib/content";
import { can } from "@/lib/auth/permissions";
import { formObject, guarded, optionalText, slugify, slugSchema, type ActionResult } from "@/lib/admin/action";

const VIDEO_ASPECTS = ["auto", "16:9", "9:16", "1:1", "4:5"] as const;

const lines = (max: number) =>
  z
    .string()
    .optional()
    .transform((v) =>
      (v ?? "")
        .split(/\r?\n|,/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, max),
    );

const assetId = z.string().max(40).optional().transform((v) => (v ? v : null));

const projectSchema = z.object({
  title: z.string().trim().min(2, "Add a title.").max(140),
  slug: z.string().trim().optional(),
  categoryId: z.string().min(1, "Choose a category.").max(40),
  client: optionalText(140),
  hideClient: z.enum(["true", "false"]).optional().transform((v) => v === "true"),
  projectDate: z
    .string()
    .optional()
    .transform((v) => (v ? new Date(v) : null))
    .refine((d) => d === null || !isNaN(d.getTime()), "Invalid date."),
  summary: z.string().trim().min(10, "Write a short summary (10+ characters).").max(300),
  overview: z.string().trim().min(10, "Write an overview.").max(8000),
  challenge: optionalText(8000),
  approach: optionalText(8000),
  deliverables: lines(30),
  outcome: optionalText(4000),
  outcomeVerified: z.enum(["true", "false"]).optional().transform((v) => v === "true"),
  coverId: assetId,
  mobileCoverId: assetId,
  videoId: assetId,
  externalVideoUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || parseVideoLink(v) !== null, "Use a YouTube or Vimeo video link."),
  focal: z.string().trim().regex(/^\d{1,3}% \d{1,3}%$/, "Use the form '50% 50%'.").default("50% 50%"),
  tags: lines(20),
  featured: z.enum(["true", "false"]).optional().transform((v) => v === "true"),
  order: z.coerce.number().int().min(0).max(9999).default(0),
  seoTitle: optionalText(70),
  seoDescription: optionalText(170),
  ogImageId: assetId,
  gallery: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]).filter(Boolean).slice(0, 60)),
  videoItem: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]).filter(Boolean).slice(0, 60)),
  videoCaption: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]).map((c) => c.trim().slice(0, 200))),
  videoShape: z.enum(["auto", "portrait", "square", "landscape"]).default("auto"),
  videoAspect: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]).map((a) => (VIDEO_ASPECTS.includes(a as never) ? a : "auto"))),
  videoHidden: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]).map((x) => x === "true")),
  galleryHidden: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]).filter(Boolean)),
  hiddenParts: z
    .string()
    .optional()
    .transform((v) => parseHiddenParts(v, PROJECT_PARTS)),
  intent: z.enum(["save", "publish", "unpublish"]).default("save"),
});

/** Looks up a Vimeo video's thumbnail via oEmbed (no API key needed). Null when unavailable. */
async function vimeoThumbnail(url: string): Promise<string | null> {
  const link = parseVideoLink(url);
  if (link?.provider !== "vimeo") return null;
  try {
    const res = await fetch(`https://vimeo.com/api/oembed.json?width=720&url=${encodeURIComponent(url)}`, { signal: AbortSignal.timeout(5000), cache: "no-store" });
    if (!res.ok) return null;
    const body = (await res.json()) as { thumbnail_url?: string };
    return body.thumbnail_url?.startsWith("https://") ? body.thumbnail_url : null;
  } catch {
    return null;
  }
}

export async function saveProject(projectId: string | null, fd: FormData): Promise<ActionResult<{ id: string }>> {
  return guarded("portfolio:edit", async (user) => {
    const data = projectSchema.parse(formObject(fd));
    if (data.intent !== "save" && !can(user.role, "portfolio:publish")) {
      return { ok: false, error: "Your role can save drafts but not publish." };
    }
    const slugParse = slugSchema.safeParse(data.slug || slugify(data.title));
    if (!slugParse.success) return { ok: false, error: "Check the URL slug.", fieldErrors: { slug: slugParse.error.issues.map((i) => i.message) } };
    const slug = slugParse.data;

    const db = requireDb();
    // Only reference media that exists (ids come from the browser).
    // Video entries are uploaded-file ids or YouTube/Vimeo links.
    const isLink = (x: string) => /^https?:\/\//i.test(x);
    const badLink = data.videoItem.find((x) => isLink(x) && !parseVideoLink(x));
    if (badLink) return { ok: false, error: `This isn't a YouTube or Vimeo video link: ${badLink.slice(0, 80)}` };
    const fileVideoIds = data.videoItem.filter((x) => !isLink(x));
    const ids = [data.coverId, data.mobileCoverId, data.videoId, data.ogImageId, ...data.gallery, ...fileVideoIds].filter(Boolean) as string[];
    if (ids.length) {
      const found = await db.mediaAsset.count({ where: { id: { in: [...new Set(ids)] } } });
      if (found !== new Set(ids).size) return { ok: false, error: "One of the selected media files no longer exists. Choose it again." };
    }
    if (fileVideoIds.length) {
      const nonVideo = await db.mediaAsset.count({ where: { id: { in: fileVideoIds }, type: { not: "VIDEO" } } });
      if (nonVideo) return { ok: false, error: "Only videos can be added to the Videos section." };
    }
    const videoItems = [...new Set(data.videoItem)];
    const imageIds = [...new Set(data.gallery)].filter((id) => !fileVideoIds.includes(id));
    // Thumbnails for Vimeo links (YouTube's are derived from the id). Reuse ones already looked up.
    const known = projectId
      ? new Map(
          (await db.projectMedia.findMany({ where: { projectId, externalUrl: { not: null } }, select: { externalUrl: true, externalThumb: true } })).map((m) => [m.externalUrl!, m.externalThumb]),
        )
      : new Map<string, string | null>();
    const thumbs = new Map<string, string | null>();
    await Promise.all(
      videoItems.filter(isLink).map(async (url) => thumbs.set(url, known.get(url) ?? (await vimeoThumbnail(url)))),
    );

    const existing = projectId ? await db.project.findUniqueOrThrow({ where: { id: projectId }, select: { status: true, publishedAt: true } }) : null;
    const status = data.intent === "publish" ? "PUBLISHED" : data.intent === "unpublish" ? "DRAFT" : (existing?.status ?? "DRAFT");

    const fields = {
      title: data.title,
      slug,
      categoryId: data.categoryId,
      client: data.client ?? null,
      hideClient: data.hideClient,
      projectDate: data.projectDate,
      summary: data.summary,
      overview: data.overview,
      challenge: data.challenge ?? null,
      approach: data.approach ?? null,
      deliverables: data.deliverables,
      outcome: data.outcome ?? null,
      outcomeVerified: data.outcome ? data.outcomeVerified : false,
      coverId: data.coverId,
      mobileCoverId: data.mobileCoverId,
      videoId: data.videoId,
      externalVideoUrl: data.externalVideoUrl,
      videoShape: data.videoShape,
      hiddenParts: data.hiddenParts,
      focal: data.focal,
      tags: data.tags,
      featured: data.featured,
      order: data.order,
      seoTitle: data.seoTitle ?? null,
      seoDescription: data.seoDescription ?? null,
      ogImageId: data.ogImageId,
      status,
      publishedAt: status === "PUBLISHED" ? (existing?.publishedAt ?? new Date()) : existing?.publishedAt ?? null,
      // Editing a sample project turns it into a real one.
      isDemo: false,
    } as const;

    const saved = await db.$transaction(async (tx) => {
      const p = projectId ? await tx.project.update({ where: { id: projectId }, data: fields }) : await tx.project.create({ data: fields });
      await tx.projectMedia.deleteMany({ where: { projectId: p.id } });
      // Videos first (with captions), then the image gallery — each keeps the order set in the editor.
      const rows = [
        ...videoItems.map((item, i) => ({
          ...(isLink(item) ? { assetId: null, externalUrl: item, externalThumb: thumbs.get(item) ?? null } : { assetId: item }),
          caption: data.videoCaption[data.videoItem.indexOf(item)] || null,
          aspect: data.videoAspect[data.videoItem.indexOf(item)] ?? "auto",
          hidden: data.videoHidden[data.videoItem.indexOf(item)] ?? false,
          order: i,
        })),
        ...imageIds.map((assetId, i) => ({ assetId, caption: null, hidden: data.galleryHidden.includes(assetId), order: videoItems.length + i })),
      ];
      if (rows.length) await tx.projectMedia.createMany({ data: rows.map((r) => ({ ...r, projectId: p.id })) });
      return p;
    });

    await audit(projectId ? `project.${data.intent === "save" ? "updated" : data.intent + "ed"}` : "project.created", {
      userId: user.id,
      entity: "Project",
      entityId: saved.id,
      details: { title: saved.title, status },
    });
    updateTag(TAGS.projects);
    revalidatePath("/sitemap.xml"); // the sitemap is a cached route handler
    refresh();
    const msg = data.intent === "publish" ? "Published — it's live on the website." : data.intent === "unpublish" ? "Unpublished — it's now a draft." : status === "PUBLISHED" ? "Saved and live." : "Draft saved.";
    return { ok: true, message: msg, data: { id: saved.id } };
  });
}

export async function deleteProject(projectId: string): Promise<ActionResult> {
  return guarded("portfolio:publish", async (user) => {
    // Gallery links cascade; media files stay in the library.
    const p = await requireDb().project.delete({ where: { id: z.string().max(40).parse(projectId) } });
    await audit("project.deleted", { userId: user.id, entity: "Project", entityId: p.id, details: { title: p.title } });
    updateTag(TAGS.projects);
    revalidatePath("/sitemap.xml"); // the sitemap is a cached route handler
    return { ok: true, message: `“${p.title}” deleted. Its media files are still in the library.` };
  });
}

/** Save the project order after a drag-and-drop (every project id, first to last). */
export async function reorderProjects(ids: string[]): Promise<ActionResult> {
  return guarded("portfolio:edit", async (user) => {
    const order = z.array(z.string().max(40)).max(2000).parse(ids);
    const db = requireDb();
    const all = await db.project.findMany({ select: { id: true } });
    if (order.length !== all.length || all.some((p) => !order.includes(p.id))) {
      return { ok: false, error: "The project list changed in the meantime — reload the page and try again." };
    }
    await db.$transaction(order.map((id, i) => db.project.update({ where: { id }, data: { order: i } })));
    await audit("project.reordered", { userId: user.id, entity: "Project", details: { count: order.length } });
    updateTag(TAGS.projects);
    revalidatePath("/sitemap.xml"); // the sitemap is a cached route handler
    refresh();
    return { ok: true };
  });
}

export async function toggleFeatured(projectId: string, featured: boolean): Promise<ActionResult> {
  return guarded("portfolio:edit", async (user) => {
    await requireDb().project.update({ where: { id: projectId }, data: { featured } });
    await audit("project.featured", { userId: user.id, entity: "Project", entityId: projectId, details: { featured } });
    updateTag(TAGS.projects);
    revalidatePath("/sitemap.xml"); // the sitemap is a cached route handler
    refresh();
    return { ok: true, message: featured ? "Shown on the homepage." : "Removed from the homepage." };
  });
}
