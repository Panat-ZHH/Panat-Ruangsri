import { chromium } from 'playwright';
const OUT = process.env.HOME + '/Projects/Panat-Ruangsri-wt/phase2b/research/test/shots';
const servers = { before: 'http://localhost:3271', after: 'http://localhost:3270' };
const widths = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };
const b = await chromium.launch({ channel: 'chromium', args: ['--ignore-gpu-blocklist'] });
for (const [w, vp] of Object.entries(widths)) for (const [s, base] of Object.entries(servers)) {
  const ctx = await b.newContext({ viewport: vp, reducedMotion: 'reduce', isMobile: w==='mobile', hasTouch: w==='mobile' });
  const p = await ctx.newPage();
  for (const slug of ['software-developer','founder','side-jobs','hobbys']) {
    await p.goto(`${base}/panat/${slug}`, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.querySelectorAll('img').forEach(i => i.loading = 'eager'));
    const hh = await p.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < hh; y += vp.height/2) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(100); }
    await p.waitForFunction(() => [...document.images].every(i => i.complete), null, { timeout: 15000 });
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(1500);
    await p.screenshot({ path: `${OUT}/${s}-${w}-page-${slug}.png`, fullPage: true });
  }
  await ctx.close();
}
await b.close();
