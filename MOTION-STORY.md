# Phase 2b – the scroll story after the quote on /panat

Branch `phase2b` was cut from `fa29bae` (redesign-alche BEFORE the first phase-2 merges).
The first phase-2 attempt (branches p2-founder, p2-more, p2-motion, p2-software, merged into
redesign-alche at a3a3300..7b3e6c4) misunderstood the wish. Do NOT merge those branches.
You MAY copy single assets or ideas from them (`git show redesign-alche:<path>` or
`git checkout redesign-alche -- public/founder/x.webp`), e.g. existing screenshots in
`public/founder/`, `public/projects/`, `public/more/`, and motion ideas in `components/page-motion.tsx`,
`styles/motion.css`, `MOTION.md` on redesign-alche.

## Hard rules
1. The cards and ALL detail pages (/panat/software-developer, /panat/founder, /panat/side-jobs,
   /panat/hobbys, card overlay) must stay byte-identical to fa29bae. Never edit:
   `components/portfolio-content.tsx`, `components/*-details.tsx`, `components/card-details.tsx`,
   `components/site-header.tsx`, `components/smooth-scroll.tsx`, `components/quote-section.tsx`,
   `components/brand-scene.tsx`, `components/home-hud.tsx`, `app/layout.tsx`, `app/panat/layout.tsx`,
   `app/panat/[slug]/*`, `styles/base.css|shell.css|home.css|software-founder.css|jobs-hobbies.css`, `app/globals.css`.
   Check with: `git diff fa29bae --stat -- components app styles` must list only story files.
2. The quote section ("You miss 100% of the shots you don't take") stays as is. The story starts after it.
3. All new CSS is scoped under `.story` / `.story-*` class names. Nothing global.
4. Never push, deploy, create Netlify previews or touch DNS. Never print secrets.
5. No invented facts. Unknown → leave it out and list it as a placeholder/open question in your report.
6. Look & feel inspiration only (alche.studio, Awwwards). Never copy their text, images or code.
7. Language of the site content: English.

## File ownership (one helper per row; edit ONLY your files)
| Part | Files |
|---|---|
| motion | `components/story/story-motion.tsx`, `components/story/story-transition.tsx`, `components/story/story-primitives.tsx` (new, optional), `styles/story-motion.css` |
| research (screens+facts) | `public/story/projects/*`, `public/story/founder/*`, `research/STORY-FACTS.md` |
| software | `components/story/software-section.tsx`, `data/story-projects.ts`, `styles/story-software.css` |
| founder | `components/story/founder-section.tsx`, `styles/story-founder.css` (may add images under `public/story/founder/` if research did not) |
| restaurant (+ former more) | `components/story/restaurant-section.tsx`, `styles/story-restaurant-more.css`, `public/story/restaurant/*` (more-section.tsx and `public/story/more/*` removed in phase 3) |
| orchestrator only | `components/story/panat-story.tsx`, `app/panat/page.tsx`, this file |

## Motion contract (implemented by the motion helper in story-motion.tsx + story-motion.css)
`<StoryMotion />` is mounted once at the top of `.story`. It is a client component that wires
the attributes below with ONE IntersectionObserver + ONE rAF scroll loop (passive listeners, works
with Lenis, which drives native window scroll). Section builders just use the attributes/classes:

- `data-reveal="rise|wipe|mask|blur|lines|stagger"` – element starts hidden; gets class `is-in`
  when ≥15% visible (once). `wipe` = clip-path inset wipe left→right, `mask` = circular/diagonal
  clip-path reveal (good for images), `lines` = each child `.line` slides up from an overflow mask,
  `stagger` = direct children reveal one after another (`--i` index set by JS).
  Optional `data-delay="120"` (ms).
- `data-scene` on a tall element (e.g. a section or a pinned wrapper) – JS writes `--progress`
  (0→1 while the element scrolls through the viewport) and `--progress-in` (0→1 while it enters).
  Use it for pinned/sticky scenes: `.story-pin` (height e.g. 300lvh) > `.story-pin__sticky`
  (position: sticky; top: 0; height: 100lvh) and drive transforms in CSS with `calc(var(--progress) * …)`.
- `data-parallax="0.15"` – translateY by speed × distance from viewport centre (CSS var `--py`).
- `data-magnetic` – element follows the pointer slightly on hover (fine pointers only).
- `data-tilt` – subtle 3D tilt on hover for cards (fine pointers only).
- `<StoryMarquee items={['…']} speed={40} />` exported from `components/story/story-primitives.tsx`
  (CSS-only infinite marquee, pauses on hover and off-screen).
