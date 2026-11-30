'use client';

// Restaurant chapter (03, the last one) of the /panat scroll story.
// Binding content only: almost 1.5 years at RebThai in Andelfingen, alongside the apprenticeship,
// the businesses and sport – in the restaurant, at catering jobs and at the food truck (RebThai Wagen).
// Look: warm food editorial – cream paper, chili, turmeric, basil, halftone print, an order ticket,
// a rubber stamp and the RebThai Wagen driving through. No WebGL: CSS + inline SVG only.
import Image from 'next/image';
import { Fraunces } from 'next/font/google';
import { useEffect, useRef, type MouseEvent, type RefObject } from 'react';
import { useSmoothScroll } from '@/components/smooth-scroll';

// The chapter's one display serif (loaded here, never in app/layout.tsx).
const fraunces = Fraunces({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  axes: ['SOFT', 'WONK', 'opsz'],
  variable: '--font-rm-serif',
  display: 'swap',
});

type ProgressMode = 'pin' | 'through';

/**
 * Writes a 0→1 CSS variable on an element and (optionally) a monotonic `data-step` for the pop-ins.
 * 'pin': progress while the element's sticky child is pinned (falls back to 'through' when the child is not sticky,
 * e.g. on mobile or with reduced motion). 'through': progress while the element crosses the viewport.
 * Rects are cached on resize; the scroll loop only reads window.scrollY.
 */
function useScrollProgress(ref: RefObject<HTMLElement | null>, name: string, mode: ProgressMode, steps: number[] = []) {
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let top = 0;
    let range = 1;
    let frame = 0;
    let last = -1;
    let step = 0;
    const write = () => {
      frame = 0;
      const progress = Math.min(1, Math.max(0, (window.scrollY - top) / range));
      if (Math.abs(progress - last) < 0.0005) return;
      last = progress;
      element.style.setProperty(name, progress.toFixed(4));
      if (steps.length) {
        const next = steps.filter((threshold) => progress >= threshold).length;
        if (next > step) { step = next; element.dataset.step = String(step); }
      }
    };
    const measure = () => {
      const bounds = element.getBoundingClientRect();
      const docTop = bounds.top + window.scrollY;
      const vh = window.innerHeight;
      const sticky = element.firstElementChild;
      const pinned = mode === 'pin' && sticky && getComputedStyle(sticky).position === 'sticky';
      // Soft snap: the cover rests once all pops are in (steps latch at .02/.34/.62); only while actually pinned.
      if (pinned) element.dataset.snapPin = '.75'; else delete element.dataset.snapPin;
      if (pinned) {
        top = docTop;
        range = Math.max(1, element.offsetHeight - vh);
      } else if (mode === 'pin') {
        // Not pinned: play the steps while the block scrolls from 80% of the viewport to its upper third.
        top = docTop - vh * 0.8;
        range = Math.max(1, element.offsetHeight * 0.75);
      } else {
        top = docTop - vh;
        range = Math.max(1, element.offsetHeight + vh);
      }
      last = -1;
      write();
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(write); };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', measure);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, name, mode]);
}

/** Sets data-live on the section while it is near the viewport, so looping CSS (steam, engine idle) only runs in view. */
function useLive(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) element.dataset.live = '';
      else delete element.dataset.live;
    }, { rootMargin: '10% 0px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
}

const TICKET = [
  { qty: '01', item: 'Restaurant', note: 'Andelfingen' },
  { qty: '02', item: 'Catering', note: 'RebThai' },
  { qty: '03', item: 'Food truck', note: 'RebThai Wagen' },
];

const ALONGSIDE = ['Apprenticeship', 'Businesses', 'Sport'];

// Closing index of the story: Restaurant is the last chapter.
const CHAPTERS = [
  { index: '01', label: 'Software Projects', href: '#story-software' },
  { index: '02', label: 'Founder & CEO', href: '#story-founder' },
  { index: '03', label: 'Restaurant', href: '#story-restaurant' },
];

