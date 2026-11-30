'use client';

// Soft snap (phase 6): after the user stops wheel/touch scrolling, gently ease to the nearest meaningful anchor –
// but only if it is close. Never while the user is actively scrolling, never after keyboard / anchor-link /
// programmatic scrolls, never inside [data-snap-free] reading zones, off under prefers-reduced-motion.
//
// Markup contract (read lazily at idle time, so client navigation / resizes need no bookkeeping):
//   data-snap                  element top is an anchor (chapter / section start). Optional value = px offset,
//                              e.g. data-snap="-72" lands 72px above the element top (fixed header).
//   data-snap-pin="0,.3,.62,1" tall pinned element (sticky child): anchors at these fractions of its sticky
//                              travel (offsetHeight − viewport). Use REST points (beat fully readable), not the
//                              hand-over itself. Ignored when the element is not taller than the viewport
//                              (mobile / reduced-motion fallbacks un-pin), so no media checks are needed.
//                              Never put it on (or inside) a position: sticky element – those are skipped.
//   data-snap-free             reading zone: no snapping while the viewport centre is inside it.
//
// Works with Lenis (desktop: uses targetScroll + lenis.scrollTo) and with native scroll (touch: own rAF tween,
// cancelled by any new touch/wheel/key). Tune the constants below.
import { useEffect } from 'react';
import { useSmoothScroll } from '@/components/smooth-scroll';

export const SOFT_SNAP = {
  IDLE_MS: 150, // input quiet for this long → consider snapping
  TOUCH_IDLE_MS: 180, // native momentum: no scroll event for this long after touchend
  FORWARD_RADIUS: 0.28, // × viewport height: max distance to an anchor ahead (in scroll direction)
  BACK_RADIUS: 0.12, // × viewport height: max distance to an anchor behind (slight overshoot only)
  PIN_RADIUS: 0.16, // × viewport height: beat rest points inside pins pull less far
  MIN_DISTANCE: 4, // px – already there, do nothing
  DURATION: 0.75, // s, desktop ease
  TOUCH_DURATION: 0.6, // s, touch ease
  MAX_VELOCITY: 0.35, // px/ms – native scroll still moving faster than this → wait
} as const;

type Anchor = { y: number; radius: number };

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// layout position (offsetTop chain) – ignores transforms, so reveal animations in flight don't shift anchors
function docTop(el: HTMLElement) {
  let y = 0;
  for (let node: HTMLElement | null = el; node; node = node.offsetParent as HTMLElement | null) y += node.offsetTop;
  return y;
}

function insideSticky(el: HTMLElement) {
  for (let node: HTMLElement | null = el; node && node !== document.body; node = node.parentElement) {
    if (getComputedStyle(node).position === 'sticky') return true;
  }
  return false;
}

function collectAnchors(vh: number, max: number): Anchor[] {
  const anchors: Anchor[] = [];
  document.querySelectorAll<HTMLElement>('[data-snap]').forEach((el) => {
    if (!el.offsetParent) return; // display:none (or fixed)
    if (insideSticky(el)) return; // a stuck element's top moves with the scroll – never an anchor
    const offset = Number(el.dataset.snap) || 0;
    anchors.push({ y: docTop(el) + offset, radius: 1 });
  });
  document.querySelectorAll<HTMLElement>('[data-snap-pin]').forEach((el) => {
    const travel = el.offsetHeight - vh;
    if (travel < 40) return;
    const top = docTop(el);
    (el.dataset.snapPin || '0,1').split(',').map(Number).filter((f) => Number.isFinite(f)).forEach((f) => {
      anchors.push({ y: top + Math.min(1, Math.max(0, f)) * travel, radius: SOFT_SNAP.PIN_RADIUS / SOFT_SNAP.FORWARD_RADIUS });
    });
  });
  return anchors.filter((a) => a.y >= 0 && a.y <= max + 1).map((a) => ({ ...a, y: Math.round(Math.min(max, a.y)) }));
}

function inFreeZone(vh: number) {
  const centre = vh / 2;
  return Array.from(document.querySelectorAll<HTMLElement>('[data-snap-free]')).some((el) => {
    const r = el.getBoundingClientRect();
    return r.height > 0 && r.top < centre && r.bottom > centre;
  });
}

export function pickAnchor(position: number, direction: number, anchors: Anchor[], vh: number) {
  let best: Anchor | null = null;
  let bestScore = Infinity;
  for (const anchor of anchors) {
    const delta = anchor.y - position;
    const distance = Math.abs(delta);
    const ahead = direction === 0 || Math.sign(delta) === direction;
    const limit = (ahead ? SOFT_SNAP.FORWARD_RADIUS : SOFT_SNAP.BACK_RADIUS) * anchor.radius * vh;
    if (distance > limit) continue;
    const score = distance / limit; // relative closeness, so beat rests don't beat a nearby chapter start
    if (score < bestScore) { bestScore = score; best = anchor; }
  }
  return best;
}

