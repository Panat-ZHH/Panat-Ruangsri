'use client';
// Software Projects – first chapter of the /panat scroll story (phase 3, owned by the section helper).
//
// Layout
//   1. .sw-intro – cinematic opener (label, "Things I built." on black bars, lede, contents row).
//   2. .sw3d[data-sw3d-track][data-scene] – 5 × 180lvh track with a sticky 100lvh stage: the WebGL canvas
//      (SoftwareCanvas, flies from scene to scene) behind a DOM overlay that carries ALL real text.
//      Project i is active while --progress-pin · 5 ∈ [i, i + 1] (same maths as the engine).
//   3. 2D fallback: when the canvas sets data-sw3d="off" (mobile, coarse pointer, reduced motion, no WebGL …)
//      or the media query says no pinning, the same DOM renders as five premium cards (styles/story-software.css).
//
// The small hook below only flips data-state on the five projects (so CSS can run time-based reveals and the
// stats can count up) and handles the HUD ticks / keyboard focus. Everything continuous (progress bar, drift)
// comes from --progress-pin in CSS.
import Image from 'next/image';
import { useEffect, useRef, type CSSProperties } from 'react';
import { storyProjects, type StoryProject, type StoryStat } from '@/data/story-projects';
import SoftwareCanvas from '@/components/story/software3d/software-canvas';
import { useSmoothScroll } from '@/components/smooth-scroll';

const COUNT = storyProjects.length;
/** Fly-through window (in project segments) around each boundary where no project text is shown; matches the
 *  engine rail, whose flight spans ±0.18 around the boundary (HOLD 0.64). */
const FLIGHT_OUT = 0.1;
const FLIGHT_IN = 0.08;
const SHOT_SIZES = '(max-width: 760px) 92vw, 46vw';
const BACK_SIZES = '(max-width: 760px) 70vw, 34vw';
const PHONE_SIZES = '(max-width: 760px) 30vw, 12vw';
const pad = (n: number) => String(n).padStart(2, '0');

function Arrow() {
  return (
    <svg className="sw-arrow" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M2 10 10 2M4 2h6v6" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

function Lock() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true">
      <path d="M3.5 5.5V4a2.5 2.5 0 0 1 5 0v1.5M2.5 5.5h7v5h-7z" fill="none" stroke="currentColor" strokeWidth="1.1" />
    </svg>
  );
}

function LinkButton({ href, label, kind }: { href: string; label: string; kind: 'live' | 'repo' }) {
  return (
    <a className={`sw-btn sw-btn--${kind}`} href={href} target="_blank" rel="noopener noreferrer">
      <span className="sw-btn__fill" aria-hidden="true" />
      <span className="sw-btn__kind">{kind === 'live' ? 'Live' : 'Code'}</span>
      <span className="sw-btn__label">{label}</span>
      <Arrow />
      <span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  );
}

/** Server-rendered with the final value (SEO, no-JS); the hook counts it up from 0 when the project activates. */
function Stat({ stat, k }: { stat: StoryStat; k: number }) {
  return (
    <div className="sw-stat" style={{ '--k': k } as CSSProperties}>
      <dt>{stat.label}</dt>
      <dd>
        {stat.prefix && <span className="sw-stat__affix">{stat.prefix}</span>}
        <span className="sw-stat__num" data-count={stat.value}>{stat.value}</span>
        {stat.suffix && <span className="sw-stat__affix">{stat.suffix}</span>}
      </dd>
    </div>
  );
}

