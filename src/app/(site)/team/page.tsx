import type { Metadata } from "next";
import { getHome, getTeam } from "@/lib/content";
import { breadcrumbJsonLd, JsonLd, seoMetadata } from "@/lib/seo";
import { PageHero } from "@/components/ui/PageHero";
import { ButtonLink } from "@/components/ui/Button";
import { FinalCta } from "@/components/sections/FinalCta";
import { TeamGrid } from "@/components/team/TeamGrid";

export async function generateMetadata(): Promise<Metadata> {
  return seoMetadata("/team", {
    title: "Our Team — Wow World Agency",
    description:
      "Meet the people behind Wow World Agency — creative direction, design, motion graphics, video editing, social media, business development and client management.",
  });
}

export default async function TeamPage() {
  const [team, home] = await Promise.all([getTeam(), getHome()]);
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Team", path: "/team" }])} />
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, { name: "Team" }]}
        eyebrow="Team"
        lines={["The people behind"]}
        accent="the work."
        lead="Creative direction, design, motion, video, social media and client management — the team that takes every project from first idea to final delivery."
        actions={<ButtonLink href="/contact">Start a project</ButtonLink>}
      />

      <section aria-label="Team members" className="relative pb-[var(--section-y)]">
        {/* Soft glows behind the glass cards */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute left-[8%] top-[10%] size-[28rem] rounded-full bg-accent/10 blur-[120px]" />
          <div className="absolute bottom-[6%] right-[6%] size-[24rem] rounded-full bg-accent/[0.07] blur-[120px]" />
        </div>
        <div className="container-x">
          {team.length > 0 ? (
            <TeamGrid members={team} />
          ) : (
            <p className="lead">Team profiles are on their way.</p>
          )}
        </div>
      </section>

      <FinalCta content={home.finalCta} />
    </>
  );
}
