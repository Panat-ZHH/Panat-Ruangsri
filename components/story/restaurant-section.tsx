'use client';

// Restaurant chapter of the /panat scroll story (after the quote).
// Binding content only: almost 1.5 years at RebThai in Andelfingen, alongside the apprenticeship,
// the businesses and sport, including catering and the RebThai food truck (RebThai Wagen).
import Image from 'next/image';
import { useEffect, useRef, type MouseEvent, type RefObject } from 'react';
import { useSmoothScroll } from '@/components/smooth-scroll';

/**
 * Writes a 0→1 CSS variable on a tall pinned wrapper while its sticky child is pinned.
 * Rects are cached on resize; the scroll loop only reads window.scrollY.
 */
function usePinProgress(ref: RefObject<HTMLElement | null>, name: string, onMeasure?: (element: HTMLElement) => void) {
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let top = 0;
    let range = 1;
    let frame = 0;
    let last = -1;
    const write = () => {
      frame = 0;
      const progress = Math.min(1, Math.max(0, (window.scrollY - top) / range));
      if (Math.abs(progress - last) < 0.0005) return;
      last = progress;
      element.style.setProperty(name, progress.toFixed(4));
    };
    const measure = () => {
      const bounds = element.getBoundingClientRect();
      top = bounds.top + window.scrollY;
      range = Math.max(1, element.offsetHeight - window.innerHeight);
      onMeasure?.(element);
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
  }, [ref, name, onMeasure]);
}

const WORDS = ['RebThai', 'Andelfingen', 'Catering', 'Food Truck', 'RebThai Wagen'];

const PLACES = [
  { index: '01', name: 'Restaurant', note: 'RebThai, Andelfingen' },
  { index: '02', name: 'Catering', note: 'RebThai' },
  { index: '03', name: 'Food truck', note: 'RebThai Wagen' },
];

const ALONGSIDE = ['Apprenticeship', 'Businesses', 'Sport'];

// Closing index of the story: Restaurant is the last chapter (More was removed in phase 3).
const CHAPTERS = [
  { index: '01', label: 'Software Projects', href: '#story-software' },
  { index: '02', label: 'Founder & CEO', href: '#story-founder' },
  { index: '03', label: 'Restaurant', href: '#story-restaurant' },
];

function MarqueeRow({ words, dark, reverse }: { words: string[]; dark?: boolean; reverse?: boolean }) {
  // Two identical halves so the CSS loop is seamless; the second half is hidden from assistive tech.
  return (
    <div className={`story-rm-row${dark ? ' story-rm-row--dark' : ''}${reverse ? ' story-rm-row--reverse' : ''}`} aria-hidden="true">
      <div className="story-rm-row__track">
        {[0, 1].map((half) => (
          <span key={half} className="story-rm-row__half">
            {words.map((word) => (
              <span key={word} className="story-rm-row__word">{word}<i>+</i></span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function RestaurantSection() {
  const pinRef = useRef<HTMLDivElement>(null);
  const smoothScroll = useSmoothScroll();
  usePinProgress(pinRef, '--rm-p');

  // A smooth anchor scroll would be caught by the hero's card snapping on the way up, so jump straight to the top.
  const backToTop = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    if (smoothScroll?.current) smoothScroll.current.scrollTo(0, { immediate: true, force: true });
    else window.scrollTo({ top: 0, behavior: 'instant' });
  };

  return (
    <section className="story-section story-section--restaurant story-rm" id="story-restaurant" data-scene aria-labelledby="story-restaurant-title">
      {/* Pinned typographic scene: the words slide while the illustration rises through the stage. */}
      <div className="story-rm-pin" ref={pinRef}>
        <div className="story-rm-pin__sticky">
          <div className="lab-grid lab-grid--light" aria-hidden="true" />
          <div className="story-rm-rulers" aria-hidden="true"><span /><span /><span /></div>

          <p className="story-rm-meta story-rm-meta--tl mono" aria-hidden="true">— 03 · Restaurant</p>
          <p className="story-rm-meta story-rm-meta--tr mono" aria-hidden="true">Andelfingen · CH</p>
          <p className="story-rm-meta story-rm-meta--bl mono" aria-hidden="true">~1.5 years · alongside everything else</p>

          <div className="story-rm-type">
            <MarqueeRow words={WORDS} />
            <MarqueeRow words={['Restaurant', 'Catering', 'Food Truck']} dark reverse />
            <span className="story-rm-type__giant" aria-hidden="true">RebThai</span>
          </div>

          <figure className="story-rm-figure">
            <span className="story-rm-figure__iris" aria-hidden="true"><span /></span>
            <Image
              src="/story/restaurant/rebthai-panat.webp"
              alt="Illustration of Panat in a RebThai shirt, serving a plate of Thai food"
              width={800}
              height={1200}
              sizes="(max-width: 760px) 62vw, 30vw"
              className="story-rm-figure__img"
            />
            <figcaption className="mono">Illustration · RebThai</figcaption>
          </figure>
        </div>
      </div>

      {/* Copy block: what Panat does there. */}
      <div className="story-rm-body">
        <div className="lab-grid lab-grid--light" aria-hidden="true" />
        <div className="story-rm-body__inner">
          <p className="story-rm-label mono" data-reveal="wipe">— Restaurant</p>
          <h2 id="story-restaurant-title" className="story-rm-title" data-reveal="lines">
            <span className="line"><span>Almost 1.5 years</span></span>
            <span className="line"><span>at RebThai.</span></span>
          </h2>
          <p className="story-rm-text" data-reveal="rise" data-delay="120">
            For almost 1.5 years, alongside his apprenticeship, his businesses and his sport, Panat has also been helping at
            RebThai in Andelfingen: in the restaurant, at catering jobs and at the RebThai food truck, the RebThai Wagen.
          </p>

          <ol className="story-rm-places" data-reveal="stagger">
            {PLACES.map((place) => (
              <li key={place.index} className="story-rm-place" data-tilt>
                <span className="story-rm-place__index mono">{place.index}</span>
                <strong>{place.name}</strong>
                <span className="story-rm-place__note mono">{place.note}</span>
              </li>
            ))}
          </ol>

          <div className="story-rm-alongside" data-reveal="rise">
            <span className="story-rm-alongside__count">
              <strong>~1.5</strong>
              <span className="mono">years at RebThai</span>
            </span>
            <span className="story-rm-alongside__list">
              <span className="mono">Alongside</span>
              {ALONGSIDE.map((item) => <span key={item} className="story-rm-chip">{item}</span>)}
            </span>
          </div>
        </div>
      </div>

      {/* Outro: the story ends here and hands over to the site footer. */}
      <nav className="story-rm-outro" aria-label="Story chapters">
        <div className="lab-grid lab-grid--light" aria-hidden="true" />
        <div className="story-rm-outro__inner">
          <p className="story-rm-outro__meta mono" data-reveal="wipe">— End of the story · 03 / 03</p>
          <ol className="story-rm-outro__chapters" data-reveal="stagger">
            {CHAPTERS.map((chapter) => (
              <li key={chapter.index}>
                <a href={chapter.href} className="story-rm-outro__chapter" aria-current={chapter.index === '03' ? 'true' : undefined}>
                  <span className="mono">{chapter.index}</span>
                  <strong>{chapter.label}</strong>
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