function Stamp() {
  return (
    <svg className="story-rm-stamp" viewBox="0 0 160 160" aria-hidden="true">
      <defs>
        <path id="story-rm-stamp-ring" d="M80 80 m-58 0 a58 58 0 1 1 116 0 a58 58 0 1 1 -116 0" />
      </defs>
      <circle cx="80" cy="80" r="76" fill="none" stroke="currentColor" strokeWidth="3" />
      <circle cx="80" cy="80" r="44" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <text className="story-rm-stamp__ring">
        <textPath href="#story-rm-stamp-ring" textLength="364">REBTHAI ✶ ANDELFINGEN ✶ CH ✶</textPath>
      </text>
      <text x="80" y="86" textAnchor="middle" className="story-rm-stamp__num">~1.5</text>
      <text x="80" y="106" textAnchor="middle" className="story-rm-stamp__unit">YEARS</text>
    </svg>
  );
}

function Steam() {
  return (
    <svg className="story-rm-steam" viewBox="0 0 120 160" aria-hidden="true">
      <path d="M30 150 C 12 128, 46 112, 28 90 S 40 52, 26 30" />
      <path d="M62 150 C 44 124, 80 106, 60 80 S 74 40, 58 12" />
      <path d="M92 150 C 76 130, 106 114, 90 94 S 100 60, 88 42" />
    </svg>
  );
}

function FoodTruck() {
  return (
    <svg className="story-rm-truck" viewBox="0 0 320 168" aria-hidden="true">
      {/* body */}
      <path className="story-rm-truck__body" d="M14 34 h196 v-14 a8 8 0 0 1 8 -8 h36 c14 0 22 6 30 20 l22 40 c4 7 6 12 6 20 v34 a6 6 0 0 1 -6 6 H20 a6 6 0 0 1 -6 -6 Z" />
      {/* serving hatch with striped awning */}
      <rect className="story-rm-truck__hatch" x="34" y="48" width="150" height="52" />
      <path className="story-rm-truck__awning" d="M28 40 h162 l-10 18 h-142 Z" />
      <g className="story-rm-truck__stripes">
        <path d="M46 40 h18 l-4 18 h-18 Z" /><path d="M82 40 h18 l-2 18 h-18 Z" /><path d="M118 40 h18 l0 18 h-18 Z" /><path d="M154 40 h18 l2 18 h-18 Z" />
      </g>
      <path className="story-rm-truck__scallop" d="M38 58 q7 9 14 0 q7 9 14 0 q7 9 14 0 q7 9 14 0 q7 9 14 0 q7 9 14 0 q7 9 14 0 q7 9 14 0 q7 9 14 0 q7 9 14 0" />
      {/* counter */}
      <rect className="story-rm-truck__counter" x="28" y="98" width="162" height="7" />
      {/* cab window */}
      <path className="story-rm-truck__window" d="M226 26 h26 c9 0 14 4 19 13 l17 31 h-62 Z" />
      <text className="story-rm-truck__name" x="94" y="128">RebThai Wagen</text>
      <rect className="story-rm-truck__light" x="300" y="100" width="10" height="8" />
      {/* wheels */}
      <g className="story-rm-truck__wheel" transform="translate(64 146)"><g className="story-rm-truck__spin"><circle r="21" /><circle className="story-rm-truck__hub" r="10" /><circle r="3.5" /><rect className="story-rm-truck__notch" x="-1.6" y="-10" width="3.2" height="5" /></g></g>
      <g className="story-rm-truck__wheel" transform="translate(252 146)"><g className="story-rm-truck__spin"><circle r="21" /><circle className="story-rm-truck__hub" r="10" /><circle r="3.5" /><rect className="story-rm-truck__notch" x="-1.6" y="-10" width="3.2" height="5" /></g></g>
    </svg>
  );
}

