# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
yarn dev        # start dev server at localhost:3031
yarn build      # production build
yarn lint       # ESLint
```

No test suite is configured.

## Architecture

Next.js 15 App Router site for Baila'more, a Latin dance studio with venues in **Tainan and Kaohsiung**, Taiwan. All content (schedule dates, teacher bios, pricing) lives in **static TS data files** — there is no CMS, database, or API routes.

**Pages (`src/app/`):**
- `/` — home page composed of Hero, WhoWeAre, Testimonials, FAQ
- `/courses?tab=schedule|introduction|pricing` — tab-based layout; tab state is synced with URL query param via `useSearchParams`
- `/enroll` — course signup page; the landing page the Instagram bio points to. Split by city (台南 / 高雄 tabs, `?city=`), each with three sections: 體驗課 → 常態課程 → Workshop・Party
- `/journey` — two-year recap: one player that is IG-stories on mobile and a projector mode on desktop (fullscreen loops; used at the anniversary party), plus a server-rendered event list linking back via `#slug`
- `/story` — brand story (name meaning, logotype I/O/R); links to `/merch`
- `/merch` — two-year anniversary merch, one card per product, grouped by story chapter
- `/teachers` — static teacher card grid
- `/teachers/[slug]` — teacher detail, statically generated (`dynamicParams = false`)
- `/location` — both-venue overview; `/location/tainan` and `/location/kaohsiung` are the per-city landing pages (they carry the city keywords for search)

