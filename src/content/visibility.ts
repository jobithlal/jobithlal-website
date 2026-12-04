/**
 * Show/hide controls — one catalogue shared by the admin and the website.
 *
 * Each content block stores the keys of its hidden parts in `hidden: string[]`
 * (projects: `hiddenParts`). List items carry their own `hidden: boolean`.
 * Nothing is deleted: hidden content stays in the editor, ready to show again.
 */

export type Part = { key: string; label: string };

export const HOME_PARTS: Record<string, Part[]> = {
  hero: [
    { key: "logo", label: "Logo" },
    { key: "eyebrow", label: "Eyebrow line" },
    { key: "experience", label: "Years of experience" },
    { key: "description", label: "Description" },
    { key: "primaryCta", label: "Main button" },
    { key: "secondaryCta", label: "Second button" },
    { key: "cards", label: "Service cards" },
    { key: "socials", label: "Social links" },
  ],
  services: [
    { key: "eyebrow", label: "Eyebrow" },
    { key: "description", label: "Description" },
    { key: "button", label: "Button" },
    { key: "cards", label: "Service cards" },
  ],
  difference: [
    { key: "portrait", label: "Portrait" },
    { key: "eyebrow", label: "Eyebrow" },
    { key: "body", label: "Body text" },
    { key: "stats", label: "Statistics" },
    { key: "values", label: "Value cards" },
  ],
  work: [
    { key: "eyebrow", label: "Eyebrow" },
    { key: "description", label: "Description" },
    { key: "button", label: "“View all work” button" },
    { key: "projects", label: "Project cards" },
  ],
  process: [
    { key: "eyebrow", label: "Eyebrow" },
    { key: "steps", label: "Steps" },
  ],
  finalCta: [
    { key: "lead", label: "Lead line" },
    { key: "body", label: "Body text" },
    { key: "cta", label: "Button" },
  ],
  contact: [
    { key: "description", label: "Description" },
    { key: "details", label: "Email / WhatsApp / location" },
    { key: "form", label: "Contact form" },
  ],
};

export const SERVICE_PAGE_PARTS: Part[] = [
  { key: "eyebrow", label: "Eyebrow" },
  { key: "subheading", label: "Subheading" },
  { key: "cta", label: "Hero button" },
  { key: "media", label: "Hero image / video" },
  { key: "intro", label: "Intro text" },
  { key: "features", label: "Features" },
  { key: "projects", label: "Related projects" },
  { key: "process", label: "Process" },
  { key: "faqs", label: "FAQs" },
  { key: "finalCta", label: "Closing call-to-action" },
  { key: "others", label: "Other services" },
];

export const PROJECT_PARTS: Part[] = [
  { key: "summary", label: "Summary (under title)" },
  { key: "media", label: "Cover image / video" },
  { key: "details", label: "Client / year / category" },
  { key: "overview", label: "Overview" },
  { key: "challenge", label: "The challenge" },
  { key: "approach", label: "Creative approach" },
  { key: "deliverables", label: "Deliverables" },
  { key: "outcome", label: "Outcome" },
  { key: "videos", label: "Videos" },
  { key: "gallery", label: "Image gallery" },
  { key: "next", label: "Next project" },
];

/** True unless `key` is in the hidden list. */
export const shown = (hidden: readonly string[] | undefined, key: string) => !hidden?.includes(key);

/** Drops items marked hidden. */
export const visibleItems = <T extends { hidden?: boolean }>(items: readonly T[]) => items.filter((i) => !i.hidden);

/** Parses the `hiddenParts` form value (JSON array) against an allowed key list. */
export function parseHiddenParts(raw: unknown, parts: Part[]): string[] {
  if (typeof raw !== "string" || !raw) return [];
  try {
    const v = JSON.parse(raw);
    const allowed = new Set(parts.map((p) => p.key));
    return Array.isArray(v) ? [...new Set(v.filter((k): k is string => typeof k === "string" && allowed.has(k)))] : [];
  } catch {
    return [];
  }
}
