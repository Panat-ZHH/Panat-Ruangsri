'use client';
// Software Projects – first chapter of the /panat scroll story (phase 4 overview layer, owned by p4-software).
//
// Look: dark void (#07080b), white type, one accent per project. NO paper grid in this chapter.
// Layout
//   1. .sw-intro – opener: huge "Things I built." on the dark, an asymmetric numbered index on the right.
//   2. .sw3d[data-sw3d-track][data-scene] – 5 × 125lvh track (phase 5: was 180lvh) with a sticky 100lvh stage: the WebGL canvas
//      (SoftwareCanvas, flies from scene to scene, untouched here) behind a DOM overview per project:
//      huge name, one line, 2–3 facts, max 5 mono chips, live / repo link or a private badge, credit.
//      Project i is active while --progress-pin · 5 ∈ [i, i + 1] (same maths as the engine). The overview is
//      hidden during the camera fly-through around each boundary.
//   3. 2D fallback: when the canvas sets data-sw3d="off" (mobile, coarse pointer, reduced motion, no WebGL …)
//      or the media query says no pinning, the same DOM renders as five dark stacked spreads.
import Image from 'next/image';
import { useEffect, useRef, type CSSProperties, type RefObject } from 'react';
import { storyProjects, type StoryProject } from '@/data/story-projects';
import SoftwareCanvas from '@/components/story/software3d/software-canvas';
import { useSmoothScroll } from '@/components/smooth-scroll';

const COUNT = storyProjects.length;
/** Fly-through window (in project segments) around each boundary where no project text is shown; matches the
 *  engine rail, whose flight spans ±0.21 around the boundary (HOLD 0.58). */
const FLIGHT_OUT = 0.1;
const FLIGHT_IN = 0.08;
/** Soft-snap rests on the pinned track (components/soft-snap.tsx): the centre of each project's camera HOLD
 *  (engine rail: hold spans segment i + .22 … i + .78), where name, line and facts are fully revealed. Only set while
 *  the track is pinned – the stacked spreads are taller than the viewport too, so fractions there would be arbitrary. */
const SNAP_RESTS = storyProjects.map((_, i) => ((i + 0.5) / COUNT).toFixed(2)).join(',');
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

function LinkOut({ href, label, kind }: { href: string; label: string; kind: 'live' | 'repo' }) {
  return (
    <a className={`sw-link sw-link--${kind}`} href={href} target="_blank" rel="noopener noreferrer">
      <span className="sw-link__kind">{kind === 'live' ? 'Live' : 'Code'}</span>
      <span className="sw-link__label">{label}</span>
      <Arrow />
      <span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  );
}

function ProjectMedia({ project }: { project: StoryProject }) {
  const host = project.live ? project.live.href.replace(/^https:\/\/(www\.)?/, '') : `${project.slug} · demo data`;
  return (
    <figure className="sw-media" aria-hidden="true">
      <span className="sw-media__ghost">{project.index}</span>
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
    </figure>
  );
}

