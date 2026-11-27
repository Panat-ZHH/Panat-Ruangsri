# Phase 2b – test report (2026-11-27)

Tested: branch `phase2b` (merge commit `cfe2e2e` plus the fix below), served at http://localhost:3270.
Baseline: commit `fa29bae` in a temporary worktree, served at http://localhost:3271 (now stopped and removed).
Tools: Playwright 1.65 (full Chromium in headless mode, so WebGL renders), ImageMagick `compare`, Lighthouse.
Nothing was pushed or deployed.

## Results

| # | Check | Result |
|---|---|---|
| A | Before/after screenshots of /panat, 1440×900 and 390×844 | Done (see list below) |
| B1 | Pixel diff of /panat/software-developer, /founder, /side-jobs, /hobbys (reduced motion, full page, both widths) | **PASS** – founder, side-jobs, hobbys: 0 px different. software-developer: about 240 px (desktop) and 180 px (mobile) of single-pixel noise in the random starfield; the same page compared against itself gives 232 px, so this is noise, not a change |
| B2 | Card overlays (opened like a user does: header nav link, which scrolls to the card and opens its overlay; on mobile, the menu is opened first) | **PASS** – all 4 overlays × 2 widths: 0 px different |
| B3 | `git diff fa29bae --stat -- components app styles` | **PASS** – only `components/story/*`, `styles/story-*.css` and the one allowed 2-line mount in `app/panat/page.tsx` (orchestrator file, inside the allowed scope) |
| B4 | Quote section position | **PASS** – the quote starts at the same offset before and after (6120 px desktop, 5739 px mobile) |
| C1 | Sections present | **PASS** – Software Projects, Founder & CEO, Restaurant, More, each with a real `h2` |
| C2 | Software Projects = exactly 5, in order: WendApply, Panat’s Website, Grenadier Trainer, Alfred AI Tool, Wendico Buchhaltung | **PASS** |
| C3 | No customer sites, no Gusti | **PASS** – story text contains none of: Gusti, Gustavo, Mini Tank, private e-mail addresses |
| C4 | Founder: Wendico + WendApply cards | **PASS** |
| C5 | Restaurant: only RebThai Andelfingen content | **PASS** – restaurant, catering, RebThai Wagen food truck, about 1.5 years alongside apprenticeship, businesses and sport |
| C6 | Repo links only for public repos | **PASS** – links: bewerbungen-tracker, Panat-Ruangsri, grenadier-trainer, all verified **PUBLIC** (`gh repo view`, plus anonymous HTTP 200). Alfred = "Private repo" and Buchhaltung = "Internal · private repo", both shown without a link |
| C7 | Images load, no 404s | **PASS after fix** – 0 HTTP errors and 0 failed requests in all 4 runs. Every visible image loads. Images reported as unloaded were either inside `display:none` (desktop/mobile variants, which is correct) or the hover screenshots (bug, fixed below) |
| C8 | No private data in screenshots (inspected by eye) | **PASS** – Buchhaltung: demo user "Mara", `owner@demo.example`, prospects marked "(Demo)" with `prospect.example` e-mails and +41 71 000 00 0x numbers. Alfred: only generic demo agents (Weekly report, Merge & test, Timer screen…), no e-mails or private task texts. WendApply app: demo applications |
| C9 | Console errors | **PASS** – 0 errors, 0 warnings, 0 page errors (desktop/mobile × motion/reduced motion) |
| C10 | Horizontal overflow on mobile | **PASS** – `scrollWidth − innerWidth` = 0 at every scroll step. The only elements extending past the edge are the intentional swipe carousel in More (`overflow-x:auto`, scroll-snap, 9 cards, scrollWidth 3070) and the deliberate 2vw bleed of the RebThai figure |
| C11 | Reveals / text readable | **PASS** – after scrolling through, every `[data-reveal]` has `is-in` (the 4 exceptions on mobile are hidden phone mock-ups). No `h2/h3/p` stays invisible, no body text under 11 px. Reduced motion shows everything immediately and drops the pins (desktop page height: 27,342 px with reduced motion vs 36,758 px with motion) |
| C12 | Desktop "More" pin | **PASS** – at the end of the pin, the last card is fully on screen (921–1324 px of 1440) |
| C13 | Performance | **PASS (with note)** – Lighthouse mobile: before 61, after 64; FCP/LCP 1.1→1.2 s; CLS 0 → 0; transfer 1033→1076 KiB. With 4× CPU throttling while scrolling the whole story: 0 long tasks on mobile, 3 on desktop (max 52 ms, 4 ms blocking). The main cost is style recalculation: ~2.5 s across a 15 s scroll, about 3 ms per frame (under the 16 ms budget). Note: headless Chrome caps rAF at ~16 fps even on a blank page, so I measured main-thread work instead of fps |
| D | Fix found bugs | 1 bug fixed (below) |
| E | Cleanup | Done – 3271 stopped; p2b-before `node_modules` and `.next` moved to `~/.Trash/p2b-before-*`; worktree removed. 3270 is still running with the fixed build |

