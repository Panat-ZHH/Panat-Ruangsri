// Founder & CEO chapter of the /panat scroll story (phase 4): Wendico and WendApply as two saturated colour fields
// that collide. Desktop: one pinned stage, purple Wendico world → hard diagonal wipe → blue WendApply world, with a
// lazy three.js layer (components/story/founder3d). Mobile / reduced motion / no JS: two stacked 2D fields.
// Facts: research/STORY-FACTS.md + PLAN-PHASE4.md only. Nothing invented.
// Wendico (WENDICO KLG) was founded by Panat and Tim Biedermann; WendApply was made together with Tim Biedermann
// (Panat, 2026-11-29): always credit him, never imply sole ownership.
import type { CSSProperties, ReactNode } from 'react';
import Image from 'next/image';
import FounderDirector from '@/components/story/founder3d/founder-director';

type Fact = { big: string; text: string };
type Company = {
  key: 'wendico' | 'wendapply';
  index: string;
  kind: string;
  name: string;
  line: string;
  role: string;
  credit: string;
  focus?: string;
  facts: Fact[];
  links: { href: string; label: string; primary?: boolean }[];
  mark: { src: string; width: number; height: number };
  shot: { src: string; width: number; height: number; alt: string; host: string };
};

const COMPANIES: Company[] = [
  {
    key: 'wendico',
    index: '01',
    kind: 'Digital studio · Zürcher Weinland',
    name: 'Wendico',
    line: 'A Swiss digital and growth partner. Websites, software, social media and AI solutions for businesses.',
    role: 'Co-Founder & CEO',
    credit: 'Founded with Tim Biedermann',
    focus: 'His part: strategy, positioning and digital direction.',
    facts: [
      { big: 'KLG', text: 'WENDICO KLG, a Swiss general partnership' },
      { big: 'Salons', text: 'Current focus: beauty and hair salons' },
      { big: '9', text: 'repos in the WENDICO-KLG GitHub org' },
    ],
    links: [{ href: 'https://wendico.ch', label: 'wendico.ch', primary: true }],
    mark: { src: '/story/founder/wendico-logo.webp', width: 480, height: 297 },
    shot: { src: '/story/founder/wendico-site-fs.webp', width: 1440, height: 640, host: 'wendico.ch', alt: 'The wendico.ch homepage with the headline “Digital stark aufgestellt.” over a mountain photo' },
  },
  {
    key: 'wendapply',
    index: '02',
    kind: 'Product startup · live since Nov 2026',
    name: 'WendApply',
    line: 'An application cockpit for the apprenticeship search. Pupils track every application, teachers see where their class stands, parents follow along.',
    role: 'Co-founder, product owner & lead developer',
    credit: 'Made together with Tim Biedermann',
    facts: [
      { big: '6.11.26', text: 'wendapply.ch went live' },
      { big: '540+', text: 'automated tests' },
      { big: '13–16', text: 'age of the pupils it is built for' },
    ],
    links: [
      { href: 'https://wendapply.ch', label: 'wendapply.ch', primary: true },
      { href: 'https://github.com/Panat-ZHH/bewerbungen-tracker', label: 'Public repo' },
    ],
    mark: { src: '/story/founder/wendapply-logo-light.webp', width: 400, height: 280 },
    shot: { src: '/story/founder/wendapply-dashboard-fs.webp', width: 1200, height: 978, host: 'wendapply.ch', alt: 'WendApply dashboard in dark mode with demo applications, statuses and upcoming deadlines' },
  },
];

/** Masked line: the inner span slides in/out of an overflow clip (pinned mode only). */
function M({ i, children, as: Tag = 'span', className }: { i: number; children: ReactNode; as?: 'span' | 'div'; className?: string }) {
  return (
    <Tag className={`sf-m${className ? ` ${className}` : ''}`}>
      <Tag className="sf-in" style={{ '--i': i } as CSSProperties}>{children}</Tag>
    </Tag>
  );
}

