'use client';
// Lazy WebGL layer for the Software Projects chapter (phase 3). SCAFFOLD – owned by the 3D engine helper.
// Usage (section): put it inside the sticky stage of the element with [data-sw3d-track]:
//   <div data-sw3d-track data-scene> <div className="sw3d-stage"> <SoftwareCanvas /> …DOM overlay… </div> </div>
// It sets data-sw3d="pending|on|off" on the track. "off" = 2D fallback (mobile/coarse pointer ≤ 760px, prefers-reduced-motion,
// no WebGL, Save-Data, ≤ 4 GB memory or ≤ 4 cores). The section must look complete with data-sw3d="off" and before "on".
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
    if (!c.getContext('webgl2')) return false;
  } catch { return false; }
  return true;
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
    const io = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      try {
        const { createEngine } = await import('./engine');
        if (disposed) return;
        engine = await createEngine({ canvas, track, projects: storyProjects, lowPower });
        if (disposed) { engine.dispose(); return; }
        track.dataset.sw3d = 'on';
      } catch (err) {
        console.warn('[software 3D] falling back to 2D', err);
        track.dataset.sw3d = 'off';
      }
    }, { rootMargin: '150% 0px' });
    io.observe(track);
    return () => { disposed = true; io.disconnect(); engine?.dispose(); };
  }, []);
  return <canvas ref={canvasRef} className="sw3d-canvas" aria-hidden="true" />;
}
