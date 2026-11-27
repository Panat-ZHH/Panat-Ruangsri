# Phase 3 – /panat story: drop "More", rebuild Software Projects as real 3D

Branch `phase3` (from `phase2b`, which Panat likes). Helper branches are cut from `phase3` after the
scaffold commit. MOTION-STORY.md hard rules 1–7 still apply (cards + ALL detail pages byte-identical to
`fa29bae`; quote section untouched; story CSS scoped under `.story`/`.story-*`/`.sw*`; never push/deploy/
Netlify/DNS; no invented facts; look & feel inspiration only; English site copy).
Check: `git diff fa29bae --stat -- components app styles` lists only story files.

## Goals
1. Remove the **More** chapter from the end of the scroll story (the More card and its detail page stay).
   The story ends cleanly after **Restaurant** (03): no dangling transition 04, nav/ruler/progress correct.
2. **Software Projects** (WendApply, Panat's Website, Grenadier Trainer, Alfred AI Tool, Wendico Buchhaltung)
   becomes a pinned WebGL chapter: one canvas, scroll-driven camera flying from project scene to project
   scene, each project its own composition, in the language of the quote section (blueprint grid, hairlines,
   crosshair marks, mono labels, giant outlined letters/numbers, iridescent gradient) + per-project accent.
   DOM overlay carries all real text (h3, description, animated stats, stack chips, live link, repo link or
   "private repo" badge) – accessible, selectable, indexable.

## Stack decision
The site uses **plain three.js 0.177** (see `components/brand-scene.tsx`), NOT react-three-fiber/drei.
Reuse that: no new dependencies. Everything 3D lives in `components/story/software3d/`.

## Architecture (scaffold committed by the orchestrator – it already renders)
- `software3d/types.ts` – contract (SceneContext, FrameState, ProjectScene, SCENE_ORIGIN). Orchestrator-owned, read-only.
- `software3d/shared.ts` – helpers: makeOutlinedText, makeMonoLabel, makeIridescentMaterial, makeBlueprintGrid,
  makeCrosshair, makeHairlines, makeDevice('browser'|'laptop'|'phone'), damp/ramp/clamp01, disposeTree.
  Engine helper owns it; may ADD helpers and fix bugs but must keep every existing signature/behaviour.
- `software3d/engine.ts` – renderer, single scene, camera rail, scroll/pointer input, visibility, dispose.
- `software3d/software-canvas.tsx` – lazy mount (IntersectionObserver → dynamic import), capability check,
  sets `data-sw3d="pending|on|off"` on the `[data-sw3d-track]` element.
- `software3d/scenes/index.ts` – registry (orchestrator). `scenes/<slug>.ts` – one file per project,
  `export default` a `SceneFactory`. Scenes animate ONLY from `FrameState` (local, presence, pointer, time, aspect).
- Scroll model: track element `[data-sw3d-track][data-scene]` (height ≈ 5 × 180lvh) with a sticky 100lvh stage.
  p = clamp01((scrollY − trackTop)/(trackHeight − innerHeight)) – identical to StoryMotion's `--progress-pin`
  on that element. Project i is "active" for p·5 ∈ [i, i+1]; `local = p·5 − i`.
  The DOM overlay drives itself from `--progress-pin` in CSS (works without WebGL too).

## File ownership (edit ONLY your files)
| Part (branch) | Files |
|---|---|
| p3-more | `components/story/panat-story.tsx`, `components/story/more-section.tsx`, `components/story/restaurant-section.tsx`, `styles/story-restaurant-more.css`, `components/story/story-transition.tsx`, `components/story/story-motion.tsx`, `styles/story-motion.css`, `components/story/story-primitives.tsx` (only More-related bits), MOTION-STORY.md (More note) |
| p3-engine | `software3d/engine.ts`, `software3d/software-canvas.tsx`, `software3d/shared.ts` (additive) |
| p3-section | `components/story/software-section.tsx`, `styles/story-software.css`, `data/story-projects.ts` (+ `public/story/projects/*` only if a texture-friendly crop is needed) |
| p3-scene-a | `software3d/scenes/wendapply.ts`, `software3d/scenes/panat-website.ts` |
| p3-scene-b | `software3d/scenes/grenadier-trainer.ts`, `software3d/scenes/alfred.ts` |
| p3-scene-c | `software3d/scenes/wendico-buchhaltung.ts` |
| orchestrator / merge | `types.ts`, `scenes/index.ts`, this file |

## Scene briefs (each a different composition; inspiration only)
- **01 WendApply** – application cockpit: landing shot on a large floating browser frame, dashboard (alt) on a
  second plane deeper behind, phone floating in front; giant outlined "01"/"WA" behind; status-card-like
  iridescent shards orbiting; accent from the WendApply brand (look at `public/story/founder/wendapply-logo*.webp`).
- **02 Panat's Website** – meta/recursive: curved wall of screen tiles (like the hero LED wall) showing the
  screenshot, a wireframe/outlined extruded "PR" (reuse the P/R shapes from brand-scene.tsx or quote-section.tsx paths,
  copy the path data – do not import brand-scene), an iridescent bar as the P stem echo; phone shot in front.
- **03 Grenadier Trainer** – field/terrain: hairline topographic contour terrain (swisstopo vibe), the four phone
  screens of the shot split onto four floating phones via UV offsets, stopwatch/countdown ring, outlined "03";
  olive/signal accent.
- **04 Alfred AI Tool** – a map table: village-map shot on a tilted ground plane, agent-list (alt) as an upright
  panel, phone in voice mode; small moving "agent" markers (instanced) and a voice waveform ring; outlined "04".
- **05 Wendico Buchhaltung** – data: dashboard shot as the main frame, pipeline (alt) as kanban columns of cards
  spread in depth, instanced 3D bars rising with scroll, mono "demo data" label; outlined "05".
Shared feel: lab-paper background (#dfe7ec) like the quote section, ink hairlines, ONE iridescent element per scene,
accent used sparingly. Enter/exit animated by `presence`/`local`; pointer tilt/parallax ±0.15 rad max.

## Performance budget
60 fps on a MacBook Air while scrolling: ≤ ~150 draw calls total visible, ≤ 200k triangles, textures ≤ 2048px,
no post-processing passes unless measured cheap, no per-frame allocations, DPR ≤ 1.75 (1.25 lowPower), render only
when the track is in view and the tab is visible. Fallback 2D (`data-sw3d="off"`): ≤ 760px / coarse pointer,
prefers-reduced-motion, no WebGL2, Save-Data, deviceMemory < 4.

## Facts
Only `data/story-projects.ts` + `research/STORY-FACTS.md`. Stats must be verifiable there (e.g. "5 disciplines",
"5 km march with 20 kg", number of stack items, year). Unknown → leave out and report as open question.