function CompanyPanel({ company }: { company: Company }) {
  const titleId = `story-founder-${company.key}`;
  return (
    <article className={`sf-co sf-co--${company.key}`} aria-labelledby={titleId}>
      <div className="sf-co__text">
        <p className="sf-co__kicker mono"><M i={0}><b>{company.index}</b> {company.kind}</M></p>
        <h3 id={titleId} className="sf-co__name"><M i={1}>{company.name}</M></h3>
        <p className="sf-co__line"><M i={2}>{company.line}</M></p>
        <div className="sf-co__role">
          <M i={3} as="div">
            <span className="sf-co__role-title">{company.role}</span>
            <span className="sf-co__credit">{company.credit}</span>
          </M>
          {company.focus ? <M i={4} as="div" className="sf-co__focus">{company.focus}</M> : null}
        </div>
        <dl className="sf-co__facts">
          {company.facts.map((fact, n) => (
            <div className="sf-co__fact" key={fact.big}>
              <dt><M i={5 + n}>{fact.big}</M></dt>
              <dd><M i={5 + n}>{fact.text}</M></dd>
            </div>
          ))}
        </dl>
        <p className="sf-co__links">
          <M i={8}>
            {company.links.map((link) => (
              <a key={link.href} className={link.primary ? 'sf-link sf-link--primary' : 'sf-link'} href={link.href} target="_blank" rel="noopener noreferrer">
                {link.label}<span aria-hidden="true"> ↗</span>
              </a>
            ))}
          </M>
        </p>
      </div>

      <div className="sf-co__visual">
        <Image className="sf-co__mark" src={company.mark.src} width={company.mark.width} height={company.mark.height} alt="" sizes="(max-width: 760px) 40vw, 26vw" />
        <figure className="sf-co__shot">
          <figcaption className="sf-co__bar mono" aria-hidden="true"><i /><i /><i /><span>{company.shot.host}</span></figcaption>
          <Image src={company.shot.src} width={company.shot.width} height={company.shot.height} alt={company.shot.alt} sizes="(max-width: 760px) 88vw, 32vw" loading="eager" />
        </figure>
      </div>
    </article>
  );
}

export default function FounderSection() {
  const [wendico, wendapply] = COMPANIES;
  return (
    <section className="story-section story-section--founder story-founder" id="story-founder" data-chapter="founder" aria-labelledby="story-founder-title">
      <header className="sf-intro">
        <p className="sf-intro__eyebrow mono">02 — Founder &amp; CEO</p>
        <h2 id="story-founder-title" className="sf-intro__title" data-reveal="lines">
          <span className="line">Two companies.</span>
          <span className="line">Both start with a <span className="sf-intro__w sf-intro__w--a">W</span><span className="sf-intro__w sf-intro__w--b">W</span>.</span>
        </h2>
        <div className="sf-intro__side" data-reveal="rise" data-delay="140">
          <p className="sf-intro__lead">
            Together with Tim Biedermann, Panat co-founded the digital studio Wendico and built WendApply, a product for the
            apprenticeship search. One builds for clients, the other is their own product.
          </p>
          <ol className="sf-intro__index mono">
            <li><i className="sf-swatch sf-swatch--wendico" /> 01 Wendico <span>Digital studio</span></li>
            <li><i className="sf-swatch sf-swatch--wendapply" /> 02 WendApply <span>Product startup</span></li>
          </ol>
        </div>
      </header>

      <div className="sf-pin">
        <div className="sf-stage" data-phase="a">
          <div className="sf-field sf-field--wendico" aria-hidden="true" />
          <div className="sf-field sf-field--seam" aria-hidden="true" />
          <div className="sf-field sf-field--wendapply" aria-hidden="true" />
          <span className="sf-giant sf-giant--wendico" aria-hidden="true">W</span>
          <span className="sf-giant sf-giant--wendapply" aria-hidden="true">W</span>
          <FounderDirector />
          <CompanyPanel company={wendico} />
          <CompanyPanel company={wendapply} />
          <div className="sf-hud mono" aria-hidden="true">
            <span className="sf-hud__label">Founder &amp; CEO</span>
            <span className="sf-hud__count"><span className="sf-hud__roll"><span>01</span><span>02</span></span> / 02</span>
          </div>
          <div className="sf-rail mono" aria-hidden="true">
            <span>Wendico</span>
            <span className="sf-rail__track"><span className="sf-rail__fill" /></span>
            <span>WendApply</span>
          </div>
        </div>
      </div>
    </section>
  );
}
