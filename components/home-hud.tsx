'use client';

import { useEffect, useRef } from 'react';
import { portfolioPages } from '@/components/portfolio-content';
import { showPortfolioDetail } from '@/components/portfolio-navigation';

// Short labels that already appear in the matching detail pages.
const cardTags: Record<string, string[]> = {
  'software-developer': ['Vue.js', 'Nuxt', 'JavaScript'],
  founder: ['Company Leadership', 'Digital Strategy', 'Web Development'],
  'side-jobs': ['Take-away', 'Buffet', 'Guest service'],
  hobbys: ['Tennis', 'Speedcubing', 'TikTok', 'Gym'],
};

/** Caption per 3D card. brand-scene.tsx toggles `hidden` on the items, in this order. */
export function HomeHud() {
  return (
    <div className="home-hud">
      {portfolioPages.map((entry, index) => (
        <div key={entry.slug} className="home-hud__item" hidden>
          <p className="home-hud__meta">
            <span>{String(index + 1).padStart(2, '0')} / {String(portfolioPages.length).padStart(2, '0')}</span>
            {entry.eyebrow && <span className="home-hud__marker">{entry.eyebrow}</span>}
          </p>
          <p className="home-hud__title">{entry.title}</p>
          <ul className="home-hud__tags">
            {cardTags[entry.slug]?.map((tag) => <li key={tag} className="tag">{tag}</li>)}
          </ul>
          <button
            type="button"
            className="slot-button home-hud__button"
            aria-label={`${entry.title} Details`}
            onClick={() => showPortfolioDetail(entry.slug)}
          >
            <span className="slot-button__roll">
              <span>Details <span aria-hidden="true">↗</span></span>
              <span aria-hidden="true">Details ↗</span>
            </span>
          </button>
        </div>
      ))}
    </div>
  );
}

// Viewport distances of the scene's card stops; the quote starts once the glass letters have grown.
const sections = [
  { label: 'Panat Ruangsri', at: 0 },
  ...portfolioPages.map((entry, index) => ({ label: entry.title, at: 2.2 + index })),
  { label: 'Quote', at: 7.5 },
];

/** Ruler at the left edge showing the scroll position within the homepage. */
export function ScrollRuler() {
  const rulerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ruler = rulerRef.current;
    const main = ruler?.closest('main');
    const hero = main?.querySelector<HTMLElement>('.hero');
    const marker = ruler?.querySelector<HTMLElement>('.scroll-ruler__marker');
    const label = ruler?.querySelector<HTMLElement>('.scroll-ruler__label');
    if (!ruler || !main || !hero || !marker || !label) return;
    let frame = 0;
    let viewport = 1;
    let range = 1;
    let travel = 0;
    let active = -1;
    const measure = () => {
      viewport = hero.clientHeight || window.innerHeight;
      range = Math.max(1, main.offsetHeight - viewport);
      travel = ruler.clientHeight;
      ruler.querySelectorAll<HTMLElement>('.scroll-ruler__stop').forEach((stop, index) => {
        stop.style.transform = `translateY(${(Math.min(1, sections[index].at * viewport / range) * travel).toFixed(1)}px)`;
      });
      update();
    };
    const update = () => {
      frame = 0;
      const top = Math.max(0, window.scrollY - main.offsetTop);
      marker.style.transform = `translateY(${(Math.min(1, top / range) * travel).toFixed(1)}px)`;
      const distance = top / viewport;
      let next = 0;
      sections.forEach((section, index) => { if (distance >= section.at - 0.5) next = index; });
      if (next !== active) {
        active = next;
        label.textContent = sections[next].label;
      }
      // Same curve as the quote's fade: the pale sheet is mostly opaque from here on.
      ruler.dataset.tone = distance > 7.45 ? 'light' : 'dark';
      ruler.dataset.end = String(top > range + viewport * 0.12);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const resize = new ResizeObserver(measure);
    resize.observe(main);
    resize.observe(ruler);
    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener('scroll', schedule);
    };
  }, []);

  return (
    <div ref={rulerRef} className="scroll-ruler" data-tone="dark" aria-hidden="true">
      <span className="scroll-ruler__ticks" />
      {sections.map((section) => <span key={section.label} className="scroll-ruler__stop" />)}
      <span className="scroll-ruler__marker"><span className="scroll-ruler__label">{sections[0].label}</span></span>
    </div>
  );
}
