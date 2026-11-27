// Full-bleed chapter band between the story sections. Pinned scene driven by --progress-pin (see story-motion.tsx):
// every variant runs enter (0–.4) → hold (.4–.6) → exit (.6–1) and hands back to the lab paper at the end.
//   wipe     – an iridescent stem sweeps across and wipes the giant index in, a second pass wipes it out
//   marquee  – two giant rows of the label run against each other with the scroll, the index opens from the centre
//   mask     – a black iris (with an iridescent rim) opens from the centre, then the paper closes back over it
//   split    – two black curtains close from the sides carrying both halves of the index, then part again
// Decorative (aria-hidden): every section has its own real <h2>.
export type StoryTransitionProps = { index: string; label: string; variant: 'wipe' | 'marquee' | 'mask' | 'split' };

function Index({ index }: { index: string }) {
  return <span className="story-transition__index">{index}</span>;
}

function Hud({ index, label }: { index: string; label: string }) {
  return (
    <div className="story-transition__hud">
      <span>— Chapter {index}</span>
      <span className="story-transition__hud-label">{label}</span>
      <span>Scroll ↓</span>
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

function Label({ label }: { label: string }) {
  return <span className="story-transition__label"><span>{label}</span></span>;
}

export default function StoryTransition({ index, label, variant }: StoryTransitionProps) {
  const row = Array.from({ length: 4 }, () => label);
  return (
    <div className={`story-transition story-transition--${variant} story-pin`} data-scene data-variant={variant} aria-hidden="true">
      <div className="story-pin__sticky story-transition__stage">
        <div className="lab-grid lab-grid--light" />
        <Hud index={index} label={label} />

        {variant === 'wipe' && (
          <>
            <div className="story-transition__wiped">
              <Index index={index} />
              <Label label={label} />
            </div>
            <div className="story-transition__sweep story-transition__sweep--in"><span className="story-transition__stem" /></div>
            <div className="story-transition__sweep story-transition__sweep--out"><span className="story-transition__stem" /></div>
          </>
        )}

        {variant === 'marquee' && (
          <>
            <div className="story-transition__rows">
              <div className="story-transition__row story-transition__row--block">
                {row.map((text, i) => <span key={i}>{text}</span>)}
              </div>
              <div className="story-transition__row story-transition__row--outline">
                {row.map((text, i) => <span key={i}>{text}</span>)}
              </div>
            </div>
            <div className="story-transition__centre">
              <Index index={index} />
              <span className="story-transition__underline" />
            </div>
          </>
        )}

        {variant === 'mask' && (
          <>
            <div className="story-transition__iris story-transition__iris--a" />
            <div className="story-transition__dark">
              <Index index={index} />
              <span className="story-transition__dark-label">{label}</span>
            </div>
            <div className="story-transition__iris story-transition__iris--b" />
            <div className="story-transition__paper">
              <div className="lab-grid lab-grid--light" />
              <Label label={label} />
            </div>
          </>
        )}

        {variant === 'split' && (
          <>
            <div className="story-transition__curtain story-transition__curtain--left">
              <div className="story-transition__half"><Index index={index} /></div>
            </div>
            <div className="story-transition__curtain story-transition__curtain--right">
              <div className="story-transition__half"><Index index={index} /></div>
            </div>
            <span className="story-transition__seam" />
            <div className="story-transition__split-label"><Label label={label} /></div>
          </>
        )}

        <Ruler />
      </div>
    </div>
  );
}
