'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { openPortfolioDetail, showPortfolioDetail } from '@/components/portfolio-navigation';

// The hero scene ignores navigation from its resting points: the very top of the page, and the card already in view.
function openFromAnywhere(slug: string) {
  const home = document.querySelector<HTMLElement>('.home');
  const hero = home?.querySelector<HTMLElement>('.hero');
  if (home && hero) {
    const homeTop = window.scrollY + home.getBoundingClientRect().top;
    const card = ['software-developer', 'founder', 'side-jobs', 'hobbys'].indexOf(slug);
    if (card >= 0 && Math.abs(window.scrollY - homeTop - (2.2 + card) * hero.clientHeight) <= 2) {
      showPortfolioDetail(slug);
      return;
    }
    if (window.scrollY - homeTop <= 2) window.scrollTo({ top: homeTop + 4, behavior: 'instant' });
  }
  openPortfolioDetail(slug);
}

export default function PortfolioLink({ href, slug, children, className, current, onOpen }: {
  href: string;
  slug: string;
  children: ReactNode;
  className?: string;
  current?: boolean;
  onOpen?: () => void;
}) {
  return (
    <Link
      href={href}
      className={className}
      aria-current={current ? 'page' : undefined}
      onClick={(event) => { event.preventDefault(); onOpen?.(); openFromAnywhere(slug); }}
    >
      {children}
    </Link>
  );
}
