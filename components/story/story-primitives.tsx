// Small building blocks for the /panat scroll story. Server components – the motion is wired by <StoryMotion />
// (components/story/story-motion.tsx) through data attributes, styles live in styles/story-motion.css.
//
// ─── Attribute cheat sheet (works on any element inside `.story`) ────────────────────────────────────────
//   <p data-reveal="rise">…</p>                     fade + rise 48px (default look for copy)
//   <div data-reveal="wipe">…</div>                 clip-path wipe left → right
//   <figure data-reveal="mask">…<img/></figure>     diagonal clip-path opening, the img settles from 1.18×
//   <figure data-reveal="mask" data-shape="circle"> same, but a circle grows from the centre
//   <p data-reveal="blur">…</p>                     unblurs + fades (plain fade on mobile)
//   <h2 data-reveal="lines"><span className="line">One</span><span className="line">Two</span></h2>
//                                                   each .line slides up out of its own mask, 90ms apart
//   <ul data-reveal="stagger"><li/>…</ul>           direct children rise one after another, 70ms apart
//   data-delay="120"                                extra delay in ms (any reveal)
//   Reveals are one-shot (class `is-in`) and only animate opacity / clip-path / `translate` / `scale` / filter,
//   so you may still use `transform` yourself – but not those individual properties on a revealed element.
//   Content is only hidden when JS runs and motion is allowed.
//
//   <div data-parallax="0.15">…</div>              drifts slower than the page (negative = faster), half strength
//                                                   on mobile, off with reduced motion
//   <a data-magnetic>…</a>                          follows the pointer a little (fine pointers only)
//   <article data-tilt>…</article>                  3D tilt on hover (fine pointers only)
//   These three own `transform` (one composed rule) – combine freely with any data-reveal, but don't set your
//   own transform on the same element.
//
// ─── Pinned scenes ───────────────────────────────────────────────────────────────────────────────────────
//   <div className="story-pin" data-scene style={{ '--pin-h': '300lvh' } as CSSProperties}>
//     <div className="story-pin__sticky">…drive transforms with var(--progress-pin)…</div>
//   </div>
//   Vars written on the data-scene element (inherited by children, all 0 → 1):
//     --progress      top of element enters at the viewport bottom → bottom leaves at the top
//     --progress-in   top enters at the viewport bottom → top reaches the viewport top
//     --progress-pin  sticky travel: top reaches viewport top → bottom reaches viewport bottom
//   plus data-scene-state="before|active|after". With reduced motion all three are fixed at 1 (final state),
//   so design the 1-state to show everything. Pins are capped at 200lvh on mobile and collapse to auto
//   height with reduced motion. Example: `transform: translateX(calc(var(--progress-pin, 0) * -60%));`
//   Ranges: `--a: clamp(0, (var(--progress-pin, 0) - .2) / .4, 1);` maps .2–.6 to 0–1.
import Image from 'next/image';
import type { CSSProperties, ReactNode } from 'react';

const cx = (...names: Array<string | false | undefined>) => names.filter(Boolean).join(' ');

/**
 * Mono micro label in the alche look, e.g. "— Projects".
 * @example <StoryLabel>Projects</StoryLabel>
 * @example <StoryLabel index="01" dash={false}>WendApply</StoryLabel>   // "01  WendApply"
 */
export function StoryLabel({ children, index, dash = true, className }: { children: ReactNode; index?: string; dash?: boolean; className?: string }) {
  return (
    <p className={cx('story-label', className)}>
      {index && <span className="story-label__index">{index}</span>}
      {dash && <span className="story-label__dash" aria-hidden="true">—</span>}
      {children}
    </p>
  );
}

/**
 * Section heading: mono micro label + huge sans title set on black highlight blocks (one block per line),
 * revealed line by line. Pass `lines` to control the breaks (each entry becomes one black block).
 * @example
 * <SectionHeading id="story-software-title" label="Software Projects" lines={['Five things', 'I built.']} />
 * @example
 * <SectionHeading id="story-example-title" label="Example" title="A sub heading" size="m" as="h3" />
 */
