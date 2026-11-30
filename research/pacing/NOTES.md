## Findings (before) and fixes

| Pin | Before | Fix |
|---|---|---|
| 01 blinds (quote → void) | 240lvh; after the slats close, the label drifted away and the stage sat as an empty void for the last ~30 % (45vh "slow", 25vh dead at 1440). | 180lvh; the leave phase runs .52 → 1 and the outlined index / label stay visible until the very end (no empty tail). |
| Software 3D track | 5 × 180lvh = 900lvh. Each project: the scene settles, then 64–112vh of near-parked camera + static copy, then a fast fly-through (hold → jump). | 5 × 125lvh = 625lvh (105vh per project). Engine `HOLD` .64 → .56, hold pose dollies/orbits/lifts further, last project pulls back harder. Overlay is scroll-driven per project (`--lp`): name counter-drifts, the three facts' accent rules draw in turn, column drift 30 → 56px. Scenes, compositions and the fly-through look unchanged. |
| 02 collide (void → founder fields) | 230lvh, fully frozen hold .44–.70 (34vh dead) between the quantised steps. | 180lvh, tighter steps, plus a continuous push-in of the "02 FOUNDER & CEO" type and a seam that keeps sliding 6vw through the hold. |
| 03 stamp (→ RebThai cream) | 220lvh, frozen hold .42–.64 (26vh dead). | 180lvh; seal turns + grows, label and stickers drift through the hold; pop-away starts at .6. |
| RebThai cover | 190lvh; the three pops were done at 50 %, then only a slow parallax drift (45vh). | 150lvh (50vh travel), pops at 2 / 34 / 62 %. Look unchanged. |
| Mobile transitions | 180lvh | 150lvh |

## Clipping fixes (my files)
- **Software project names** (`.sw-proj__name`): the size came from a glyph-width estimate (`--chars × .56em`) and a
  12 % spill, and the line masks had only .02em top / .1em bottom room at line-height .84 – "Grenadier", "WendApply",
  "Buchhaltung" were cut at the right / bottom, i-dots and apostrophes at the top while rising. Now `useNameFit`
  (software-section.tsx) measures every name and writes `--name` in px: fits the column (+10 % spill in the pinned
  stage, never past the safe margins; exact column width in the stacked layout), and shrinks until the whole pinned
  column fits between the top and bottom safe areas (1280×720, 1440×700). Masks have .16em / .24em padding with
  compensating negative margins (layout unchanged) and the rise/fall travels `100% + .5em`, so no glyph shards remain.
- **RebThai wordmark** (`.story-rm-word`): bottom −.2em → −.16em so the serif feet sit on the bottom rule.
- Checked by `research/pacing/clip.mjs` at 360×740, 390×844, 768×1024, 1024×768, 1280×720, 1440×900, 1920×1080,
  2560×1200, 1440×700, 1280×1200 (motion) and 360/390/1280/1440 (reduced motion): Software names inside their masks and
  the viewport safe area, pinned column not overflowing, transition labels + RebThai heading/copy/ticket inside the
  viewport, no horizontal overflow, no console errors → **no problems** (`clip-motion.txt`, `clip-reduced.txt`).

## Remaining "slow" stretches (after), all without dead frames
- Software, last project (Wendico Buchhaltung) ~74vh: a steady camera pull-back over a very dark UI. Every frame
  differs from the stretch start (bars grow, camera recedes, the fact rules draw), but each 2 % step changes < 2 % of
  this dark frame. It's not a hold. The pin then hands over directly to the 02 transition.
- RebThai cover (50vh): continuous plate rotation, figure and wordmark parallax, with the three pops in between. It's
  short by design, and its look stays as it is.
- Collide / stamp ~18–22vh, blinds tail ~30vh: slow continuous push-in or drift through the hold. That's well under
  the 40vh rule, and no frame is frozen.
