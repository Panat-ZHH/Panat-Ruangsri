'use client';
// Software Projects – first chapter of the /panat scroll story (owned by the software section builder).
// Layout: intro + hover-preview index list, then five stacked sticky project cards (pure CSS sticky,
// so it works without the motion JS). Motion contract attributes come from MOTION-STORY.md.
import Image from 'next/image';
import { useEffect, useRef } from 'react';
import { storyProjects, type StoryProject } from '@/data/story-projects';
import SoftwareCanvas from '@/components/story/software3d/software-canvas';

const SHOT_SIZES = '(max-width: 760px) 100vw, 58vw';
const PHONE_SIZES = '(max-width: 760px) 1px, 13vw';

function Arrow() {
  return (
    <svg className="sw-arrow" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M2 10 10 2M4 2h6v6" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

function LinkButton({ href, label, kind }: { href: string; label: string; kind: 'live' | 'repo' }) {
  return (
    <a className={`sw-btn sw-btn--${kind}`} href={href} target="_blank" rel="noopener noreferrer" data-magnetic>
      <span className="sw-btn__fill" aria-hidden="true" />
      <span className="sw-btn__kind">{kind === 'live' ? 'Live' : 'Code'}</span>
      <span className="sw-btn__label">{label}</span>
      <Arrow />
    </a>
  );
}

/** Cursor-following preview for the index list (fine pointers only; hidden by CSS elsewhere). */
function useHoverPreview() {
  const listRef = useRef<HTMLOListElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = listRef.current;
    const preview = previewRef.current;
    if (!list || !preview || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    let frame = 0;
    let x = 0, y = 0, cx = 0, cy = 0;
    const tick = () => {
      cx += (x - cx) * 0.18;
      cy += (y - cy) * 0.18;
      preview.style.setProperty('--hx', `${cx.toFixed(1)}px`);
      preview.style.setProperty('--hy', `${cy.toFixed(1)}px`);
      preview.style.setProperty('--hr', `${Math.max(-8, Math.min(8, (x - cx) * 0.06)).toFixed(2)}deg`);
      frame = Math.abs(x - cx) + Math.abs(y - cy) > 0.3 ? requestAnimationFrame(tick) : 0;
    };
    const onMove = (event: PointerEvent) => {
      const bounds = list.getBoundingClientRect();
      x = event.clientX - bounds.left;
      y = event.clientY - bounds.top;
      const row = (event.target as HTMLElement).closest<HTMLElement>('[data-row]');
      if (row) preview.dataset.active = row.dataset.row;
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const onEnter = (event: PointerEvent) => {
      const bounds = list.getBoundingClientRect();
      cx = x = event.clientX - bounds.left;
      cy = y = event.clientY - bounds.top;
      preview.dataset.visible = 'true';
    };
    const onLeave = () => { preview.dataset.visible = 'false'; };
    list.addEventListener('pointermove', onMove, { passive: true });
    list.addEventListener('pointerenter', onEnter);
    list.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      list.removeEventListener('pointermove', onMove);
      list.removeEventListener('pointerenter', onEnter);
      list.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return { listRef, previewRef };
}

function ProjectCard({ project, order }: { project: StoryProject; order: number }) {
  const titleId = `story-software-${project.slug}-title`;
  return (
    <li className="sw-card" id={`story-software-${project.slug}`} style={{ '--n': order } as React.CSSProperties}>
      <article className="sw-card__inner" aria-labelledby={titleId}>
        <div className="sw-card__grid lab-grid lab-grid--light" aria-hidden="true" />
        <header className="sw-card__tab">
          <span className="sw-card__tab-index">{project.index}</span>
          <span>{project.kind}</span>
          <span className="sw-card__tab-rule" aria-hidden="true" />
          <span>{project.year}</span>
          <span className="sw-card__tab-of">{project.index} / 05</span>
        </header>

        <div className="sw-card__body">
          <div className="sw-card__text">
            <span className="sw-card__num" aria-hidden="true">{project.index}</span>
            <h3 id={titleId} className="sw-card__title" data-reveal="wipe">
              <span>{project.name}</span>
            </h3>
            <p className="sw-card__lead" data-reveal="rise" data-delay="120">{project.oneLiner}</p>
            <p className="sw-card__desc" data-reveal="rise" data-delay="200">{project.description}</p>

            <dl className="sw-card__meta" data-reveal="rise" data-delay="260">
              <div><dt>Year</dt><dd>{project.year}</dd></div>
              <div><dt>Role</dt><dd>{project.role}</dd></div>
            </dl>

            <ul className="sw-chips" aria-label={`${project.name} stack`} data-reveal="stagger" data-delay="300">
              {project.stack.map((item) => <li key={item}>{item}</li>)}
            </ul>

            <div className="sw-card__links">
              {project.live && <LinkButton href={project.live.href} label={project.live.label} kind="live" />}
              {project.repo && <LinkButton href={project.repo.href} label={project.repo.label} kind="repo" />}
              {!project.repo && project.repoNote && (
                <span className="sw-lock">
                  <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 5.5V4a2.5 2.5 0 0 1 5 0v1.5M2.5 5.5h7v5h-7z" fill="none" stroke="currentColor" strokeWidth="1.1" /></svg>
                  {project.repoNote}
                </span>
              )}
            </div>
          </div>

          <figure className={`sw-card__media${project.alt ? ' has-alt' : ''}`}>
            <div className="sw-frame" data-tilt>
              <div className="sw-frame__bar" aria-hidden="true">
                <i /><i /><i />
                <span>{project.live ? project.live.href.replace(/^https:\/\/(www\.)?/, '') : `${project.slug} · demo data`}</span>
              </div>
              <div className="sw-frame__view" data-reveal="mask">
                <Image className="sw-frame__img" src={project.shot.src} width={project.shot.width} height={project.shot.height} alt={project.shot.alt} sizes={SHOT_SIZES} loading="lazy" />
                {project.alt && (
                  <Image className="sw-frame__img sw-frame__img--alt" src={project.alt.src} width={project.alt.width} height={project.alt.height} alt={project.alt.alt} sizes={SHOT_SIZES} loading="lazy" />
                )}
              </div>
            </div>
            {project.phone && (
              <div className="sw-phone" data-parallax="0.08" aria-hidden="true">
                <div className="sw-phone__screen" data-reveal="mask" data-delay="260">
                  <Image src={project.phone.src} width={project.phone.width} height={project.phone.height} alt="" sizes={PHONE_SIZES} loading="lazy" />
                </div>
              </div>
            )}
            <figcaption className="sw-card__cap">
              <span>Fig. {project.index}</span>
              {project.alt ? <span className="sw-card__hint">Hover for a second view</span> : <span>{project.name}</span>}
            </figcaption>
          </figure>
        </div>
      </article>
    </li>
  );
}

export default function SoftwareSection() {
  const { listRef, previewRef } = useHoverPreview();

  return (
    <section className="story-section story-section--software" id="story-software" data-scene aria-labelledby="story-software-title">
      <div className="sw-intro">
        <div className="lab-grid lab-grid--light" aria-hidden="true" />
        <div className="sw-intro__iris" aria-hidden="true"><span /></div>

        <p className="sw-label"><span className="sw-label__index">01</span>— Software Projects</p>
        <h2 id="story-software-title" className="sw-heading" data-reveal="lines">
          <span className="line"><span className="sw-hl">Things I</span></span>
          <span className="line"><span className="sw-hl">built.</span></span>
        </h2>
        <p className="sw-intro__lede" data-reveal="rise" data-delay="200">
          Five projects from 2026, from an application cockpit for pupils to my own AI assistant. Real screenshots, real stacks.
        </p>

        <div className="sw-index">
          <ol ref={listRef} className="sw-index__list" data-reveal="stagger">
            {storyProjects.map((project) => (
              <li key={project.slug}>
                <a href={`#story-software-${project.slug}`} data-row={project.slug}>
                  <span className="sw-index__num">{project.index}</span>
                  <span className="sw-index__name">{project.name}</span>
                  <span className="sw-index__kind">{project.kind}</span>
                  <span className="sw-index__year">{project.year}</span>
                  <Arrow />
                </a>
              </li>
            ))}
          </ol>
          <div ref={previewRef} className="sw-preview" data-visible="false" data-active={storyProjects[0].slug} aria-hidden="true">
            {storyProjects.map((project) => (
              <Image key={project.slug} data-slug={project.slug} src={project.shot.src} width={project.shot.width} height={project.shot.height} alt="" sizes="360px" loading="lazy" />
            ))}
          </div>
        </div>
      </div>

      {/* PHASE 3 SCAFFOLD: temporary 3D track so scene helpers can preview their scene. The section helper replaces this. */}
      <div className="sw3d-track" data-sw3d-track data-scene style={{ position: 'relative', height: `${storyProjects.length * 180}lvh` }}>
        <div className="sw3d-stage" style={{ position: 'sticky', top: 0, height: '100lvh' }}>
          <SoftwareCanvas />
        </div>
      </div>

      <ol className="sw-stack" aria-label="Software projects">
        {storyProjects.map((project, order) => <ProjectCard key={project.slug} project={project} order={order} />)}
      </ol>
    </section>
  );
}
