/**
 * Content release 1 — jobithlal.com (December 2026).
 *
 * Applied with `npx tsx scripts/content-release.ts --apply` (see that file). Nothing here is
 * invented: every claim comes from the brief (16+ years in creative media, 5+ years in the GCC,
 * Doha-based, the five services), the existing site copy, or the video titles in the published
 * portfolio. No prices, turnaround times, rankings, testimonials or results.
 *
 * READY   — homepage revision (staged as a draft: publish it in Admin → Content → Home),
 *           the two service pages (live when the release is applied) and the buyer article (draft).
 * DRAFT   — the GWC case study: needs the facts listed in `caseStudy.factsNeeded` first.
 */

// ─── Homepage (PageSection draftData — merged over the published section) ───────────────────

export const home: Record<string, Record<string, unknown>> = {
  hero: {
    // The eyebrow sits inside the H1, so it carries who and where.
    eyebrow: "Creative director · Doha, Qatar",
    description:
      "I'm Jobithlal, a Doha-based creative director, photographer, videographer and content creator with 16+ years in creative media and 5+ years in the GCC. I make corporate videos, social media reels, motion graphics, AI video and websites for businesses, marketing teams and agencies in Qatar.",
    primaryCta: { href: "/contact", label: "Start a project" },
  },
  ticker: {
    items: ["Corporate Video", "Photography", "Social Media Reels", "Motion Graphics", "AI Video", "Website Development"],
  },
  services: {
    heading: "Video, content and websites for brands in Qatar.",
    description:
      "One person from brief to delivery: I plan, shoot, edit and animate, so the film for your website, the reels for your feed and the site they point to all look like the same brand.",
  },
  difference: {
    stats: [
      { label: "Years in creative media & digital production", value: "16+", verified: true },
      { label: "Years working in the GCC", value: "5+", verified: true },
    ],
  },
  work: {
    description:
      "Selected corporate films, social media reels and motion graphics from my work in Qatar and the GCC, many of them produced with Wow World Agency.",
  },
  finalCta: {
    cta: { href: "/contact", label: "Start a project" },
    body: "Whether it's a corporate film, a month of reels, an animated explainer or a new website, tell me what it's for and where it will be seen, and I'll come back with a plan.",
  },
};

// ─── Service pages (live when applied) ──────────────────────────────────────────────────────

type Item = { title: string; text: string; hidden: false };
type Faq = { q: string; a: string; hidden: false };
const items = (rows: [string, string][]): Item[] => rows.map(([title, text]) => ({ title, text, hidden: false }));
const faqs = (rows: [string, string][]): Faq[] => rows.map(([q, a]) => ({ q, a, hidden: false }));

