# STORY-FACTS – phase 2b scroll story on /panat

Compiled 2026-11-27 by the research helper (branch `p2b-research`). Every fact below has a source. Unknown things are listed under **Placeholders** and must not be filled in with guesses.
Builds on `~/Projects/Panat-Ruangsri-wt/research/FACTS.md` (earlier read-only research, same day). Repo visibility was checked again with `gh repo view --json visibility,url` on 2026-11-27.

## Image rules (please keep)
- Every image in `public/story/` was looked at by eye. **No real user, customer or private data is visible.**
- Demo sources: Grenadier Trainer = local copy with an in-memory fake Supabase (user "Demo", "Kamerad A/B"). Alfred = isolated test instance (`ALFRED_TEST`, fake Claude from `tests/fake-claude.mjs`, empty temp data and vault, made-up agent names). Wendico Buchhaltung = the repo's own visual-test mock (`tests/visual/mock-supabase.mjs`, fictional company "Musterfirma Demo KLG", user "Mara Muster", `*.example` addresses). WendApply / ruangsri.ch / wendico.ch = public pages only (no login). The WendApply app image is the product image from the public landing page (demo persona "Lena").
- The real Supabase ARBEIT database was never touched; nothing was logged into.
- Sizes: desktop 1600×1000 (`*.webp`), mobile 780×1688 or 780×1540 (390 pt @2x, `*-m.webp`). All files are under 200 KB.
- Suggested `sizes`: desktop shots `(max-width: 760px) 100vw, 60vw`; mobile shots `(max-width: 760px) 70vw, 24vw`.

---

## Software projects (only these five, in this order)

### 1. WendApply
- **One-liner:** An application cockpit for the apprenticeship search, for pupils, teachers and parents.
- **Description:** Swiss secondary-school pupils search for apprenticeships and taster days and track every application in one place, with status, deadlines, notes and CVs. Teachers see where their class stands and who needs support, and pupils decide what they share. Parents can follow along with a family account, and schools get licences with their own admin area.
- **Stack:** Next.js 16, React 19, TypeScript, Tailwind CSS 4, Supabase (Postgres, Auth, Row Level Security, Storage), three.js, Recharts, PWA, Netlify.
- **Year:** 2026 (first commit 2026-09-15; wendapply.ch live since 2026-11-06; schools, families and PWA live mid-November 2026).
- **Role:** Co-founder and developer; WendApply was built together with Tim Biedermann (Panat, 2026-11-29). About 700 commits by Panat in the repo.
- **Repo:** https://github.com/Panat-ZHH/bewerbungen-tracker · **public** · owned by Panat (Panat-ZHH) → link OK.
- **Live:** https://wendapply.ch
- **Images:**
  - `/story/projects/wendapply.webp` (1600×1000) – alt: "WendApply landing page: 'Von der ersten Bewerbung bis zur Zusage' with a preview of the student dashboard"
  - `/story/projects/wendapply-m.webp` (780×1688) – alt: "WendApply landing page on a phone"
  - `/story/projects/wendapply-app.webp` (1200×978, from the public landing assets) – alt: "WendApply dashboard in dark mode with demo applications, statuses and upcoming deadlines"
- **Sources:** vault `Projekte/WendApply-Infotext.md`, `Projekte/WendApply.md`; `~/Projects/bewerbungen-tracker` (git log, `public/landing/`); research/FACTS.md §A1.1 and §C.

### 2. Panat's Website (ruangsri.ch/panat)
- **One-liner:** This portfolio, with a real-time 3D hero and scroll animations.
- **Description:** Panat's personal portfolio inside the family site ruangsri.ch, designed and built by himself. The hero is a three.js scene with glass "PR" letters in front of a curved wall of LED-style screens showing his roles. Detail pages cover Software Developer, Founder & CEO, Side Jobs and Hobbies, with smooth scrolling and motion.
- **Stack:** Next.js 16, React 19, TypeScript, three.js, Lenis, Netlify.
- **Year:** 2026 (repo first commit 2026-10-13; /panat redesign live 2026-11-25).
- **Role:** Designer and developer.
- **Repo:** https://github.com/Panat-ZHH/Panat-Ruangsri · **public** · owned by Panat → link OK.
- **Live:** https://www.ruangsri.ch/panat
- **Images:**
  - `/story/projects/panat-website.webp` (1600×1000, live site) – alt: "Hero of ruangsri.ch/panat: glass 3D letters P and R in front of a curved LED wall reading Founder, Student, Finance and Developer"
  - `/story/projects/panat-website-m.webp` (780×1688) – alt: "The 3D hero of ruangsri.ch/panat on a phone"
