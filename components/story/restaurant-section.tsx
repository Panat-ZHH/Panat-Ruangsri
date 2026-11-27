'use client';

// Restaurant chapter of the /panat scroll story (after the quote).
// Binding content only: almost 1.5 years at RebThai in Andelfingen, alongside the apprenticeship,
// the businesses and sport, including catering and the RebThai food truck (RebThai Wagen).
import Image from 'next/image';
import { useRef } from 'react';
import { usePinProgress } from '@/components/story/more-section';

const WORDS = ['RebThai', 'Andelfingen', 'Catering', 'Food Truck', 'RebThai Wagen'];

const PLACES = [
  { index: '01', name: 'Restaurant', note: 'RebThai, Andelfingen' },
  { index: '02', name: 'Catering', note: 'RebThai' },
  { index: '03', name: 'Food truck', note: 'RebThai Wagen' },
];

const ALONGSIDE = ['Apprenticeship', 'Businesses', 'Sport'];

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
  usePinProgress(pinRef, '--rm-p');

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
              src="/story/more/rebthai-panat.webp"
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
    </section>
  );
}
