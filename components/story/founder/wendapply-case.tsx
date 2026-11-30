// WendApply case study (phase 5, helper p5-wendapply). Root id #story-wendapply, data-case="wendapply".
// Desktop (≥1000px wide, ≥600px tall, fine pointer, motion allowed): one pinned stage (340lvh, 5 beats of ~48lvh each),
// driven end to end by wendapply-director.tsx (--wa-* custom properties, no per-element scroll listeners):
//   1 intro (name + one-liner) → 2 who it is for (4 audiences light up in turn) → 3 the product in a browser + phone
//   frame, screens switching → 4 counters + timeline filling → 5 role/team/links while the logo's blue dot floods the
//   stage (the next chapter transition starts on that WendApply blue).
// Everything else (mobile, tablet, reduced motion, no JS): stacked, un-pinned layout with every beat fully visible.
// Facts: PLAN-PHASE5.md + research/STORY-FACTS.md only. Always credit Tim Biedermann.
import Image from 'next/image';
import FitText from '@/components/story/fit-text';
import WendApplyDevices from './wendapply-devices';
import WendApplyDirector from './wendapply-director';
import { WA_AUDIENCES, WA_LINKS, WA_SCREENS, WA_STACK, WA_STATS, WA_TIMELINE } from './wendapply-data';
import '@/styles/story-wendapply.css';

const BEATS = ['Intro', 'Who it is for', 'Product', 'Numbers', 'Team'];

