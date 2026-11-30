'use client';
// useInView – true while the element is within the viewport (+ rootMargin). Phase 4 shared helper (p4-motion).
// Use it to start/stop JS or CSS loops only while visible:  const live = useInView(ref);  data-live={live}
import { useEffect, useState, type RefObject } from 'react';

export function useInView(ref: RefObject<Element | null>, rootMargin = '10% 0px') {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin]);
  return inView;
}