- `<StoryTransition index label variant />` – full-bleed band between sections
  (variants: wipe, marquee, mask, split). Big index number + label in the alche look
  (light grid/lab paper, crosses, mono labels, black highlight blocks, one iridescent accent like the P stem).

Reduced motion: with `prefers-reduced-motion: reduce`, everything is visible immediately, no
transforms, no pinning longer than 100lvh, marquee static. Mobile (<= 760px or coarse pointer):
no magnetic/tilt, lighter parallax, pins max 200lvh, no heavy filters. Respect 60fps: only
transform/opacity/clip-path, no layout reads in the scroll loop besides cached rects.

## Section structure
Each section root: `<section className="story-section story-section--<name>" id="story-<name>" data-scene aria-labelledby="story-<name>-title">`
with a real `<h2 id="story-<name>-title">`. Images via `next/image` with width/height/alt, `sizes`, lazy.
Design language must continue the quote section (see `components/quote-section.tsx`, `styles/home.css`
`.quote__*`): lab-grid paper background, plus marks, thin rulers, mono micro labels (e.g. "— Projects"),
huge tight sans headlines, black highlight blocks with white text, one iridescent gradient accent.

## Content (from Panat, binding)
- Software Projects – ONLY: 1 WendApply (co-built with Tim Biedermann; job application tool / Bewerbungstool for pupils/students and
  parents), 2 Panat's Website (this portfolio with 3D animations), 3 Grenadier Trainer (prep app for the
  sports aptitude test of Grenadiers of the Swiss Special Forces), 4 Alfred AI Tool (village-map dashboard,
  background agents, voice assistant), 5 Wendico Buchhaltung (screenshot with fake/blurred data).
  Each: real screenshot, short description, stack, repo link only if public (private → label "private repo", no link).
  NO Wendico customer websites, NO Gusti.
- Founder & CEO – two visual company cards: Wendico and WendApply (logo/brand, screenshot, key facts from vault).
- Restaurant – only: for almost 1.5 years, alongside his apprenticeship, his businesses and sport, Panat also
  helps at RebThai in Andelfingen, including catering and the RebThai food truck (Rebthai Wagen).
- ~~More~~ – **removed in phase 3.** The scroll story now ends after Restaurant (03) with a short closing
  chapter index (01–03 links + back to top) inside the Restaurant section, then the site footer. The More card,
  /panat/hobbys and the card overlay are unchanged. `usePinProgress` now lives in restaurant-section.tsx; the
  RebThai illustration moved to `public/story/restaurant/`.

## Phase 4 (p4-motion) – chapter palettes, dark void, new transitions
- `panat-story.tsx` wraps each section in `<div className="story-chapter" data-chapter="software|founder|restaurant">`.
  Tokens in `styles/story-motion.css`: on `.story` the global palette (`--void #07080b`, `--void-fg`, `--void-muted`,
  `--wendico #5a14a0`, `--wendico-hi`, `--wendapply #3558f8` (sampled from the logos), `--cream`, `--chili`, `--turmeric`,
  `--basil`, `--food-ink`); per chapter `--ch-bg/--ch-fg/--ch-muted/--ch-accent` (+ founder `--ch-wendico/--ch-wendapply`,
  restaurant `--ch-chili/--ch-turmeric/--ch-basil/--ch-ink`). The wrapper paints `--ch-bg`; `.lab-grid` is hidden inside
  every chapter (the blueprint grid belongs to the quote only).
- Transitions (`story-transition.tsx`, variants `blinds | collide | stamp`), each ENDS on the next chapter's `--ch-bg`:
  01 blinds: paper → `--void` (staggered slats, iridescent edges while moving, outlined index zooms into the stars).
  02 collide: void → Wendico/WendApply fields in quantised steps (CSS `round()`, smooth fallback), heavy 900 type; ends on `--wendico`.
  03 stamp: `--wendapply` (the field the founder chapter ends on) → `--cream` with spring overshoot (CSS `exp()/cos()`, linear fallback), chili stamp + stickers.
  Reduced motion / no JS: static hold frame (`--pp: .58`), 80lvh. Mobile: 180lvh pins, simplified layouts.
- Software 3D: renderer clear colour + fog = `--void`; blueprint floor replaced by a 1700-point (900 lowPower) additive
  star field (one draw call, vertex-shader drift/twinkle); `shared.ts` defaults are light ink (`INK #e9ebee`), mono label
  chips are light-on-dark inverted, `makeBlueprintGrid` now draws faint star dust (same signature). Compositions,
  camera rail and devices unchanged.
