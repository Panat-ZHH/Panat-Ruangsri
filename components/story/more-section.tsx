'use client';

// "More" chapter of the /panat scroll story.
// Every fact comes from existing material: the site at fa29bae (hobby-details.tsx, portfolio-content.tsx,
// software-details.tsx), hobby-details.tsx on redesign-alche, research/FACTS.md (section E), the vault
// (Ich/Profil, Ich/Sport, Ich/Musik, Ich/Social Media, Ich/Arbeitsweise und Vorlieben, Bereiche/Schule)
// and Alfred's MEMORY.md. Nothing private (no addresses, phone numbers, health or money).
import Image from 'next/image';
import { useCallback, useEffect, useRef, type CSSProperties, type RefObject } from 'react';

/**
 * Writes a 0→1 CSS variable on a tall pinned wrapper while its sticky child is pinned.
 * Rects are cached on resize; the scroll loop only reads window.scrollY.
 */
export function usePinProgress(ref: RefObject<HTMLElement | null>, name: string, onMeasure?: (element: HTMLElement) => void) {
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

type Topic = { id: string; name: string; period: string; title: string; text: string; image?: { src: string; w: number; h: number; alt: string }; facts: { value: string; label: string }[]; plate?: 'tiktok' | 'music' | 'type'; word?: string; link?: { href: string; label: string } };

const topics: Topic[] = [
  {
    id: 'tennis', name: 'Tennis', period: 'First year',
    title: 'From first practice to first tournament win.',
    text: 'One year of tennis. He won one of the two tournaments he entered and moved up from R9 to R8.',
    image: { src: '/story/more/tennis.webp', w: 1200, h: 1097, alt: 'Illustration of Panat playing a tennis forehand' },
    facts: [{ value: '1 / 2', label: 'Tournaments won' }, { value: 'R9 → R8', label: 'Ranking' }],
  },
  {
    id: 'gym', name: 'Gym', period: 'Regularly',
    title: 'A reset after long workdays.',
    text: 'Alongside the apprenticeship, Wendico and the restaurant, he works out regularly to stay fit and focused.',
    image: { src: '/story/more/gym.webp', w: 1200, h: 960, alt: 'Illustration of Panat training in the gym' },
    facts: [{ value: 'Regularly', label: 'Routine' }, { value: 'Fit & focused', label: 'Goal' }],
  },
  {
    id: 'speedcubing', name: 'Speedcubing', period: 'Ages 11–17',
    title: 'One cube. Eleven seconds.',
    text: 'Six years of regular practice sharpened his spatial reasoning and ended in a competition record of 11 seconds.',
    image: { src: '/story/more/speedcube.webp', w: 1200, h: 1155, alt: 'Illustration of a Rubik’s Cube' },
    facts: [{ value: '11 sec', label: 'Competition record' }, { value: '6 years', label: 'Regular practice' }],
  },
  {
    id: 'tiktok', name: 'TikTok', period: 'Ages 13–17',
    title: 'Rubik’s Cube tutorials for half a million people.',
    text: 'Tutorials and speedcubing videos, first as @cubing_panat, today @panat.official. The account grew past 500,000 followers.',
    plate: 'tiktok',
    facts: [{ value: '500K+', label: 'Followers' }, { value: '4 years', label: 'Posting regularly' }],
  },
  {
    id: 'music', name: 'Music', period: 'Guitar',
    title: 'Guitar in a gothic and metal band.',
    text: 'He plays guitar in Los Trios. The album “Overdose of Everything” is on Spotify, and Wendico built the band’s website.',
    plate: 'music',
    facts: [{ value: 'Guitar', label: 'Instrument' }, { value: 'Los Trios', label: 'Band' }],
    link: { href: 'https://lostrios.ch', label: 'lostrios.ch' },
  },
  {
    id: 'apprenticeship', name: 'Apprenticeship', period: 'Aug 2023 – summer 2027',
    title: 'Application developer at Swisscom.',
    text: 'Swiss Federal VET Diploma (EFZ) in Zurich, rotating through six teams. Since August 2026 he is in ATLAS, the Data, Analytics & AI division.',
    plate: 'type', word: 'EFZ',
    facts: [{ value: '6', label: 'Teams so far' }, { value: '2027', label: 'Expected diploma' }],
  },
  {
    id: 'school', name: 'School', period: 'BBW Winterthur',
    title: 'Vocational school plus Berufsmaturität.',
    text: 'Vocational school at BBW Winterthur together with the vocational baccalaureate. His BM thesis looks at young people and money.',
    plate: 'type', word: 'BM',
    facts: [{ value: 'BBW', label: 'Winterthur' }, { value: 'BMA', label: 'Young people & money' }],
  },
  {
    id: 'ai', name: 'AI-first', period: 'Every day',
    title: 'His own AI assistant, running 24/7.',
    text: 'He builds Alfred, a personal AI assistant with background agents, and works AI-first with several coding agents in parallel.',
    plate: 'type', word: 'AI',
    facts: [{ value: '24/7', label: 'Alfred' }, { value: 'Parallel', label: 'Coding agents' }],
  },
  {
    id: 'espresso', name: 'Espresso', period: 'Mornings',
    title: 'Every morning starts with an espresso.',
    text: 'Panat likes to start the day with an espresso.',
    plate: 'type', word: 'Espresso',
    facts: [{ value: '1st', label: 'Thing in the morning' }],
  },
];

const numbers = [
  { value: '500K+', label: 'TikTok followers' },
  { value: '11 sec', label: 'Cube competition record' },
  { value: 'R9 → R8', label: 'Tennis ranking, year one' },
  { value: '1 / 2', label: 'Tournaments won' },
  { value: '6', label: 'Years of speedcubing' },
];

const gallery = [
  { src: '/story/more/portrait.webp', w: 1023, h: 956, alt: 'Portrait of Panat Ruangsri in a dark jacket against a black background', caption: 'Panat Ruangsri', cls: 'portrait', speed: '0.06' },
  { src: '/story/more/tennis.webp', w: 1200, h: 1097, alt: 'Illustration of Panat playing a tennis forehand', caption: 'Tennis · R8', cls: 'tennis', speed: '0.16' },
  { src: '/story/more/speedcube.webp', w: 1200, h: 1155, alt: 'Illustration of a Rubik’s Cube', caption: 'Speedcubing · 11 sec', cls: 'cube', speed: '-0.1' },
  { src: '/story/more/gym.webp', w: 1200, h: 960, alt: 'Illustration of Panat training in the gym', caption: 'Gym · regularly', cls: 'gym', speed: '0.12' },
];

const interests = ['Tennis', 'Gym', 'Speedcubing', 'Rubik’s Cube tutorials', 'TikTok', 'Guitar', 'Los Trios', 'Espresso', 'AI assistants', 'Building products', 'Websites'];

const values = [
  { name: 'Discipline', proof: 'Six years of regular speedcubing practice, from 11 to 17.' },
  { name: 'Growth', proof: 'From R9 to R8 and a tournament win in the first tennis year.' },
  { name: 'Creativity', proof: 'Rubik’s Cube tutorials that reached more than 500,000 followers.' },
  { name: 'Freedom', proof: 'Building his own businesses alongside the apprenticeship.' },
];

const habits = [
  { index: 'V1 → V2', title: 'Works in versions', text: 'V1, V2, V3: several rounds until the result looks right.' },
  { index: 'Talk', title: 'Discuss first, then build', text: 'Mockups and proposals before any big rebuild.' },
  { index: 'Look', title: 'Iterative and visual', text: 'Direct feedback, quick rounds, shared stylesheets instead of one-off fixes.' },
  { index: 'Stage', title: 'Slides with little text', text: 'A few points plus an image. The speaker is the focus.' },
];

const timeline = [
  { when: 'Age 11', title: 'First cube', text: 'Start of six years of speedcubing, up to an 11-second competition record.' },
  { when: 'Age 13', title: 'TikTok', text: 'Rubik’s Cube tutorials; the account grows past 500,000 followers.' },
  { when: 'Aug 2023', title: 'Swisscom', text: 'Apprenticeship as an application developer starts in Zurich.' },
  { when: 'Jun 2025', title: 'Team leader', text: 'Leading apprentices in the LOOP Operativ B2B team.' },
  { when: 'Sep 2025', title: 'Wendico', text: 'The first client websites of Wendico go live.' },
  { when: 'Aug 2026', title: 'ATLAS', text: 'Joins the Data, Analytics & AI division at Swisscom.' },
  { when: 'Nov 2026', title: 'WendApply', text: 'wendapply.ch goes live for students, schools and families.' },
  { when: 'Summer 2027', title: 'Diploma', text: 'Expected end of the apprenticeship.', next: true },
];

function Plate({ topic }: { topic: Topic }) {
  if (topic.image) {
    return (
      <Image src={topic.image.src} alt={topic.image.alt} width={topic.image.w} height={topic.image.h} sizes="(max-width: 760px) 80vw, 30vw" className="story-mo-card__img" />
    );
  }
  if (topic.plate === 'tiktok') {
    return (
      <div className="story-mo-plate story-mo-plate--tiktok" aria-hidden="true">
        <span className="story-mo-plate__iris" />
        <span className="story-mo-plate__card">
          <span className="mono">@panat.official</span>
          <strong>500K+</strong>
          <span className="mono">Followers · Rubik’s Cube tutorials</span>
        </span>
      </div>
    );
  }
  if (topic.plate === 'music') {
    return (
      <div className="story-mo-plate story-mo-plate--music" aria-hidden="true">
        <span className="story-mo-plate__strings">{Array.from({ length: 6 }, (_, i) => <span key={i} />)}</span>
        <span className="story-mo-plate__band">Los Trios</span>
        <span className="story-mo-plate__album mono">“Overdose of Everything”</span>
      </div>
    );
  }
  return (
    <div className="story-mo-plate story-mo-plate--type" aria-hidden="true">
      <span className="story-mo-plate__word">{topic.word}</span>
    </div>
  );
}

export default function MoreSection() {
  const pinRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLOListElement>(null);

  // Horizontal distance the topic rail has to travel while pinned (measured on resize only).
  const measure = useCallback((element: HTMLElement) => {
    const track = trackRef.current;
    if (!track) return;
    element.style.setProperty('--mo-shift', `${Math.max(0, track.scrollWidth - window.innerWidth)}px`);
  }, []);
  usePinProgress(pinRef, '--mo-p', measure);

  return (
    <section className="story-section story-section--more story-mo" id="story-more" data-scene aria-labelledby="story-more-title" style={{ '--mo-n': topics.length } as CSSProperties}>
      {/* 1 · Intro + collage */}
      <div className="story-mo-intro">
        <div className="lab-grid lab-grid--light" aria-hidden="true" />
        <span className="story-mo-iris" aria-hidden="true" data-parallax="0.2"><span /></span>
        <div className="story-mo-intro__copy">
          <p className="story-mo-label mono" data-reveal="wipe">— More</p>
          <h2 id="story-more-title" className="story-mo-title" data-reveal="lines">
            <span className="line"><span>Same person.</span></span>
            <span className="line"><span>Different interests.</span></span>
          </h2>
          <p className="story-mo-tagline mono" data-reveal="rise" data-delay="160">Discipline · Growth · Creativity · Freedom</p>
          <p className="story-mo-lead" data-reveal="rise" data-delay="240">
            Next to code, companies and the restaurant: a tennis ranking, a cube record, half a million followers, a guitar,
            a Berufsmaturität and an espresso every morning.
          </p>
        </div>
        <div className="story-mo-collage">
          {gallery.map((shot) => (
            <figure key={shot.src} className={`story-mo-shot story-mo-shot--${shot.cls}`} data-parallax={shot.speed}>
              <div className="story-mo-shot__frame" data-reveal="mask">
                <Image src={shot.src} alt={shot.alt} width={shot.w} height={shot.h} sizes="(max-width: 760px) 46vw, 22vw" />
              </div>
              <figcaption className="mono">{shot.caption}</figcaption>
            </figure>
          ))}
        </div>
      </div>

      {/* 2 · Interests marquee */}
      <div className="story-mo-marquee" aria-hidden="true">
        <div className="story-mo-marquee__track">
          {[0, 1].map((half) => (
            <span key={half} className="story-mo-marquee__half">
              {interests.map((item) => <span key={item} className="story-mo-marquee__item">{item}<i>+</i></span>)}
            </span>
          ))}
        </div>
      </div>
      <p className="visually-hidden">Interests: {interests.join(', ')}.</p>

      {/* 3 · Numbers */}
      <div className="story-mo-numbers">
        <div className="lab-grid" aria-hidden="true" />
        <p className="story-mo-label story-mo-label--dark mono">— In numbers</p>
        <dl className="story-mo-numbers__list" data-reveal="stagger">
          {numbers.map((item) => (
            <div key={item.label} className="story-mo-number">
              <dd>{item.value}</dd>
              <dt className="mono">{item.label}</dt>
            </div>
          ))}
        </dl>
      </div>

      {/* 4 · Topics: horizontal rail, pinned on desktop */}
      <div className="story-mo-pin" ref={pinRef}>
        <div className="story-mo-pin__sticky">
          <div className="lab-grid lab-grid--light" aria-hidden="true" />
          <div className="story-mo-pin__head">
            <p className="story-mo-label mono">— Topics · {String(topics.length).padStart(2, '0')}</p>
            <h3 className="story-mo-pin__title"><span>Off the clock</span></h3>
            <span className="story-mo-pin__bar" aria-hidden="true"><span /></span>
          </div>
          <ol className="story-mo-track" ref={trackRef}>
            {topics.map((topic, index) => (
              <li key={topic.id} className="story-mo-card" id={`story-more-${topic.id}`} data-tilt>
                <div className="story-mo-card__visual">
                  <div className="lab-grid lab-grid--light" aria-hidden="true" />
                  <span className="story-mo-card__word" aria-hidden="true">{topic.name}</span>
                  <Plate topic={topic} />
                </div>
                <div className="story-mo-card__text">
                  <p className="story-mo-card__eyebrow mono">
                    <span>{String(index + 1).padStart(2, '0')}</span> {topic.name} <em>{topic.period}</em>
                  </p>
                  <h4>{topic.title}</h4>
                  <p>{topic.text}</p>
                  <dl className="story-mo-card__facts">
                    {topic.facts.map((fact) => (
                      <div key={fact.label}>
                        <dt className="mono">{fact.label}</dt>
                        <dd>{fact.value}</dd>
                      </div>
                    ))}
                  </dl>
                  {topic.link ? (
                    <a className="story-mo-card__link mono" href={topic.link.href} target="_blank" rel="noopener noreferrer">{topic.link.label} ↗</a>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* 5 · Values + how he works */}
      <div className="story-mo-values">
        <div className="lab-grid lab-grid--light" aria-hidden="true" />
        <div className="story-mo-values__col">
          <p className="story-mo-label mono" data-reveal="wipe">— Values</p>
          <ul className="story-mo-values__list" data-reveal="stagger">
            {values.map((value) => (
              <li key={value.name}>
                <strong><span>{value.name}</span></strong>
                <p>{value.proof}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="story-mo-values__col">
          <p className="story-mo-label mono" data-reveal="wipe">— How he works</p>
          <ul className="story-mo-habits" data-reveal="stagger">
            {habits.map((habit) => (
              <li key={habit.title} className="story-mo-habit" data-tilt>
                <span className="mono">{habit.index}</span>
                <strong>{habit.title}</strong>
                <p>{habit.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* 6 · Timeline */}
      <div className="story-mo-timeline">
        <div className="lab-grid lab-grid--light" aria-hidden="true" />
        <p className="story-mo-label mono" data-reveal="wipe">— Timeline</p>
        <h3 className="story-mo-timeline__title" data-reveal="lines"><span className="line"><span>So far.</span></span></h3>
        <ol className="story-mo-timeline__list" data-reveal="stagger">
          {timeline.map((step) => (
            <li key={step.when} className={step.next ? 'is-next' : undefined}>
              <span className="story-mo-timeline__when mono">{step.when}</span>
              <strong>{step.title}</strong>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
        <p className="story-mo-outro" data-reveal="rise"><span>More than one thing.</span></p>
      </div>
    </section>
  );
}
