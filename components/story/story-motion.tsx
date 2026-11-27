'use client';
// Motion runtime for the /panat scroll story (contract: MOTION-STORY.md, usage: story-primitives.tsx).
// Mounted once at the top of `.story`. ONE IntersectionObserver (reveals + marquee visibility) and ONE rAF
// scroll loop (scenes + parallax) that only reads cached rects. Pointer effects use delegated listeners.
//
// Attributes wired here (all scoped to the closest `.story` root):
//   data-reveal="rise|wipe|mask|blur|lines|stagger" [data-delay="120"] [data-shape="circle"]  → class `is-in`
//   data-scene        → --progress (enter→leave), --progress-in (enters), --progress-pin (sticky travel),
//                       data-scene-state="before|active|after"
//   data-parallax=".15" → --py (px), applied through the `translate` property
//   data-magnetic     → --mx / --my (px), fine pointers only, also through `translate`
//   data-tilt         → --rx / --ry (deg), fine pointers only
//   .story-marquee    → data-inview="true|false" (pauses the CSS animation off screen)
// Root gets data-motion="on" (content may be hidden until revealed) or "reduced" (everything final, static).
import { useEffect, useRef } from 'react';

type Scene = { el: HTMLElement; top: number; height: number; key: string; state: string };
type Layer = { el: HTMLElement; centre: number; speed: number; value: number };

const REVEAL = '[data-reveal]';
const clamp = (value: number) => (value < 0 ? 0 : value > 1 ? 1 : value);

