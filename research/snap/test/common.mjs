// Shared helpers for the phase-6 soft-snap tests.
export { chromium, webkit, devices } from '/Users/panat.ruangsri/JARVIS/node_modules/playwright/index.mjs';
export const DIR = new URL('.', import.meta.url).pathname;
export const HEADED = { headless: false };
export const P6 = 'http://localhost:3621';
export const P5 = 'http://localhost:3620';
export const PAGES = ['/', '/panat', '/panat/software-developer', '/panat/founder', '/panat/side-jobs', '/panat/hobbys', '/panat/legal/privacy'];
export const C = { FORWARD: 0.28, BACK: 0.12, PIN: 0.16, MIN: 4 };

// installed in every page: replica of collectAnchors / inFreeZone / pickAnchor + rAF sampler
export const INIT = `
(() => {
  const C = { FORWARD: .28, BACK: .12, PIN: .16, MIN: 4 };
  const docTop = (el) => { let y = 0; for (let n = el; n; n = n.offsetParent) y += n.offsetTop; return y; };
  const insideSticky = (el) => { for (let n = el; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).position === 'sticky') return true; return false; };
  const label = (el) => (el.id ? '#' + el.id : '') + '.' + String(el.className || '').split(' ')[0];
  window.__snapT = {
    max() { return document.documentElement.scrollHeight - innerHeight; },
    anchors() {
      const vh = innerHeight, max = this.max(), out = [];
      document.querySelectorAll('[data-snap]').forEach((el) => { if (!el.offsetParent || insideSticky(el)) return;
        out.push({ y: docTop(el) + (Number(el.dataset.snap) || 0), radius: 1, el: label(el) }); });
      document.querySelectorAll('[data-snap-pin]').forEach((el) => { const travel = el.offsetHeight - vh; if (travel < 40) return; const top = docTop(el);
        (el.dataset.snapPin || '0,1').split(',').map(Number).filter(Number.isFinite).forEach((f) => out.push({ y: top + Math.min(1, Math.max(0, f)) * travel, radius: C.PIN / C.FORWARD, el: label(el) + ' pin' + f })); });
      return out.filter((a) => a.y >= 0 && a.y <= max + 1).map((a) => ({ ...a, y: Math.round(Math.min(max, a.y)) })).sort((a, b) => a.y - b.y);
    },
    // free-zone check for a hypothetical scroll position (uses doc coordinates)
    freeAt(pos) { const c = pos + innerHeight / 2; return [...document.querySelectorAll('[data-snap-free]')].some((el) => { const r = el.getBoundingClientRect(); const top = r.top + scrollY; return r.height > 0 && top < c && top + r.height > c; }); },
    pick(pos, dir, anchors) { const vh = innerHeight; let best = null, bs = Infinity;
      for (const a of anchors) { const d = a.y - pos, dist = Math.abs(d); const ahead = dir === 0 || Math.sign(d) === dir;
        const lim = (ahead ? C.FORWARD : C.BACK) * a.radius * vh; if (dist > lim) continue; const s = dist / lim; if (s < bs) { bs = s; best = a; } }
      return best; },
    expect(pos, dir) { const max = this.max(); if (pos <= 0 || pos >= max || this.freeAt(pos)) return null; const a = this.pick(pos, dir, this.anchors()); return a && Math.abs(a.y - pos) >= C.MIN ? a : null; },
    sample(ms) { return new Promise((res) => { const s = [], t0 = performance.now(); const f = (t) => { s.push([Math.round(t - t0), scrollY]); if (t - t0 < ms) requestAnimationFrame(f); else res(s); }; requestAnimationFrame(f); }); },
    lenis() { return document.documentElement.classList.contains('lenis'); },
  };
  window.__errs = [];
  window.wheelBurst = (n, d, interval) => new Promise((res) => { let i = 0; const fire = () => {
    const t = document.elementFromPoint(innerWidth / 2, innerHeight / 2) || document.body;
    t.dispatchEvent(new WheelEvent('wheel', { deltaY: d, deltaMode: 0, bubbles: true, cancelable: true, composed: true, clientX: innerWidth / 2, clientY: innerHeight / 2 }));
    if (++i < n) setTimeout(fire, interval); else res(); }; fire(); });
})();`;

export function analyse(samples, { tail = 800 } = {}) {
  const ys = samples.map((s) => s[1]);
  const final = ys[ys.length - 1];
  const end = samples[samples.length - 1][0];
  const tailYs = samples.filter((s) => s[0] >= end - tail).map((s) => s[1]);
  const settled = Math.max(...tailYs.map((y) => Math.abs(y - final))) <= 1;
  let reversals = 0, lastSign = 0;
  for (let i = 1; i < ys.length; i++) { const d = ys[i] - ys[i - 1]; if (Math.abs(d) < 0.5) continue; const s = Math.sign(d); if (lastSign && s !== lastSign) reversals++; lastSign = s; }
  return { start: ys[0], final, settled, reversals, travel: final - ys[0] };
}

export async function jump(page, y) {
  await page.evaluate((y) => window.scrollTo(0, y), y);
  await page.waitForTimeout(500);
  return page.evaluate(() => scrollY);
}

// wheel from the current resting position so that the intended (no-snap) stop is `target`; returns the intended stop.
// Lenis pages: trusted mouse.wheel is too slow/irregular here (and DPR-scaled), so dispatch WheelEvents in-page at an
// exact cadence (Lenis + soft-snap both listen on window). Native pages: real mouse.wheel, intended = start + observed deltas.
export async function wheelTo(page, target, { step = 60, interval = 16 } = {}) {
  const { y, lenis } = await page.evaluate(() => ({ y: scrollY, lenis: __snapT.lenis() }));
  const sign = Math.sign(target - y) || 1;
  if (lenis) {
    const n = Math.max(1, Math.round(Math.abs(target - y) / (step * 0.4)));
    await page.evaluate(({ n, d, interval }) => wheelBurst(n, d, interval), { n, d: sign * step, interval });
    return { intended: y + sign * n * step * 0.4, n, sign };
  }
  await page.evaluate(() => { window.__wsum = 0; window.__wl ||= addEventListener('wheel', (e) => { if (!e.defaultPrevented) __wsum += e.deltaY; }, { passive: true }) || 1; });
  const n = Math.max(1, Math.round(Math.abs(target - y) / step));
  for (let i = 0; i < n; i++) { await page.mouse.wheel(0, sign * step); await page.waitForTimeout(interval); }
  const sum = await page.evaluate(() => __wsum);
  return { intended: Math.max(0, y + sum), n, sign, native: true };
}

export function watchErrors(page, bucket, tag) {
  page.on('console', (m) => { if (m.type() === 'error') bucket.push(`${tag} console: ${m.text().slice(0, 200)}`); });
  page.on('pageerror', (e) => bucket.push(`${tag} pageerror: ${String(e).slice(0, 200)}`));
}

export async function openPage(browser, url, opts = {}) {
  const ctx = await browser.newContext(opts.ctx || { viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  if (opts.reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(INIT);
  if (opts.errors) watchErrors(page, opts.errors, url);
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
  return { ctx, page };
}