export default function SoftSnap() {
  const controllerRef = useSmoothScroll();

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let armed = false; // only wheel / touch scrolls arm a snap
    let direction = 0;
    let lastY = window.scrollY;
    let lastT = performance.now();
    let velocity = 0;
    let touching = false;
    let timer = 0;
    let tween = 0;
    let snapping = false;

    const lenis = () => controllerRef?.current ?? null;
    const cancelTween = () => { if (tween) cancelAnimationFrame(tween); tween = 0; snapping = false; };
    const disarm = () => { armed = false; window.clearTimeout(timer); cancelTween(); };
    const locked = () => {
      const l = lenis();
      if (l?.isStopped) return true;
      const html = getComputedStyle(document.documentElement).overflowY;
      const body = getComputedStyle(document.body).overflowY;
      return html === 'hidden' || body === 'hidden';
    };

    const trySnap = () => {
      if (!armed || touching || reduced.matches || locked()) return;
      const l = lenis();
      if (performance.now() - lastT > 100) velocity = 0; // no scroll event for a while = standing still
      if (!l && Math.abs(velocity) > SOFT_SNAP.MAX_VELOCITY) { schedule(SOFT_SNAP.TOUCH_IDLE_MS); return; }
      armed = false;
      const vh = window.innerHeight;
      const max = l ? l.limit : document.documentElement.scrollHeight - vh;
      const position = l ? l.targetScroll : window.scrollY;
      if (position <= 0 || position >= max) return; // rubber band / ends: leave it alone
      if (inFreeZone(vh)) return;
      const anchor = pickAnchor(position, direction, collectAnchors(vh, max), vh);
      if (!anchor || Math.abs(anchor.y - position) < SOFT_SNAP.MIN_DISTANCE) return;
      snapping = true;
      if (l) {
        l.scrollTo(anchor.y, { duration: SOFT_SNAP.DURATION, easing: easeOutCubic, onComplete: () => { snapping = false; } });
        return;
      }
      const from = window.scrollY;
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / (SOFT_SNAP.TOUCH_DURATION * 1000));
        window.scrollTo(0, from + (anchor.y - from) * easeInOut(t));
        if (t < 1) tween = requestAnimationFrame(step); else { tween = 0; snapping = false; }
      };
      tween = requestAnimationFrame(step);
    };
    const schedule = (ms: number) => { window.clearTimeout(timer); timer = window.setTimeout(trySnap, ms); };

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return; // pinch zoom
      if ((event.target as Element | null)?.closest?.('[data-lenis-prevent]')) return; // inner scrollers
      cancelTween();
      if (event.deltaY) direction = Math.sign(event.deltaY);
      armed = true;
      schedule(lenis() ? SOFT_SNAP.IDLE_MS : SOFT_SNAP.TOUCH_IDLE_MS);
    };
    const onTouchStart = () => { touching = true; cancelTween(); window.clearTimeout(timer); };
    const onTouchEnd = (event: TouchEvent) => {
      if (event.touches.length) return;
      touching = false;
      if ((event.target as Element | null)?.closest?.('[data-lenis-prevent]')) return;
      armed = true;
      schedule(SOFT_SNAP.TOUCH_IDLE_MS);
    };
    const onScroll = () => {
      const now = performance.now();
      const y = window.scrollY;
      const dt = Math.max(1, now - lastT);
      velocity = (y - lastY) / dt;
      if (!snapping && Math.abs(y - lastY) > 0.5 && (touching || !lenis())) direction = Math.sign(y - lastY);
      lastY = y; lastT = now;
      // native momentum keeps firing scroll events: push the idle timer back while it moves
      if (armed && !lenis() && !snapping) schedule(SOFT_SNAP.TOUCH_IDLE_MS);
    };
    const onKey = () => disarm(); // keyboard navigation is never corrected
    const onPointerDown = (event: PointerEvent) => { if (event.pointerType !== 'touch') disarm(); };
    const onClick = (event: MouseEvent) => { if ((event.target as Element | null)?.closest?.('a[href*="#"]')) disarm(); };

    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('click', onClick, true);
    window.addEventListener('panat:scroll-top', disarm);
    return () => {
      disarm();
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('click', onClick, true);
      window.removeEventListener('panat:scroll-top', disarm);
    };
  }, [controllerRef]);

  return null;
}
