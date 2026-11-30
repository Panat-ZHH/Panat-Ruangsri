// Founder & CEO chapter of the /panat scroll story (phase 5 shell).
// Two separate, art-directed company case studies, each with its own pinned, scroll-driven sequence:
//   components/story/founder/wendico-case.tsx    (styles/story-wendico.css)   – owner: helper p5-wendico
//   components/story/founder/wendapply-case.tsx  (styles/story-wendapply.css) – owner: helper p5-wendapply
// This shell + the chapter intro + styles/story-founder.css belong to p5-wendico. The phase-4 version is kept for
// reference in components/story/founder/legacy-founder-section.txt (not compiled).
// Facts: research/STORY-FACTS.md + PLAN-PHASE5.md only. Always credit Tim Biedermann (Wendico co-founder; WendApply
// made together with him).
import WendicoCase from '@/components/story/founder/wendico-case';
import WendApplyCase from '@/components/story/founder/wendapply-case';

export default function FounderSection() {
  return (
    <section className="story-section story-section--founder story-founder" id="story-founder" data-chapter="founder" aria-labelledby="story-founder-title">
      <header className="sf-intro">
        <h2 id="story-founder-title" className="sf-intro__title">Two companies, co-founded with Tim Biedermann.</h2>
      </header>
      <WendicoCase />
      <WendApplyCase />
    </section>
  );
}
