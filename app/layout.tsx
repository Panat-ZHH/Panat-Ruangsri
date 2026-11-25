import './globals.css';
import '@/styles/base.css';
import '@/styles/shell.css';
import '@/styles/home.css';
import '@/styles/software-founder.css';
import '@/styles/jobs-hobbies.css';
import '@/styles/family.css';
import type { Metadata } from 'next';
import { IBM_Plex_Mono, Inter_Tight } from 'next/font/google';
import PageMotion from '@/components/page-motion';

const interTight = Inter_Tight({ subsets: ['latin'], variable: '--font-inter-tight', display: 'swap' });
const plexMono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-plex-mono', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL('https://ruangsri.ch'),
  title: { default: 'Ruangsri', template: '%s | Ruangsri' },
  description: 'Profile der Familie Ruangsri.',
  applicationName: 'Ruangsri',
  authors: [{ name: 'Ruangsri', url: 'https://ruangsri.ch' }],
  creator: 'Ruangsri',
  robots: { index: true, follow: true },
  openGraph: {
    type: 'website', siteName: 'Ruangsri', locale: 'de_CH',
    title: 'Ruangsri', description: 'Profile der Familie Ruangsri.',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Ruangsri profiles' }],
  },
  twitter: { card: 'summary_large_image', images: ['/opengraph-image'] },
  formatDetection: { telephone: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de-CH" className={`${interTight.variable} ${plexMono.variable}`}>
      <body>
        <a className="skip-link" href="#main-content">Zum Inhalt</a>
        <PageMotion />
        {children}
      </body>
    </html>
  );
}