function ProjectMedia({ project }: { project: StoryProject }) {
  const host = project.live ? project.live.href.replace(/^https:\/\/(www\.)?/, '') : `${project.slug} · ${project.repo ? 'demo' : 'demo data'}`;
  return (
    <figure className="sw-media" aria-hidden="true">
      <span className="sw-media__ghost">{project.index}</span>
      <span className="sw-media__iris"><span /></span>
      <span className="sw-media__cross sw-media__cross--a" />
      <span className="sw-media__cross sw-media__cross--b" />
      <div className={`sw-media__set${project.alt ? ' has-alt' : ''}${project.phone ? ' has-phone' : ''}`}>
        {project.alt && (
          <div className="sw-shot sw-shot--back">
            <Image src={project.alt.src} width={project.alt.width} height={project.alt.height} alt="" sizes={BACK_SIZES} loading="lazy" />
          </div>
        )}
        <div className="sw-shot sw-shot--main">
          <div className="sw-shot__bar"><i /><i /><i /><span>{host}</span></div>
          <div className="sw-shot__view">
            <Image src={project.shot.src} width={project.shot.width} height={project.shot.height} alt="" sizes={SHOT_SIZES} loading="lazy" />
          </div>
        </div>
        {project.phone && (
          <div className="sw-shot sw-shot--phone">
            <div className="sw-shot__screen">
              <Image src={project.phone.src} width={project.phone.width} height={project.phone.height} alt="" sizes={PHONE_SIZES} loading="lazy" />
            </div>
          </div>
        )}
      </div>
      <figcaption className="sw-media__cap">
        <span>Fig. {project.index}</span>
        <span className="sw-media__rule" />
        <span>{project.alt || project.phone ? `${1 + (project.alt ? 1 : 0) + (project.phone ? 1 : 0)} views` : 'App screens'}</span>
      </figcaption>
    </figure>
  );
}

function Project({ project, order, onFocusProject }: { project: StoryProject; order: number; onFocusProject: (i: number) => void }) {
  const titleId = `story-software-${project.slug}-title`;
  const stats: StoryStat[] = [...(project.stats ?? []), { value: project.stack.length, label: 'tools in the stack' }];
  return (
    <li
      className="sw-proj"
      id={`story-software-${project.slug}`}
      data-side={order % 2 === 0 ? 'left' : 'right'}
      data-state={order === 0 ? 'active' : 'after'}
      style={{ '--i': order, '--accent': project.accent ?? '#0a0c0e' } as CSSProperties}
      onFocus={() => onFocusProject(order)}
    >
      <article className="sw-proj__text" aria-labelledby={titleId}>
        <p className="sw-proj__kicker">
          <span className="sw-proj__index">{project.index}</span>
          <span>{project.kind}</span>
          <span className="sw-proj__rule" aria-hidden="true" />
          <span>{project.year}</span>
        </p>
        <h3 id={titleId} className="sw-proj__title"><span>{project.name}</span></h3>
        <p className="sw-proj__lead">{project.oneLiner}</p>
        <p className="sw-proj__desc">{project.description}</p>

        <dl className="sw-stats">
          {stats.map((stat, k) => <Stat key={stat.label} stat={stat} k={k} />)}
        </dl>

        <ul className="sw-chips" aria-label={`${project.name} stack`}>
          {project.stack.map((item, k) => <li key={item} style={{ '--k': k } as CSSProperties}>{item}</li>)}
        </ul>

        <div className="sw-proj__links">
          {project.live && <LinkButton href={project.live.href} label={project.live.label} kind="live" />}
          {project.repo && <LinkButton href={project.repo.href} label={project.repo.label} kind="repo" />}
          {!project.repo && project.repoNote && (
            <span className="sw-lock"><Lock />{project.repoNote}</span>
          )}
          <span className="sw-proj__role">{project.role}</span>
        </div>
      </article>
      <ProjectMedia project={project} />
    </li>
  );
}