export default function WendApplyCase() {
  return (
    <article className="story-case story-case--wendapply" id="story-wendapply" data-case="wendapply" aria-labelledby="story-wendapply-title">
      <div className="wa-pin">
        <div className="wa-stage" data-beat="0">
          <div className="wa-bg" aria-hidden="true">
            <span className="wa-bg__cols">{Array.from({ length: 13 }, (_, i) => <i key={i} />)}</span>
          </div>
          <div className="wa-flood" aria-hidden="true"><span className="wa-flood__dot" /></div>

          <header className="wa-head">
            <Image className="wa-head__logo" src="/story/founder/wendapply-logo-light.webp" width={400} height={280} alt="" aria-hidden="true" />
            <span className="wa-head__name">WendApply</span>
            <span className="wa-head__meta mono">Case 02 · Product startup</span>
            <ol className="wa-rail mono" aria-hidden="true">
              {BEATS.map((b, i) => (
                <li key={b} className="wa-rail__item" style={{ ['--i' as string]: i }}>
                  <span className="wa-rail__n">0{i + 1}</span>
                  <span className="wa-rail__label">{b}</span>
                  <span className="wa-rail__bar"><i /></span>
                </li>
              ))}
            </ol>
          </header>

          <div className="wa-grid">
            {/* 1 – intro */}
            <section className="wa-beat wa-beat--intro" data-b="0" aria-label="WendApply">
              <p className="wa-eyebrow mono wa-k" style={{ ['--k' as string]: 0 }}>Application cockpit · wendapply.ch</p>
              <div className="wa-name wa-k" style={{ ['--k' as string]: 1 }}>
                <FitText as="h3" id="story-wendapply-title" className="wa-name__text" fallback="clamp(56px, 9vw, 168px)" min={44} max={196} fill={0.97}>
                  WendApply
                </FitText>
              </div>
              <p className="wa-lead wa-k" style={{ ['--k' as string]: 2 }}>The application cockpit for the apprenticeship search.</p>
              <p className="wa-body wa-k" style={{ ['--k' as string]: 3 }}>
                Swiss secondary-school pupils track every application in one place, with status, deadlines, notes and CVs.
                Teachers, parents and schools follow along.
              </p>
              <p className="wa-tags mono wa-k" style={{ ['--k' as string]: 4 }}>
                <span>Co-founded with Tim Biedermann</span>
                <span>Live since 6 Nov 2026</span>
              </p>
            </section>

            {/* 2 – who it is for */}
            <section className="wa-beat wa-beat--who" data-b="1" aria-labelledby="wa-who-title">
              <p className="wa-eyebrow mono wa-k" style={{ ['--k' as string]: 0 }}>02 · Who it is for</p>
              <h4 id="wa-who-title" className="wa-title wa-k" style={{ ['--k' as string]: 1 }}>One cockpit, four sides of the search.</h4>
              <ol className="wa-aud">
                {WA_AUDIENCES.map((a, i) => (
                  <li key={a.name} className="wa-aud__row wa-k" data-i={i} style={{ ['--k' as string]: i + 2, ['--i' as string]: i }}>
                    <span className="wa-aud__n mono">0{i + 1}</span>
                    <span className="wa-aud__name">{a.name}</span>
                    <span className="wa-aud__text">{a.text}</span>
                    <span className="wa-aud__line" aria-hidden="true"><i /></span>
                  </li>
                ))}
              </ol>
            </section>

            {/* 3 – product */}
            <section className="wa-beat wa-beat--product" data-b="2" aria-labelledby="wa-product-title">
              <p className="wa-eyebrow mono wa-k" style={{ ['--k' as string]: 0 }}>03 · The product</p>
              <h4 id="wa-product-title" className="wa-title wa-k" style={{ ['--k' as string]: 1 }}>Built, shipped and in use, not a mock-up.</h4>
              <ol className="wa-screens">
                {WA_SCREENS.map((s, i) => (
                  <li key={s.key} className="wa-screens__row wa-k" data-for={s.key} style={{ ['--k' as string]: i + 2 }}>
                    <span className="wa-screens__label">{s.label}</span>
                    <span className="wa-screens__text">{s.text}</span>
                  </li>
                ))}
              </ol>
              <ul className="wa-thumbs" aria-label="Product screens">
                {WA_SCREENS.map((s) => (
                  <li key={s.key} className="wa-thumbs__item">
                    <span className="wa-thumbs__frame">
                      <Image src={s.src} width={s.width} height={s.height} alt={s.alt} sizes="(max-width: 760px) 92vw, 30vw" loading="lazy" />
                    </span>
                    <span className="wa-thumbs__cap mono">{s.label}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* 4 – numbers + timeline */}
            <section className="wa-beat wa-beat--numbers" data-b="3" aria-labelledby="wa-num-title">
              <p className="wa-eyebrow mono wa-k" style={{ ['--k' as string]: 0 }}>04 · Numbers</p>
              <h4 id="wa-num-title" className="wa-title wa-k" style={{ ['--k' as string]: 1 }}>From first commit to live in 52 days.</h4>
              <dl className="wa-stats">
                {WA_STATS.map((s, i) => (
                  <div key={s.label} className="wa-stat wa-k" style={{ ['--k' as string]: i + 2 }}>
                    <dt className="wa-stat__label">{s.label}</dt>
                    <dd className="wa-stat__value">
                      {s.value === null ? (
                        s.display
                      ) : (
                        <>
                          {s.prefix}
                          <span className="wa-count" data-to={s.value}>{s.value}</span>
                          {s.suffix}
                        </>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="wa-time wa-k" style={{ ['--k' as string]: 6 }}>
                <span className="wa-time__track" aria-hidden="true"><i /></span>
                <ol className="wa-time__list">
                {WA_TIMELINE.map((t, i) => (
                  <li key={t.when} className={`wa-time__item${'planned' in t ? ' is-planned' : ''}`} style={{ ['--i' as string]: i }}>
                    <span className="wa-time__dot" aria-hidden="true" />
                    <span className="wa-time__when mono">{t.when}</span>
                    <span className="wa-time__what">{t.what}</span>
                  </li>
                ))}
                </ol>
              </div>
            </section>

            {/* 5 – team / role / links */}
            <section className="wa-beat wa-beat--team" data-b="4" aria-labelledby="wa-team-title">
              <p className="wa-eyebrow mono wa-k" style={{ ['--k' as string]: 0 }}>05 · Team &amp; role</p>
              <h4 id="wa-team-title" className="wa-role wa-k" style={{ ['--k' as string]: 1 }}>
                Co-founder,<span className="wa-role__sep"> </span>
                <span className="wa-role__rest">product owner &amp; lead developer.</span>
              </h4>
              <p className="wa-body wa-body--team wa-k" style={{ ['--k' as string]: 2 }}>
                Made together with <strong>Tim Biedermann</strong>. Developed by Wendico in the Zürcher Weinland, starting in the canton of Zurich.
              </p>
              <p className="wa-stack mono wa-k" style={{ ['--k' as string]: 3 }}>
                {WA_STACK.map((s) => <span key={s}>{s}</span>)}
              </p>
              <p className="wa-links wa-k" style={{ ['--k' as string]: 4 }}>
                <a className="wa-btn wa-btn--solid" href={WA_LINKS.site} target="_blank" rel="noreferrer">
                  wendapply.ch <span aria-hidden="true">↗</span>
                </a>
                <a className="wa-btn" href={WA_LINKS.repo} target="_blank" rel="noreferrer">
                  Public repo on GitHub <span aria-hidden="true">↗</span>
                </a>
              </p>
            </section>

            <WendApplyDevices />
          </div>
        </div>
      </div>
      <WendApplyDirector />
    </article>
  );
}
