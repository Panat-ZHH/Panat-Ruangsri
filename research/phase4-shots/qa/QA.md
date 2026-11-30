# Phase 4 QA – /panat story (2026-11-30)

Production build (`npm run build` ✓, `npm run lint` ✓) served with `next start -p 3471`. Chrome for Testing 1255
(Playwright-core), ANGLE Metal on Apple M1. Script: `qa-script.mjs`, raw data: `qa-story.json`, `qa-fps.json`, `qa-pages.json`.

| # | Check | Result |
|---|---|---|
| 1 | Screenshots: desktop 1440×900 (41), mobile 390×844 (36), reduced motion 1440×900 (35) | **PASS**: every transition at 0/25/50/75/100 % plus a pre-roll, every chapter at 4–10 positions (`desktop-*`, `mobile-*`, `reduced-*`) |
| 2 | Console errors/warnings + failed requests (≥400 or network fail) on /panat (desktop, mobile, reduced) and on /panat/software-developer, /founder, /side-jobs, /hobbys (desktop + mobile) | **PASS**: 0 errors, 0 warnings, 0 failed requests on all 13 page loads |
| 3a | FPS while auto-scrolling (12 s per chapter, rAF counter, headed Chrome, DPR 2) | **PASS**: Software 3D: avg 60.0, min 59.9 (1 s windows), p95 17.5 ms, 0 frames > 33 ms. Founder 3D: avg 60.0, min 59.9, p95 18.6 ms, 0 frames > 33 ms. 2D baseline (Restaurant): 60.0/59.9 |
| 3b | WebGL lazy | **PASS**: at page top both story canvases are untouched 300×150 elements (no context), `data-sw3d`/`data-f3d` = pending. Software engine chunk prefetched at y=9585 (inside transition 01), three/scene chunks + engine created at y=10530 (end of transition 01, chapter starts at 11430). Founder scene chunk only at y=21435 (inside transition 02; chapter at 22627) |
| 3c | DPR cap | **PASS**: with deviceScaleFactor 2, both canvases render at 1.75× (2520 px backing for 1440 px CSS). The lowPower 1.25 path exists in code (`fx/capabilities.ts`, `engine.ts`, `founder3d/scene.ts`) |
| 3d | Reduced motion + mobile fallbacks | **PASS**: `data-sw3d="off"`, founder `data-fmode="static"`, no three/scene chunk requested at all. Reduced: transitions collapse to 720 px static hold frames, all content visible. Mobile: 2D cards with screenshots in every chapter |
| 4a | `git diff phase3 --stat -- components app styles` | **PASS**: only `components/story/*` and `styles/story-*` (23 files). Whole-repo diff otherwise only touches `data/story-projects.ts` (used only by story files), `public/story/*`, `research/*`, plans |
| 4b | Detail pages vs phase3 build (1440×900, reduced motion) | **PASS**: 0 px differ on /software-developer, /founder, /side-jobs, /hobbys |
| 4c | Cards and More card area above the story vs phase3 | **PASS**: the story starts at the same y=9270. The 10 viewports differ by 0.005–0.76 % of pixels, all from animated content (an LED tile flashing in the WebGL hero, HUD label fade), see `compare-phase3/` |

## Bug found and fixed
- **Mobile/2D Software fallback showed empty device frames.** Each spread's `.sw-media` is clip-path'ed to zero area until it
  is revealed. Native `loading="lazy"` treats that as invisible, so screenshots only started downloading after the reveal, and
  empty frames showed for a moment (visible in the first mobile pass). Fix in `components/story/software-section.tsx`: a
  preload IntersectionObserver (`rootMargin: 150% 0px`) switches a spread's images to eager loading ~1.5 viewports ahead.
  Verified: before the fix, the spread 318 px below the fold had 0 of 3 images loaded after 3 s. After the fix, the next
  two spreads are fully loaded.

## Notes (not bugs / out of scope)
- Headless Chrome throttles rAF to ≈11–20 fps even on the plain 2D chapter, so the FPS numbers come from headed Chrome. In headless,
  the founder scene's own slow-frame guard can drop to the 2D fallback. That is intended behaviour on slow machines.
- The last software scene (Wendico Buchhaltung) collapses into an end hairline + crosshair at the end of the rail. That is
  designed (`scenes/wendico-buchhaltung.ts`), not a missing render.
- The global scroll ruler (`home-hud.tsx`, read-only) still labels the whole story "Quote". This was already the case in phase 3,
  and the file is off limits.
