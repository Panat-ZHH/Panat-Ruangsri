# clip-check – automated clipping audit

Scrolls every page of the site at many viewport sizes (motion normal **and** reduced) and reports anything that is
cut off: text, giant headlines/wordmarks, headings, images and screenshots.

## Run

```sh
# 1. serve the site (production build is ~3× faster to audit than next dev)
npm run build && npx next start -p 3514
# 2. full audit (9 pages × 8 widths × 3 heights × 2 motion modes = 432 runs)
node research/clip-check/clip-check.mjs
# quick pass while iterating
WIDTHS=390,1440 HEIGHTS=900 PAGES=/panat node research/clip-check/clip-check.mjs
# stress test: long German/English words appended to every h1–h4
LONG=1 node research/clip-check/clip-check.mjs
```

Playwright is not a project dependency. The script uses `playwright` if it resolves, else `$PLAYWRIGHT_PATH`, else
`~/JARVIS/node_modules/playwright` (browsers in `~/Library/Caches/ms-playwright`).

| env | default | meaning |
|---|---|---|
| `BASE` | `http://localhost:3514` | site origin |
| `PAGES` | `/`, `/panat`, the 4 detail pages, the 3 legal pages | comma list of routes |
| `WIDTHS` | `360,390,768,1024,1280,1440,1920,2560` | viewport widths (< 768 = mobile + touch) |
| `HEIGHTS` | `700,900,1200` | viewport heights |
| `MOTIONS` | `normal,reduce` | `prefers-reduced-motion` modes |
| `CONCURRENCY` | `6` | parallel browser contexts |
| `STEP` | `0.6` | scroll step as a fraction of the viewport height (pinned scenes progress between steps) |
| `TOL` | `2` | px tolerance (vertical: `max(TOL, 0.18em)`, line boxes are taller than glyph ink) |
| `IMG_CUT` | `0.08` | share of an image box that may be cut before it counts |
| `CROP` | `0.12` | `object-fit: cover` crop share that counts as "screenshot cropped" |
| `LONG` | – | `1` = long-strings mode (writes `report-long.json`, `REPORT-LONG.md`, `shots-long/`) |
| `STRICT` | – | `1` = exit code 1 if any high/medium finding (for CI) |

Full matrix: ~15–20 min on the MacBook Air with `CONCURRENCY=8` (the long `/panat` story dominates).

## What it checks (at every scroll step)

1. **doc-overflow-x** – `scrollWidth > innerWidth` (+ the first elements that stick out).
2. **text-clipped / heading-clipped** – every visible text node: its line boxes (`Range.getClientRects`) are compared
   with every ancestor that really clips it (`overflow: hidden|clip`, `contain: paint`; absolute/fixed containing
   blocks respected) and with the viewport horizontally. A line cut by more than the tolerance is a finding; a
   paragraph whose later lines are completely hidden by a fixed-height box too. Lines that are fully hidden (or only
   an empty sliver is visible) count as a *hidden state* (reveal masks, carousels), not as clipping.
   Text ≥ 32px or inside h1–h6 = heading → **high**, other text → **medium**.
3. **heading-offscreen-x / media-offscreen-x** – visible headings, images, videos partly outside the viewport.
4. **image-clipped** – images/videos whose box is cut by an overflow ancestor (or the viewport edge) by more than `IMG_CUT`.
5. **object-fit-crop** – `object-fit: cover` images whose content is cropped by more than `CROP` (screenshots → medium).

Every candidate is re-checked after the transitions settled (~0.85 s), then the page is nudged 5% of a viewport:
- **moving: scroll** – the element moves relative to its clipper with scroll (pinned scene in transit) → low
- **moving: time** – it moved by itself while settling (marquee, globe, keyframes) → low

Severity **low** also = `aria-hidden` decorative text (ghost numbers, wordmarks) and `text-overflow: ellipsis`.
Elements inside `[data-clip-ok]` are skipped completely: use it for deliberate, obviously-designed bleeds (never on
the main heading/wordmark).

## Output

- `report.json` – summary + finding groups (page → section → selector → kind, with every failing size) + console errors
- `REPORT.md` – the same, readable; high + medium first, low in a collapsed block
- `shots/<page>-<w>x<h>-<motion>.jpg` – one JPEG (q60) per failing page/size/motion, findings outlined in magenta
- `STORY-FINDINGS.md` – findings inside `components/story/*` / `styles/story-*.css` (owned by the story helpers)