export const services = {
  "photography-videography": {
    title: "Photography & Videography",
    subtitle: "Corporate films, events and brand photography.",
    description:
      "Corporate videos, event coverage and brand photography in Doha — planned, shot, edited and delivered by one creative director.",
    seoTitle: "Corporate Videographer & Photographer in Doha, Qatar",
    seoDescription:
      "Corporate videos, company profiles, event films and brand photography in Doha. Planned, shot and edited by Jobithlal — 16+ years in creative media, 5+ in the GCC.",
    ctaLabel: "Plan a corporate video",
    page: {
      eyebrow: "Corporate video & photography · Doha",
      headline: "Corporate videos and photography",
      accent: "for brands in Qatar.",
      subheading:
        "I'm a Doha-based videographer and photographer. I plan, film and edit company profiles, event films and promotional videos, and shoot the photography to match — for businesses, marketing teams and agencies.",
      intro:
        "A corporate video has one job: make a specific audience understand and trust your company. I start with that audience and where the film will be seen — your website, a screen at an exhibition, LinkedIn or a sales meeting — then plan the interviews, locations and shots around it. My corporate portfolio includes FIFA World Cup Qatar 2022 partner promos, factory and company profile films, a White Cane Day film for a centre for the blind, event films and TV commercials, many produced with Wow World Agency. I can also cut vertical versions for social media from the same shoot.",
      features: items([
        ["Company profile films", "Who you are, what you do and how you work, told through your people, places and process."],
        ["Event films & photography", "Conferences, launches, exhibitions and majlis events — a highlight film, photos and short social clips."],
        ["Promotional videos & TV commercials", "Campaign films and ads for screens, websites and social media."],
        ["Interviews & testimonials", "Leadership messages and customer stories with clean sound and lighting."],
        ["Brand & team photography", "Portraits, workplace and product images with a consistent look."],
        ["Motion graphics in the edit", "Titles, lower thirds, maps and animated data that explain what footage can't."],
        ["Arabic & English versions", "Subtitled or alternate-language cuts planned from the start, not added at the end."],
        ["Editing & colour grading", "A finished, cinematic look that matches your brand guidelines."],
        ["Every format from one shoot", "Landscape masters plus vertical and square cut-downs for each channel."],
      ]),
      process: items([
        ["Brief", "The audience, the message, where it will be shown, the date and the location."],
        ["Plan", "Treatment, interview questions, shot list and schedule agreed before shoot day."],
        ["Shoot", "On location in Doha and across Qatar, photo and video in one visit where possible."],
        ["Edit & deliver", "Edit, graphics, colour and sound, review rounds, then files in every format you need."],
      ]),
      faqs: faqs([
        ["What should I prepare before a corporate video shoot?", "A short brief: who the video is for, the one thing they should remember, where it will be shown, who can be interviewed and which locations we can film. My guide to briefing a corporate video has a template and a sample shot list."],
        ["Do you shoot photos and video on the same day?", "Yes. Many clients book both so one visit covers the website, social media, ads and press."],
        ["Where do you shoot?", "Across Doha and Qatar — at your office, factory, venue or event, or in a studio. Location and timing are agreed in the brief."],
        ["Can you cover conferences and exhibitions?", "Yes. Event coverage can include photography, a highlight film, interviews and short social clips."],
        ["Can the video be in Arabic and English?", "Yes. Tell me at the brief stage so interviews, on-screen text and subtitles are planned for both versions."],
        ["Do you work with agencies?", "Yes. I work directly with businesses and alongside marketing teams and agencies, to their brief and brand guidelines."],
        ["What files do I receive?", "Finished videos and edited high-resolution photos, exported for the platforms you plan to use — web, social media, screens or print."],
        ["Do I get revisions?", "Yes. Review rounds are included and the exact number is set out in your proposal before work starts."],
      ]),
      hidden: ["media"],
    },
  },
  "social-media-reels": {
    title: "Social Media Reel Creation",
    subtitle: "Shoot. Edit. Graphics.",
    description:
      "Instagram and TikTok reels for brands in Doha — idea, shoot, edit, captions, graphics and sound by one creative director.",
    seoTitle: "Social Media Videographer & Reels Production in Doha",
    seoDescription:
      "Instagram Reels, TikTok and Shorts for brands in Doha: hooks, shoot, edit, bilingual captions and motion graphics by Jobithlal, a Doha-based creative director.",
    ctaLabel: "Start a reel project",
    page: {
      eyebrow: "Social media videographer · Doha",
      headline: "Reels that stop the scroll and",
      accent: "drive results.",
      subheading:
        "I plan, film and edit short-form video for restaurants, retail, attractions and brands in Qatar — single reels or a monthly series, in English, Arabic or both.",
      intro:
        "Short-form video is won or lost in the first second. I handle the whole reel — the hook, the shoot, the edit, captions, graphics and sound — so every post feels on-brand and is built for the platform it lives on. My reels portfolio includes social content for a fine-dining restaurant, a museum café, family entertainment centres, beauty and food brands, and bilingual English and Arabic UGC-style videos, many produced with Wow World Agency. I can work from your content calendar or plan the series with you.",
      features: items([
        ["Hooks & series planning", "Ideas, hooks and a shot list shaped around your goal and your posting calendar."],
        ["Shoot days in Doha", "On location at your venue, store or event, with batches of reels planned per visit."],
        ["Short-form editing", "Pacing and structure designed for vertical feeds."],
        ["English & Arabic captions", "Readable, styled captions for sound-off viewing, in one language or both."],
        ["UGC-style & presenter reels", "Natural, talk-to-camera videos as well as polished brand edits."],
        ["Motion graphics & animated text", "Kinetic titles, callouts and branded graphic layers."],
        ["Colour grading", "A consistent look across every post in the series."],
        ["Sound design", "Music, effects and mixing that hold attention."],
        ["Platform-ready exports", "Correct formats for Instagram, TikTok, YouTube Shorts, Snapchat and more."],
      ]),
      process: items([
        ["Brief", "Goals, audience, platforms, references and your posting calendar."],
        ["Plan", "Concepts, hooks and a shot list for approval."],
        ["Shoot & edit", "Filming, edit, captions, graphics, grade and sound."],
        ["Deliver", "Review rounds, then platform-ready files and covers."],
      ]),
      faqs: faqs([
        ["Do you film the reels, or only edit?", "Both. I can plan and shoot in Doha, or edit and add graphics to footage you already have."],
        ["Can you produce a monthly batch of reels?", "Yes. Single reels and monthly series are both possible — we agree the number and schedule in the proposal."],
        ["Can the captions be in Arabic and English?", "Yes. Captions and on-screen text can be in English, Arabic or both."],
        ["Which platforms do you deliver for?", "Instagram Reels, TikTok, YouTube Shorts, Snapchat and LinkedIn, each exported in the correct aspect ratio and specification."],
        ["Do you post the reels for us?", "I deliver finished, platform-ready files and cover images; posting stays with you or your social media team unless we agree otherwise."],
        ["Do I get revisions?", "Yes. Review rounds are included and the exact number is set out in your proposal before work starts."],
      ]),
      hidden: ["media"],
    },
  },
} as const;

