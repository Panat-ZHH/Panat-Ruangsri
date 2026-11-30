'use client';
// Scroll director for the WendApply case study. ONE passive scroll/resize listener + rAF, active only while the case is
// near the viewport (IntersectionObserver). Reads one rect per frame (the pin) and writes custom properties:
//   stage:   --wa-p (0..1 pin progress), --wa-r (0..5 rail), --wa-flood (0..1), device pose --dx --dy --ds --dry --drx --phy
//            data-beat (0..4), data-aud (0..3)
//   beat:    --a (enter 0..1), --x (exit 0..1), --t (local beat progress 0..1), visibility when fully out
//   devices: data-screen (site | dashboard | search)
//   counters: textContent while counting (final values are in the HTML for stacked / reduced / no-JS).
// Pin mode only when the CSS media query below matches (same query as styles/story-wendapply.css).
import { useEffect } from 'react';

const WA_PIN_QUERY = '(min-width: 1000px) and (min-height: 680px) and (pointer: fine) and (prefers-reduced-motion: no-preference)';

const BEATS = 5;
const SEG = 1 / BEATS;
// hand-over in pin progress (one beat = 0.2): out 12.5% of a beat before the boundary, gap 2.5%, in over 15%
const OUT = 0.025;
const GAP = 0.005;
const IN = 0.03;
// Soft-snap rests (components/soft-snap.tsx) per beat, all inside [i·SEG + GAP + IN, (i+1)·SEG − OUT]: intro and
// product at the centre (product shows the search screen), "who" once all four audiences are lit (t ≥ .71), numbers
// once the timeline has (nearly) filled (t ≈ .8), team on the full flood. Written on .wa-pin in pin mode only.
const SNAP_RESTS = '.1,.35,.5,.76,.9';
const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const easeOut = (v: number) => 1 - Math.pow(1 - clamp(v), 3);

// device pose keyframes: p, dx(%), dy(%), scale, rotateY(deg), rotateX(deg), phone y(%)
const POSE: number[][] = [
  [0.00, 0, 7, 0.86, -24, 9, 34],
  [0.16, 0, 3, 0.9, -15, 6, 10],
  [0.32, 0, 1, 0.94, -7, 3, 4],
  [0.46, 0, 0, 1, 0, 0, 0],
  [0.58, 0, 0, 1, 3, 0, -3],
  [0.70, 0, 3, 0.62, 14, 3, 0],
  [0.84, 0, 4, 0.6, -6, 2, 2],
  [1.00, 0, 2, 0.6, -11, 2, 0],
];

function pose(p: number) {
  let i = 0;
  while (i < POSE.length - 2 && p > POSE[i + 1][0]) i++;
  const a = POSE[i];
  const b = POSE[i + 1];
  const t = smooth((p - a[0]) / (b[0] - a[0]));
  return a.map((v, k) => v + (b[k] - v) * t);
}

