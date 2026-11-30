# Phase 4 – /panat story: every chapter a different website

Branch `phase4` (from `phase3`, which may already be live on ruangsri.ch). Helper branches are cut from
`phase4` after this plan commit. MOTION-STORY.md hard rules still apply:
- Cards, ALL detail pages (/panat/software-developer, /founder, /side-jobs, /hobbys, card overlay) and the
  More card stay byte-identical. Never edit the files listed in MOTION-STORY.md rule 1.
  Check: `git diff phase3 --stat -- components app styles` must list only story files.
- The quote section stays exactly as is. The story starts after it.
- All new CSS scoped under `.story` / `.story-*` / `.sw*` / `.fx-*`. Nothing global.
- Never push, never deploy, never touch Netlify/DNS (only the final deploy agent makes a DRAFT alias preview).
- No invented facts: only `data/story-projects.ts` + `research/STORY-FACTS.md` + facts in this file. English copy.
- No new npm dependencies (plain three.js 0.177 as in phase 3). Fonts: Inter Tight + IBM Plex Mono are loaded
  globally; a chapter may add ONE extra display font via `next/font/google` imported inside its own section
  component (e.g. a serif for RebThai) – never in app/layout.tsx.

## Panat's feedback (2026-11-30)
1. Too little VARIETY: each chapter must feel like a completely new website – own palette, typography treatment,
   layout, motion language, BACKGROUND. Stop reusing the white blueprint grid everywhere. Transitions between
   chapters stay crazy but clean.
2. Software Projects: keep the 3D scenes as cool as they are, but the text is cluttered and boring → per project a
   big, clean overview: name huge, one line what it is, 2–3 key facts, tech chips, repo/private badge, credit
   (WendApply: made together with Tim Biedermann). High contrast, generous spacing, readable on mobile.
3. Founder & CEO: two cards in the middle = boring → something special embodying BOTH startups, Wendico and
   WendApply (WendApply made together with Tim Biedermann), may use 3D (two worlds, split screen, or one scene that
   morphs from one company into the other with scroll), tidy layout, big readable text: what each does, key facts,
   screenshot/visual.
4. Restaurant/RebThai: keep it SHORT, but far more exciting and distinctive. Text meaning unchanged: almost 1.5 years
   at RebThai in Andelfingen, alongside apprenticeship, businesses and sport; restaurant, catering, food truck.
5. Cards, detail pages, More card unchanged.
6. Anti-AI-UI pass: no gradient blobs, no symmetric three-card grids, no buzzword copy, no emoji bullets, no default
   shadows/rounded-everything, no single easing everywhere, no filler, no centered-everything, no purple-blue gradients.
   Strong hierarchy, deliberate asymmetry, real content, purposeful details.
7. Performance: 60 fps on MacBook, lazy WebGL, DPR cap (≤1.75, 1.25 lowPower), render only in view, mobile /
   reduced-motion / no-WebGL2 / Save-Data fallbacks for EVERY new scene.

## Art direction (binding – one identity per chapter)
| Chapter | Look | Palette | Type | Motion |
|---|---|---|---|---|
| Quote (unchanged) | lab paper + blueprint grid | #dfe7ec, ink | as is | as is |
| 01 Software Projects | **dark void**: near-black space, faint particle/star field, the 3D scenes float in darkness; NO paper grid | bg #07080b, text #f2f2ee, muted #8b8f98, per-project accent (from scene) | Inter Tight huge (name ~clamp(64px,11vw,190px)), tight tracking, mono for chips/meta | camera rail (existing), slow inertial, text slides with cubic-bezier(.16,1,.3,1) |
| 02 Founder & CEO | **bold colour fields**: two companies as two saturated full-bleed fields that collide/morph; 3D objects | Wendico field + WendApply field taken from their logos (`public/story/founder/*logo*`), plus black/white | condensed-feel heavy Inter Tight (800–900, uppercase display), big numerals | hard, snappy (steps/expo), split-screen wipes |
| 03 RebThai | **warm food editorial**: cream paper, chili red, turmeric, basil green, grain/halftone texture, photo cut-outs, menu/receipt/stamp details | #f3e9d8 cream, #c8321f chili, #e3a21a turmeric, #2f5d3a basil, #1b120c ink | ONE serif display (e.g. Fraunces or Instrument Serif via next/font in the section) + mono | bouncy/organic (spring overshoot), sticker/stamp pops, short |

## File ownership (one helper per row; edit ONLY your files)
| Part (branch) | Files |
|---|---|
| p4-motion (a) | `components/story/panat-story.tsx`, `story-motion.tsx`, `story-transition.tsx`, `story-primitives.tsx`, `styles/story-motion.css`, `components/story/software3d/engine.ts`, `shared.ts`, `software-canvas.tsx`, `types.ts`, `scenes/*.ts` (COLOUR/background/material-tone changes only – compositions stay), new `components/story/fx/*` (shared lazy backdrop helpers), MOTION-STORY.md |
| p4-software (b) | `components/story/software-section.tsx`, `styles/story-software.css`, `data/story-projects.ts` |
| p4-founder (c) | `components/story/founder-section.tsx`, `styles/story-founder.css`, new `components/story/founder3d/*`, `public/story/founder/*` (new assets only) |
| p4-rebthai (d) | `components/story/restaurant-section.tsx`, `styles/story-restaurant-more.css`, `public/story/restaurant/*` (new assets only) |

Interfaces between parts:
- Chapter roots keep their ids `#story-software`, `#story-founder`, `#story-restaurant` and get
  `data-chapter="software|founder|restaurant"`. Each chapter paints its OWN full-bleed background on its root.
- (a) provides the global chapter tokens in `story-motion.css` as `.story [data-chapter=…] { --ch-bg; --ch-fg; --ch-accent }`
  and builds the transitions so each one hands over from the previous chapter's palette to the next one's
  (paper → dark void, dark void → colour fields, colour fields → cream/chili). The software 3D renderer switches
  to the dark void (clear colour/fog dark, grid replaced by a sparse particle/star field, ink hairlines turned light).
- (b) designs the overlay text for a DARK background (white type) and must still read well where the engine is off
  (2D fallback on mobile = dark too).
- (c) and (d) build their own backgrounds inside their sections; they may import helpers from `components/story/fx/`
  only if (a) already committed them – otherwise write self-contained code.

## Facts (only these)
- WendApply: application cockpit for the apprenticeship search (pupils, teachers, parents, schools); wendapply.ch,
  live since 2026-11-06; made together with Tim Biedermann; public repo Panat-ZHH/bewerbungen-tracker. Stack + more in STORY-FACTS.md.
- Wendico: see `components/founder-details.tsx` (read-only) and STORY-FACTS.md for what Wendico does; Panat is co-founder.
  Only use facts written there.
- RebThai: almost 1.5 years, Andelfingen, alongside apprenticeship, businesses and sport; restaurant, catering, food truck (RebThai Wagen).