export default function StoryMotion() {
  const probe = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = probe.current?.closest<HTMLElement>('.story');
    if (!root) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const compact = window.matchMedia('(max-width: 760px), (pointer: coarse)');
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 761px)');

    let scenes: Scene[] = [];
    let layers: Layer[] = [];
    let viewport = window.innerHeight;
    let frame = 0;
    let measureFrame = 0;
    let observer: IntersectionObserver | null = null;
    const seen = new WeakSet<Element>();

    // ---- reveals ---------------------------------------------------------------------------------------
    // Clip-hidden reveals (wipe, mask) have a zero-area clip-path, and IntersectionObserver applies the
    // target's own clip-path, so they would never intersect. Their parent is observed as a proxy instead.
    const proxies = new Map<Element, Set<HTMLElement>>();
    const settle = (target: Element) => {
      const own = target.matches(REVEAL) && !target.classList.contains('is-in');
      const pending = proxies.get(target);
      if (!own && !pending?.size) { proxies.delete(target); observer?.unobserve(target); }
    };
    const reveal = (el: Element) => {
      el.classList.add('is-in');
      if (el.matches(REVEAL)) settle(el);
    };

    const prepare = (el: HTMLElement) => {
      if (seen.has(el)) return;
      seen.add(el);
      const delay = Number(el.dataset.delay);
      if (delay > 0) el.style.setProperty('--d', `${delay}ms`);
      const kind = el.dataset.reveal;
      const children = kind === 'lines'
        ? Array.from(el.querySelectorAll<HTMLElement>('.line'))
        : kind === 'stagger' ? Array.from(el.children) as HTMLElement[] : [];
      children.forEach((child, index) => child.style.setProperty('--i', String(Math.min(index, 14))));
    };

    const onIntersect: IntersectionObserverCallback = (entries) => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        if (el.classList.contains('story-marquee')) {
          el.dataset.inview = String(entry.isIntersecting);
          continue;
        }
        // ≥15 % visible, or 15 % of the viewport covered for very tall elements, or already scrolled past.
        const visible = entry.isIntersecting && (entry.intersectionRatio >= 0.15 || entry.intersectionRect.height >= viewport * 0.15);
        if (!visible && entry.boundingClientRect.bottom >= 0) continue;
        const pending = proxies.get(el);
        if (pending) { pending.forEach((child) => child.classList.add('is-in')); pending.clear(); }
        if (el.matches(REVEAL)) reveal(el); else settle(el);
      }
    };

    // ---- scenes & parallax: measure (layout reads) only on resize / mutation -------------------------------
    const measure = () => {
      measureFrame = 0;
      viewport = window.innerHeight;
      const scroll = window.scrollY;
      scenes = Array.from(root.querySelectorAll<HTMLElement>('[data-scene]')).map((el) => {
        const rect = el.getBoundingClientRect();
        const old = scenes.find((scene) => scene.el === el);
        return { el, top: rect.top + scroll, height: rect.height, key: old?.key ?? '', state: old?.state ?? '' };
      });
      const factor = compact.matches ? 0.5 : 1;
      layers = reduced.matches ? [] : Array.from(root.querySelectorAll<HTMLElement>('[data-parallax]')).map((el) => {
        const old = layers.find((layer) => layer.el === el);
        const rect = el.getBoundingClientRect();
        const value = old?.value ?? 0;
        const speed = (Number(el.dataset.parallax) || 0.1) * factor;
        return { el, centre: rect.top + scroll - value + rect.height / 2, speed, value };
      });
      update();
    };
    const scheduleMeasure = () => { if (!measureFrame) measureFrame = requestAnimationFrame(measure); };

    const update = () => {
      frame = 0;
      const scroll = window.scrollY;
      const still = reduced.matches;
      for (const scene of scenes) {
        const top = scene.top - scroll;
        const bottom = top + scene.height;
        const state = bottom <= 0 ? 'after' : top >= viewport ? 'before' : 'active';
        if (state !== scene.state) { scene.state = state; scene.el.dataset.sceneState = state; }
        const progress = still ? 1 : clamp((viewport - top) / (scene.height + viewport));
        const entering = still ? 1 : clamp((viewport - top) / viewport);
        const travel = scene.height - viewport;
        const pinned = still ? 1 : travel > 1 ? clamp(-top / travel) : progress;
        const key = `${progress.toFixed(4)}|${entering.toFixed(4)}|${pinned.toFixed(4)}`;
        if (key === scene.key) continue;
        scene.key = key;
        scene.el.style.setProperty('--progress', progress.toFixed(4));
        scene.el.style.setProperty('--progress-in', entering.toFixed(4));
        scene.el.style.setProperty('--progress-pin', pinned.toFixed(4));
      }
      const centre = scroll + viewport / 2;
      for (const layer of layers) {
        const distance = layer.centre - centre;
        if (Math.abs(distance) > viewport * 1.6) continue; // far off screen: keep last value
        const value = Math.round(-distance * layer.speed * 10) / 10;
        if (value === layer.value) continue;
        layer.value = value;
        layer.el.style.setProperty('--py', `${value}px`);
      }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };

    // ---- scan (initial + when sections add content later) -------------------------------------------
    const scan = () => {
      const still = reduced.matches;
      root.dataset.motion = still ? 'reduced' : 'on';
      root.querySelectorAll<HTMLElement>(REVEAL).forEach((el) => {
        prepare(el);
        if (el.classList.contains('is-in')) return;
        if (still) { reveal(el); return; }
        const clipped = el.dataset.reveal === 'wipe' || el.dataset.reveal === 'mask';
        const target = clipped && el.parentElement ? el.parentElement : el;
        if (target !== el) {
          const set = proxies.get(target) ?? new Set<HTMLElement>();
          set.add(el);
          proxies.set(target, set);
        }
        observer?.observe(target);
      });
      root.querySelectorAll<HTMLElement>('.story-marquee').forEach((el) => observer?.observe(el));
      scheduleMeasure();
    };

    const start = () => {
      observer?.disconnect();
      observer = new IntersectionObserver(onIntersect, { threshold: [0, 0.15] });
      scan();
    };
    start();

    let mutationTimer = 0;
    const mutations = new MutationObserver(() => {
      window.clearTimeout(mutationTimer);
      mutationTimer = window.setTimeout(scan, 80);
    });
    mutations.observe(root, { childList: true, subtree: true });
    const resizes = new ResizeObserver(scheduleMeasure);
    resizes.observe(root);
    resizes.observe(document.body);

    // ---- pointer: magnetic + tilt (delegated, fine pointers only) ------------------------------------
    let active: { el: HTMLElement; rect: DOMRect; magnetic: boolean; tilt: boolean } | null = null;
    let pointerFrame = 0;
    let pointer = { x: 0, y: 0 };
    const release = () => {
      if (!active) return;
      const { el } = active;
      el.classList.remove('is-pointing');
      ['--mx', '--my', '--rx', '--ry'].forEach((name) => el.style.removeProperty(name));
      active = null;
    };
    const applyPointer = () => {
      pointerFrame = 0;
      if (!active) return;
      const { el, rect, magnetic, tilt } = active;
      const nx = ((pointer.x - rect.left) / rect.width) * 2 - 1;
      const ny = ((pointer.y - rect.top) / rect.height) * 2 - 1;
      if (magnetic) {
        const pull = Math.min(14, Math.max(6, rect.width * 0.08));
        el.style.setProperty('--mx', `${(nx * pull).toFixed(1)}px`);
        el.style.setProperty('--my', `${(ny * pull * 0.8).toFixed(1)}px`);
      }
      if (tilt) {
        el.style.setProperty('--rx', `${(-ny * 5).toFixed(2)}deg`);
        el.style.setProperty('--ry', `${(nx * 6).toFixed(2)}deg`);
      }
    };
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || !finePointer.matches || reduced.matches) return;
      const target = (event.target as Element | null)?.closest<HTMLElement>('[data-magnetic], [data-tilt]');
      if (!target || !root.contains(target)) { release(); return; }
      if (active?.el !== target) {
        release();
        active = { el: target, rect: target.getBoundingClientRect(), magnetic: target.hasAttribute('data-magnetic'), tilt: target.hasAttribute('data-tilt') };
        target.classList.add('is-pointing');
      }
      pointer = { x: event.clientX, y: event.clientY };
      if (!pointerFrame) pointerFrame = requestAnimationFrame(applyPointer);
    };
    const onScroll = () => {
      if (active) release(); // its cached rect is stale now
      schedule();
    };

    const onPreference = () => {
      release();
      start();
    };

    root.addEventListener('pointermove', onPointerMove, { passive: true });
    root.addEventListener('pointerleave', release);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', scheduleMeasure);
    reduced.addEventListener('change', onPreference);
    compact.addEventListener('change', scheduleMeasure);

    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(measureFrame);
      cancelAnimationFrame(pointerFrame);
      window.clearTimeout(mutationTimer);
      observer?.disconnect();
      mutations.disconnect();
      resizes.disconnect();
      release();
      root.removeEventListener('pointermove', onPointerMove);
      root.removeEventListener('pointerleave', release);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', scheduleMeasure);
      reduced.removeEventListener('change', onPreference);
      compact.removeEventListener('change', scheduleMeasure);
    };
  }, []);

  return <span ref={probe} className="story-motion" hidden />;
}