export default function WendApplyDirector() {
  useEffect(() => {
    const root = document.getElementById('story-wendapply');
    const pin = root?.querySelector<HTMLElement>('.wa-pin');
    const stage = root?.querySelector<HTMLElement>('.wa-stage');
    const devices = root?.querySelector<HTMLElement>('.wa-devices');
    if (!root || !pin || !stage || !devices) return;
    const beats = Array.from(root.querySelectorAll<HTMLElement>('.wa-beat'));
    const counters = Array.from(root.querySelectorAll<HTMLElement>('.wa-count'));
    const mq = window.matchMedia(WA_PIN_QUERY);

    let frame = 0;
    let inView = false;
    let pinned = false;
    const last = new Map<string, string>();
    const set = (el: HTMLElement, key: string, prop: string, value: string) => {
      const id = `${key}${prop}`;
      if (last.get(id) === value) return;
      last.set(id, value);
      el.style.setProperty(prop, value);
    };
    const attr = (el: HTMLElement, name: string, value: string) => { if (el.getAttribute(name) !== value) el.setAttribute(name, value); };

    const reset = () => {
      last.clear();
      for (const el of [stage, devices, ...beats]) el.removeAttribute('style');
      for (const c of counters) c.textContent = c.dataset.to ?? c.textContent;
      attr(devices, 'data-screen', 'site');
      attr(stage, 'data-beat', '0');
      root.dataset.wamode = 'stack';
    };

    const update = () => {
      frame = 0;
      if (!pinned) return;
      const rect = pin.getBoundingClientRect();
      const travel = rect.height - window.innerHeight;
      const p = travel > 1 ? clamp(-rect.top / travel) : 0;

      set(stage, 's', '--wa-p', p.toFixed(4));
      set(stage, 's', '--wa-r', (p * BEATS).toFixed(3));
      const beatIndex = Math.min(BEATS - 1, Math.floor(p / SEG));
      attr(stage, 'data-beat', String(beatIndex));

      beats.forEach((el, i) => {
        const t = clamp((p - i * SEG) / SEG);
        // strictly sequential hand-over at each boundary b: the old beat is fully gone at b (out over b-OUT..b),
        // the new one only starts at b+GAP and is in by b+GAP+IN -> never two beats readable at the same time.
        const a = i === 0 ? 1 : smooth((p - (i * SEG + GAP)) / IN);
        const x = i === BEATS - 1 ? 0 : smooth((p - ((i + 1) * SEG - OUT)) / OUT);
        const k = `b${i}`;
        set(el, k, '--a', a.toFixed(3));
        set(el, k, '--x', x.toFixed(3));
        set(el, k, '--t', t.toFixed(3));
        const vis = a * (1 - x) > 0.002 ? 'visible' : 'hidden';
        set(el, k, 'visibility', vis);
      });

      // 2: audiences light up one after another
      const tWho = clamp((p - SEG) / SEG);
      attr(stage, 'data-aud', String(Math.min(3, Math.floor(clamp((tWho - 0.06) / 0.86) * 4))));

      // 3: screens switch inside the browser frame
      const tProd = clamp((p - 2 * SEG) / SEG);
      const screen = p < SEG * 0.82 ? 'site' : p < 2 * SEG ? 'dashboard' : tProd < 0.36 ? 'dashboard' : tProd < 0.7 ? 'search' : p < 3 * SEG ? 'site' : 'dashboard';
      attr(devices, 'data-screen', screen);

      // 4: counters
      const tNum = clamp((p - 3 * SEG) / SEG);
      // counts up only while the beat fades in and is on the final value once the beat is fully in (and stays there)
      const c = easeOut((tNum - GAP / SEG) / (IN / SEG * 0.85));
      for (const el of counters) {
        const to = Number(el.dataset.to) || 0;
        const v = String(c >= 0.999 ? to : Math.round(to * c));
        if (el.textContent !== v) el.textContent = v;
      }

      // 5: the blue dot floods the stage
      set(stage, 's', '--wa-flood', smooth((p - 4 * SEG + 0.02) / 0.11).toFixed(3));

      const [, dx, dy, ds, dry, drx, phy] = pose(p);
      set(stage, 's', '--dx', `${dx.toFixed(2)}%`);
      set(stage, 's', '--dy', `${dy.toFixed(2)}%`);
      set(stage, 's', '--ds', ds.toFixed(4));
      set(stage, 's', '--dry', `${dry.toFixed(2)}deg`);
      set(stage, 's', '--drx', `${drx.toFixed(2)}deg`);
      set(stage, 's', '--phy', `${phy.toFixed(2)}%`);
    };
    const schedule = () => { if (inView && pinned && !frame) frame = requestAnimationFrame(update); };

    const applyMode = () => {
      pinned = mq.matches;
      if (pinned) { root.dataset.wamode = 'pin'; pin.dataset.snapPin = SNAP_RESTS; last.clear(); update(); } else { delete pin.dataset.snapPin; reset(); }
    };

    const io = new IntersectionObserver((entries) => {
      inView = entries.some((e) => e.isIntersecting);
      schedule();
    }, { rootMargin: '50% 0px 50% 0px' });
    io.observe(root);

    applyMode();
    mq.addEventListener('change', applyMode);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      io.disconnect();
      mq.removeEventListener('change', applyMode);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
