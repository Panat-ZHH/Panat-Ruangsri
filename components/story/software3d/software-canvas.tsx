'use client';
// Lazy WebGL layer for the Software Projects chapter (phase 3, owned by the 3D engine helper).
// Usage (section): put it inside the sticky stage of the element with [data-sw3d-track]:
//   <div data-sw3d-track data-scene> <div className="sw3d-stage"> <SoftwareCanvas /> …DOM overlay… </div> </div>
// It sets data-sw3d="pending|on|off" on the track. "off" = 2D fallback (≤ 760px / coarse pointer, prefers-reduced-motion,
// no WebGL2, Save-Data, < 4 GB device memory, or the engine gave up at runtime: context loss / too slow).
// The section must look complete with data-sw3d="off" and before "on".
//
// Loading: nothing from three.js/engine/scenes is imported here. The engine chunk is PREFETCHED when the track is
// ~2.5 viewports away and the engine is CREATED (textures, shader compile) ~1.2 viewports before it.
import { useEffect, useRef } from 'react';
import { storyProjects } from '@/data/story-projects';

export function canUse3D() {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if (window.matchMedia('(max-width: 760px), (pointer: coarse)').matches) return false;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return false;
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 4) return false;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext(); // free the probe context right away
  } catch { return false; }
  return true;
}

type EngineModule = typeof import('./engine');
let enginePromise: Promise<EngineModule> | null = null;
/** Starts downloading the engine + scene registry chunk (idempotent). */
function prefetchEngine() {
  if (!enginePromise) {
    enginePromise = import('./engine');
    enginePromise.catch(() => { enginePromise = null; });
  }
  return enginePromise;
}

export default function SoftwareCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const track = canvas?.closest<HTMLElement>('[data-sw3d-track]');
    if (!canvas || !track) return;
    if (!canUse3D()) { track.dataset.sw3d = 'off'; return; }
    track.dataset.sw3d = 'pending';
    let disposed = false;
    let engine: { dispose: () => void } | null = null;
    const lowPower = (navigator.hardwareConcurrency || 8) <= 4;

    const prefetchIo = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      prefetchIo.disconnect();
      prefetchEngine().catch(() => { /* retried by the create observer */ });
    }, { rootMargin: '250% 0px' });

    const createIo = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      createIo.disconnect();
      prefetchIo.disconnect();
      try {
        const { createEngine } = await prefetchEngine();
        if (disposed) return;
        const created = await createEngine({
          canvas, track, projects: storyProjects, lowPower,
          onFallback: () => { engine?.dispose(); engine = null; },
        });
        if (disposed) { created.dispose(); return; }
        engine = created;
        if (track.dataset.sw3d === 'pending') track.dataset.sw3d = 'on';
      } catch (err) {
        console.warn('[software 3D] falling back to 2D', err);
        track.dataset.sw3d = 'off';
      }
    }, { rootMargin: '120% 0px' });

    prefetchIo.observe(track);
    createIo.observe(track);
    return () => { disposed = true; prefetchIo.disconnect(); createIo.disconnect(); engine?.dispose(); engine = null; };
  }, []);
  return <canvas ref={canvasRef} className="sw3d-canvas" aria-hidden="true" />;
}
