import { chromium } from 'playwright';
const OUT = process.env.HOME + '/Projects/Panat-Ruangsri-wt/phase2b/research/test/shots';
const b = await chromium.launch({ channel: 'chromium', args: ['--ignore-gpu-blocklist'] });
// 1) fix verification
for (const mobile of [false, true]) {
  const p = await b.newPage(mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } });
  const req = []; p.on('request', r => /app\.webp|list\.webp|pipeline/.test(r.url()) && req.push(1));
  await p.goto('http://localhost:3270/panat', { waitUntil: 'networkidle' });
  const media = p.locator('#story-software .sw-card__media.has-alt').first();
  await media.evaluate(e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(1500);
  console.log('FIX', mobile ? 'mobile' : 'desktop', 'alt loaded before hover:', await media.locator('.sw-frame__img--alt').evaluate(e => e.naturalWidth), 'alt requests:', req.length);
  if (!mobile) { await media.hover(); await p.waitForTimeout(1000); await media.screenshot({ path: `${OUT}/qa/fix-hover-alt-desktop.png` }); }
  await p.close();
}
// 2) desktop pin reaches last card; mobile carousel scrollable
{ const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto('http://localhost:3270/panat', { waitUntil: 'networkidle' });
  const end = await p.evaluate(() => { const pin = document.querySelector('.story-mo-pin'); const t = pin.getBoundingClientRect().top + scrollY; return t + pin.offsetHeight - innerHeight - 2; });
  for (let y = end - 3000; y <= end; y += 300) { await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(120); }
  await p.waitForTimeout(800);
  console.log('PIN last card', await p.evaluate(() => { const c = [...document.querySelectorAll('.story-mo-card')].at(-1).getBoundingClientRect(); return { left: Math.round(c.left), right: Math.round(c.right), vw: innerWidth }; }));
  await p.screenshot({ path: `${OUT}/qa/pin-end-desktop.png` }); await p.close(); }
{ const p = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await p.goto('http://localhost:3270/panat', { waitUntil: 'networkidle' });
  console.log('MOBILE carousel', await p.evaluate(() => { const t = document.querySelector('.story-mo-track'); const s = getComputedStyle(t); return { overflowX: s.overflowX, scrollW: t.scrollWidth, clientW: t.clientWidth, cards: t.children.length }; }));
  await p.close(); }
// 3) before/after: quote section + the start of what follows
for (const [w, vp] of Object.entries({ desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } }))
for (const [s, base] of Object.entries({ before: 'http://localhost:3271', after: 'http://localhost:3270' })) {
  const ctx = await b.newContext({ viewport: vp, isMobile: w==='mobile', hasTouch: w==='mobile' });
  const p = await ctx.newPage(); await p.goto(base + '/panat', { waitUntil: 'networkidle' });
  const q = await p.evaluate(() => { const e = document.querySelector('.quote__mark')?.closest('section') || document.querySelector('.quote__mark').parentElement; return { top: e.getBoundingClientRect().top + scrollY, h: e.offsetHeight }; });
  const h = await p.evaluate(() => document.documentElement.scrollHeight);
  const parts = [];
  for (let y = q.top - vp.height, k = 0; y < Math.min(h, q.top + q.h + 6 * vp.height); y += vp.height, k++) {
    await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(1100);
    const f = `${OUT}/${s}-${w}-scroll-${String(k).padStart(2,'0')}.png`; await p.screenshot({ path: f }); parts.push(f);
  }
  (await import('child_process')).execFileSync('magick', [...parts, '-resize', w==='desktop' ? '50%' : '100%', '+append', `${OUT}/${s}-${w}-strip.png`]);
  console.log(s, w, 'quote at', Math.round(q.top), 'shots', parts.length, 'pageH', h);
  await ctx.close();
}
await b.close();
