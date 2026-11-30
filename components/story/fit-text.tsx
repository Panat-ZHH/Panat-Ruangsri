'use client';
// FitText (phase 5): giant one-line display type that ALWAYS fits its container.
// CSS gives a sensible fluid size first (pass `fallback`, e.g. "clamp(56px, 11vw, 190px)"); after mount the text is
// measured and --fit-size is set so its width is at most the container's content width (× `fill`), capped at `max` px
// and floored at `min` px. Re-measures on container resize and once web fonts are ready. No layout shift on resize
// storms (one rAF per change). Works with any tag; children should be a single line of text.
import { createElement, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';

type Props = {
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span' | 'div';
  className?: string;
  children: ReactNode;
  /** CSS font-size used before measuring (and without JS). */
  fallback?: string;
  min?: number;
  max?: number;
  /** Fraction of the container width the text may use (default .98). */
  fill?: number;
  id?: string;
  style?: CSSProperties;
  'aria-hidden'?: boolean;
};

export default function FitText({ as = 'span', className, children, fallback = 'clamp(48px, 10vw, 180px)', min = 24, max = 400, fill = 0.98, id, style, ...rest }: Props) {
  const ref = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    const box = el?.parentElement;
    if (!el || !box) return;
    let raf = 0;
    const fit = () => {
      raf = 0;
      const cs = getComputedStyle(box);
      const avail = (box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) * fill;
      if (avail <= 0) return;
      el.style.setProperty('--fit-size', '100px');
      const w = el.scrollWidth;
      if (!w) return;
      const size = Math.max(min, Math.min(max, (avail / w) * 100));
      el.style.setProperty('--fit-size', `${size.toFixed(2)}px`);
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(fit); };
    fit();
    const ro = new ResizeObserver(queue);
    ro.observe(box);
    document.fonts?.ready.then(queue).catch(() => {});
    return () => { ro.disconnect(); if (raf) cancelAnimationFrame(raf); };
  }, [min, max, fill]);

  return createElement(
    as,
    {
      ref,
      id,
      className: `fit-text${className ? ` ${className}` : ''}`,
      style: { display: 'block', width: 'max-content', maxWidth: 'none', whiteSpace: 'nowrap', fontSize: `var(--fit-size, ${fallback})`, ...style } as CSSProperties,
      'aria-hidden': rest['aria-hidden'],
    },
    children,
  );
}