- `components/story/fx/`: `fxCapabilities()`, `<LazyFx loader options />` (lazy WebGL, in-view only, `data-fx` on parent),
  `useInView()`. See `fx/README.md`.

## Phase 5 (p5-pacing) – no dead scroll, names never clipped
Audit: `research/pacing/measure.mjs` (Playwright, 2 % steps through every sticky pin, structural frame diff) →
`research/pacing/REPORT.md` (before/after, contact sheets in `research/pacing/before|after/`). Clip check for these
sections: `research/pacing/clip.mjs`. Rule of thumb: ≤ ~70lvh per beat, something visibly changes every ~10 % of a pin.
- Transitions: all pins 180lvh desktop (were 240/230/220), 150lvh mobile. Each hold now has a continuous var
  (`--hd`): collide = type push-in + seam slides 6vw; stamp = seal turns/grows, label + stickers drift; blinds = the
  index/label leave over .52–1 and stay visible to the end (no empty void tail). Reduced motion (`--pp: .58`) unchanged.
- Software track: 5 × 125lvh (was 5 × 180lvh). Engine rail `HOLD` .56 (was .64), hold pose dollies/orbits further
  (distance 1.10 → .93, yaw ±.16, lift .95), so the camera never parks. Overlay: `--lp` (0→1 per project, from
  `--progress-pin`) drives the name's counter-drift and the facts' accent rules drawing in turn; column drift 56px.
- Project names: `useNameFit` (software-section.tsx) measures each name and writes `--name` (px): fits the column
  (+10 % spill, never past the safe margins), shrinks until the pinned column fits vertically. Line masks have
  .16em/.24em padding (compensated by negative margins) so i-dots, apostrophes and descenders are never cut.
- RebThai cover pin 150lvh (was 190lvh), pop steps at .02/.34/.62.

## Phase 6 – soft snap (scroll points, subtle)
One shared module: `components/soft-snap.tsx` (`<SoftSnap />`, mounted in `app/panat/layout.tsx` inside `SmoothScroll`
and in `app/page.tsx`). It never fights the user:
- Only wheel / touch scrolls arm a snap. Keyboard (space, arrows, PageUp/Down, Home/End), anchor links (`a[href*="#"]`),
  mouse/scrollbar drags and programmatic scrolls disarm it, so they land exactly where they aim.
- Desktop (Lenis): when wheel input has been quiet for `IDLE_MS` (150 ms) it looks at `lenis.targetScroll` and, if an
  anchor is close, bends the glide into it with `lenis.scrollTo(…, { duration: .75, easeOutCubic })`. Any new wheel takes over.
- Touch (native scroll, no Lenis): waits until the finger is up and momentum has stopped (no scroll event for
  `TOUCH_IDLE_MS`, velocity < `MAX_VELOCITY`), then eases with its own rAF tween (.6 s), cancelled by any new touch/wheel.
  Never at the very top/bottom (iOS rubber band).
- Distance: anchors ahead (in scroll direction) within `FORWARD_RADIUS` (.28 × viewport), behind within `BACK_RADIUS`
  (.12 × viewport, i.e. slight overshoot only); beat rest points inside pins pull at most `PIN_RADIUS` (.16 × viewport).
- No snapping inside `[data-snap-free]` reading zones, while Lenis is stopped (menu / card overlay) or the page is
  scroll-locked, nor under `prefers-reduced-motion: reduce`.
Markup: `data-snap` (element top, optional px offset), `data-snap-pin="0,.3,…"` (rest fractions of a pinned element's
sticky travel; ignored automatically when the element is not taller than the viewport, i.e. mobile/reduced stacked
layouts), `data-snap-free`. Anchors are read lazily at idle time (no caches, no layout reads in the scroll loop).
Tune everything in the `SOFT_SNAP` constants at the top of the file.
Anchor placement (phase 6): story – quote end (`data-snap-pin=".9"`), each transition's hold (blinds .52 / collide .5 /
stamp .57), chapter openers `.sw-intro` / `.sf-intro`, the 5 software project holds, Wendico + WendApply beat rest points
(set from their directors only while pinned), RebThai cover `.75`, closing index. The hero (`.home`) is
`data-snap-free` because brand-scene has its own card snapping there. Detail pages: section tops at `data-snap="-112"`
(fixed header + fade), hobby rows `-88`; legal bodies are `data-snap-free`; family home: directory + globe.
Screens of every anchor: `research/snap/story|pages/`.