export default function RestaurantSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const roadRef = useRef<HTMLDivElement>(null);
  const smoothScroll = useSmoothScroll();
  useScrollProgress(pinRef, '--rm-p', 'pin', [0.02, 0.34, 0.62]);
  useScrollProgress(roadRef, '--rm-road', 'through');
  useLive(sectionRef);

  // A smooth anchor scroll would be caught by the hero's card snapping on the way up, so jump straight to the top.
  const backToTop = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    if (smoothScroll?.current) smoothScroll.current.scrollTo(0, { immediate: true, force: true });
    else window.scrollTo({ top: 0, behavior: 'instant' });
  };

  return (
    <section
      ref={sectionRef}
      className={`story-section story-section--restaurant story-rm ${fraunces.variable}`}
      id="story-restaurant"
      data-chapter="restaurant"
      data-scene
      aria-labelledby="story-restaurant-title"
    >
      {/* Pinned "cover": headline, cut-out photo on a turmeric plate, the order ticket printing, the stamp landing. */}
      <div className="story-rm-pin" ref={pinRef}>
        <div className="story-rm-stage">
          <header className="story-rm-mast mono" aria-hidden="true">
            <span>No. 03, Restaurant</span>
            <span>Andelfingen, CH</span>
          </header>

          <span className="story-rm-word" aria-hidden="true">RebThai</span>

          <div className="story-rm-copy">
            <h2 id="story-restaurant-title" className="story-rm-title" data-reveal="lines">
              <span className="line"><span>Almost 1.5 years</span></span>
              <span className="line"><span>at RebThai.</span></span>
            </h2>
            <p className="story-rm-text" data-reveal="rise" data-delay="160">
              Alongside his apprenticeship, his businesses and his sport, Panat has been helping at RebThai in
              Andelfingen for almost 1.5 years: in the restaurant, at catering jobs and at the food truck, the RebThai Wagen.
            </p>
          </div>

          <figure className="story-rm-figure">
            <span className="story-rm-plate" aria-hidden="true" />
            <span className="story-rm-ghost" aria-hidden="true" />
            <Image
              src="/story/restaurant/rebthai-panat.webp"
              alt="Illustration of Panat in a RebThai shirt, serving a plate of Thai food"
              width={800}
              height={1200}
              sizes="(max-width: 760px) 78vw, 34vw"
              className="story-rm-figure__img"
            />
            <Steam />
            <span className="story-rm-sticker" aria-hidden="true">RebThai<br />Wagen</span>
          </figure>

          <div className="story-rm-ticket">
            <div className="story-rm-ticket__paper">
              <p className="story-rm-ticket__head mono"><span>RebThai</span><span>Andelfingen</span></p>
              <ol className="story-rm-ticket__items">
                {TICKET.map((line) => (
                  <li key={line.qty}>
                    <span className="mono">{line.qty}</span>
                    <strong>{line.item}</strong>
                    <i aria-hidden="true" />
                    <span className="mono">{line.note}</span>
                  </li>
                ))}
              </ol>
              <p className="story-rm-ticket__side mono">
                <span>Alongside</span>
                {ALONGSIDE.map((item) => <span key={item}>+ {item}</span>)}
              </p>
              <p className="story-rm-ticket__total"><span className="mono">Total</span><strong>~1.5 years</strong></p>
            </div>
            <Stamp />
          </div>
        </div>
      </div>

      {/* The road: the RebThai Wagen drives through on scroll, then the story closes. */}
      <div className="story-rm-road" ref={roadRef} aria-hidden="true">
        <div className="story-rm-road__lane"><FoodTruck /></div>
      </div>

      {/* Soft snap: the closing chapter index (with the footer below) is the last resting frame. */}
      <nav className="story-rm-outro" aria-label="Story chapters" data-snap>
        <div className="story-rm-outro__inner">
          <p className="story-rm-outro__meta mono">End of the story</p>
          <ol className="story-rm-outro__chapters">
            {CHAPTERS.map((chapter) => (
              <li key={chapter.index}>
                <a href={chapter.href} className="story-rm-outro__chapter" aria-current={chapter.index === '03' ? 'true' : undefined}>
                  <strong>{chapter.label}</strong>
                  <i aria-hidden="true" />
                  <span className="mono">{chapter.index}</span>
                </a>
              </li>
            ))}
          </ol>
          <a href="#main-content" className="story-rm-outro__top mono" data-magnetic onClick={backToTop}>Back to top <span aria-hidden="true">↑</span></a>
        </div>
      </nav>
    </section>
  );
}