// ─── Portfolio SEO fixes (live when applied) ───────────────────────────────────────────────

export const projects = {
  "corporate-videos": {
    seoTitle: "Corporate Videos — Doha, Qatar",
    seoDescription:
      "Corporate films, company profiles, event films and TV commercials from Jobithlal's portfolio in Qatar, many produced with Wow World Agency.",
  },
  "social-reel-series": {
    seoTitle: "Social Media Reels — Doha, Qatar",
    seoDescription:
      "Instagram and TikTok reels for restaurants, attractions, beauty and retail brands in Qatar, from Jobithlal's portfolio with Wow World Agency.",
  },
  "motion-graphics": {
    seoTitle: "Motion Graphics & Animated Ads — Qatar",
    seoDescription: "Logo animations, launch commercials, app promos and animated ads from Jobithlal's motion graphics portfolio.",
  },
} as const;

/**
 * The "Portfolio Showreel" project is a published, featured placeholder ("Placeholder showing how a
 * website project is presented") and shows on the Photography & Videography service page.
 * Applying the release moves it back to DRAFT and un-features it. Reversible from Admin → Work.
 */
export const unpublishPlaceholder = "portfolio-showreel";

// ─── Case study (DRAFT until the facts below are confirmed) ────────────────────────────────

export const caseStudy = {
  slug: "gwc-fifa-world-cup-qatar-2022-promos",
  title: "GWC — FIFA World Cup Qatar 2022 promo films",
  category: "photography-videography",
  summary: "A series of promotional films for GWC around the FIFA World Cup Qatar 2022.",
  overview:
    "[DRAFT — confirm before publishing] Around the FIFA World Cup Qatar 2022, GWC released a series of promotional films: a partnership promo, an ISO tank promo, the Al Rihla journey, half-time and winning-moments promos, and year-end films. This case study will explain the brief, my role and how the series was produced.",
  challenge: "[DRAFT] What did GWC need these films to achieve, for which audience, and on what deadline?",
  approach: "[DRAFT] How the series was planned, shot and edited, and what my role was on each film.",
  deliverables: ["Promotional films", "Motion graphics"],
  gallery: [
    "https://youtu.be/NSKw066fqgM",
    "https://youtu.be/LqbMb9CMdNE",
    "https://youtu.be/rdhI-k2ZCP0",
    "https://vimeo.com/904716586",
    "https://vimeo.com/904714746",
    "https://youtu.be/a4Hubd0ExXQ",
    "https://vimeo.com/904714685",
  ],
  seoTitle: "GWC FIFA World Cup Qatar 2022 Promo Films — Case Study",
  seoDescription: "How the GWC promo film series for the FIFA World Cup Qatar 2022 was produced.",
  factsNeeded: [
    "Your role on the series (e.g. director, videographer, editor, motion designer) — per film if it differs.",
    "Whether the work was commissioned through Wow World Agency or another agency, and how they should be credited.",
    "Permission to name GWC (and FIFA World Cup Qatar 2022) as a client on your site.",
    "The brief: what GWC wanted the films to do, the audience, and the deadline.",
    "What was delivered: number of films, lengths, languages, formats and where they were used.",
    "The production year(s) of each film.",
    "Any outcome you can verify (e.g. where it was screened, internal feedback in writing) — optional; leave out if not verifiable.",
  ],
};

// ─── Buyer article (DRAFT — ready to publish) ──────────────────────────────────────────────

