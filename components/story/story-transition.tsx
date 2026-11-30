// Full-bleed chapter band between the story sections (phase 4). Pinned scene driven by --progress-pin
// (see story-motion.tsx): enter (0–.4) → hold (.4–.6) → exit (.6–1). Each variant hands over from the previous
// chapter's palette to the next one's and has its own motion language:
//   blinds  (01) quote paper → dark void. Mechanical: ten slats shut in a staggered zipper, iridescent edges glint
//                while they move; the void opens behind with an outlined index and drifts away into the stars.
//   collide (02) dark void → colour fields. Hard & snappy: the Wendico and WendApply fields slam in from opposite
//                edges in quantised steps, collide on the seam with a heavy index; the WendApply field clears in steps
//                and leaves the Wendico field (founder chapter background).
//   stamp   (03) colour field → cream/chili. Organic: a cream sheet springs up with a scalloped edge, a chili stamp
//                and stickers pop with overshoot, then pop away and leave the cream page (restaurant background).
// Decorative (aria-hidden): every section has its own real <h2>. Copy uses only facts from PLAN-PHASE4.md.
import type { CSSProperties } from 'react';

export type StoryTransitionProps = { index: string; label: string; variant: 'blinds' | 'collide' | 'stamp' };

const SLATS = 10;

/** Soft-snap rest per variant (fraction of the sticky travel, see components/soft-snap.tsx): the hold where index and
 *  label are fully in (--h is 1 over .42–.62). blinds: void copy fully open at .52, drift starts right after;
 *  collide: type slammed in at .4, WendApply field clears from .58; stamp: stickers settled at .54, pop away from .6. */
const SNAP_REST: Record<StoryTransitionProps['variant'], string> = { blinds: '.52', collide: '.5', stamp: '.57' };

function Hud({ index, label }: { index: string; label: string }) {
  return (
    <div className="story-transition__hud">
      <span>Chapter {index}</span>
      <span className="story-transition__hud-label">{label}</span>
    </div>
  );
}

function Ruler() {
  return (
    <div className="story-transition__ruler">
      <span className="story-transition__ruler-fill" />
    </div>
  );
}

const i = (n: number) => ({ '--i': n } as CSSProperties);

function Blinds({ index, label }: { index: string; label: string }) {
  return (
    <>
      <div className="st-blinds__paper">
        <span className="st-blinds__index">{index}</span>
      </div>
      <div className="st-blinds__slats">
        {Array.from({ length: SLATS }, (_, n) => <span key={n} className="st-blinds__slat" style={i(n)} />)}
      </div>
      <div className="st-blinds__void">
        <span className="st-stars" />
        <span className="st-blinds__ghost" aria-hidden="true" data-clip-ok="">{index}</span>
        <div className="st-blinds__copy">
          <span className="st-blinds__label">{label}</span>
        </div>
      </div>
    </>
  );
}

function Collide({ index, label }: { index: string; label: string }) {
  const words = label.toUpperCase().split(' ');
  return (
    <>
      <span className="st-stars" />
      <div className="st-collide__field st-collide__field--a"><span className="st-collide__name">Wendico</span></div>
      <div className="st-collide__field st-collide__field--b"><span className="st-collide__name">WendApply</span></div>
      <div className="st-collide__type">
        <span className="st-collide__index">{index}</span>
        <span className="st-collide__label">
          {words.map((w, n) => <span key={n} style={i(n)}>{w}</span>)}
        </span>
      </div>
      <span className="st-collide__bar" />
    </>
  );
}

function Stamp({ index, label }: { index: string; label: string }) {
  return (
    <>
      <div className="st-stamp__sheet"><span className="st-stamp__grain" /></div>
      <div className="st-stamp__stage">
        <span className="st-stamp__label">{label}</span>
        <span className="st-stamp__seal"><span>{index}</span><small>RebThai</small></span>
        <span className="st-stamp__sticker st-stamp__sticker--a">Andelfingen</span>
        <span className="st-stamp__sticker st-stamp__sticker--b">Food truck</span>
        <span className="st-stamp__sticker st-stamp__sticker--c">Catering</span>
      </div>
    </>
  );
}

export default function StoryTransition({ index, label, variant }: StoryTransitionProps) {
  return (
    <div className={`story-transition story-transition--${variant} story-pin`} data-scene data-variant={variant} data-snap-pin={SNAP_REST[variant]} aria-hidden="true">
      <div className="story-pin__sticky story-transition__stage">
        <Hud index={index} label={label} />
        {variant === 'blinds' && <Blinds index={index} label={label} />}
        {variant === 'collide' && <Collide index={index} label={label} />}
        {variant === 'stamp' && <Stamp index={index} label={label} />}
        <Ruler />
      </div>
    </div>
  );
}
