"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Maximize, Minimize, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";

type Provider = "youtube" | "vimeo";

/**
 * YouTube / Vimeo player without the platform's branding.
 *
 * The platform player loads chromeless (no controls, no title/byline) and is
 * driven through its postMessage API; pointer events never reach it, so its
 * hover overlay (channel name, video title, share/watch-later) never appears.
 * Our own controls sit on top, and whenever the video is not playing —
 * loading, paused or finished — our thumbnail screen covers the player,
 * hiding the title bar and "more videos" panels the platform shows then.
 */
export function CleanEmbed({
  provider,
  embedUrl,
  thumbnailUrl,
  title,
  className,
  thumbClassName,
  autoStart = true,
  videoRatio = 16 / 9,
}: {
  provider: Provider;
  embedUrl: string;
  thumbnailUrl?: string;
  title: string;
  className?: string;
  /** Extra classes for the cover thumbnail (e.g. zoom past letterbox bars). */
  thumbClassName?: string;
  /** false: show the thumbnail and a play button; the player loads on click. */
  autoStart?: boolean;
  /** The video's own shape (width / height), so it can fill the frame exactly. */
  videoRatio?: number;
}) {
  const [started, setStarted] = useState(autoStart);
  const wrap = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [state, setState] = useState<"loading" | "playing" | "paused" | "ended">("loading");
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [full, setFull] = useState(false);
  // Element full screen isn't available everywhere (e.g. iPhone Safari).
  const canFull = useSyncExternalStore(
    () => () => {},
    () => !!document.fullscreenEnabled,
    () => false,
  );
  const [showUi, setShowUi] = useState(true);
  const hideTimer = useRef<number | undefined>(undefined);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const [revealed, setRevealed] = useState(false);
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const src = (() => {
    const u = new URL(embedUrl);
    const p =
      provider === "youtube"
        ? {
            autoplay: "1",
            controls: "0",
            disablekb: "1",
            fs: "0",
            iv_load_policy: "3",
            rel: "0",
            modestbranding: "1",
            playsinline: "1",
            enablejsapi: "1",
            origin: typeof window === "undefined" ? "" : window.location.origin,
          }
        : { autoplay: "1", controls: "0", title: "0", byline: "0", portrait: "0", badge: "0", vimeo_logo: "0", playsinline: "1", dnt: "1" };
    for (const [k, v] of Object.entries(p)) u.searchParams.set(k, v);
    return u.toString();
  })();

  const send = useCallback(
    (cmd: string, arg?: number) => {
      const w = frame.current?.contentWindow;
      if (!w) return;
      if (provider === "youtube") {
        const args = cmd === "seekTo" ? [arg ?? 0, true] : [];
        w.postMessage(JSON.stringify({ event: "command", func: cmd, args, id: 1, channel: "widget" }), "*");
      } else {
        const map: Record<string, [string, unknown?]> = {
          playVideo: ["play"],
          pauseVideo: ["pause"],
          seekTo: ["setCurrentTime", arg ?? 0],
          mute: ["setVolume", 0],
          unMute: ["setVolume", 1],
        };
        const [method, value] = map[cmd] ?? [cmd];
        w.postMessage(JSON.stringify(value === undefined ? { method } : { method, value }), "https://player.vimeo.com");
      }
    },
    [provider],
  );

  // Listen to the player.
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      let d: Record<string, unknown>;
      try {
        d = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
      } catch {
        return;
      }
      if (provider === "youtube") {
        const info = (d.info ?? {}) as Record<string, unknown>;
        const ps = d.event === "onStateChange" ? (d.info as number) : (info.playerState as number | undefined);
        if (typeof info.currentTime === "number") setTime(info.currentTime);
        if (typeof info.duration === "number" && info.duration > 0) setDuration(info.duration);
        if (typeof info.muted === "boolean") setMuted(info.muted);
        if (ps === 1) setState("playing");
        else if (ps === 2) setState("paused");
        else if (ps === 0) setState("ended");
      } else {
        if (d.event === "ready") {
          // Vimeo answers with legacy names too: playProgress (= timeupdate), finish (= ended).
          for (const ev of ["play", "pause", "ended", "finish", "timeupdate", "playProgress"])
            frame.current?.contentWindow?.postMessage(JSON.stringify({ method: "addEventListener", value: ev }), "https://player.vimeo.com");
          return;
        }
        const data = (d.data ?? {}) as Record<string, number>;
        const progress = d.event === "timeupdate" || d.event === "playProgress";
        if (progress) {
          setTime(data.seconds ?? 0);
          if (data.duration) setDuration(data.duration);
        }
        if (d.event === "play" || (progress && (data.seconds ?? 0) > 0)) setState((s) => (s === "ended" || s === "paused" ? (d.event === "play" ? "playing" : s) : "playing"));
        if (d.event === "pause") setState("paused");
        if (d.event === "ended" || d.event === "finish") setState("ended");
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [provider, send]);

  // YouTube needs a "listening" handshake once the frame loads.
  const onLoad = () => {
    if (provider === "youtube") {
      const w = frame.current?.contentWindow;
      const hello = () => w?.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*");
      hello();
      window.setTimeout(hello, 500);
    }
    // If the browser refused autoplay with sound, start muted (sound button turns it on).
    window.setTimeout(() => {
      if (stateRef.current !== "loading") return;
      send("mute");
      send("playVideo");
      setMuted(true);
    }, 2500);
  };

  // Track the frame size to lay the oversized player out (see `geometry`).
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Keep our cover up briefly after playback starts: YouTube flashes its title
  // and play/pause badge right at the start.
  useEffect(() => {
    const t = window.setTimeout(() => setRevealed(state === "playing"), state === "playing" ? 450 : 0);
    return () => window.clearTimeout(t);
  }, [state]);

  useEffect(() => {
    const onFs = () => setFull(document.fullscreenElement === wrap.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const playing = state === "playing";
  const toggle = () => {
    if (state === "ended") {
      send("seekTo", 0);
      send("playVideo");
    } else send(playing ? "pauseVideo" : "playVideo");
  };
  const toggleMute = () => {
    send(muted ? "unMute" : "mute");
    setMuted(!muted);
  };
  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void wrap.current?.requestFullscreen();
  };
  const poke = () => {
    setShowUi(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setShowUi(false), 2200);
  };
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const covered = state !== "playing" || !revealed;

  /*
   * Geometry: the platform player is rendered large (1280px video width) with a
   * band of BAND px added above and below the video, then scaled down to cover
   * our frame. The player letterboxes the video into its middle, and its own
   * overlays (title, channel photo, logo) sit at the player's top and bottom
   * edges — inside the bands, which fall outside our frame.
   */
  const BAND = 150;
  const vw = videoRatio >= 1 ? 1280 : 720;
  const vh = vw / videoRatio;
  const geometry = box
    ? (() => {
        const sc = Math.max(box.w / vw, box.h / vh);
        return {
          width: vw,
          height: vh + BAND * 2,
          transform: `scale(${sc})`,
          left: (box.w - vw * sc) / 2,
          top: (box.h - vh * sc) / 2 - BAND * sc,
        };
      })()
    : null;

  return (
    <div
      ref={wrap}
      className={cn("group/player absolute inset-0 overflow-hidden bg-black", full && "rounded-none", className)}
      onPointerMove={poke}
      onPointerLeave={() => setShowUi(false)}
    >
      {!started && (
        <button type="button" onClick={() => setStarted(true)} aria-label={`Play: ${title}`} className="group absolute inset-0 z-40 grid place-items-center">
          {thumbnailUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- provider thumbnail
            <img src={thumbnailUrl} alt={title} className={cn("absolute inset-0 h-full w-full object-cover opacity-90 transition-opacity group-hover:opacity-100", thumbClassName)} />
          )}
          <span className="relative grid size-16 place-items-center rounded-full bg-accent text-ink shadow-xl transition-transform duration-300 group-hover:scale-110">
            <Play className="ml-0.5 size-6 fill-current" aria-hidden />
          </span>
        </button>
      )}
      {started && geometry && (
      <iframe
        ref={frame}
        src={src}
        title={title}
        onLoad={onLoad}
        tabIndex={-1}
        allow="autoplay; encrypted-media; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        style={{ ...geometry, transformOrigin: "0 0" }}
        className="pointer-events-none absolute max-w-none border-0"
      />
      )}

      {/* Click layer: toggles play, and keeps the pointer away from the platform player. */}
      <button type="button" onClick={toggle} aria-label={playing ? `Pause: ${title}` : `Play: ${title}`} className="absolute inset-0 z-10 cursor-pointer" />

      {/* Cover while loading, paused or ended — hides the platform's title / suggestions screens. */}
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 z-20 grid place-items-center bg-black transition-opacity duration-300",
          covered ? "opacity-100" : "opacity-0",
        )}
      >
        {thumbnailUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- provider thumbnail
          <img src={thumbnailUrl} alt="" className={cn("absolute inset-0 h-full w-full object-cover opacity-80", thumbClassName)} />
        )}
        <span className="relative grid size-12 place-items-center rounded-full bg-accent text-ink shadow-xl">
          {state === "loading" ? (
            <span className="size-5 animate-spin rounded-full border-2 border-ink/30 border-t-ink" />
          ) : state === "ended" ? (
            <RotateCcw className="size-5" />
          ) : (
            <Play className="ml-0.5 size-5 fill-current" />
          )}
        </span>
      </div>

      {/* Our controls */}
      <div
        className={cn(
          "absolute inset-x-0 bottom-0 z-30 flex items-center gap-2 bg-gradient-to-t from-black/80 to-transparent px-2.5 pb-2 pt-6 text-white transition-opacity duration-300",
          state === "loading" ? "pointer-events-none opacity-0" : showUi || !playing ? "opacity-100" : "opacity-0 focus-within:opacity-100",
        )}
      >
        <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"} className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-white/15">
          {playing ? <Pause className="size-4 fill-current" /> : <Play className="ml-0.5 size-4 fill-current" />}
        </button>
        <input
          type="range"
          min={0}
          max={duration || 1}
          step={0.1}
          value={Math.min(time, duration || 1)}
          onChange={(e) => {
            const t = Number(e.target.value);
            setTime(t);
            send("seekTo", t);
          }}
          aria-label="Seek"
          className="h-1 min-w-0 flex-1 cursor-pointer accent-[var(--accent)]"
        />
        <span className="shrink-0 text-[10px] tabular-nums text-white/80">
          {fmt(time)}
          {duration > 0 && ` / ${fmt(duration)}`}
        </span>
        <button type="button" onClick={toggleMute} aria-label={muted ? "Unmute" : "Mute"} className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-white/15">
          {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
        </button>
        {canFull && (
          <button type="button" onClick={toggleFull} aria-label={full ? "Exit full screen" : "Full screen"} className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-white/15">
            {full ? <Minimize className="size-4" /> : <Maximize className="size-4" />}
          </button>
        )}
      </div>
    </div>
  );
}
