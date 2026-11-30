# components/story/fx – shared lazy effect helpers (phase 4, owned by p4-motion)

- `capabilities.ts` – `fxCapabilities()` → `{ allow3D, lowPower, dpr, reducedMotion, compact, saveData, reason }`.
  Same gate as the Software 3D chapter: no WebGL on ≤ 760px / coarse pointer, reduced motion, Save-Data,
  deviceMemory < 4 or without WebGL2. `dpr` is already capped (1.75, 1.25 lowPower).
- `lazy-fx.tsx` – `<LazyFx loader={() => import('./scene')} options={…} />` (client components only):
  prefetches the chunk ~2 viewports ahead, creates it ~1 viewport ahead, calls `setVisible(false)` when it
  is off screen or the tab is hidden, disposes on unmount, and writes `data-fx="pending|on|off"` on the
  canvas' parent so the static fallback can be styled in CSS. See the header comment for the module contract.
- `use-in-view.ts` – tiny `useInView(ref, rootMargin)` hook for non-WebGL effects (start CSS/JS loops only in view).

Chapter colour tokens live in `styles/story-motion.css` (`.story [data-chapter="software|founder|restaurant"]`):
`--ch-bg`, `--ch-fg`, `--ch-muted`, `--ch-accent` (+ founder `--ch-wendico`, `--ch-wendapply`, restaurant
`--ch-chili`, `--ch-turmeric`, `--ch-basil`, `--ch-ink`).
