'use client';

import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import PortfolioLink from '@/components/portfolio-link';
import { useSmoothScroll } from '@/components/smooth-scroll';

const pages = [
  { slug: 'software-developer', label: 'Software Developer' },
  { slug: 'founder', label: 'Founder & CEO' },
  { slug: 'side-jobs', label: 'Side Jobs' },
  { slug: 'hobbys', label: 'Hobbies' },
];

function BackLink() {
  return (
    <Link className="site-back slot-button" href="/">
      <span className="slot-button__roll"><span>Back to Ruangsri</span><span aria-hidden="true">Back to Ruangsri</span></span>
    </Link>
  );
}

export default function SiteHeader() {
  const pathname = usePathname();
  const smoothScroll = useSmoothScroll();
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previousLanguage = document.documentElement.lang;
    const skipLink = document.querySelector<HTMLAnchorElement>('.skip-link');
    const previousSkipText = skipLink?.textContent;
    document.documentElement.lang = 'en';
    if (skipLink) skipLink.textContent = 'Skip to content';
    return () => {
      document.documentElement.lang = previousLanguage;
      if (skipLink && previousSkipText !== undefined) skipLink.textContent = previousSkipText;
    };
  }, []);

  // Dark type while the pale quote section lies behind the header, white type everywhere else.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const header = headerRef.current;
      if (!header) return;
      const line = header.offsetHeight / 2;
      const quote = document.querySelector<HTMLElement>('.quote');
      const bounds = quote?.getBoundingClientRect();
      const fade = quote?.style.getPropertyValue('--quote-fade');
      const pale = !!bounds && bounds.top <= line && bounds.bottom > line && (!fade || Number(fade) > 0.5);
      header.dataset.tone = pale ? 'light' : 'dark';
    };
    const schedule = () => { 
      // Two frames: the quote section writes its fade in the first one.
      if (!frame) frame = requestAnimationFrame(() => { frame = requestAnimationFrame(update); });
    };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const controller = smoothScroll?.current;
    const toggle = toggleRef.current;
    controller?.stop();
    // details-open also pauses the WebGL scene and its scroll snapping behind the menu.
    root.classList.add('menu-open', 'details-open');
    const background = Array.from(document.querySelectorAll<HTMLElement>('main, .site-footer, .skip-link'));
    const inertStates = background.map((element) => element.inert);
    background.forEach((element) => { element.inert = true; });
    const close = () => setOpen(false);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { close(); toggle?.focus(); }
      if (event.key !== 'Tab') return;
      const focusable = Array.from(headerRef.current?.querySelectorAll<HTMLElement>('a[href], button') ?? [])
        .filter((element) => element.getClientRects().length > 0);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    const desktop = window.matchMedia('(min-width: 961px)');
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('popstate', close);
    desktop.addEventListener('change', close);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('popstate', close);
      desktop.removeEventListener('change', close);
      root.classList.remove('menu-open', 'details-open');
      background.forEach((element, index) => { element.inert = inertStates[index]; });
      controller?.start();
    };
  }, [open, smoothScroll]);

  // The page has to be interactive again before the detail sheet records its own inert and focus state.
  const leaveMenu = () => {
    toggleRef.current?.focus({ preventScroll: true });
    flushSync(() => setOpen(false));
  };

  return (
    <header ref={headerRef} className="site-header" lang="en" data-open={open} data-home={pathname === '/panat'}>
      <Link className="site-wordmark" href="/panat" onClick={() => setOpen(false)}>Panat Ruangsri</Link>
      <nav className="site-nav" aria-label="Portfolio">
        {pages.map(({ slug, label }) => (
          <PortfolioLink key={slug} href={`/panat/${slug}`} slug={slug} current={pathname === `/panat/${slug}`}>{label}</PortfolioLink>
        ))}
      </nav>
      <BackLink />
      <button
        ref={toggleRef}
        type="button"
        className="site-toggle"
        aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open}
        aria-controls="site-menu"
        onClick={() => setOpen((value) => !value)}
      >
        <span aria-hidden="true" />
      </button>
      <div id="site-menu" className="site-menu" inert={!open} data-lenis-prevent>
        <div className="lab-grid" aria-hidden="true" />
        <nav aria-label="Portfolio">
          <ol>
            {pages.map(({ slug, label }, index) => (
              <li key={slug}>
                <span className="mono" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <PortfolioLink href={`/panat/${slug}`} slug={slug} current={pathname === `/panat/${slug}`} onOpen={leaveMenu}>{label}</PortfolioLink>
              </li>
            ))}
          </ol>
        </nav>
        <div className="site-menu__foot">
          <a className="mono" href="mailto:panat@ruangsri.ch">panat@ruangsri.ch</a>
          <BackLink />
        </div>
      </div>
    </header>
  );
}