## Issue found and fixed

**Hover second-view screenshots only started loading on hover** (`styles/story-software.css`).
WendApply, Alfred and Wendico Buchhaltung each have a second screenshot that wipes in on hover. It sat under a
zero-area `clip-path`, so Chrome's lazy loader treated it as never visible and only started the download
once the hover had started. On a real connection, the wipe revealed an empty layer and the image popped in partway through.
Fix: the resting clip is now a 1px sliver with `opacity: 0`, so the image lazy-loads together with its card and appears
immediately on hover (the hover animation is unchanged). On touch devices, where hover never happens, the layer is
`display:none`, so it is not downloaded at all (saves 3 images on mobile).
Verified after rebuild: desktop loads it before hover (naturalWidth 835) and shows it on hover
(`shots/qa/fix-hover-alt-desktop.webp`); mobile makes 0 requests for it. Re-ran the unchanged check after the fix (against the saved baseline PNGs): same result, 0 px on all pages and overlays except the software-developer starfield noise (245 / 185 px). Diff stat: still only story files.

## Screenshots (all under `research/test/shots/`)
Best before/after (motion on, from one screen above the quote through the start of the story, strip of viewport shots):
- Desktop: `before-desktop-strip.webp` vs `after-desktop-strip.webp` (individual frames `*-desktop-scroll-NN.webp`)
- Mobile: `before-mobile-strip.webp` vs `after-mobile-strip.webp` (frames `*-mobile-scroll-NN.webp`)
- Full page, reduced motion: `before-desktop-panat-full.webp`, `after-desktop-panat-full.webp` (50% scale),
  `before-mobile-panat-full.webp`, `after-mobile-panat-full-0.webp` + `-1.webp`

Unchanged check: `{before,after}-{desktop,mobile}-page-{software-developer,founder,side-jobs,hobbys}.webp`,
`{before,after}-{desktop,mobile}-overlay-{software-developer,founder,side-jobs,hobbys}.webp`.
(The diffs were computed on lossless PNGs. Those originals, plus the diff images, are in `~/.Trash/p2b-test-png-*`. The repo keeps WebP copies.)

Story QA: `shots/qa/{desktop,mobile}-{motion,reduced}-NNN.webp` (slow scroll, 35% viewport steps), `qa/pin-end-desktop.webp`,
`qa/fix-hover-alt-desktop.webp`. Raw results: `qa-results.json`, `lighthouse-mobile.jsonl`; scripts in `scripts/`
(they expect Playwright installed elsewhere, e.g. `/tmp/p2b-tools`).

## Open questions / notes
- The Next.js version in this repo printed a "known security vulnerability – upgrade recommended" warning during `next build`
  (the build passes on retry). Not changed here (outside the story scope). Worth a separate upgrade task.
- Performance: the scroll scenes write `--progress` on large section roots, which causes subtree style recalculation (~3 ms per frame
  at 4× throttle). That's fine now; if real phones stutter, narrow the elements that read the variable.
- The existing 3D hero dominates Lighthouse TBT on both versions (14 s before / 4.8 s after; it's noisy). This is not caused by the story.
- Real-device fps should still be checked once by hand (iPhone Safari), since headless Chrome cannot measure true frame rate.
