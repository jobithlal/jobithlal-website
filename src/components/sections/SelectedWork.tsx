import type { HomeContent, Project } from "@/content/schema";
import { Eyebrow } from "@/components/ui/Section";
import { MaskLines, Reveal } from "@/components/ui/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { WorkSlider } from "@/components/work/WorkSlider";
import { shown } from "@/content/visibility";

export function SelectedWork({ content, projects }: { content: HomeContent["work"]; projects: Project[] }) {
  const onlyDemo = projects.length > 0 && projects.every((p) => p.isDemo);
  const on = (k: string) => shown(content.hidden, k);
  return (
    <section id="work" aria-labelledby="work-heading" className="section-y relative overflow-hidden">
      <div className="container-x mb-12 grid gap-8 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          {on("eyebrow") && (
            <Reveal className="mb-6">
              <Eyebrow>{content.eyebrow}</Eyebrow>
            </Reveal>
          )}
          <h2 id="work-heading" className="display-lg">
            <MaskLines lines={[content.heading]} />
          </h2>
        </div>
        <div className="lg:col-span-5">
          {on("description") && (
            <Reveal delay={0.15} className="mb-6">
              <p className="lead">{content.description}</p>
            </Reveal>
          )}
          {on("button") && (
            <Reveal delay={0.25}>
              <ButtonLink href="/work" variant="ghost">
                View all work
              </ButtonLink>
            </Reveal>
          )}
        </div>
      </div>

      {!on("projects") ? null : projects.length === 0 ? (
        <div className="container-x">
          <p className="rounded-[var(--radius-card)] border border-dashed border-line p-10 text-center text-fg-2">
            New projects are being added. In the meantime, get in touch to see recent work.
          </p>
        </div>
      ) : (
        <>
          <WorkSlider projects={projects} />
          {onlyDemo && (
            <p className="container-x mt-2 text-xs text-muted">
              Cards marked “Sample layout” are placeholders — published projects are on the way.
            </p>
          )}
        </>
      )}
    </section>
  );
}
