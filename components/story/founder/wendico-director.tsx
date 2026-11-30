'use client';
// Scroll director for the Wendico case (components/story/founder/wendico-case.tsx). Mounted inside .wc-stage.
//
// Root (.story-case--wendico) gets data-wmode="pin" (wide + fine pointer + motion allowed) or "stack".
// Without JS the attribute is missing and the CSS shows the stacked layout. In pin mode, ONE rAF per scroll
// reads the cached pin rect and writes:
//   stage: --wp (pin travel 0..1), --enter (stage arriving 0..1), --exit (WendApply hand-over 0..1),
//          --wx/--wy/--wh/--wr (pose of the W mark in px/deg, shared by the 3D scene and the 2D fallback)
//   each [data-beat]: --a (presence 0..1), --t (local progress 0..1), --d (+1 coming in, -1 leaving),
//          data-on + inert when hidden
//   each rail segment: --f (fill 0..1); [data-count] counters roll with beat 4.
// The WebGL W is fetched only when the pin is ~1 viewport away and renders only while the stage is visible.
// Fallbacks (2D logo): no WebGL2, Save-Data, < 4 GB memory, context loss, slow frames.
import { useEffect, useRef } from 'react';

type SceneModule = typeof import('@/components/story/founder3d/wendico-scene');
type Scene = ReturnType<SceneModule['createWendicoScene']>;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const BEATS = 5;
const CONTENT = 0.9; // beats share 0..0.9, the hand-over owns 0.9..1
const SPAN = CONTENT / BEATS;
const FADE = 0.04; // out over [end - FADE, end], in over [start, start + FADE]: no ghosting
// Soft-snap rests (components/soft-snap.tsx), one per beat as local progress --t: the intro at its centre, the others
// a bit later (services list and fact rows reveal by t ≈ .53, counters finish at t = .55). Far from every hand-over.
// Written on .wc-pin in pin mode only: the stacked layout is taller than the viewport too.
const SNAP_RESTS = [0.5, 0.6, 0.6, 0.6, 0.6].map((t, i) => ((i + t) * SPAN).toFixed(3)).join(',');

// W pose per beat centre (+ exit): x/y = centre as fraction of the stage, s = height as fraction of stage
// height, m = max width as fraction of stage width.
type Key = { p: number; x: number; y: number; s: number; m: number };
const KEYS: Key[] = [
  { p: 0, x: 0.74, y: 0.43, s: 0.4, m: 0.36 },
  { p: SPAN * 0.5, x: 0.74, y: 0.43, s: 0.4, m: 0.36 },
  { p: SPAN * 1.5, x: 0.17, y: 0.76, s: 0.2, m: 0.2 },
  { p: SPAN * 2.5, x: 0.15, y: 0.8, s: 0.17, m: 0.17 },
  { p: SPAN * 3.5, x: 0.8, y: 0.36, s: 0.26, m: 0.25 },
  { p: SPAN * 4.5, x: 0.8, y: 0.47, s: 0.38, m: 0.27 },
  { p: 1, x: 0.8, y: 0.3, s: 0.3, m: 0.24 },
];

function canUseWebGL() {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return false;
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 4) return false;
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { return false; }
  return true;
}

