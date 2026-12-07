import Link from "next/link";
import Image from "next/image";
import { LOGO_SIZE_DEFAULTS, type LogoSize, type SiteSettings } from "@/content/schema";
import { cn } from "@/lib/utils";

export type LogoData = {
  text: string;
  subtitle?: string;
  imageUrl?: string;
  imageWidth?: number;
  imageHeight?: number;
  /** Optional dark-mode version (e.g. white). */
  darkImageUrl?: string;
  darkImageWidth?: number;
  darkImageHeight?: number;
  size?: LogoSize;
};

/** Pulls the logo fields out of site settings. */
export function logoFrom(site: SiteSettings): LogoData {
  return {
    text: site.logoText,
    subtitle: site.logoSubtitle,
    imageUrl: site.logoImageUrl,
    imageWidth: site.logoImageWidth,
    imageHeight: site.logoImageHeight,
    darkImageUrl: site.logoDarkImageUrl,
    darkImageWidth: site.logoDarkImageWidth,
    darkImageHeight: site.logoDarkImageHeight,
    size: site.logoSize,
  };
}

const IMG = "block h-[var(--logo-h-sm)] w-auto max-w-[min(62vw,22rem)] shrink-0 object-contain object-left md:h-[var(--logo-h)]";
/** Dark is the default theme when <html> has no data-theme. */
const DARK_HIDDEN = "[[data-theme=dark]_&]:hidden [:root:not([data-theme])_&]:hidden";
const LIGHT_HIDDEN = "[[data-theme=light]_&]:hidden";

/**
 * Site logo — an uploaded image or the text wordmark.
 * An image logo keeps its natural aspect ratio: the height comes from the admin
 * size settings (phones / desktop, or the footer size) and the width follows.
 */
export function Logo({
  logo,
  variant = "header",
  className,
  showSubtitle = true,
}: {
  logo: LogoData;
  variant?: "header" | "footer";
  className?: string;
  showSubtitle?: boolean;
}) {
  const size = logo.size ?? LOGO_SIZE_DEFAULTS;
  const w = logo.imageWidth ?? 400;
  const h = logo.imageHeight ?? 100;
  const dw = logo.darkImageWidth ?? w;
  const dh = logo.darkImageHeight ?? h;
  const subtitleOn = showSubtitle && !!logo.subtitle && (!logo.imageUrl || size.showSubtitle);
  const heights =
    variant === "footer"
      ? { "--logo-h": `${size.footer}px`, "--logo-h-sm": `${Math.min(size.footer, Math.round(size.footer * 0.85))}px` }
      : { "--logo-h": `${size.desktop}px`, "--logo-h-sm": `${size.mobile}px` };

  return (
    <Link
      href="/"
      aria-label={`${logo.text} — home`}
      className={cn("group inline-flex flex-col items-start leading-none", className)}
      style={heights as React.CSSProperties}
    >
      {logo.imageUrl ? (
        <>
          <Image
            src={logo.imageUrl}
            alt={logo.text}
            width={w}
            height={h}
            priority={variant === "header"}
            sizes={`${Math.ceil((size.desktop * w) / h)}px`}
            // Height is set; width follows the true ratio. object-contain guards against any distortion.
            className={cn(IMG, logo.darkImageUrl && DARK_HIDDEN)}
          />
          {logo.darkImageUrl && (
            <Image
              src={logo.darkImageUrl}
              alt={logo.text}
              width={dw}
              height={dh}
              priority={variant === "header"}
              sizes={`${Math.ceil((size.desktop * dw) / dh)}px`}
              className={cn(IMG, LIGHT_HIDDEN)}
            />
          )}
        </>
      ) : (
        <span className="whitespace-nowrap font-display text-[1.35rem] font-bold tracking-[-0.02em] sm:text-2xl">
          <span className="mr-1 inline-block text-accent-fg transition-transform duration-500 ease-[var(--ease-out)] group-hover:rotate-12">/</span>
          {logo.text}
        </span>
      )}
      {subtitleOn && (
        <span
          className={cn(
            "mt-1.5 whitespace-nowrap text-[0.58rem] font-semibold uppercase tracking-[0.32em] text-muted",
            !logo.imageUrl && "pl-[1.15rem]",
          )}
        >
          {logo.subtitle}
        </span>
      )}
    </Link>
  );
}
