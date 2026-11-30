import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { portfolioPages } from '@/components/portfolio-content';

export const dynamicParams = false;

export function generateStaticParams() {
  return portfolioPages.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug: requestedSlug } = await params;
  const entry = portfolioPages.find(({ slug }) => slug === requestedSlug);
  if (!entry) return {};
  return {
    title: entry.title,
    description: entry.description,
    alternates: { canonical: `/panat/${entry.slug}` },
    openGraph: { title: `${entry.title} | Panat Ruangsri`, description: entry.description, url: `/panat/${entry.slug}` },
  };
}

export default async function PortfolioPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug: requestedSlug } = await params;
  const entry = portfolioPages.find(({ slug }) => slug === requestedSlug);
  if (!entry) notFound();
  const schema = {
    '@context': 'https://schema.org', '@type': 'ProfilePage',
    url: `https://ruangsri.ch/panat/${entry.slug}`, name: `${entry.title} | Panat Ruangsri`,
    description: entry.description, inLanguage: 'en',
    mainEntity: { '@id': 'https://ruangsri.ch/panat#person' },
  };
  return (
    <main id="main-content" className="details-sheet portfolio-page" data-snap style={entry.theme} lang="en">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
      <div className="lab-aura" aria-hidden="true"><div className="lab-grid" /></div>
      <div className="portfolio-page__inner">
        <Link href="/panat" className="portfolio-back">Back to Panat’s portfolio</Link>
        <div className="portfolio-head">
          <span className="portfolio-ghost" aria-hidden="true" data-clip-ok="">{entry.title}</span>
          <header className="details-sheet__header">
            <p className="details-sheet__index">{entry.eyebrow}</p>
            <h1 className="details-sheet__title">{entry.title}</h1>
          </header>
          <p className="portfolio-summary">{entry.description}</p>
        </div>
        {entry.content}
      </div>
    </main>
  );
}
