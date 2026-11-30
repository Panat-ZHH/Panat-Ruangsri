'use client';

import { useEffect, useRef } from 'react';

const QUOTE = 'You miss 100% of the shots you don’t take.';

const LETTER_P = 'M-1.92-1.2H-1.37V-0.2H-1.07C-0.3-0.2-0.3 1.2-1.07 1.2H-1.92V-1.2ZM-1.37 0.25V0.75H-1.08C-0.69 0.75-0.69 0.25-1.08 0.25H-1.37Z';
const LETTER_R = 'M-0.08-1.2H0.37V-0.22H0.54L1.14-1.2H1.7L1.04-0.08C1.54 0.22 1.52 1.2 0.8 1.2H-0.08V-1.2ZM0.46 0.25V0.75H0.76C1.15 0.75 1.15 0.25 0.76 0.25H0.46Z';

function OutlinedMark() {
  return (
    <div className="quote__mark">
      {/* The stem of the P is the one iridescent element. */}
      <div className="quote__bar"><span /></div>
      <svg viewBox="-2 -1.3 3.8 2.6" fill="none">
        <g transform="scale(1 -1)">
          <path className="quote__guide" d="M-4-1.2H4M-4 1.2H4M-1.92-3V3M-1.37-3V3M-0.08-3V3M0.37-3V3" />
          <path className="quote__outline" pathLength={1} d={LETTER_P} />
          <path className="quote__outline" pathLength={1} d={LETTER_R} />
        </g>
      </svg>
    </div>
  );
}

export default function QuoteSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const chars = Array.from(section.querySelectorAll<HTMLElement>('.quote__char'));
    chars[chars.length - 1].dataset.last = 'true';
    let frame = 0;
    let written = -1;
    // Measured in the sticky stage's height (100lvh), the same unit the section is laid out in.
    const stage = section.querySelector<HTMLElement>('.quote__stage');
    let viewport = stage?.clientHeight || window.innerHeight;
    const update = () => {
      frame = 0;
      const bounds = section.getBoundingClientRect();
      // The section starts one viewport before the hero releases; distance is measured in viewports from there.
      const scrolled = -bounds.top / viewport;
      const fade = Math.min(1, Math.max(0, (scrolled - 0.45) / 0.45));
      section.style.setProperty('--quote-fade', (fade * fade * (3 - 2 * fade)).toFixed(3));
      section.style.setProperty('--quote-progress', Math.min(1, Math.max(0, (scrolled - 0.5) / 2)).toFixed(3));
      const next = Math.round(Math.min(1, Math.max(0, (scrolled - 0.95) / 1.1)) * chars.length);
      const state = scrolled > 0.9 ? next : -2;
      if (state === written) return;
      written = state;
      chars.forEach((char, index) => {
        char.dataset.written = String(index < next);
        char.dataset.current = String(index === next && state >= 0);
      });
      section.dataset.done = String(next >= chars.length);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const onResize = () => {
      viewport = stage?.clientHeight || window.innerHeight;
      schedule();
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    // Soft snap: one rest in the 250lvh sticky travel, once the quote is fully written (scrolled ≥ 2.05 of 2.5 viewports).
    // The quote's start (scrolled 1.0) is the brand scene's own outro card stop, so it gets no second anchor here.
    <section ref={sectionRef} id="next" className="quote" aria-label="Quote" data-snap-pin=".9">
      <div className="quote__stage">
        <div className="quote__backdrop" aria-hidden="true">
          <div className="lab-grid lab-grid--light" />
          <OutlinedMark />
        </div>
        <figure className="quote__figure">
          <blockquote aria-label={QUOTE}>
            <span aria-hidden="true">
              {QUOTE.split(' ').map((word, wordIndex, words) => (
                <span key={wordIndex} className="quote__word">
                  {Array.from(wordIndex < words.length - 1 ? `${word} ` : word).map((char, index) => (
                    <span key={index} className="quote__char" data-written="false">{char}</span>
                  ))}
                </span>
              ))}
            </span>
          </blockquote>
          <figcaption>— Wayne Gretzky</figcaption>
        </figure>
      </div>
    </section>
  );
}