export function SectionHeading({ id, label, title, lines, index, size = 'l', as: Tag = 'h2', className }: {
  id: string;
  label?: string;
  title?: string;
  lines?: string[];
  index?: string;
  size?: 'xl' | 'l' | 'm';
  as?: 'h2' | 'h3';
  className?: string;
}) {
  const parts = lines ?? (title ? [title] : []);
  return (
    <header className={cx('story-heading', `story-heading--${size}`, className)}>
      {label && <StoryLabel index={index}>{label}</StoryLabel>}
      <Tag id={id} className="story-heading__title" data-reveal="lines">
        {parts.map((line, i) => (
          <span key={i} className="line">{line}{i < parts.length - 1 ? ' ' : ''}</span>
        ))}
      </Tag>
    </header>
  );
}

/**
 * Image frame with a clip-path reveal, corner plus marks and an optional black caption chip.
 * The image is lazy (next/image) and settles from 1.18× while the frame opens.
 * @example
 * <StoryFrame src="/story/projects/wendapply.webp" alt="WendApply dashboard" width={1600} height={1000}
 *   sizes="(max-width: 760px) 100vw, 60vw" caption="WendApply — dashboard" parallax={0.08} />
 * @example <StoryFrame … reveal="wipe" shape="circle" tilt />
 */
export function StoryFrame({ src, alt, width, height, sizes = '(max-width: 760px) 100vw, 50vw', caption, reveal = 'mask', shape, parallax, tilt, priority, className, style }: {
  src: string;
  alt: string;
  width: number;
  height: number;
  sizes?: string;
  caption?: string;
  reveal?: 'mask' | 'wipe' | 'blur' | 'rise';
  shape?: 'circle';
  parallax?: number;
  tilt?: boolean;
  priority?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const frame = (
    <figure
      className={cx('story-frame', className)}
      data-reveal={reveal}
      data-shape={shape}
      data-tilt={tilt ? '' : undefined}
      style={parallax ? undefined : style}
    >
      <span className="story-frame__marks" aria-hidden="true" />
      <Image src={src} alt={alt} width={width} height={height} sizes={sizes} priority={priority} loading={priority ? undefined : 'lazy'} />
      {caption && <figcaption className="story-frame__caption">{caption}</figcaption>}
    </figure>
  );
  // Parallax goes on a wrapper so the drift does not move the clip-path mask with it.
  return parallax ? <div className="story-frame-wrap" data-parallax={String(parallax)} style={style}>{frame}</div> : frame;
}

/**
 * The one iridescent accent (same gradient family as the P stem in the quote). Decorative.
 * `grow` lets it draw in with a wipe reveal; `orientation` picks a bar or a stem.
 * @example <StoryIris />                                     // thin horizontal bar, wipes in
 * @example <StoryIris orientation="vertical" className="my-stem" />
 */
export function StoryIris({ orientation = 'horizontal', grow = true, className }: { orientation?: 'horizontal' | 'vertical'; grow?: boolean; className?: string }) {
  return <span className={cx('story-iris', `story-iris--${orientation}`, className)} data-reveal={grow ? 'wipe' : undefined} aria-hidden="true" />;
}

/**
 * CSS-only infinite marquee. `speed` = seconds per loop (lower = faster). Pauses on hover and while off screen,
 * static with reduced motion. Screen readers get the items once.
 * @example <StoryMarquee items={['WendApply', 'Grenadier Trainer', 'Alfred']} speed={40} />
 * @example <StoryMarquee items={['Founder', 'CEO']} tone="outline" reverse separator="+" />
 */
export function StoryMarquee({ items, speed = 40, reverse, tone = 'block', separator = '—', label, className }: {
  items: string[];
  speed?: number;
  reverse?: boolean;
  tone?: 'block' | 'outline' | 'plain';
  separator?: string;
  label?: string;
  className?: string;
}) {
  // Each half holds the items twice so one half is wider than the viewport for short lists.
  const half = [...items, ...items];
  const run = (copy: number) => (
    <div className="story-marquee__half" key={copy}>
      {half.map((item, i) => (
        <span className="story-marquee__item" key={i}>
          <span className="story-marquee__text">{item}</span>
          <span className="story-marquee__sep">{separator}</span>
        </span>
      ))}
    </div>
  );
  return (
    <div
      className={cx('story-marquee', `story-marquee--${tone}`, reverse && 'story-marquee--reverse', className)}
      style={{ '--marquee-duration': `${Math.max(8, speed)}s` } as CSSProperties}
    >
      <span className="visually-hidden">{label ?? items.join(', ')}</span>
      <div className="story-marquee__track" aria-hidden="true">
        {run(0)}
        {run(1)}
      </div>
    </div>
  );
}
