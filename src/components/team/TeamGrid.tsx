"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import type { TeamMember } from "@/lib/content";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

/** Team photos in rounded, frosted-glass frames with a glass name plate. */
export function TeamGrid({ members }: { members: TeamMember[] }) {
  const reduce = useReducedMotion();
  return (
    <ul className="grid grid-cols-1 gap-5 min-[480px]:grid-cols-2 md:grid-cols-3 lg:gap-6 xl:grid-cols-4">
      {members.map((m, i) => (
        <motion.li
          key={m.id}
          initial={reduce ? false : { opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.8, ease, delay: (i % 4) * 0.08 }}
        >
          <figure
            className={cn(
              "group relative rounded-[2rem] p-2",
              // glass frame
              "border border-white/15 bg-white/[0.06] shadow-[0_30px_60px_-35px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-xl",
              "[[data-theme=light]_&]:border-black/10 [[data-theme=light]_&]:bg-white/55 [[data-theme=light]_&]:shadow-[0_30px_60px_-35px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.9)]",
              "transition-transform duration-500 ease-[var(--ease-out)] hover:-translate-y-1.5",
            )}
          >
            <div data-theme="dark" className="relative aspect-[4/5] overflow-hidden rounded-[1.6rem] bg-card">
              {m.photo.imageUrl && (
                <Image
                  src={m.photo.imageUrl}
                  alt={m.photo.alt || m.name}
                  fill
                  sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, (min-width: 480px) 46vw, 92vw"
                  className="object-cover transition-transform duration-[1.2s] ease-[var(--ease-out)] group-hover:scale-[1.05]"
                  style={{ objectPosition: m.photo.focal }}
                />
              )}
              {/* glass sheen + bottom shade for legibility */}
              <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/[0.08] via-transparent to-black/45" />
              <figcaption
                className={cn(
                  "absolute inset-x-2.5 bottom-2.5 rounded-[1.1rem] px-4 py-3 text-white",
                  "border border-white/20 bg-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] backdrop-blur-md",
                  "transition-[background-color,transform] duration-500 group-hover:-translate-y-0.5 group-hover:bg-white/15",
                )}
              >
                <p className="font-display text-lg font-bold leading-tight">{m.name}</p>
                <p className="mt-1 text-[0.78rem] leading-snug text-white/80">
                  {m.role.split("|").map((part, j) => (
                    <span key={j} className="inline">
                      {j > 0 && <span aria-hidden className="mx-1.5 text-accent">·</span>}
                      {part.trim()}
                    </span>
                  ))}
                </p>
              </figcaption>
            </div>
          </figure>
        </motion.li>
      ))}
    </ul>
  );
}
