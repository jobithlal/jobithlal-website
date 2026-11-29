"use client";

import { useId, useState } from "react";
import { LOGO_SIZE_LIMITS, type LogoSize } from "@/content/schema";
import { cn } from "@/lib/utils";

type Key = "desktop" | "mobile" | "footer";
const LABELS: Record<Key, { label: string; hint: string }> = {
  desktop: { label: "Header — desktop", hint: "Tablets and computers" },
  mobile: { label: "Header — phones", hint: "Screens under 768px" },
  footer: { label: "Footer", hint: "Bottom of every page" },
};

function SizeSlider({ k, value, onChange, error }: { k: Key; value: number; onChange: (n: number) => void; error?: string }) {
  const id = useId();
  const { min, max } = LOGO_SIZE_LIMITS[k];
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">
          {LABELS[k].label}
          <span className="ml-2 text-xs font-normal text-muted">{LABELS[k].hint}</span>
        </label>
        <span className="flex items-center gap-1 text-sm tabular-nums">
          <input
            type="number"
            name={`logoSize.${k}`}
            aria-label={`${LABELS[k].label} height in pixels`}
            min={min}
            max={max}
            value={value}
            onChange={(e) => onChange(Number(e.target.value))}
            className="h-8 w-16 rounded-md border border-line bg-bg-2 px-2 text-right"
          />
          px
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={1}
        value={Math.min(max, Math.max(min, value || min))}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 w-full accent-[var(--accent)]"
      />
      {error && <p className="mt-1 text-xs text-[#ffb4a8]">{error}</p>}
    </div>
  );
}

/** Logo height controls with a live preview of the saved logo image. */
export function LogoSizeControls({
  initial,
  logoUrl,
  logoText,
  subtitle,
  errors,
}: {
  initial: LogoSize;
  logoUrl?: string;
  logoText: string;
  subtitle: string;
  errors: Record<string, string[] | undefined>;
}) {
  const [size, setSize] = useState(initial);
  const [showSub, setShowSub] = useState(initial.showSubtitle);
  const set = (k: Key) => (n: number) => setSize((s) => ({ ...s, [k]: n }));

  const preview = (h: number, theme: "dark" | "light", label: string) => (
    <div data-theme={theme} className="rounded-lg border border-line bg-bg p-3 text-fg">
      <p className="mb-2 text-[0.65rem] uppercase tracking-[0.16em] text-muted">{label}</p>
      <div className="flex min-h-12 items-center">
        {logoUrl ? (
          <span className="inline-flex flex-col items-start">
            {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of a library image */}
            <img src={logoUrl} alt="" style={{ height: h }} className="block w-auto max-w-full object-contain object-left" />
            {showSub && subtitle && (
              <span className="mt-1.5 text-[0.58rem] font-semibold uppercase tracking-[0.32em] text-muted">{subtitle}</span>
            )}
          </span>
        ) : (
          <span className="font-display text-xl font-bold">/{logoText}</span>
        )}
      </div>
    </div>
  );

  return (
    <div className="rounded-xl border border-line p-4 sm:col-span-2">
      <p className="text-sm font-semibold">Logo image size</p>
      <p className="mt-0.5 text-xs text-muted">
        Sets the height of an uploaded logo. The width always follows the image&apos;s own proportions, so it never stretches.
        {!logoUrl && " These apply once a logo image is set (save first to preview a newly chosen image)."}
      </p>
      <div className="mt-4 grid gap-5 md:grid-cols-3">
        {(["desktop", "mobile", "footer"] as const).map((k) => (
          <SizeSlider key={k} k={k} value={size[k]} onChange={set(k)} error={errors[`logoSize.${k}`]?.[0]} />
        ))}
      </div>
      <label className="mt-4 flex items-center gap-2 text-sm">
        <input type="hidden" name="logoSize.showSubtitle" value={showSub ? "true" : "false"} />
        <input type="checkbox" checked={showSub} onChange={(e) => setShowSub(e.target.checked)} className="size-4 accent-[var(--accent)]" />
        Show the logo subtitle under the image
      </label>
      <div className={cn("mt-4 grid gap-3", "md:grid-cols-2")}>
        {preview(size.desktop, "dark", `Desktop header · ${size.desktop}px`)}
        {preview(size.desktop, "light", "Light theme")}
        {preview(size.mobile, "dark", `Phone header · ${size.mobile}px`)}
        {preview(size.footer, "dark", `Footer · ${size.footer}px`)}
      </div>
    </div>
  );
}
