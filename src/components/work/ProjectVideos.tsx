"use client";

import { useRef, useState } from "react";
import { Play } from "lucide-react";
import type { Project } from "@/content/schema";

/**
 * A project's videos — uploaded files or YouTube/Vimeo links — as a compact,
 * justified grid: every tile keeps its own video's shape (16:9, 9:16, 1:1…),
 * tiles in a row share one height, and rows fill the width.
 * Only one plays at a time. Links load their player only when clicked.
 */
export function ProjectVideos({ videos, title }: { videos: Project["videos"]; title: string }) {
  const list = useRef<HTMLUListElement>(null);
  const [activeEmbed, setActiveEmbed] = useState<number | null>(null);
  const pauseFiles = (except?: HTMLVideoElement) =>
    list.current?.querySelectorAll("video").forEach((v) => {
      if (v !== except && !v.paused) v.pause();
    });

  return (
    <ul ref={list} className="flex flex-wrap gap-3 [--row-h:11rem] sm:gap-4 sm:[--row-h:14rem] lg:[--row-h:17rem]">
      {videos.map((v, i) => {
        const label = v.caption || `${title} — video ${i + 1}`;
        const r = v.ratio;
        return (
          <li
            key={i}
            className="min-w-0"
            // Grow in proportion to the ratio so a row keeps one height; cap growth so tiles stay small.
            style={{ flexGrow: r, flexBasis: `calc(var(--row-h) * ${r})`, maxWidth: `min(100%, calc(var(--row-h) * ${r} * 1.7))` }}
          >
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
                    <iframe
                      className="absolute inset-0 h-full w-full"
                      src={`${v.embed.embedUrl}${v.embed.embedUrl.includes("?") ? "&" : "?"}autoplay=1`}
                      title={label}
                      allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
                      allowFullScreen
                      referrerPolicy="strict-origin-when-cross-origin"
                    />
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
                      {v.embed.thumbnailUrl && <VideoThumb src={v.embed.thumbnailUrl} />}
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
      {/* Absorbs leftover space so a short last row keeps its tiles small. */}
      <li aria-hidden className="h-0 grow-[999] basis-0" />
    </ul>
  );
}

/**
 * YouTube's standard thumbnail (hqdefault) is 4:3 with black bars baked in, which
 * show on vertical tiles. Prefer the bar-free 16:9 "hq720" version; if a video has
 * none, fall back and zoom past the bars.
 */
function VideoThumb({ src }: { src: string }) {
  const yt = /\/\/i\.ytimg\.com\/vi\/[^/]+\/hqdefault\.jpg$/.test(src);
  const [fallback, setFallback] = useState(!yt);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- external YouTube/Vimeo thumbnail
    <img
      src={fallback ? src : src.replace("hqdefault.jpg", "hq720.jpg")}
      alt=""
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