export const article = {
  slug: "how-to-brief-a-corporate-video-in-qatar",
  title: "How to brief a corporate video in Qatar (with a shot list template)",
  category: "videography",
  excerpt:
    "What to decide before you book a videographer in Doha, the brief I ask every client for, and a sample shot list for a company profile film.",
  seoTitle: "How to Brief a Corporate Video in Qatar — Shot List Template",
  seoDescription:
    "A practical corporate video brief for businesses in Qatar: audience, message, locations, Arabic/English versions, a sample shot list and a delivery checklist.",
  content: `Most corporate videos that disappoint don't fail in the edit. They fail before the camera is switched on, because nobody wrote down who the film is for or where it will be shown.

I've worked in creative media for more than 16 years, five of them in the GCC, and the projects that go smoothly in Doha all start with the same one-page brief. Here it is, with a sample shot list you can adapt.

## Decide three things before you contact anyone

**1. Who is the audience?** Prospective clients, new hires, investors, government stakeholders and visitors to an exhibition stand all need different films. Pick one primary audience.

**2. What should they remember?** One sentence. "We deliver complex logistics projects on time" is a message. "Showcase our company" is not.

**3. Where will it be seen?** A website hero, a LinkedIn post, a screen at an exhibition, a conference opening or a sales meeting. This decides the length, the format (landscape, vertical or both), whether it must work without sound, and whether it needs Arabic, English or both.

## The one-page brief

Copy this into an email or a document and fill in what you know. Gaps are fine — they become the first questions in our call.

| Section | What to write |
|---|---|
| Company & contact | Who approves the video, and who is the day-to-day contact |
| Objective | What the video should achieve, in one sentence |
| Audience | The primary audience, and any secondary one |
| Key message | The one thing viewers should remember |
| Where it will be used | Website, social media, screens, events, presentations |
| Length & formats | Target length; landscape master and any vertical or square cut-downs |
| Languages | English, Arabic or both; voice-over, subtitles or on-screen text |
| People on camera | Who can be interviewed, and who must approve their appearance |
| Locations | Offices, sites, factories or venues we can film, and any access rules |
| Brand assets | Logo files, fonts, colours, brand guidelines, music preferences |
| References | Two or three videos you like, and what you like about them |
| Dates | Shoot window, review dates and the date the final video is needed |
| Budget range | A range helps me propose the right approach |

## A sample shot list for a company profile film

This is a starting point for a two-to-three-minute company profile filmed on one or two days. Every project changes it.

| # | Shot | Purpose |
|---|---|---|
| 1 | Establishing exterior of the building or site, ideally early morning | Sets the place |
| 2 | Arrival: team entering, reception, the brand on the wall | Human and brand context |
| 3 | Leadership interview, seated, two camera angles | The story and the credibility |
| 4 | Two or three staff interviews from different departments | Proof that the message is real |
| 5 | Process close-ups: hands, tools, screens, products | Shows how the work is done |
| 6 | Wide shots of teams working together | Scale and culture |
| 7 | Client-facing moments: a meeting, a delivery, a site visit | What the customer experiences |
| 8 | Product or service hero shots | Material for the website and ads |
| 9 | Cutaways for each interview topic | Keeps the edit moving |
| 10 | Closing shot that matches the key message | The last thing viewers remember |

Add a separate list for any photography you need on the same day — portraits, team photos and workplace images are efficient to shoot while the crew is already there.

## Planning a shoot in Doha

- **Outdoor scenes:** in the hotter months, schedule exteriors for the early morning or late afternoon, both for the light and for the people on camera.
- **Access and permissions:** confirm with building management or the site owner which areas we can film. If you want aerial shots, raise it at the brief stage — drone filming in Qatar needs official approval in advance.
- **Ramadan and public holidays:** working hours change, so agree the schedule and the review dates around them.
- **Interviews:** a quiet room with no echo matters more than a beautiful one. Tell people what they'll be asked a few days before.

## What you should receive

Agree the deliverables in writing before the shoot:

- A landscape master of the final film.
- Vertical and square cut-downs for social media, if you need them.
- Subtitle files or burned-in subtitles in each language.
- A version without music or text, if you plan to reuse the footage.
- Edited photographs, if photography was included.

## Next step

If you're planning a corporate video, an event film or company photography in Qatar, send me your brief — even half-finished. You can see examples on my [corporate video and photography page](/services/photography-videography) or [start a project here](/contact?service=photography-videography#contact-form).`,
};
