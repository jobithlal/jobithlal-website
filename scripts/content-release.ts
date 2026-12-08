/**
 * Applies a content release (content-releases/release-1.ts) to the database in DATABASE_URL.
 *
 *   npx tsx scripts/content-release.ts            # dry run: prints what would change, writes nothing
 *   npx tsx scripts/content-release.ts --apply    # applies it and saves a rollback file
 *   npx tsx scripts/content-release.ts --rollback content-releases/rollback-<stamp>.json
 *
 * What --apply changes:
 *   live:   the two service pages, three portfolio SEO titles, and the placeholder project → DRAFT
 *   drafts: homepage sections (draftData — publish in Admin → Content → Home),
 *           the buyer article (BlogPost DRAFT), the case study (Project DRAFT)
 * Nothing is deleted. The public site caches content: redeploy (or save anything in the admin)
 * after --apply so the live pages refresh.
 */
import { writeFileSync, readFileSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { Prisma, PrismaClient } from "../src/generated/prisma/client";
import { readingMinutes } from "../src/lib/markdown-types";
import * as R from "../content-releases/release-1";

const args = process.argv.slice(2);
const apply = args.includes("--apply");
const rollbackFile = args[args.indexOf("--rollback") + 1];
const rollback = args.includes("--rollback");
if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL to the target database.");
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const json = (v: unknown) => v as Prisma.InputJsonValue;
const log = (...a: unknown[]) => console.log(apply || rollback ? "•" : "(dry run)", ...a);

type Snapshot = {
  services: { slug: string; data: Record<string, unknown> }[];
  projects: { slug: string; data: Record<string, unknown> }[];
  sections: { id: string; draftData: unknown }[];
  createdPost?: string;
  createdProject?: string;
};

async function main() {
  if (rollback) return doRollback(rollbackFile);
  const snap: Snapshot = { services: [], projects: [], sections: [] };

  // 1. Service pages
  for (const [slug, s] of Object.entries(R.services)) {
    const cur = await db.service.findUnique({ where: { slug } });
    if (!cur) {
      console.warn(`! service ${slug} not found — skipped`);
      continue;
    }
    snap.services.push({ slug, data: { title: cur.title, subtitle: cur.subtitle, description: cur.description, seoTitle: cur.seoTitle, seoDescription: cur.seoDescription, ctaLabel: cur.ctaLabel, page: cur.page } });
    log(`service ${slug}: title "${s.seoTitle}", ${s.page.features.length} features, ${s.page.faqs.length} FAQs`);
    if (apply)
      await db.service.update({
        where: { slug },
        data: { title: s.title, subtitle: s.subtitle, description: s.description, seoTitle: s.seoTitle, seoDescription: s.seoDescription, ctaLabel: s.ctaLabel, page: json({ ...(cur.page as object), ...s.page }) },
      });
  }

  // 2. Portfolio SEO + placeholder
  for (const [slug, p] of Object.entries(R.projects)) {
    const cur = await db.project.findUnique({ where: { slug } });
    if (!cur) continue;
    snap.projects.push({ slug, data: { seoTitle: cur.seoTitle, seoDescription: cur.seoDescription } });
    log(`project ${slug}: seo title "${p.seoTitle}"`);
    if (apply) await db.project.update({ where: { slug }, data: p });
  }
  const ph = await db.project.findUnique({ where: { slug: R.unpublishPlaceholder } });
  if (ph && ph.status === "PUBLISHED") {
    snap.projects.push({ slug: ph.slug, data: { status: ph.status, featured: ph.featured } });
    log(`project ${ph.slug}: PUBLISHED → DRAFT (placeholder)`);
    if (apply) await db.project.update({ where: { slug: ph.slug }, data: { status: "DRAFT", featured: false } });
  }

  // 3. Homepage drafts
  const page = await db.page.findUnique({ where: { slug: "home" }, include: { sections: true } });
  for (const [key, patch] of Object.entries(R.home)) {
    const sec = page?.sections.find((s) => s.key === key);
    if (!sec) {
      console.warn(`! home section ${key} not found — skipped`);
      continue;
    }
    snap.sections.push({ id: sec.id, draftData: sec.draftData });
    const base = (sec.draftData ?? sec.publishedData) as Record<string, unknown>;
    log(`home/${key}: draft with ${Object.keys(patch).join(", ")}`);
    if (apply) await db.pageSection.update({ where: { id: sec.id }, data: { draftData: json({ ...base, ...patch }) } });
  }

  // 4. Buyer article (draft)
  const a = R.article;
  if (!(await db.blogPost.findUnique({ where: { slug: a.slug } }))) {
    const cat = await db.blogCategory.findUnique({ where: { slug: a.category } });
    log(`blog draft: ${a.slug} (${readingMinutes(a.content)} min)`);
    if (apply) {
      await db.blogPost.create({
        data: { slug: a.slug, title: a.title, excerpt: a.excerpt, content: a.content, categoryId: cat?.id, seoTitle: a.seoTitle, seoDescription: a.seoDescription, readingMinutes: readingMinutes(a.content), status: "DRAFT" },
      });
      snap.createdPost = a.slug;
    }
  } else log(`blog ${a.slug} already exists — left unchanged`);

  // 5. Case study (draft)
  const c = R.caseStudy;
  if (!(await db.project.findUnique({ where: { slug: c.slug } }))) {
    const cat = await db.projectCategory.findUnique({ where: { slug: c.category } });
    if (!cat) console.warn(`! project category ${c.category} not found — case study skipped`);
    else {
      log(`case study draft: ${c.slug} (${c.gallery.length} videos)`);
      if (apply) {
        await db.project.create({
          data: {
            slug: c.slug, title: c.title, categoryId: cat.id, summary: c.summary, overview: c.overview, challenge: c.challenge, approach: c.approach,
            deliverables: json(c.deliverables), hideClient: false, client: "GWC", status: "DRAFT", featured: false,
            seoTitle: c.seoTitle, seoDescription: c.seoDescription, hiddenParts: ["media"],
            gallery: { create: c.gallery.map((externalUrl, order) => ({ externalUrl, order })) },
          },
        });
        snap.createdProject = c.slug;
      }
    }
  } else log(`project ${c.slug} already exists — left unchanged`);

  if (apply) {
    const file = `content-releases/rollback-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
    writeFileSync(file, JSON.stringify(snap, null, 1));
    console.log(`\nApplied. Rollback file: ${file}\nRedeploy (or save anything in the admin) so cached pages refresh.`);
  } else console.log("\nDry run only. Re-run with --apply to write.");
}

async function doRollback(file: string) {
  const snap = JSON.parse(readFileSync(file, "utf8")) as Snapshot;
  for (const s of snap.services) await db.service.update({ where: { slug: s.slug }, data: { ...s.data, page: json(s.data.page) } as Prisma.ServiceUpdateInput });
  for (const p of snap.projects) await db.project.update({ where: { slug: p.slug }, data: p.data as Prisma.ProjectUpdateInput });
  for (const s of snap.sections) await db.pageSection.update({ where: { id: s.id }, data: { draftData: s.draftData === null ? Prisma.DbNull : json(s.draftData) } });
  if (snap.createdPost) await db.blogPost.delete({ where: { slug: snap.createdPost } });
  if (snap.createdProject) await db.project.delete({ where: { slug: snap.createdProject } });
  console.log("Rolled back", file);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
