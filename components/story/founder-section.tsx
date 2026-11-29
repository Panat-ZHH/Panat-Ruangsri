// Founder & CEO chapter of the /panat scroll story: Wendico and WendApply as two company cards.
// Facts: research/FACTS.md (B, C) and the vault (Bereiche/Wendico.md, Projekte/WendApply*.md). Nothing invented.
// WendApply was co-built with Tim Biedermann (Panat, 2026-11-29): always credit him, never imply sole ownership.
// Motion: data-scene drives --progress on the pinned stage (see MOTION-STORY.md); without JS the stage shows its end state.
import Image from 'next/image';

type Company = {
  key: 'wendico' | 'wendapply';
  index: string;
  kind: string;
  name: string;
  tagline: string;
  role: string;
  facts: { label: string; value: string }[];
  url: string;
  host: string;
  logo: { src: string; width: number; height: number };
  shot: { src: string; width: number; height: number; alt: string };
  mobile: { src: string; width: number; height: number; alt: string };
};

const COMPANIES: Company[] = [
  {
    key: 'wendico',
    index: '01',
    kind: 'Digital studio · co-founded',
    name: 'Wendico',
    tagline: 'A Swiss digital and growth partner for websites, software, social media and AI solutions.',
    role: 'Co-Founder & CEO, together with Tim Biedermann',
    facts: [
      { label: 'His focus', value: 'Strategy, positioning, digital direction' },
      { label: 'Company', value: 'WENDICO KLG, a Swiss general partnership' },
      { label: 'Focus now', value: 'Beauty & hair salons, earlier restaurants' },
      { label: 'Stance', value: 'No off-the-shelf work, own code' },
    ],
    url: 'https://wendico.ch',
    host: 'wendico.ch',
    logo: { src: '/story/founder/wendico-logo-fs.webp', width: 480, height: 306 },
    shot: { src: '/story/founder/wendico-site-fs.webp', width: 1440, height: 640, alt: 'The wendico.ch homepage with the headline “Digital stark aufgestellt.” over a mountain photo' },
    mobile: { src: '/story/founder/wendico-site-m-fs.webp', width: 390, height: 560, alt: 'The wendico.ch homepage on a phone' },
  },
  {
    key: 'wendapply',
    index: '02',
    kind: 'Product startup · co-founded 2026',
    name: 'WendApply',
    tagline: 'An application cockpit for the apprenticeship search that makes the process visible, plannable and motivating.',
    role: 'Co-Founder, product owner & lead developer, together with Tim Biedermann',
    facts: [
      { label: 'For', value: 'Pupils, teachers, schools & parents' },
      { label: 'Live', value: 'wendapply.ch since November 2026, also as an app (PWA)' },
      { label: 'Inside', value: 'Search, tracking, class overview, 3D village' },
      { label: 'Built with', value: 'Next.js, Supabase, three.js · 540+ tests' },
    ],
    url: 'https://wendapply.ch',
    host: 'wendapply.ch',
    logo: { src: '/story/founder/wendapply-logo-fs.webp', width: 320, height: 320 },
    shot: { src: '/story/founder/wendapply-site-fs.webp', width: 1440, height: 780, alt: 'The wendapply.ch homepage with the headline “Von der ersten Bewerbung bis zur Zusage.” and a dashboard preview' },
    mobile: { src: '/story/founder/wendapply-site-m-fs.webp', width: 390, height: 760, alt: 'The wendapply.ch homepage on a phone' },
  },
];

// Outline of a W in a 84 × 70 box; the first leg is the single iridescent element (like the P stem in the quote).
const W_OUTLINE = 'M0 0H13L24 46L36 0H48L60 46L71 0H84L66 70H54L42 24L30 70H18Z';
const W_LEG = 'M0 0H13L30.6 70H18Z';