/** Active-project state, stat count-up, HUD ticks and focus handling for the pinned track. */
function useTrack() {
  const trackRef = useRef<HTMLDivElement>(null);
  const smooth = useSmoothScroll();
  const geo = useRef({ pinned: false, top: 0, travel: 1 });

  const goTo = (i: number, quick = false) => {
    const track = trackRef.current;
    if (!track) return;
    const { pinned, top, travel } = geo.current;
    let y: number;
    if (pinned) {
      y = top + ((i + 0.5) / COUNT) * travel;
    } else {
      const item = track.querySelectorAll<HTMLElement>('.sw-proj')[i];
      if (!item) return;
      y = item.getBoundingClientRect().top + window.scrollY - 72;
    }
    const lenis = smooth?.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (lenis) lenis.scrollTo(y, { duration: quick ? 0.6 : 1.4 });
    else window.scrollTo({ top: y, behavior: reduced || quick ? 'auto' : 'smooth' });
  };

  const onFocusProject = (i: number) => {
    const track = trackRef.current;
    if (!track || !geo.current.pinned || Number(track.dataset.active) === i) return;
    goTo(i, true);
  };

  useEffect(() => {
    const track = trackRef.current;
    const stage = track?.querySelector<HTMLElement>('.sw3d__stage');
    if (!track || !stage) return;
    const items = Array.from(track.querySelectorAll<HTMLElement>('.sw-proj'));
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0, measureFrame = 0, active = -1;
    const counters = new Map<HTMLElement, number>();

    const countUp = (item: HTMLElement) => {
      if (reduced.matches) return;
      item.querySelectorAll<HTMLElement>('[data-count]').forEach((el, k) => {
        const node = el.firstChild as Text | null;
        const target = Number(el.dataset.count);
        if (!node || !Number.isFinite(target)) return;
        cancelAnimationFrame(counters.get(el) ?? 0);
        const start = performance.now() + 260 + k * 90;
        const duration = target > 100 ? 1300 : 900;
        node.data = '0';
        const step = (now: number) => {
          const t = Math.min(1, Math.max(0, (now - start) / duration));
          const eased = 1 - Math.pow(1 - t, 4);
          // Write the text node (characterData), so StoryMotion's childList observer is not triggered.
          node.data = String(Math.round(target * eased));
          if (t < 1) counters.set(el, requestAnimationFrame(step)); else counters.delete(el);
        };
        counters.set(el, requestAnimationFrame(step));
      });
    };

    // Text is hidden while the camera is mid fly-through (FLIGHT_OUT before → FLIGHT_IN after a project boundary), so
    // the outgoing scene can sweep across the column without fighting the copy; the next reveal starts as the camera
    // settles. Ticks, veil side and accent still follow the segment.
    let shown = -2, entering = false;
    const setActive = (next: number, flying: boolean, late: boolean) => {
      const show = flying ? -1 : next;
      if (next === active && show === shown && late === entering) return;
      const segChanged = next !== active;
      active = next; shown = show; entering = late;
      if (segChanged) {
        track.dataset.active = String(next);
        track.style.setProperty('--sw-active', String(next));
        track.style.setProperty('--sw-accent', storyProjects[next].accent ?? '#0a0c0e');
        track.querySelectorAll<HTMLElement>('.sw3d__tick').forEach((tick, i) => {
          if (i === next) tick.setAttribute('aria-current', 'step'); else tick.removeAttribute('aria-current');
        });
      }
      items.forEach((item, i) => {
        // Inactive projects stay in the accessibility tree (real content); CSS only fades them and turns off pointer events.
        const state = i === show ? 'active' : i < next ? 'before' : i > next ? 'after' : late ? 'after' : 'before';
        if (item.dataset.state === state) return;
        item.dataset.state = state;
        if (state === 'active') countUp(item);
      });
    };

    const update = () => {
      frame = 0;
      const { pinned, top, travel } = geo.current;
      if (!pinned) return;
      const p = Math.min(1, Math.max(0, (window.scrollY - top) / travel));
      const seg = p * COUNT;
      const next = Math.min(COUNT - 1, Math.floor(seg));
      const frac = seg - next;
      const flying = (next > 0 && frac < FLIGHT_IN) || (next < COUNT - 1 && frac > 1 - FLIGHT_OUT);
      setActive(next, flying, frac < 0.5);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };

    // Fallback cards: count up once when a card scrolls into view.
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting || geo.current.pinned) continue;
        io.unobserve(entry.target);
        (entry.target as HTMLElement).dataset.state = 'seen';
        countUp(entry.target as HTMLElement);
      }
    }, { threshold: 0.35 });

    const measure = () => {
      measureFrame = 0;
      const pinned = getComputedStyle(stage).position === 'sticky';
      const rect = track.getBoundingClientRect();
      const wasPinned = geo.current.pinned;
      geo.current = { pinned, top: rect.top + window.scrollY, travel: Math.max(1, rect.height - window.innerHeight) };
      track.dataset.mode = pinned ? 'pinned' : 'cards';
      if (pinned) {
        io.disconnect();
        update();
      } else {
        if (wasPinned || active === -1) {
          active = -1; shown = -2;
          // Reduced motion: everything final at once. Otherwise reveal + count up when a card enters.
          items.forEach((item) => {
            item.dataset.state = reduced.matches ? 'seen' : 'static';
            if (!reduced.matches) io.observe(item);
          });
          track.querySelectorAll('.sw3d__tick').forEach((tick) => tick.removeAttribute('aria-current'));
        }
      }
    };
    const scheduleMeasure = () => { if (!measureFrame) measureFrame = requestAnimationFrame(measure); };

    measure();
    const ro = new ResizeObserver(scheduleMeasure);
    ro.observe(track);
    ro.observe(document.body);
    // data-sw3d flips to "off" after the capability check: the layout changes from pinned to cards.
    const mo = new MutationObserver(scheduleMeasure);
    mo.observe(track, { attributes: true, attributeFilter: ['data-sw3d'] });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', scheduleMeasure);
    reduced.addEventListener('change', scheduleMeasure);
    return () => {
      cancelAnimationFrame(frame); cancelAnimationFrame(measureFrame);
      counters.forEach((id) => cancelAnimationFrame(id));
      ro.disconnect(); mo.disconnect(); io.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', scheduleMeasure);
      reduced.removeEventListener('change', scheduleMeasure);
    };
  }, []);

  return { trackRef, goTo, onFocusProject };
}