export default function WendicoDirector() {
  const probe = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = probe.current?.closest<HTMLElement>('.story-case--wendico');
    const pin = root?.querySelector<HTMLElement>('.wc-pin');
    const stage = root?.querySelector<HTMLElement>('.wc-stage');
    const canvas = root?.querySelector<HTMLCanvasElement>('.wc-canvas');
    if (!root || !pin || !stage || !canvas) return;

    const beats = Array.from(stage.querySelectorAll<HTMLElement>('[data-beat]'));
    const segs = Array.from(stage.querySelectorAll<HTMLElement>('[data-seg]'));
    const counters = Array.from(stage.querySelectorAll<HTMLElement>('[data-count]'));
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const wide = window.matchMedia('(min-width: 900px) and (min-height: 560px) and (hover: hover) and (pointer: fine)');
    let teardown: (() => void) | null = null;

    const resetStatic = () => {
      beats.forEach((b) => { b.removeAttribute('inert'); b.removeAttribute('data-on'); ['--a', '--t', '--d'].forEach((v) => b.style.removeProperty(v)); });
      segs.forEach((s) => s.style.removeProperty('--f'));
      counters.forEach((c) => { c.textContent = c.dataset.count ?? ''; });
      ['--wp', '--enter', '--exit', '--wx', '--wy', '--wh', '--wr'].forEach((v) => stage.style.removeProperty(v));
      delete pin.dataset.snapPin;
    };

    const setup = () => {
      teardown?.();
      teardown = null;
      if (reduced.matches || !wide.matches) { root.dataset.wmode = 'stack'; resetStatic(); return; }
      root.dataset.wmode = 'pin';
      pin.dataset.snapPin = SNAP_RESTS;

      let top = 0, height = 1, vh = window.innerHeight, sw = 1, sh = 1;
      let raf = 0, last = '';
      let scene: Scene | null = null;
      let disposed = false;

      const measure = () => {
        vh = window.innerHeight;
        top = pin.getBoundingClientRect().top + window.scrollY;
        height = pin.offsetHeight;
        sw = stage.clientWidth || 1;
        sh = stage.clientHeight || 1;
        last = '';
        update();
      };

      const pose = (p: number) => {
        let k = 0;
        while (k < KEYS.length - 2 && p > KEYS[k + 1].p) k++;
        const a = KEYS[k], b = KEYS[k + 1];
        const t = smooth(0, 1, (p - a.p) / (b.p - a.p || 1));
        const x = mix(a.x, b.x, t), y = mix(a.y, b.y, t), s = mix(a.s, b.s, t), m = mix(a.m, b.m, t);
        const h = Math.min(s * sh, (m * sw) / 1.62);
        const w = h * 1.62;
        const pad = Math.max(24, sw * 0.04);
        const cx = Math.min(sw - pad - w / 2, Math.max(pad + w / 2, x * sw));
        const cy = Math.min(sh - pad - h / 2, Math.max(140 + h / 2, y * sh));
        return { cx, cy, h };
      };

      const update = () => {
        raf = 0;
        const rel = top - window.scrollY;
        const travel = Math.max(1, height - vh);
        const p = clamp01(-rel / travel);
        const enter = clamp01((vh - rel) / vh);
        const key = `${p.toFixed(4)}|${enter.toFixed(3)}`;
        if (key === last) return;
        last = key;

        const exit = smooth(CONTENT, 1, p);
        stage.style.setProperty('--wp', p.toFixed(4));
        stage.style.setProperty('--enter', enter.toFixed(4));
        stage.style.setProperty('--exit', exit.toFixed(4));

        beats.forEach((el, i) => {
          const start = i * SPAN, end = start + SPAN;
          const fin = i === 0 ? 1 : smooth(start, start + FADE, p);
          const fout = i === BEATS - 1 ? 1 : 1 - smooth(end - FADE, end, p);
          const a = Math.min(fin, fout);
          el.style.setProperty('--a', a.toFixed(3));
          el.style.setProperty('--t', clamp01((p - start) / SPAN).toFixed(4));
          el.style.setProperty('--d', p < start + SPAN / 2 ? '1' : '-1');
          const on = a > 0.02;
          if ((el.dataset.on === 'true') !== on) {
            el.dataset.on = String(on);
            if (on) el.removeAttribute('inert'); else el.setAttribute('inert', '');
          }
        });
        segs.forEach((el, i) => el.style.setProperty('--f', clamp01((p - i * SPAN) / SPAN).toFixed(4)));

        const roll = 1 - Math.pow(1 - clamp01((p - 3 * SPAN) / (SPAN * 0.55)), 3);
        counters.forEach((el) => {
          const v = String(Math.round(Number(el.dataset.count) * roll));
          if (el.textContent !== v) el.textContent = v;
        });

        const { cx, cy, h } = pose(p);
        const rot = -8 + p * 16;
        stage.style.setProperty('--wx', `${cx.toFixed(1)}px`);
        stage.style.setProperty('--wy', `${cy.toFixed(1)}px`);
        stage.style.setProperty('--wh', `${h.toFixed(1)}px`);
        stage.style.setProperty('--wr', `${rot.toFixed(2)}deg`);
        scene?.setPose(cx, cy, h, p, enter);
      };

      const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', measure);
      const ro = new ResizeObserver(() => { measure(); scene?.resize(); });
      ro.observe(pin);
      ro.observe(stage);
      measure();

      // ── WebGL W (lazy) ──
      const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
      const onPointer = (e: PointerEvent) => scene?.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
      let createIo: IntersectionObserver | null = null;
      let viewIo: IntersectionObserver | null = null;
      if (!canUseWebGL()) {
        root.dataset.w3d = 'off';
      } else {
        root.dataset.w3d = 'pending';
        const lowPower = (navigator.hardwareConcurrency || 8) <= 4;
        createIo = new IntersectionObserver(async ([entry]) => {
          if (!entry.isIntersecting) return;
          createIo?.disconnect();
          try {
            const { createWendicoScene } = await import('@/components/story/founder3d/wendico-scene');
            if (disposed) return;
            scene = createWendicoScene({
              canvas, lowPower,
              onFallback: () => { scene?.dispose(); scene = null; root.dataset.w3d = 'off'; },
            });
            last = '';
            update();
            root.dataset.w3d = 'on';
            viewIo = new IntersectionObserver(([v]) => scene?.setVisible(v.isIntersecting));
            viewIo.observe(stage);
            if (fine) window.addEventListener('pointermove', onPointer, { passive: true });
          } catch (err) {
            console.warn('[wendico 3D] falling back to 2D', err);
            root.dataset.w3d = 'off';
          }
        }, { rootMargin: '100% 0px' });
        createIo.observe(pin);
      }

      teardown = () => {
        disposed = true;
        if (raf) cancelAnimationFrame(raf);
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', measure);
        window.removeEventListener('pointermove', onPointer);
        ro.disconnect();
        createIo?.disconnect();
        viewIo?.disconnect();
        scene?.dispose();
        scene = null;
        delete root.dataset.w3d;
        resetStatic();
      };
    };

    setup();
    reduced.addEventListener('change', setup);
    wide.addEventListener('change', setup);
    return () => {
      reduced.removeEventListener('change', setup);
      wide.removeEventListener('change', setup);
      teardown?.();
      delete root.dataset.wmode;
    };
  }, []);

  return <span ref={probe} hidden />;
}
