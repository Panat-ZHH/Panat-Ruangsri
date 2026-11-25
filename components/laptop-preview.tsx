'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { usePrivacy } from '@/components/privacy-preferences';
import Link from 'next/link';

const SITE_URL = 'https://wendico.ch';
const VIEWPORT_WIDTH = 1280;

export default function LaptopPreview() {
  const { external, allowExternal } = usePrivacy();
  const [open, setOpen] = useState(true);
  const [scale, setScale] = useState(0.5);
  const displayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const display = displayRef.current;
    if (!display) return;
    const observer = new ResizeObserver(() => setScale(display.clientWidth / VIEWPORT_WIDTH));
    observer.observe(display);
    return () => observer.disconnect();
  }, []);

  const tilt = (event: MouseEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    event.currentTarget.style.setProperty('--laptop-turn', `${(x * 10).toFixed(2)}deg`);
  };

  return (
    <div
      className="sf-laptop laptop"
      data-open={open}
      onMouseMove={tilt}
      onMouseLeave={(event) => event.currentTarget.style.setProperty('--laptop-turn', '0deg')}
    >
      <span className="lab-grid lab-grid--light" aria-hidden="true" />
      <span className="laptop__beam" aria-hidden="true" />
      <div className="laptop__scene">
        <div className="laptop__hint" data-hidden={!open} aria-hidden="true">
          <svg viewBox="0 0 240 170" fill="none">
            <path className="laptop__hint-line" d="M4 150 H96 L190 60 H236" />
            <path className="laptop__hint-head" d="M236 54 V66 M230 60 H242" />
          </svg>
          <span>scroll</span>
        </div>
        <div className="laptop__body">
          <div className="laptop__lid">
            <div className="laptop__screen">
              <div ref={displayRef} className="laptop__display">
                {external ? <iframe
                  src={SITE_URL}
                  title="Wendico website"
                  loading="lazy"
                  sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
                  referrerPolicy="no-referrer"
                  tabIndex={open ? 0 : -1}
                  style={{ width: VIEWPORT_WIDTH, height: `${100 / scale}%`, transform: `scale(${scale})` }}
                /> : (
                  <div className="laptop__consent">
                    <strong>Wendico live</strong>
                    <p>This preview loads the external website wendico.ch and sends data such as your IP address.</p>
                    <button type="button" onClick={allowExternal}>Load live preview</button>
                    <Link href="/panat/legal/privacy">Privacy notice</Link>
                  </div>
                )}
              </div>
            </div>
            <button type="button" className="laptop__cover" aria-label="Open laptop" tabIndex={open ? -1 : 0} onClick={() => setOpen(true)}>
              <span>W</span>
            </button>
          </div>
          <div className="laptop__base">
            <span className="laptop__keys" aria-hidden="true" />
            <span className="laptop__pad" aria-hidden="true" />
          </div>
        </div>
      </div>
      <div className="laptop__controls">
        <a className="slot-button laptop__visit" href={SITE_URL} target="_blank" rel="noopener noreferrer">
          <span className="slot-button__roll">
            <span>Visit wendico.ch <span aria-hidden="true">↗</span></span>
            <span aria-hidden="true">Visit wendico.ch ↗</span>
          </span>
        </a>
        <button type="button" className="slot-button laptop__toggle" aria-pressed={!open} onClick={() => setOpen(!open)}>
          <span className="slot-button__roll">
            <span>{open ? 'Close laptop' : 'Open laptop'}</span>
            <span aria-hidden="true">{open ? 'Close laptop' : 'Open laptop'}</span>
          </span>
        </button>
      </div>
    </div>
  );
}
