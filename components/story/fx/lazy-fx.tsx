'use client';
// <LazyFx> – mount a WebGL (or other heavy) effect only when it is about to scroll into view.
// Phase 4 shared helper (owned by p4-motion). Use it from a CLIENT component (loader is a function prop):
//
//   'use client';
//   import LazyFx from '@/components/story/fx/lazy-fx';
//   <div className="my-stage">
//     <LazyFx className="my-canvas" loader={() => import('./my-scene')} options={{ accent: '#c8321f' }} />
//     …DOM content that must look complete without the canvas…
//   </div>
//
// The loaded module's default export:  (args: FxMountArgs) => FxInstance | Promise<FxInstance>
//   • draw nothing until setVisible(true); stop your rAF on setVisible(false) (tab hidden / scrolled away)
//   • dispose() frees everything (renderer.dispose(), forceContextLoss, listeners)
// The wrapper sets data-fx="pending|on|off" on its PARENT element so CSS can style the fallback:
//   .my-stage[data-fx="on"] .my-static-art { opacity: 0 }
// "off" = fxCapabilities().allow3D is false (mobile/coarse, reduced motion, Save-Data, low memory, no WebGL2)
// or the module threw. The module is fetched ~2 viewports ahead and created ~1 viewport ahead.
import { useEffect, useRef, type CSSProperties } from 'react';
import { fxCapabilities, type FxCapabilities } from './capabilities';

export type FxMountArgs<O = Record<string, unknown>> = {
  canvas: HTMLCanvasElement;
  /** The element that wraps the canvas (useful for measuring / reading CSS vars like --progress-pin). */
  host: HTMLElement;
  caps: FxCapabilities;
  options: O;
};
export type FxInstance = { setVisible: (visible: boolean) => void; dispose: () => void };
export type FxModule<O = Record<string, unknown>> = { default: (args: FxMountArgs<O>) => FxInstance | Promise<FxInstance> };

export default function LazyFx<O extends Record<string, unknown>>({ loader, options, className, style, prefetchMargin = '200% 0px', createMargin = '100% 0px' }: {
  loader: () => Promise<FxModule<O>>;
  options?: O;
  className?: string;
  style?: CSSProperties;
  prefetchMargin?: string;
  createMargin?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loaderRef = useRef(loader);
  const optionsRef = useRef(options);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    const caps = fxCapabilities();
    if (!caps.allow3D) { host.dataset.fx = 'off'; return; }
    host.dataset.fx = 'pending';
    let disposed = false, inView = false, pageVisible = !document.hidden;
    let instance: FxInstance | null = null;
    let modulePromise: Promise<FxModule<O>> | null = null;
    const load = () => (modulePromise ??= loaderRef.current());
    const sync = () => instance?.setVisible(inView && pageVisible);

    const prefetch = new IntersectionObserver(([e]) => { if (e.isIntersecting) { prefetch.disconnect(); load().catch(() => { modulePromise = null; }); } }, { rootMargin: prefetchMargin });
    const create = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      create.disconnect();
      try {
        const mod = await load();
        if (disposed) return;
        const made = await mod.default({ canvas, host, caps, options: (optionsRef.current ?? {}) as O });
        if (disposed) { made.dispose(); return; }
        instance = made;
        host.dataset.fx = 'on';
        sync();
      } catch (err) {
        console.warn('[story fx] falling back to static art', err);
        host.dataset.fx = 'off';
      }
    }, { rootMargin: createMargin });
    const view = new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync(); }, { rootMargin: '10% 0px' });
    const onVisibility = () => { pageVisible = !document.hidden; sync(); };

    prefetch.observe(host); create.observe(host); view.observe(host);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      disposed = true;
      prefetch.disconnect(); create.disconnect(); view.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      instance?.dispose(); instance = null;
    };
  }, [prefetchMargin, createMargin]);

  return <canvas ref={canvasRef} className={className} style={style} aria-hidden="true" />;
}
