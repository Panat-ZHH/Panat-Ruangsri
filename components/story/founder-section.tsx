// Founder & CEO chapter of the /panat scroll story (phase 5 shell).
// A short intro on the chapter purple, then two separate, art-directed company case studies, each with its own
// pinned, scroll-driven sequence:
//   components/story/founder/wendico-case.tsx    (styles/story-wendico.css)   – owner: helper p5-wendico
//   components/story/founder/wendapply-case.tsx  (styles/story-wendapply.css) – owner: helper p5-wendapply
// The Wendico pin ends with the WendApply blue rising from the bottom, so #story-wendapply (own blue background)
// follows seamlessly. This shell + the chapter intro + styles/story-founder.css belong to p5-wendico. The phase-4
// version is kept for reference in research/legacy/legacy-founder-section.txt (not compiled).
// Facts: research/STORY-FACTS.md + PLAN-PHASE5.md only. Always credit Tim Biedermann (Wendico co-founder; WendApply
// made together with him).
import WendicoCase from '@/components/story/founder/wendico-case';
import WendApplyCase from '@/components/story/founder/wendapply-case';

export default function FounderSection() {
  return (
    <section className="story-section story-section--founder story-founder" id="story-founder" data-chapter="founder" aria-labelledby="story-founder-title">
      <header className="sf-intro" data-snap>
        <p className="sf-intro__kicker mono" data-reveal="rise">02 — Founder &amp; CEO</p>
        <h2 id="story-founder-title" className="sf-intro__title" data-reveal="rise" data-delay="80">
          Two companies, co-founded with Tim&nbsp;Biedermann.
        </h2>
        <div className="sf-intro__side" data-reveal="rise" data-delay="160">
          <p className="sf-intro__lead">
            Wendico, a digital studio for businesses, and WendApply, a product of its own for the apprenticeship search.
          </p>
          <ol className="sf-intro__index mono">
            <li><span className="sf-intro__n">01</span> Wendico <span className="sf-intro__what">Digital studio</span></li>
            <li><span className="sf-intro__n">02</span> WendApply <span className="sf-intro__what">Product</span></li>
          </ol>
        </div>
      </header>
      <WendicoCase />
      <WendApplyCase />
    </section>
  );
}
