# Clip-check findings inside story files (for the orchestrator, fix after merge)

Source: full clip-check run on branch `p5-clip` (= `phase5` base story, before the p5-wendico / p5-wendapply /
p5-pacing rebuilds), 432 runs, production build. The Founder chapter is still a stub on this base, so the
Wendico "WENDIC(" and Software "Grenadier" cuts from Panat's screenshots must be re-checked **after the merge**:

```sh
npm run build && npx next start -p 3514
PAGES=/panat node research/clip-check/clip-check.mjs          # story only, all sizes (~15 min)
LONG=1 PAGES=/panat WIDTHS=390,1440 HEIGHTS=900 node research/clip-check/clip-check.mjs
```

Goal after the merge: 0 high / 0 medium in REPORT.md, and every remaining "low" either `data-clip-ok` (deliberate,
never the main heading/wordmark) or fixed.

## Medium

1. **RebThai portrait cut at the bottom** – `styles/story-restaurant-more.css` `.story-rm-figure` / `.story-rm-figure__img`
   (owner: p5-pacing). ~9% of the photo (`rebthai-panat.webp`) is cut by `.story-rm-stage { overflow: hidden }`
   at every desktop/tablet size ≥ 768 with motion on (static, not in transit) – the figure sits at `bottom: 0`
   and its parallax transform pushes it below the stage edge. Shots: `shots/panat-<w>x<h>-normal.jpg`.
   Fix: clamp the parallax so the figure never goes below `bottom: 0` (e.g. translate only upward / max 0), or
   give the figure `bottom: <max translate>`; or, if a bleed into the bottom rule is intended, mark the figure
   `data-clip-ok` – but the face/plate must stay fully visible.

## Low but worth fixing (Panat: "never the main heading/wordmark")

2. **RebThai wordmark cut at the bottom** – `.story-rm-word` (`left: -.04em; bottom: -.2em`, aria-hidden), cut
   ~67px vertically + 8px left at all sizes ≥ 768. It is the chapter's main wordmark → either lift it
   (`bottom: 0`, line-height ≥ .9) or use FitText; if the sunk-in look is kept on purpose, `data-clip-ok`.
3. **Software intro ghost "05"** – `styles/story-software.css` `.sw-intro__ghost`, 12px cut at every size
   (decorative). Either `data-clip-ok` or pull it 12px in.
4. **Transition ghosts** – `styles/story-motion.css`: `.st-blinds__ghost` "01" (47px cut, right edge, all sizes),
   `.st-collide__index` "02" (32px cut at 360/390 × 700: `font-size: min(46vw, 70lvh)` is too big for short
   phones → e.g. `min(40vw, 60lvh)`), `.st-stamp__label` "Restaurant" (cut while moving, 1024×1200, 2560×900 –
   in transit, probably fine). Mark the intentional bleeds `data-clip-ok`.
5. **RebThai Wagen truck text** – `.story-rm-truck__name` cut while the truck drives in/out (moving: scroll) – fine,
   it is in transit; `data-clip-ok` on `.story-rm-road` would silence it.
6. **Software media** – `.sw-shot--back img` (wendapply-app.webp) `object-fit: cover` crops 23% of the screenshot
   (273×222 into 165×103) on most sizes – it's the small back card; consider `object-fit: contain` or a box with
   the screenshot's aspect ratio (Panat explicitly disliked cropped screenshots). `.sw-shot--main` cut 20% only in
   transit at 2560×700 (fine).

## Shared component

- `components/story/fit-text.tsx` failed `npm run lint` on the base this branch was cut from (react-hooks/refs);
  already fixed on `phase5` in 949b125 (state callback ref). Nothing to do.
