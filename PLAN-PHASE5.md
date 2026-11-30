# Phase 5 – /panat: professional startup case studies, no dead scroll, zero clipping

Branch `phase5` (from `phase4`, preview https://phase4--panat.netlify.app/panat). Helper branches are cut from `phase5`
after this plan commit. All PLAN-PHASE4.md + MOTION-STORY.md rules still apply (no invented facts, no new npm deps,
CSS scoped, never push, never deploy, never touch Netlify/DNS – only the final deploy step makes a DRAFT alias).

## Panat's feedback (2026-11-30)
Everything else stays. Fix ONLY:
1. **Startups (Founder & CEO chapter)** look unprofessional, cut-off, unfinished (screenshot: giant "WENDICO"
   clipped to "WENDIC(", browser screenshot cropped at the edges, empty areas, loose floating elements). Rebuild as
   **serious company case studies** – Stripe / Linear / Vercel / Apple-level polish: art-directed, clear hierarchy,
   big readable type, tidy 12-col grid, company logo + brand colours, the real product screenshot in a clean device
   frame that is ALWAYS fully visible, key facts as a neat row, clear "what it does", role, credit. 3D is allowed but
   elegant and never clipped. Still creative, not a template.
2. **Pacing**: long pins where nothing happens, then a jump. Every pinned length must be scroll-driven end to end:
   4–5 meaningful beats per startup (intro → what it does → product → numbers → team/role), continuous motion between
   beats (parallax, counters, 3D moving with scroll, reveals). No dead zones, no overly long pins. Rule of thumb:
   ≤ ~70lvh of scroll per beat, something visibly changes every ~10% of a pin. Audit ALL chapters (Software, RebThai too).
3. **Zero clipping** on every page/section/size: no text, wordmark, heading, image or screenshot cut off unless it is a
   deliberate, obviously-designed bleed (and then never the main heading/wordmark). Giant one-line headlines use
   `components/story/fit-text.tsx` (measured fit) or an equivalent robust clamp; safe padding everywhere.
   Sizes: widths 360, 390, 768, 1024, 1280, 1440, 1920, 2560 × heights 700–1200.
   Automated check lives in `research/clip-check/`.
4. Keep as is: cards, ALL detail pages, More card, quote section, Software 3D scenes, RebThai look (only clipping /
   pacing fixes there).

## Startup facts (only these – see research/STORY-FACTS.md for sources)
- **Wendico** – WENDICO KLG, Swiss general partnership, digital studio in the Zürcher Weinland. A Swiss digital and
  growth partner: websites, software, social media and AI solutions for businesses. Current focus: beauty and hair
  salons. Founded by Panat Ruangsri and Tim Biedermann (both "Founder · CEO" on wendico.ch). Panat: Co-founder & CEO –
  strategy, positioning and digital direction; also builds the internal tools (Buchhaltung, Grenadier Trainer).
  9 repos in the WENDICO-KLG GitHub org, 9 Netlify sites. https://wendico.ch. Assets: public/story/founder/wendico-*.
  No founding date, no revenue/customer numbers (unknown / not public).
- **WendApply** – application cockpit for the apprenticeship search: pupils track every application, teachers see where
  their class stands, parents follow along, schools. Made together with Tim Biedermann; Panat is co-founder (product
  owner & lead developer). First commit 2026-09-15, wendapply.ch live 2026-11-06 (Google login), schools/families/PWA
  mid-November 2026. Target age 13–16; pilot plan 3–5 pilot classes in the canton of Zurich, Dec 2026 – Jun 2027.
  540+ automated tests, ~700 commits by Panat. Developed by Wendico. https://wendapply.ch, public repo
  https://github.com/Panat-ZHH/bewerbungen-tracker. Assets: public/story/founder/wendapply-*, public/story/projects/wendapply*.
  No prices / business plan.

## File ownership (edit ONLY your files; anything else → write it down in your final report)
| Part (branch) | Files |
|---|---|
| p5-wendico (a) | `components/story/founder-section.tsx` (shell + chapter intro), `components/story/founder/wendico-case.tsx` (+ new `components/story/founder/wendico-*`), `styles/story-founder.css` (shell/intro only), `styles/story-wendico.css`, `components/story/founder3d/*` (may rework/reuse for Wendico), `public/story/founder/wendico-*` (new assets only) |
| p5-wendapply (b) | `components/story/founder/wendapply-case.tsx` (+ new `components/story/founder/wendapply-*`), `styles/story-wendapply.css`, new `components/story/founder3d-wendapply/*`, `public/story/founder/wendapply-*` (new assets only) |
| p5-pacing (c) | `components/story/story-motion.tsx`, `story-transition.tsx`, `story-primitives.tsx`, `panat-story.tsx`, `styles/story-motion.css`, `components/story/software-section.tsx`, `styles/story-software.css`, `components/story/software3d/*` (pin/camera timing only, scenes look the same), `components/story/restaurant-section.tsx`, `styles/story-restaurant-more.css`, MOTION-STORY.md. Also fixes clipping INSIDE these files (e.g. Software "Grenadier" headline). |
| p5-clip (d) | `research/clip-check/*` (script + report + shots), and clipping fixes in everything NOT owned above: `app/**`, `components/*` outside `components/story/`, `styles/*` that are not story-*.css, `app/globals.css`. Findings inside story files → `research/clip-check/STORY-FINDINGS.md` (fixed after merge). |

Shared: `components/story/fit-text.tsx` (FitText) – committed by the orchestrator; use it, don't fork it (bugs → report).

## Interfaces
- Case roots: `<article class="story-case story-case--wendico" id="story-wendico" data-case="wendico">` and same for
  wendapply. Each case paints its own full-bleed background and owns its own pin (sticky stage inside its root).
  Recommended pin: 300–380lvh desktop for 5 beats; mobile/reduced-motion: un-pinned stacked layout, everything visible.
- Use `data-scene` from story-motion (→ `--progress-pin` 0..1 on the element) to drive beats in CSS/JS, or an own
  rAF reading the root rect; no scroll listeners per element, no layout thrash.
- Order in the chapter: intro → Wendico → WendApply. p5-wendico owns the hand-over from Wendico into WendApply
  (WendApply's root starts with its own background at its top edge).
- Chapter tokens stay in story-motion.css (`[data-chapter=founder]`).

## Done = per helper
`npm run lint && npm run build` pass, dev server on your own port checked with Playwright at 1440×900, 1920×1080,
1280×720, 390×844, 360×740 + reduced motion: no console errors, nothing clipped, commit on your branch.