function Project({ project, order, onFocusProject }: { project: StoryProject; order: number; onFocusProject: (i: number) => void }) {
  const titleId = `story-software-${project.slug}-title`;
  const { overview } = project;
  return (
    <li
      className="sw-proj"
      id={`story-software-${project.slug}`}
      data-side={order % 2 === 0 ? 'left' : 'right'}
      data-state={order === 0 ? 'active' : 'after'}
      style={{ '--i': order, '--accent': project.accent ?? '#f2f2ee', '--chars': Math.max(...overview.nameLines.map((line) => line.length)) } as CSSProperties}
      onFocus={() => onFocusProject(order)}
    >
      <article className="sw-proj__text" aria-labelledby={titleId}>
        <p className="sw-proj__kicker">
          <span className="sw-proj__index">{project.index}</span>
          <span>{project.kind}</span>
        </p>
        <h3 id={titleId} className="sw-proj__name">
          {overview.nameLines.map((line, k) => (
            <span key={line} className="sw-proj__name-line" style={{ '--k': k } as CSSProperties}>
              <span>{line}</span>{k < overview.nameLines.length - 1 ? ' ' : ''}
            </span>
          ))}
        </h3>
        {overview.credit && <p className="sw-proj__credit">{overview.credit}</p>}
        <p className="sw-proj__line">{overview.line}</p>

        <dl className="sw-facts">
          {overview.facts.map((fact, k) => (
            <div key={fact.label} className="sw-fact" style={{ '--k': k } as CSSProperties}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>

        <ul className="sw-chips" aria-label={`${project.name} stack`}>
          {overview.chips.slice(0, 5).map((item, k) => <li key={item} style={{ '--k': k } as CSSProperties}>{item}</li>)}
        </ul>

        <div className="sw-proj__links">
          {project.live && <LinkOut href={project.live.href} label={project.live.label} kind="live" />}
          {project.repo && <LinkOut href={project.repo.href} label={project.repo.label} kind="repo" />}
          {!project.repo && project.repoNote && (
            <span className="sw-lock"><Lock />{project.repoNote}</span>
          )}
          {overview.note && <span className="sw-proj__note">{overview.note}</span>}
        </div>
      </article>
      <ProjectMedia project={project} />
    </li>
  );
}

/** Active-project state, HUD ticks and focus handling for the pinned track. */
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

    // Fallback spreads: reveal once when a spread scrolls into view.
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting || geo.current.pinned) continue;
        io.unobserve(entry.target);
        (entry.target as HTMLElement).dataset.state = 'seen';
      }
    }, { threshold: 0.2 });
    // The hidden spreads are clip-path'ed to zero area, which native lazy-loading treats as "not visible",
    // so their screenshots would only start downloading after the reveal (empty device frames on mobile).
    // Start them ~1.5 viewports ahead instead.
    const preload = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        preload.unobserve(entry.target);
        entry.target.querySelectorAll('img[loading="lazy"]').forEach((img) => { (img as HTMLImageElement).loading = 'eager'; });
      }
    }, { rootMargin: '150% 0px' });

    const measure = () => {
      measureFrame = 0;
      const pinned = getComputedStyle(stage).position === 'sticky';
      const rect = track.getBoundingClientRect();
      const wasPinned = geo.current.pinned;
      geo.current = { pinned, top: rect.top + window.scrollY, travel: Math.max(1, rect.height - window.innerHeight) };
      track.dataset.mode = pinned ? 'pinned' : 'cards';
      if (pinned) track.dataset.snapPin = SNAP_RESTS; else delete track.dataset.snapPin;
      if (pinned) {
        io.disconnect();
        update();
      } else {
        if (wasPinned || active === -1) {
          active = -1; shown = -2;
          // Reduced motion: everything final at once. Otherwise reveal when a spread enters.
          items.forEach((item) => {
            item.dataset.state = reduced.matches ? 'seen' : 'static';
            if (!reduced.matches) { io.observe(item); preload.observe(item); }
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
      ro.disconnect(); mo.disconnect(); io.disconnect(); preload.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', scheduleMeasure);
      reduced.removeEventListener('change', scheduleMeasure);
    };
  }, []);

  return { trackRef, goTo, onFocusProject };
}

/** Phase 5: measured size for the giant project names, so they always fit – never clipped at the right edge of the
 *  viewport (pinned: the name may spill ≤ 10 % past its column, but stays inside the safe margins) and never taller than
 *  the pinned column (the whole overview must fit between the top and bottom safe areas). Re-measures on resize and
 *  once the web fonts are ready. Writes --name (px) on each .sw-proj__name; CSS keeps a fluid fallback without JS. */
function useNameFit(trackRef: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const items = Array.from(track.querySelectorAll<HTMLElement>('.sw-proj'));
    let frame = 0;
    const fit = () => {
      frame = 0;
      const vw = window.innerWidth, vh = window.innerHeight;
      const pinned = track.dataset.mode === 'pinned';
      const pad = parseFloat(getComputedStyle(track.closest('.story-section--software') ?? track).getPropertyValue('--sw-pad')) || 24;
      const cap = pinned ? Math.min(190, Math.max(64, Math.min(vw * 0.11, vh * 0.185))) : Math.min(150, Math.max(56, vw * 0.08));
      for (const item of items) {
        const text = item.querySelector<HTMLElement>('.sw-proj__text');
        const name = item.querySelector<HTMLElement>('.sw-proj__name');
        if (!text || !name) continue;
        name.style.setProperty('--name', '100px');
        const lines = Array.from(name.querySelectorAll<HTMLElement>('.sw-proj__name-line'));
        // scrollWidth of the line box = glyph run + its own side padding (which covers overhanging glyphs).
        const widest = Math.max(...lines.map((line) => line.scrollWidth));
        if (!widest) continue;
        const column = text.clientWidth;
        const avail = pinned ? Math.min(column * 1.1, vw - pad * 2) : Math.min(column, vw - pad * 2);
        let size = Math.max(28, Math.min(cap, (avail / widest) * 100));
        name.style.setProperty('--name', `${size.toFixed(2)}px`);
        if (pinned) {
          // Vertical: the column is a fixed-height flex box; shrink the name until the whole overview fits.
          for (let pass = 0; pass < 4; pass++) {
            // Layout extent of the copy (offsets ignore the entering/leaving translates); keep 12px breathing room.
            const kids = Array.from(text.children) as HTMLElement[];
            const top = Math.min(...kids.map((k) => k.offsetTop));
            const bottom = Math.max(...kids.map((k) => k.offsetTop + k.offsetHeight));
            const excess = bottom - top - text.clientHeight + 12;
            if (excess <= 0 || size <= 40) break;
            const h = name.offsetHeight;
            size = Math.max(40, size * Math.max(0.45, (h - excess - 2) / h));
            name.style.setProperty('--name', `${size.toFixed(2)}px`);
          }
        }
      }
    };
    const queue = () => { if (!frame) frame = requestAnimationFrame(fit); };
    fit();
    const ro = new ResizeObserver(queue);
    ro.observe(track);
    const mo = new MutationObserver(queue);
    mo.observe(track, { attributes: true, attributeFilter: ['data-mode'] });
    document.fonts?.ready.then(queue).catch(() => {});
    window.addEventListener('resize', queue);
    return () => { ro.disconnect(); mo.disconnect(); window.removeEventListener('resize', queue); if (frame) cancelAnimationFrame(frame); };
  }, [trackRef]);
}

export default function SoftwareSection() {
  const { trackRef, goTo, onFocusProject } = useTrack();
  useNameFit(trackRef);

  return (
    <section className="story-section story-section--software" id="story-software" data-chapter="software" data-scene aria-labelledby="story-software-title">
      <div className="sw-intro" data-scene data-snap>
        <div className="sw-void" aria-hidden="true" />
        <span className="sw-intro__ghost" aria-hidden="true" data-clip-ok="">{pad(COUNT)}</span>

        <div className="sw-intro__head">
          <h2 id="story-software-title" className="sw-heading" data-reveal="lines">
            <span className="line"><span>Things I</span></span>
            <span className="line"><span>built.</span></span>
          </h2>
          <p className="sw-intro__lede" data-reveal="rise" data-delay="200">
            Five projects from 2026, from an application cockpit for pupils to my own AI assistant.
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
          <p className="sw-contents__cue" aria-hidden="true"><i /><span>Scroll to fly through</span></p>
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
          <div className="sw3d__paper" aria-hidden="true"><div className="sw-void" /></div>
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