- **Sources:** `components/brand-scene.tsx` (this repo), vault `Projekte/Panat Ruangsri.md`, research/FACTS.md §A1.3.

### 3. Grenadier Trainer
- **One-liner:** A training app for the sports test of the grenadier aptitude exam (Swiss Armed Forces Special Forces Command, AZ SK).
- **Description:** Candidates set goals and records for every discipline (push-ups, pull-ups, back and side core strength, 5 km march with 20 kg). A test mode with countdown, rep counter, metronome and stopwatch returns the grade from the official grading table, and a countdown to exam day sets the training phase. The 5 km march can be tracked by GPS on a swisstopo map, and friends compare their results on a leaderboard.
- **Stack:** Next.js 16 (App Router, Server Actions), React 19, TypeScript, Tailwind CSS 4, Supabase (RLS, Storage), Leaflet with swisstopo maps, PWA.
- **Year:** 2026 (built 2026-10-21).
- **Role:** Developer (all 6 commits are by Panat; the repo lives in the Wendico org).
- **Repo:** https://github.com/WENDICO-KLG/grenadier-trainer · **public** · Wendico org (Panat is co-founder) → link OK.
- **Live:** none public (deployment location unknown, see placeholders).
- **Images:**
  - `/story/projects/grenadier-trainer.webp` (1600×1000; four phone screens on a dark background) – alt: "Grenadier Trainer app screens: countdown to the exam, test mode with the five disciplines, push-up exercise with record and grade, and a friends leaderboard"
  - `/story/projects/grenadier-trainer-m.webp` (780×1540) – alt: "Grenadier Trainer home screen with a 47-day countdown to the exam and the current training phase"
  - Note: these are demo data (user "Demo"). The exercise illustrations in the app come from the repo (made with ChatGPT according to the vault) and show no real person.
- **Sources:** vault `Projekte/Wendico Grenadier Trainer.md`, `~/Projects/grenadier-trainer/src/lib/exercises.ts` ("Sporttest an der Eignungsprüfung für Grenadiere", grading table EP_AZ SK as of 26.02.2025), git log.

### 4. Alfred AI Tool
- **One-liner:** Panat's own AI assistant that runs 24/7 on a Mac, with voice, background agents and a 3D village-map dashboard.
- **Description:** Alfred understands chat and voice in German and English ("Wake up, Alfred"), with local speech-to-text and text-to-speech. It hands longer jobs to background Claude Code agents that work in parallel and appear as villagers on an isometric 3D village map, grouped by project. Alfred reports back when an agent finishes, and it can also run recurring plans and a whole "idea → repo → parallel builders → merge → preview" pipeline.
- **Stack:** Node.js server (launchd, 24/7), Claude Code agents, Ollama as local fallback, whisper.cpp (speech-to-text), Kokoro (text-to-speech), plain JavaScript dashboard with a 3D village, PWA with web push, Obsidian vault as memory.
- **Year:** 2026 (first commit 2026-11-03).
- **Role:** Sole creator and developer (88 commits by Panat).
- **Repo:** **private repo** (Panat-ZHH/alfred) → no link.
- **Live:** none public (the dashboard is private).
- **Images:**
  - `/story/projects/alfred.webp` (1600×1000) – alt: "Alfred's village-map dashboard: five agents at work by the workshop, Alfred listening for voice, and a chat message that two agents finished"
  - `/story/projects/alfred-list.webp` (1600×1000) – alt: "Alfred's agent list: five background agents working and two done, grouped by project"
  - `/story/projects/alfred-m.webp` (780×1688) – alt: "Alfred's village map on a phone in voice mode"
  - Note: these come from a sealed test instance with made-up agents ("Hero section", "Timer screen", projects "Portfolio Site", "Trainer App"). The test-plan label "Claude test" was shortened to "Claude" in the DOM before the screenshot. Nothing from the real dashboard is shown.