function DoubleW() {
  return (
    <div className="story-founder__marks" aria-hidden="true">
      <div className="story-founder__marks-drift" data-parallax="0.08">
      <svg viewBox="-6 -8 186 86" fill="none" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="story-founder-iris" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#7dff8a" />
            <stop offset=".28" stopColor="#ffe14d" />
            <stop offset=".52" stopColor="#ff5fa8" />
            <stop offset=".78" stopColor="#8b5cff" />
            <stop offset="1" stopColor="#39c8ff" />
          </linearGradient>
        </defs>
        <path className="story-founder__guide" d="M-40 0H220M-40 70H220M-40 46H220" />
        <path className="story-founder__leg" d={W_LEG} fill="url(#story-founder-iris)" />
        <path className="story-founder__w" pathLength={1} d={W_OUTLINE} />
        <path className="story-founder__w story-founder__w--two" pathLength={1} d={W_OUTLINE} transform="translate(92 0)" />
      </svg>
      </div>
    </div>
  );
}

function CompanyCard({ company }: { company: Company }) {
  const titleId = `story-founder-${company.key}`;
  return (
    <article className={`story-founder__card story-founder__card--${company.key}`} aria-labelledby={titleId}>
      <div className="story-founder__card-inner" data-tilt>
        <header className="story-founder__head">
          <span className="story-founder__index mono">{company.index}</span>
          <span className={`story-founder__logo story-founder__logo--${company.key}`}>
            <Image src={company.logo.src} width={company.logo.width} height={company.logo.height} alt="" sizes="48px" />
          </span>
          <div className="story-founder__name">
            <h3 id={titleId}>{company.name}</h3>
            <p className="mono">{company.kind}</p>
          </div>
        </header>

        <div className="story-founder__media" data-reveal="mask">
          <Image className="story-founder__shot" src={company.shot.src} width={company.shot.width} height={company.shot.height} alt={company.shot.alt} sizes="(max-width: 760px) 92vw, 46vw" />
          <Image className="story-founder__phone" src={company.mobile.src} width={company.mobile.width} height={company.mobile.height} alt={company.mobile.alt} sizes="120px" />
          <span className="story-founder__url mono" aria-hidden="true">{company.host}</span>
        </div>

        <p className="story-founder__tagline">{company.tagline}</p>
        <p className="story-founder__role"><span className="story-founder__bar">{company.role}</span></p>

        <dl className="story-founder__facts" data-reveal="stagger">
          {company.facts.map((fact) => (
            <div key={fact.label}>
              <dt className="mono">{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>

        <a className="story-founder__link" href={company.url} target="_blank" rel="noopener noreferrer" data-magnetic>
          <span>Visit {company.host}</span>
          <span aria-hidden="true">↗</span>
        </a>
      </div>
    </article>
  );
}

export default function FounderSection() {
  return (
    <section className="story-section story-section--founder story-founder" id="story-founder" data-scene aria-labelledby="story-founder-title">
      <div className="story-founder__paper lab-grid lab-grid--light" aria-hidden="true" />

      <header className="story-founder__intro">
        <p className="story-founder__eyebrow mono">— 02 / Founder &amp; CEO</p>
        <h2 id="story-founder-title" className="story-founder__title" data-reveal="lines">
          <span className="line"><span className="story-founder__bar">Two companies.</span></span>
          <span className="line"><span className="story-founder__bar">Both start with a W.</span></span>
        </h2>
        <p className="story-founder__lead" data-reveal="rise" data-delay="120">
          Together with Tim Biedermann, Panat co-founded the digital studio Wendico and built WendApply, a product for the apprenticeship search.
          One builds for clients, the other is their own product.
        </p>
      </header>

      <div className="story-pin story-founder__pin" data-scene>
        <div className="story-pin__sticky story-founder__stage">
          <DoubleW />
          <span className="story-founder__ruler mono" aria-hidden="true">Founder &amp; CEO</span>
          <div className="story-founder__cards">
            {COMPANIES.map((company) => <CompanyCard key={company.key} company={company} />)}
          </div>
        </div>
      </div>
    </section>
  );
}
