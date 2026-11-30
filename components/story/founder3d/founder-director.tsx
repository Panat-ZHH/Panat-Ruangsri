'use client';
// Scroll director + lazy WebGL loader for the Founder & CEO chapter. Mounted inside the sticky stage.
//
// Writes on the section root (.story-founder):
//   data-fmode="pin"    → pinned split-field scene (desktop, fine pointer, motion allowed)
//   data-fmode="static" → stacked 2D colour fields (≤ 760px / coarse pointer / prefers-reduced-motion).
//                         Without JS the attribute is missing and the CSS shows the same static layout.
//   data-f3d="pending|on|off" → 3D layer state; "off" shows the 2D logo marks in the object slot.
// On the stage: --fp (pin travel 0→1), --fw (purple→blue wipe 0→1, snapped), data-phase="pre|a|b".
//
// three.js and the scene are only fetched when the pin is ~1.2 viewports away (dynamic import), the scene only
// renders while the stage is on screen. Fallbacks: no WebGL2, Save-Data, < 4 GB memory, context loss, too slow.
import { useEffect, useRef } from 'react';
import { clamp01, wipeAt } from './curves';

type SceneModule = typeof import('./scene');
type Scene = ReturnType<SceneModule['createFounderScene']>;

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

export default function FounderDirector() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = canvas?.closest<HTMLElement>('.story-founder');
    const pin = section?.querySelector<HTMLElement>('.sf-pin');
    const stage = section?.querySelector<HTMLElement>('.sf-stage');
    if (!canvas || !section || !pin || !stage) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const compact = window.matchMedia('(max-width: 760px), (pointer: coarse)');
    let teardown: (() => void) | null = null;

    const setup = () => {
      teardown?.();
      teardown = null;
      if (reduced.matches || compact.matches) { section.dataset.fmode = 'static'; return; }
      section.dataset.fmode = 'pin';

      let top = 0, height = 1, viewport = window.innerHeight;
      let raf = 0, lastKey = '';
      let scene: Scene | null = null;
      let disposed = false;
      let progress = 0, enter = 0;

      const measure = () => {
        viewport = window.innerHeight;
        top = pin.getBoundingClientRect().top + window.scrollY;
        height = pin.offsetHeight;
        update();
      };
      const update = () => {
        raf = 0;
        const rel = top - window.scrollY;
        const travel = Math.max(1, height - viewport);
        progress = clamp01(-rel / travel);
        enter = clamp01((viewport - rel) / viewport);
        const phase = enter < 0.55 ? 'pre' : progress < 0.5 ? 'a' : 'b';
        const key = `${progress.toFixed(4)}|${phase}`;
        scene?.setProgress(progress, enter);
        if (key === lastKey) return;
        lastKey = key;
        stage.style.setProperty('--fp', progress.toFixed(4));
        stage.style.setProperty('--fw', wipeAt(progress).toFixed(4));
        if (stage.dataset.phase !== phase) stage.dataset.phase = phase;
      };
      const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', measure);
      const ro = new ResizeObserver(() => { measure(); scene?.resize(); });
      ro.observe(pin);
      measure();

      // ── WebGL ──
      const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
      const onPointer = (e: PointerEvent) => scene?.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
      let createIo: IntersectionObserver | null = null;
      let viewIo: IntersectionObserver | null = null;

      if (!canUseWebGL()) {
        section.dataset.f3d = 'off';
      } else {
        section.dataset.f3d = 'pending';
        const lowPower = (navigator.hardwareConcurrency || 8) <= 4;
        createIo = new IntersectionObserver(async ([entry]) => {
          if (!entry.isIntersecting) return;
          createIo?.disconnect();
          try {
            const { createFounderScene } = await import('./scene');
            if (disposed) return;
            scene = createFounderScene({
              canvas, lowPower,
              onFallback: () => { scene?.dispose(); scene = null; section.dataset.f3d = 'off'; },
            });
            scene.setProgress(progress, enter);
            section.dataset.f3d = 'on';
            viewIo = new IntersectionObserver(([v]) => scene?.setVisible(v.isIntersecting), { rootMargin: '0px' });
            viewIo.observe(stage);
            if (fine) window.addEventListener('pointermove', onPointer, { passive: true });
          } catch (err) {
            console.warn('[founder 3D] falling back to 2D', err);
            section.dataset.f3d = 'off';
          }
        }, { rootMargin: '120% 0px' });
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
        stage.style.removeProperty('--fp');
        stage.style.removeProperty('--fw');
        delete stage.dataset.phase;
        delete section.dataset.f3d;
      };
    };

    setup();
    reduced.addEventListener('change', setup);
    compact.addEventListener('change', setup);
    return () => {
      reduced.removeEventListener('change', setup);
      compact.removeEventListener('change', setup);
      teardown?.();
      delete section.dataset.fmode;
    };
  }, []);

  return <canvas ref={canvasRef} className="sf-canvas" aria-hidden="true" />;
}
