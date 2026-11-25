'use client';

import { useEffect } from 'react';

/**
 * Reveals [data-reveal] elements as they scroll into view. Content is only ever hidden while
 * html.js-motion is set, so it stays visible without JS, without IntersectionObserver or on error.
 * The viewport is the observer root, which also covers the details sheet (nested scroller, portal);
 * a MutationObserver picks up route changes and the sheet before they paint.
 */
export default function PageMotion() {
  useEffect(() => {
    if (!('IntersectionObserver' in window) || !('MutationObserver' in window)) return;
    const root = document.documentElement;
    const known = new WeakSet<Element>();
    const done = new WeakSet<Element>();

    const reveal = (element: Element) => {
      done.add(element);
      element.classList.add('is-revealed');
      visibility.unobserve(element);
    };
    const visibility = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) reveal(entry.target); });
    });
    const track = (element: Element, initial: boolean) => {
      if (known.has(element)) return;
      known.add(element);
      // Already on screen when the page hydrates: never hide it again.
      if (initial && element.getBoundingClientRect().top < window.innerHeight) reveal(element);
      else visibility.observe(element);
    };
    const scan = (node: Element | Document, initial = false) => {
      if (node instanceof Element && node.matches('[data-reveal]')) track(node, initial);
      node.querySelectorAll('[data-reveal]').forEach((element) => track(element, initial));
    };
    const mutations = new MutationObserver((records) => {
      records.forEach((record) => {
        if (record.type === 'attributes') {
          const target = record.target as Element;
          // A re-render may rewrite className; keep revealed content revealed.
          if (done.has(target) && !target.classList.contains('is-revealed')) target.classList.add('is-revealed');
          if (record.attributeName === 'data-reveal') scan(target);
        } else {
          record.addedNodes.forEach((node) => { if (node instanceof Element) scan(node); });
        }
      });
    });
    const onFocus = (event: FocusEvent) => {
      let element = event.target instanceof Element ? event.target.closest('[data-reveal]') : null;
      while (element) {
        reveal(element);
        element = element.parentElement?.closest('[data-reveal]') ?? null;
      }
    };
    const showAll = () => document.querySelectorAll('[data-reveal]').forEach(reveal);

    scan(document, true);
    mutations.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'data-reveal'] });
    document.addEventListener('focusin', onFocus);
    window.addEventListener('beforeprint', showAll);
    root.classList.add('js-motion');

    return () => {
      root.classList.remove('js-motion');
      mutations.disconnect();
      visibility.disconnect();
      document.removeEventListener('focusin', onFocus);
      window.removeEventListener('beforeprint', showAll);
    };
  }, []);

  return null;
}