- **Sources:** `/Users/panat.ruangsri/JARVIS/README.md`, `src/config.js`, vault `Projekte/Alfred.md`, research/FACTS.md §A1.2.

### 5. Wendico Buchhaltung
- **One-liner:** Wendico's internal business app for customers, invoices, expenses and the sales pipeline.
- **Description:** The team works in a shared company workspace with roles and per-page permissions. It covers revenue and monthly goals, customers, invoices, expenses, to-dos, a prospect pipeline with sales training, a commission calculator and reports. In November 2026 it got a "Glass" redesign with light and dark mode.
- **Stack:** Next.js 16, React, TypeScript, Tailwind CSS, Supabase (Auth, Row Level Security), Recharts, dnd-kit, mathjs, Netlify.
- **Year:** 2026 (first commit 2026-09-15).
- **Role:** Developer (693 of 695 commits by Panat).
- **Repo:** https://github.com/WENDICO-KLG/buchhaltung is **public** on GitHub, but it is an internal app. **Recommendation: label it "private repo" / "internal" and do NOT link it** (see open question 3).
- **Live:** internal only (login wall); don't link it.
- **Images (all demo data from the repo's mock):**
  - `/story/projects/wendico-buchhaltung.webp` (1600×1000, dark) – alt: "Wendico Buchhaltung dashboard in dark mode with revenue, monthly goal and profit, shown with demo data"
  - `/story/projects/wendico-buchhaltung-light.webp` (1600×1000, light) – alt: "Wendico Buchhaltung dashboard in light mode with demo data"
  - `/story/projects/wendico-buchhaltung-pipeline.webp` (1600×1000) – alt: "Prospect pipeline of the Wendico Buchhaltung app with stages from new to won, shown with demo data"
  - `/story/projects/wendico-buchhaltung-m.webp` (780×1688) – alt: "Wendico Buchhaltung dashboard on a phone with demo data"
  - Note: the nav item "Ayleen Social Media" was shortened to "Social Media" in the DOM before the screenshot, so no real person's name appears. All amounts, names and e-mails are the fictional fixtures (Mara Muster, `*.example`).
- **Sources:** vault `Projekte/Wendico Buchhaltung.md`, `~/Projects/buchhaltung/package.json`, `tests/visual/README.md`, git log.

---

## Founder & CEO – company cards

### Wendico
- **What it does:** A Swiss digital studio that presents itself as a "digital and growth partner". It builds websites, software and revenue systems, runs social media and brings AI solutions (workflows, automations, courses, workshops) to businesses. Its current focus is beauty and hair salons (SEO, GEO, booking-optimised websites, brand).
- **Legal form and founders:** WENDICO KLG, a Swiss general partnership (Kollektivgesellschaft), founded by Panat Ruangsri and Tim Biedermann. Both are listed as "Founder · CEO" on wendico.ch.
- **Panat's role:** Co-Founder & CEO: strategy, positioning and digital direction (wendico.ch/ueber-uns). He also builds the internal tools (Buchhaltung, Grenadier Trainer).
- **Location:** the imprint says Im Hofacker 3, 8478 Thalheim an der Thur, but the vault says "in Kleinandelfingen". **Conflict, see placeholders.** Safe wording: "Zürcher Weinland, Switzerland" (wendico.ch says "Konzipiert im Zürcher Weinland").
- **Founded:** unknown (placeholder). The earliest Wendico client sites on wendico.ch are dated Sep/Oct 2025.
- **Key numbers from the vault:** GitHub org WENDICO-KLG with 9 repos and a Netlify team with 9 sites (`Bereiche/Wendico.md`, line 81). No revenue or customer numbers are documented for public use. Don't use the website's "10+ realised websites" unless Panat confirms it, because the brief says vault numbers only.
- **Links:** https://wendico.ch (public). The company website repo WENDICO-KLG/wendico-website is public, but it isn't needed in the story.
- **Images:**
  - `/story/founder/wendico-logo.webp` (480×297, transparent PNG-style WebP, purple "W" mark) – alt: "Wendico logo"
  - `/story/founder/wendico-site.webp` (1600×1000) – alt: "wendico.ch homepage: 'Digital stark aufgestellt. Ein Partner, der liefert.' over an alpine valley"
  - `/story/founder/wendico-site-m.webp` (780×1688) – alt: "wendico.ch homepage on a phone"
- **Sources:** vault `Bereiche/Wendico.md` (lines 6, 10, 78, 81), wendico.ch (live 2026-11-27), research/FACTS.md §B.

### WendApply
- **What it does:** The application cockpit for the apprenticeship search (see project 1). It's a B2C and B2B product for pupils, teachers, schools (licences) and families.
- **Founders:** Panat Ruangsri, together with Tim Biedermann (Panat, 2026-11-29: WendApply was made together with Tim Biedermann). Always state that Panat is a founder (`Projekte/WendApply.md`) and always credit Tim; never imply sole ownership. It is "developed by Wendico".
- **Panat's role:** Co-founder, product owner and lead developer, together with Tim Biedermann. No other facts about Tim's role or shares are documented; don't invent any.
- **Launch:** first commit 2026-09-15, wendapply.ch with Google login live on 2026-11-06, schools, families and PWA live in mid-November 2026.
- **Location:** developed by Wendico, "Kleinandelfingen, Switzerland" (`WendApply-Infotext.md`). Start focus: canton of Zurich.
- **Key numbers from the vault:** target age 13–16; pilot plan of 3–5 pilot classes in the canton of Zurich, Dec 2026 – Jun 2027 (`WendApply.md`, research/FACTS.md §C). 540+ automated tests (from the repo/vault). Leave out prices and the business plan (confidential).
- **Links:** https://wendapply.ch · repo https://github.com/Panat-ZHH/bewerbungen-tracker (public, Panat's own).
- **Images:**
  - `/story/founder/wendapply-logo.webp` (400×370, dark mark with blue dot, for light backgrounds) – alt: "WendApply logo"
  - `/story/founder/wendapply-logo-light.webp` (400×280, white mark with blue dot, for dark backgrounds) – alt: "WendApply logo"
  - `/story/founder/wendapply-site.webp` (1600×1000, same as projects/wendapply.webp) – alt: "wendapply.ch landing page"
  - `/story/founder/wendapply-site-m.webp` (780×1688) – alt: "wendapply.ch landing page on a phone"
- **Sources:** vault `Projekte/WendApply-Infotext.md`, `Projekte/WendApply.md`; `~/Projects/bewerbungen-tracker/public/logo.png`, `logo-dark.png`.

---

## Placeholders / open questions
1. **Wendico founding date:** not documented anywhere (Zefix/Handelsregister not checked). Leave it out or ask Panat.
2. **Wendico location:** Thalheim an der Thur (imprint) or Kleinandelfingen (vault)? Use "Zürcher Weinland" until Panat decides.
3. **Buchhaltung repo is public** on GitHub although it is an internal app. The story should show "private repo"/"internal" with no link. Panat may want to make the repo private.
4. **Grenadier Trainer live URL:** none known (vault: "deployment location unclear"). Show it without a live link.
5. **Grenadier Trainer ownership wording:** is it a Wendico product or Panat's personal project in the Wendico org? The vault files it under Wendico ("internal"), and its target group is "friends/colleagues of Panat".
6. **Wendico key numbers** (clients, team size, projects): the site says "10+ websites" and Panat's current page says "five-person team", while wendico.ch lists six people. None of these numbers are confirmed in the vault, so ask before using them.
7. **WendApply user numbers / schools signed:** not documented. Don't invent any.
8. **Alfred public showcase:** there is no public URL (alfred-showcase.netlify.app returns 404). Screenshots only.

## Reproduce
- Grenadier: `git archive` of `~/Projects/grenadier-trainer` into `/tmp/gt-demo`, `src/lib/supabase/server.ts` replaced by an in-memory fake, `proxy.ts` as pass-through, `next build && next start -p 3311`. This is not committed anywhere, and the original repo is unchanged.
- Alfred: `node src/server.js` with `ALFRED_TEST=1`, `ALFRED_PORT=7861`, temp `ALFRED_DATA_DIR`/`ALFRED_WORKSPACE`/`ALFRED_VAULT`, `CLAUDE_BIN` = a copy of `tests/fake-claude.mjs` with a long-running mode, and the Wendico env vars set to empty.
- Buchhaltung: `git archive` into `/tmp/bh-demo`, `node tests/visual/mock-supabase.mjs 54399`, then build/start with `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54399`. All non-loopback requests were blocked during capture.