**Key data locations:**
- Venues/addresses: `src/data/venues.ts` — **single source of truth for every address on the site**. Never hardcode an address elsewhere; inconsistent NAP hurts local search ranking. Always write 台南市 (not 臺南市).
- Course dates, tracks, pricing: `src/components/courses/schedule/data.ts` (`TRACKS`, `MONTHS`, `PRICE_PLANS`). A track's venue is `venueSlug`, resolved via `getVenue()`. The schedule tab is split by city (`?city=tainan|kaohsiung`): a calendar day holds one highlight per city, `getMonthForCity()` filters calendar/legend per city. The schedule tab mirrors the IG images (`ig-schedule` skill): every class day in the calendar shows what's taught (the track's `calendarLabel`, overridden by a highlight `label` such as 體驗課 / PARTY), cancelled days are a highlight with `cancelled: true` (grey 停課) and a date with `cancelled: true` on the track, `legend` is split into 固定課程 ("週二・Bachata" + "courses・time") and 活動 (`group: 'event'`) for the IG images, while the website only shows it as short coloured marks (`mark ?? title`, one per colour, purple = 其他活動, via `getMonthMarks()`), so never put details there. Each track card leads with its big `dance` headline. Practice slots are `practice: true` and named 'Pratica 練習時間'; they are not counted as courses. A month not yet ready to show (e.g. `DECEMBER_2026`) stays out of `MONTHS` until it is. Never delete past months from `MONTHS`: `/courses` revalidates hourly, works out this month in Taiwan time on the server (`taipeiYearMonth()`), shows this month onward in the carousel (opening on this month) and moves past months into a collapsed 過去的課表 section (`splitMonths()`).
- Signup links (trial classes, newly opened courses, guest workshops): `EVENTS` in the same `schedule/data.ts` — one entry per event, rendered by `/enroll`. The same non-`course` events fill the 其他活動 tab of the schedule page, per city (`getCityActivities()`); there an event without a form still shows, with 報名資訊即將公布. Every 體驗課／舞會／Workshop on the calendar should therefore have an entry. City comes from `citySlug` or the venue (neither = shown in both cities). `poster` is a 4:5 image in `public/events/`; empty shows a coloured date block. `separateDates: true` when `dateLabel` and `endDateLabel` are two separate sessions rather than a range. Rules: leave `enrollUrl: ''` while the form isn't open and the card stays hidden on `/enroll`; finished events hide themselves by date (`getUpcomingEvents()`), so never delete them by hand; omit `venueSlug` rather than guessing; a rented third-party venue goes in `externalVenue` on the event, never in `venues.ts`; a cross-year event must set `year` explicitly or it sorts wrong. To show a card before its form opens, keep `enrollUrl: ''` and set `enrollPending` (the button becomes an IG DM; no JSON-LD is emitted). `alert` is a highlighted one-liner (deadlines), `kindLabel` overrides the 體驗課／新開課程 chip. Home banners come from events with `bannerText` and an open form (max two, nearest first). A track can embed events as sub-cards via `eventIds`; `walkIn: true` replaces 線上報名 with the walk-in / DM line. Price wording is always 「整期 N 堂 $X・單堂 $Y」 or 「課卡 N 堂 $X・單堂 $Y」.
- IG monthly schedule images: the `ig-schedule` skill (`.claude/skills/ig-schedule/`) renders the Tainan / Kaohsiung carousel PNGs from the schedule data above. Whenever the user asks for IG schedule images (or asks to redo them after a schedule change), run it in a sub-agent (Agent tool, pointing it at `.claude/skills/ig-schedule/SKILL.md` and naming the month) instead of doing it inline, then relay its summary.
- New-term signup form: the `new-term-form` skill (`.claude/skills/new-term-form/`) covers the whole routine when a new term opens (copy last term's Google Form, poster, short link, LINE announcement, wiring `enrollUrl`). Form links, spreadsheets and the LINE template are kept out of this public repo, in `~/Studio/3-Areas/Bailamore/報名表.md`.
- Teacher data: `src/data/teachers.ts`
- Recap events: `src/data/journey.ts`. Media lives in Vercel Blob under `journey/<slug>/`: every event has `cover.jpg`, and `media` lists the files to play in order (photos `.jpg`, clips `.mp4`). Swap a file by re-uploading to the same path; adding or removing files means updating `media`.
- Brand story copy: `src/data/story.ts` · Merch: `src/data/merch.ts` (`MERCH_CHAPTERS`). Leave a product's `imageUrl: ''` for the photo placeholder and `buyUrl: ''` for a disabled「缺貨中」button; fill them in when ready.
- FAQ: `src/data/faq.ts` · Testimonials: `src/data/testimonials.ts`
- Site identity (URL, name, default description): `src/constants/site.ts`
- External links (Instagram DM / LINE): `src/constants/links.ts`
- `src/components/courses/Schedule.tsx` and `Pricing.tsx` are **disabled** leftovers — not imported anywhere.

**SEO:**
- `src/app/sitemap.ts` and `src/app/robots.ts` generate `/sitemap.xml` and `/robots.txt`.
- `src/lib/jsonLd.ts` builds schema.org structured data; render it with `<JsonLd data={...} />` (`src/components/JsonLd.tsx`). Organization is in the root layout; each venue page carries a `LocalBusiness`, the home page a `FAQPage`, teacher pages a `Person`, `/enroll` an `Event` per signup-open event (`eventJsonLd()` returns `null` when the event has no location or no form yet).
- Every page sets `alternates.canonical`. Keep both cities represented in site-wide copy (root description, Footer, WhoWeAre).

**UI conventions:**
- Package manager: **yarn**
- Styling: Tailwind CSS v4, mobile-first with `md:` breakpoints
- Primary brand color: teal-600 / `#009689` (Tailwind v4 value — v3's `#0d9488` no longer applies). Logo SVGs in `public/` and `src/app/icon.svg` hardcode this hex; keep them in sync with `teal-600`.
- Fonts: Poppins (primary `font-poppins`) and Roboto, loaded via `next/font/google` in `layout.tsx`
- UI primitives: shadcn/ui (`src/components/ui/`) backed by Radix UI
- Icons: SVGs in `public/icons/`, lucide-react for inline icons
- Analytics: `@vercel/analytics` injected in root layout

All `page.tsx` files are Server Components (important for crawlability); only leaf interactive components (`Navbar`, `FAQ`, `Testimonials`, `TrackCard`, the courses tab shell) use `'use client'`. Vercel is the deployment target.
