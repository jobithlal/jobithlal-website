"use client";

import { useRef, useState } from "react";
import { Play } from "lucide-react";
import type { Project } from "@/content/schema";
import { cn } from "@/lib/utils";
import { CleanEmbed } from "@/components/media/CleanEmbed";

/** The shape most of the videos share — every tile uses it so all tiles are equal. */
function tileRatio(videos: Project["videos"]): number {
  const counts = new Map<number, number>();
  for (const v of videos) {
    const k = Math.round(v.ratio * 100) / 100;
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  let best = 16 / 9;
  let n = 0;
  for (const [k, c] of counts) if (c > n) [best, n] = [k, c];
  return best;
}

/**
 * A project's videos — uploaded files or YouTube/Vimeo links — equal tiles — four per row
 * on desktop (six for vertical videos). All tiles share the shape most of the videos have
 * (16:9, 9:16, 1:1, 4:5); vertical grids are narrower so tiles stay small.
 * Only one plays at a time. Links load their player only when clicked.
 */
export function ProjectVideos({ videos, title }: { videos: Project["videos"]; title: string }) {
  const ratio = tileRatio(videos);
  const list = useRef<HTMLUListElement>(null);
  const [activeEmbed, setActiveEmbed] = useState<number | null>(null);
  const pauseFiles = (except?: HTMLVideoElement) =>
    list.current?.querySelectorAll("video").forEach((v) => {
      if (v !== except && !v.paused) v.pause();
    });

  return (
    <ul
      ref={list}
      className={cn(
        "grid gap-3 sm:gap-4",
        // Vertical (9:16, 4:5) — 6 per row on desktop, 4 on tablets, 2 on phones.
        ratio < 1
          ? "grid-cols-2 sm:grid-cols-4 lg:grid-cols-6"
          : ratio < 1.2
            ? "max-w-5xl grid-cols-2 sm:grid-cols-3 lg:grid-cols-4"
            : "grid-cols-1 sm:grid-cols-3 lg:grid-cols-4",
      )}
    >
      {videos.map((v, i) => {
        const label = v.caption || `${title} — video ${i + 1}`;
        const r = ratio;
        return (
          <li key={i} className="min-w-0">
            <figure>
              <div className="relative overflow-hidden rounded-[var(--radius-card)] border border-line bg-black" style={{ aspectRatio: r }}>
                {v.media?.videoUrl ? (
                  <video
                    className="absolute inset-0 h-full w-full object-cover"
                    // "#t=0.1" makes iOS show the first frame when there is no poster.
                    src={v.media.imageUrl ? v.media.videoUrl : `${v.media.videoUrl}#t=0.1`}
                    poster={v.media.imageUrl}
                    controls
                    playsInline
                    preload="metadata"
                    controlsList="nodownload"
                    aria-label={label}
                    onPlay={(e) => {
                      pauseFiles(e.currentTarget);
                      setActiveEmbed(null);
                    }}
                  />
                ) : v.embed ? (
                  activeEmbed === i ? (
                    <CleanEmbed provider={v.embed.provider} embedUrl={v.embed.embedUrl} thumbnailUrl={thumbSrc(v.embed.thumbnailUrl)} title={label} videoRatio={v.ratio} />
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        pauseFiles();
                        setActiveEmbed(i);
                      }}
                      aria-label={`Play: ${label}`}
                      className="group absolute inset-0 grid place-items-center"
                    >
                      {v.embed.thumbnailUrl && <VideoThumb src={v.embed.thumbnailUrl} alt={label} />}
                      <span className="relative grid size-12 place-items-center rounded-full bg-accent text-ink shadow-xl transition-transform duration-300 group-hover:scale-110">
                        <Play className="ml-0.5 size-5 fill-current" aria-hidden />
                      </span>
                      <span className="absolute bottom-2 left-2 rounded-full bg-black/70 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-white">
                        {v.embed.provider === "vimeo" ? "Vimeo" : "YouTube"}
                      </span>
                    </button>
                  )
                ) : null}
              </div>
              {v.caption && <figcaption className="mt-2 line-clamp-2 text-xs text-fg-2 sm:text-sm">{v.caption}</figcaption>}
            </figure>
          </li>
        );
      })}
    </ul>
  );
}

/** Bar-free YouTube thumbnail for the player's cover screen. */
const thumbSrc = (src?: string) => src?.replace(/\/hqdefault\.jpg$/, "/hq720.jpg");

/**
 * YouTube's standard thumbnail (hqdefault) is 4:3 with black bars baked in, which
 * show on vertical tiles. Prefer the bar-free 16:9 "hq720" version; if a video has
 * none, fall back and zoom past the bars.
 */
function VideoThumb({ src, alt }: { src: string; alt: string }) {
  const yt = /\/\/i\.ytimg\.com\/vi\/[^/]+\/hqdefault\.jpg$/.test(src);
  const [fallback, setFallback] = useState(!yt);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- external YouTube/Vimeo thumbnail
    <img
      src={fallback ? src : src.replace("hqdefault.jpg", "hq720.jpg")}
      alt={alt}
      loading="lazy"
      onError={() => setFallback(true)}
      onLoad={(e) => {
        // YouTube answers a missing size with a 120px grey placeholder.
        if (!fallback && e.currentTarget.naturalWidth <= 120) setFallback(true);
      }}
      className={`absolute inset-0 h-full w-full object-cover opacity-90 transition-opacity group-hover:opacity-100 ${fallback && yt ? "scale-[1.34]" : ""}`}
    />
  );
}
