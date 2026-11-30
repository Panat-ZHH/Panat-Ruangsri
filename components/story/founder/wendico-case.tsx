// Wendico case study (phase 5). Root #story-wendico, data-case="wendico". Styles: styles/story-wendico.css.
//
// Desktop (wide, fine pointer, motion allowed): ONE pinned stage (~340lvh) with five scroll-driven beats
//   1 intro (wordmark + line) → 2 what it does → 3 product (wendico.ch in a browser frame) → 4 company facts
//   (counters) → 5 Panat's role + credit + link, then the WendApply blue rises from the bottom and hands over to
//   #story-wendapply. Driven by ./wendico-director.tsx (one rAF, reads only the pin rect), 3D W from
//   components/story/founder3d/wendico-scene.ts (lazy, DPR cap, 2D logo fallback).
// Mobile / reduced motion / no JS: the same content as a stacked, un-pinned layout, everything fully visible.
// Facts: PLAN-PHASE5.md "Startup facts" only. Co-founded with Tim Biedermann – always credited.
import type { CSSProperties } from 'react';
import Image from 'next/image';
import FitText from '@/components/story/fit-text';
import WendicoDirector from './wendico-director';

const BEATS = ['Intro', 'What it does', 'Product', 'Company', 'Role'];
const SERVICES = ['Websites', 'Software', 'Social media', 'AI solutions'];
const FACTS: { big: string; count?: number; word?: boolean; label: string }[] = [
  { big: 'KLG', word: true, label: 'WENDICO KLG, a Swiss general partnership' },
  { big: 'Weinland', word: true, label: 'Digital studio in the Zürcher Weinland' },
  { big: '9', count: 9, label: 'repositories in the WENDICO-KLG GitHub organisation' },
  { big: '9', count: 9, label: 'sites deployed on Netlify' },
];

const beat = (i: number) => ({ 'data-beat': i, style: { '--i': i } as CSSProperties });