export default function SoftwareSection() {
  const { trackRef, goTo, onFocusProject } = useTrack();

  return (
    <section className="story-section story-section--software" id="story-software" data-scene aria-labelledby="story-software-title">
      <div className="sw-intro" data-scene>
        <div className="lab-grid lab-grid--light" aria-hidden="true" />
        <span className="sw-intro__ghost" aria-hidden="true">{pad(COUNT)}</span>
        <div className="sw-intro__iris" aria-hidden="true"><span /></div>

        <div className="sw-intro__head">
          <p className="sw-label"><span className="sw-label__index">01</span>— Software Projects</p>
          <h2 id="story-software-title" className="sw-heading" data-reveal="lines">
            <span className="line"><span className="sw-hl">Things I</span></span>
            <span className="line"><span className="sw-hl">built.</span></span>
          </h2>
          <p className="sw-intro__lede" data-reveal="rise" data-delay="200">
            Five projects from 2026, from an application cockpit for pupils to my own AI assistant. Real screenshots, real stacks.
          </p>
        </div>

        <nav className="sw-contents" aria-label="Software projects">
          <ol data-reveal="stagger" data-delay="260">
            {storyProjects.map((project, i) => (
              <li key={project.slug} style={{ '--accent': project.accent } as CSSProperties}>
                <a href={`#story-software-${project.slug}`} onClick={(event) => { event.preventDefault(); goTo(i); }}>
                  <span className="sw-contents__num">{project.index}</span>
                  <span className="sw-contents__name">{project.name}</span>
                  <span className="sw-contents__kind">{project.kind}</span>
                </a>
              </li>
            ))}
          </ol>
          <p className="sw-contents__cue" aria-hidden="true"><span>Scroll to fly through</span><i /></p>
        </nav>
      </div>

      <div
        ref={trackRef}
        className="sw3d"
        data-sw3d-track
        data-scene
        data-active="0"
        style={{ '--sw-count': COUNT, '--sw-accent': storyProjects[0].accent } as CSSProperties}
      >
        <div className="sw3d__stage">
          <div className="sw3d__paper" aria-hidden="true"><div className="lab-grid lab-grid--light" /></div>
          <SoftwareCanvas />
          <div className="sw3d__veil" aria-hidden="true" />

          <ol className="sw3d__list" aria-label="Software projects in detail">
            {storyProjects.map((project, order) => (
              <Project key={project.slug} project={project} order={order} onFocusProject={onFocusProject} />
            ))}
          </ol>

          <div className="sw3d__hud">
            <p className="sw3d__count" aria-hidden="true">
              <span className="sw3d__count-roll">
                {storyProjects.map((project) => <span key={project.slug}>{project.index}</span>)}
              </span>
              <span className="sw3d__count-of">/ {pad(COUNT)}</span>
            </p>
            <ol className="sw3d__ticks" aria-label="Jump to project">
              {storyProjects.map((project, i) => (
                <li key={project.slug} style={{ '--accent': project.accent } as CSSProperties}>
                  <button type="button" className="sw3d__tick" aria-current={i === 0 ? 'step' : undefined} onClick={() => goTo(i)}>
                    <span className="sw3d__tick-num">{project.index}</span>
                    <span className="sw3d__tick-name">{project.name}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
