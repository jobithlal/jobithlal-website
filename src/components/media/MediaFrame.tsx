"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import type { Media } from "@/content/schema";
import { Artwork, type ArtVariant } from "./Artwork";
import { cn } from "@/lib/utils";
import { backgroundEmbed, parseVideoLink } from "@/lib/video-embed";

/**
 * Renders an uploaded video (with poster fallback) or image; otherwise designed artwork.
 * - Videos are muted, inline and only play while visible.
 * - Reduced-motion users see the poster only.
 * - `playOnHover` keeps a preview paused until the card is hovered/focused.
 * - A YouTube/Vimeo link (`externalVideoUrl`) plays as a muted, looping, controls-free
 *   background when no uploaded video applies, cropped to cover the frame like
 *   `object-fit: cover` and positioned by the focal point. It only loads once visible.
 */
export function MediaFrame({
  media,
  art,
  className,
  sizes = "100vw",
  priority = false,
  playOnHover = false,
  hovered = false,
  opacity = 1,
}: {
  media: Media;
  art: ArtVariant;
  className?: string;
  sizes?: string;
  priority?: boolean;
  playOnHover?: boolean;
  hovered?: boolean;
  opacity?: number;
}) {
  const reduce = useReducedMotion();
  const videoRef = useRef<HTMLVideoElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [embedSeen, setEmbedSeen] = useState(false);
  const [embedReady, setEmbedReady] = useState(false);
  const [thumbFallback, setThumbFallback] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  // Until the viewport is known (after hydration) no video source is rendered, so a phone never starts
  // downloading the desktop file first. The poster image covers the frame meanwhile (it is the LCP).
  const [viewportKnown, setViewportKnown] = useState(false);
  // Data Saver / 2G–3G: show the poster only, no background video.
  const [lowData, setLowData] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(mq.matches);
    update();
    // Viewport and connection are only readable after hydration, so they are synced here once.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setViewportKnown(true);
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    setLowData(Boolean(conn?.saveData || (conn?.effectiveType && /(^|-)(2g|3g)$/.test(conn.effectiveType))));
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const pickedSrc = (isMobile && media.mobileVideoUrl) || media.videoUrl;
  const videoSrc = lowData ? undefined : pickedSrc;
  const renderVideo = Boolean(videoSrc) && (viewportKnown || !media.mobileVideoUrl);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
    // The <video> is re-created when its source changes (key={videoSrc}) — watch the new one.
  }, [videoSrc]);
  const link = !pickedSrc ? parseVideoLink(media.externalVideoUrl) : null;
  const embed = link ? backgroundEmbed(link) : null;
  const uploadedPoster = (isMobile && media.mobileImageUrl) || media.imageUrl;
  const poster = uploadedPoster || embed?.poster;

  // Load the embed only once the frame scrolls into view (and never for reduced motion).
  useEffect(() => {
    const el = rootRef.current;
    if (!el || !embed || reduce) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setEmbedSeen(true);
        io.disconnect();
      }
    }, { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, [embed, reduce]);
  const shouldPlay = !!videoSrc && !reduce && visible && (!playOnHover || hovered);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (shouldPlay) v.play().catch(() => {});
    else v.pause();
    // Re-run when the source switches (e.g. to the phone version just after load) — a new source resets playback.
  }, [shouldPlay, videoSrc]);

  const objectPosition = media.focal;

  if (!pickedSrc && !poster) return <Artwork variant={art} className={className} />;

  const [fx = "50%", fy = "50%"] = objectPosition.split(/\s+/);

  return (
    <div
      ref={rootRef}
      className={cn("absolute inset-0 overflow-hidden bg-bg-2 [container-type:size]", className)}
      style={{ opacity }}
    >
      {poster && !uploadedPoster && (
        // Provider thumbnail (not in next/image remotePatterns), shown while the embed loads.
        <Image
          src={thumbFallback ? poster.replace("maxresdefault", "hqdefault") : poster}
          alt={media.alt}
          fill
          unoptimized
          sizes={sizes}
          className="object-cover"
          style={{ objectPosition }}
          // Older/low-res YouTube uploads have no max-resolution thumbnail (YouTube serves a 120px placeholder).
          onLoad={(e) => {
            if (!thumbFallback && e.currentTarget.naturalWidth <= 120) setThumbFallback(true);
          }}
          onError={() => setThumbFallback(true)}
        />
      )}
      {uploadedPoster && (
        <Image
          src={uploadedPoster}
          alt={media.alt}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
          style={{ objectPosition }}
        />
      )}
      {embed && embedSeen && !reduce && (
        <iframe
          src={embed.src}
          title={media.alt || "Background video"}
          aria-hidden
          tabIndex={-1}
          allow="autoplay; encrypted-media; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          onLoad={() => setTimeout(() => setEmbedReady(true), 900)}
          className={cn(
            "pointer-events-none absolute max-w-none border-0 transition-opacity duration-700",
            embedReady ? "opacity-100" : "opacity-0",
          )}
          // 16:9 player scaled to cover the frame; left/top + translate mimic object-position.
          style={{
            width: "max(100cqw, 177.78cqh)",
            height: "max(100cqh, 56.25cqw)",
            left: fx,
            top: fy,
            transform: `translate(-${fx}, -${fy}) scale(1.02)`,
          }}
        />
      )}
      {renderVideo && !reduce && (
        <video
          ref={videoRef}
          key={videoSrc}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition }}
          src={videoSrc}
          poster={poster}
          muted
          playsInline
          loop
          preload={priority ? "auto" : "metadata"}
          aria-hidden={!media.alt}
          aria-label={media.alt || undefined}
        />
      )}
    </div>
  );
}