export default function WendicoCase() {
  return (
    <article className="story-case story-case--wendico" id="story-wendico" data-case="wendico" aria-labelledby="story-wendico-title">
      <div className="wc-pin">
        <div className="wc-stage">
          <div className="wc-guides" aria-hidden="true">{Array.from({ length: 13 }, (_, i) => <i key={i} />)}</div>
          <canvas className="wc-canvas" aria-hidden="true" />
          <Image className="wc-mark2d" src="/story/founder/wendico-logo.webp" width={480} height={297} alt="" sizes="(max-width: 899px) 120px, 34vw" />

          <header className="wc-bar">
            <p className="wc-bar__brand">
              <Image className="wc-bar__logo" src="/story/founder/wendico-logo.webp" width={480} height={297} alt="" sizes="40px" />
              <span className="wc-bar__name">Wendico</span>
              <span className="wc-bar__case mono">Case 01 / 02</span>
            </p>
            <ol className="wc-rail mono" aria-hidden="true">
              {BEATS.map((label, i) => (
                <li key={label} className="wc-rail__seg" data-seg={i}>
                  <span className="wc-rail__label">{label}</span>
                  <span className="wc-rail__track"><span className="wc-rail__fill" /></span>
                </li>
              ))}
            </ol>
          </header>

          {/* 1 – Intro */}
          <section className="wc-beat wc-beat--intro" {...beat(0)} aria-label="Wendico">
            <p className="wc-kicker mono"><span className="wc-dot" aria-hidden="true" />Digital studio in the Zürcher Weinland</p>
            <p className="wc-intro__line">A Swiss digital and growth partner for businesses.</p>
            <Image className="wc-intro__mark" src="/story/founder/wendico-logo.webp" width={480} height={297} alt="Wendico logo" sizes="(max-width: 899px) 120px, 1px" />
            <h3 id="story-wendico-title" className="wc-word">
              <FitText fallback="clamp(64px, 17vw, 300px)" min={40} max={360} fill={0.995}>Wendico</FitText>
            </h3>
          </section>

          {/* 2 – What it does */}
          <section className="wc-beat wc-beat--services" {...beat(1)} aria-labelledby="wc-services-title">
            <div className="wc-col wc-col--lead">
              <p className="wc-kicker mono">02 — What it does</p>
              <h4 id="wc-services-title" className="wc-h">Websites, software, social media and AI solutions for businesses.</h4>
              <p className="wc-focus"><span className="wc-focus__k mono">Current focus</span><span className="wc-focus__v">Beauty and hair salons</span></p>
            </div>
            <ol className="wc-services">
              {SERVICES.map((s, i) => (
                <li key={s} className="wc-service" style={{ '--n': i } as CSSProperties}>
                  <span className="wc-service__n mono">0{i + 1}</span>
                  <span className="wc-service__name">{s}</span>
                </li>
              ))}
            </ol>
          </section>

          {/* 3 – Product */}
          <section className="wc-beat wc-beat--product" {...beat(2)} aria-labelledby="wc-product-title">
            <div className="wc-col wc-col--lead">
              <p className="wc-kicker mono">03 — The product</p>
              <h4 id="wc-product-title" className="wc-h wc-h--site">wendico.ch</h4>
              <p className="wc-p">The studio&apos;s own website: services, projects and a direct way to book a first 30-minute call.</p>
              <blockquote className="wc-quote">
                <p>“Digitally strong. A partner who delivers.”</p>
                <footer className="mono">Headline on wendico.ch, translated from German</footer>
              </blockquote>
            </div>
            <div className="wc-shot">
              <figure className="wc-browser">
                <figcaption className="wc-browser__bar mono" aria-hidden="true">
                  <span className="wc-browser__dots"><i /><i /><i /></span>
                  <span className="wc-browser__url">wendico.ch</span>
                </figcaption>
                <Image className="wc-browser__img" src="/story/founder/wendico-site-crop.webp" width={1508} height={946} sizes="(max-width: 899px) 92vw, 62vw" alt="Homepage of wendico.ch: an alpine valley behind the headline “Digital stark aufgestellt. Ein Partner, der liefert.”, the services websites, software, social media and AI, and a lime button to book a first call" />
              </figure>
              <figure className="wc-phone">
                <Image className="wc-phone__img" src="/story/founder/wendico-site-m-crop.webp" width={736} height={1644} sizes="(max-width: 899px) 62vw, 1px" alt="wendico.ch on a phone: the headline “Digital stark aufgestellt. Ein Partner, der liefert.” and a lime button to book a first call" />
              </figure>
            </div>
          </section>

          {/* 4 – Company */}
          <section className="wc-beat wc-beat--facts" {...beat(3)} aria-labelledby="wc-facts-title">
            <div className="wc-col wc-col--lead">
              <p className="wc-kicker mono">04 — The company</p>
              <h4 id="wc-facts-title" className="wc-h">Two founders. Nine repos. Nine sites on Netlify.</h4>
            </div>
            <dl className="wc-facts">
              {FACTS.map((f) => (
                <div key={f.label} className={`wc-fact${f.word ? ' wc-fact--word' : ''}`}>
                  <dt className="wc-fact__big">{f.count ? <span data-count={f.count}>{f.big}</span> : f.big}</dt>
                  <dd className="wc-fact__label">{f.label}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* 5 – Role */}
          <section className="wc-beat wc-beat--role" {...beat(4)} aria-labelledby="wc-role-title">
            <div className="wc-col wc-col--role">
              <p className="wc-kicker mono">05 — Panat&apos;s role</p>
              <h4 id="wc-role-title" className="wc-role">
                <FitText fallback="clamp(44px, 7vw, 120px)" min={34} max={132} fill={1}>Co-founder &amp; CEO</FitText>
              </h4>
              <p className="wc-role__line">Strategy, positioning and digital direction.</p>
              <ul className="wc-founders">
                <li><span className="wc-founders__name">Panat Ruangsri</span><span className="wc-founders__role mono">Founder · CEO</span></li>
                <li><span className="wc-founders__name">Tim Biedermann</span><span className="wc-founders__role mono">Founder · CEO</span></li>
              </ul>
              <p className="wc-p wc-p--small">Founded together with Tim Biedermann. Panat also builds the studio&apos;s internal tools, the Buchhaltung app and the Grenadier Trainer.</p>
              <p className="wc-cta"><a className="wc-link" href="https://wendico.ch" target="_blank" rel="noopener noreferrer">Visit wendico.ch<span aria-hidden="true"> ↗</span></a></p>
            </div>
          </section>

          <div className="wc-exit" aria-hidden="true"><span className="wc-exit__label mono">Case 02 — WendApply</span></div>
          <WendicoDirector />
        </div>
      </div>
    </article>
  );
}
