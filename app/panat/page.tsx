import BrandScene from '@/components/brand-scene';
import { HomeHud, ScrollRuler } from '@/components/home-hud';
import QuoteSection from '@/components/quote-section';
import PanatStory from '@/components/story/panat-story';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  metadataBase: new URL('https://ruangsri.ch'),
  title: 'Panat Ruangsri | Software Developer & Co-Founder at Wendico',
  description: 'Panat Ruangsri is a software developer apprentice at Swisscom and Co-Founder and CEO of Wendico KLG. Explore his projects, experience and interests in Switzerland.',
  alternates: { canonical: '/panat' },
  openGraph: { url: '/panat' },
};

const profile = {
  '@context': 'https://schema.org', '@type': 'ProfilePage',
  '@id': 'https://ruangsri.ch/panat#profile', url: 'https://ruangsri.ch/panat',
  name: 'Panat Ruangsri - Portfolio', inLanguage: 'en',
  mainEntity: {
    '@type': 'Person', '@id': 'https://ruangsri.ch/panat#person', name: 'Panat Ruangsri',
    url: 'https://ruangsri.ch/panat', email: 'panat@ruangsri.ch',
    image: 'https://ruangsri.ch/founder-portrait.png',
    jobTitle: ['Software Developer Apprentice', 'Co-Founder & CEO'],
    worksFor: [
      { '@type': 'Organization', name: 'Swisscom' },
      { '@type': 'Organization', name: 'Wendico KLG', url: 'https://wendico.ch' },
    ],
    knowsAbout: ['Software development', 'Vue.js', 'Nuxt', 'JavaScript', 'Entrepreneurship', 'Web development'],
    description: 'Software developer apprentice at Swisscom and Co-Founder of Wendico KLG in Switzerland.',
  },
};

export default function PanatHomePage() {
  return (
    <main id="main-content" lang="en">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(profile).replace(/</g, '\\u003c') }} />
      <h1 className="visually-hidden">Panat Ruangsri - Software Developer and Co-Founder of Wendico</h1>
      {/* Soft snap: the hero is sticky (its rect top always reads 0 while stuck, which would make every scroll position an
          anchor), so the page-top anchor sits on the non-sticky .home wrapper. Inside the hero the brand scene snaps its own cards. */}
      <div className="home" data-snap-free>
        <section className="hero" id="top" aria-label="Panat Ruangsri homepage" lang="en">
          <div className="hero__grid" aria-hidden="true" />
          <BrandScene />
          <div className="hero__marks lab-grid" aria-hidden="true" />
          <HomeHud />
          <span id="about" className="hero-anchor" aria-hidden="true" />
          <span id="experience" className="hero-anchor" aria-hidden="true" />
          <span id="news" className="hero-anchor" aria-hidden="true" />
          <span id="works" className="hero-anchor" aria-hidden="true" />
          <span id="contact" className="hero-anchor" aria-hidden="true" />
        </section>
      </div>
      <QuoteSection />
      <PanatStory />
      <ScrollRuler />
    </main>
  );
}
