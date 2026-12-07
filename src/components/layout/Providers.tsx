"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { MotionConfig } from "motion/react";
import type Lenis from "lenis";

/** The running smooth-scroll instance (desktop only), shared with ScrollReset. */
let activeLenis: Lenis | null = null;

/**
 * Global motion settings.
 * - MotionConfig reducedMotion="user" makes every motion component honour the OS setting.
 * - Lenis smooth scrolling is lazy-loaded, desktop fine-pointer only, and skipped for
 *   reduced-motion users. `smoothScroll` / `animations` will come from ThemeSettings.
 */
export function Providers({
  children,
  smoothScroll = true,
  animations = true,
}: {
  children: ReactNode;
  smoothScroll?: boolean;
  animations?: boolean;
}) {
  useEffect(() => {
    document.documentElement.dataset.motion = animations ? "on" : "off";
  }, [animations]);

  useEffect(() => {
    if (!smoothScroll || !animations) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(pointer: fine)").matches;
    if (reduce || !fine) return;

    let raf = 0;
    let destroyed = false;
    let lenis: import("lenis").default | null = null;

    import("lenis").then(({ default: Lenis }) => {
      if (destroyed) return;
      lenis = new Lenis({ duration: 1.1, anchors: { offset: -90 } });
      activeLenis = lenis;
      const loop = (t: number) => {
        lenis?.raf(t);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    });

    return () => {
      destroyed = true;
      cancelAnimationFrame(raf);
      if (activeLenis === lenis) activeLenis = null;
      lenis?.destroy();
    };
  }, [smoothScroll, animations]);

  return <MotionConfig reducedMotion={animations ? "user" : "always"}>{children}</MotionConfig>;
}

/**
 * Smooth scrolling keeps easing toward where the visitor was heading on the old page,
 * so a click mid-scroll could land the new page at its footer. On every page change
 * this cancels that: new pages open at the top (or at their #anchor), and Back/Forward
 * keep the position the browser restores. Needs <Suspense> (it reads the URL).
 */
export function ScrollReset() {
  const pathname = usePathname();

  useEffect(() => {
    const onPop = () => {
      popNavigation = true;
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (firstPath === null) {
      firstPath = pathname;
      return;
    }
    const lenis = activeLenis;
    const wasPop = popNavigation;
    popNavigation = false;
    if (wasPop) {
      lenis?.scrollTo(window.scrollY, { immediate: true, force: true });
      return;
    }
    // "/#section" links: the router scrolls to the section itself.
    if (window.location.hash) return;
    lenis?.scrollTo(0, { immediate: true, force: true });
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

let popNavigation = false;
let firstPath: string | null = null;
