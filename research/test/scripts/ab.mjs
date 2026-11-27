import { chromium } from 'playwright';
import fs from 'fs';
const OUT = process.env.HOME + '/Projects/Panat-Ruangsri-wt/phase2b/research/test/shots';
fs.mkdirSync(OUT, { recursive: true });
const servers = { before: 'http://localhost:3271', after: 'http://localhost:3270' };
const widths = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };
const pages = ['software-developer', 'founder', 'side-jobs', 'hobbys'];
const browser = await chromium.launch({ channel: 'chromium', args: ['--ignore-gpu-blocklist'] });
const log = [];
for (const [wname, vp] of Object.entries(widths)) {
  for (const [sname, base] of Object.entries(servers)) {
    // (A) full /panat with normal motion: scroll through, then full-page shot
    {
      const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: wname === 'mobile', hasTouch: wname === 'mobile' });
      const p = await ctx.newPage();
      await p.goto(base + '/panat', { waitUntil: 'networkidle' });
      const h = await p.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < h; y += vp.height / 2) { await p.evaluate((y) => window.scrollTo(0, y), y); await p.waitForTimeout(120); }
      // quote section + following viewport-sized shots
      const quoteTop = await p.evaluate(() => { const q = document.querySelector('.quote, [class*="quote"]'); return q ? q.getBoundingClientRect().top + scrollY : 0; });
      for (let k = 0; k < 4; k++) {
        await p.evaluate((y) => window.scrollTo(0, y), quoteTop + k * vp.height); await p.waitForTimeout(900);
        await p.screenshot({ path: `${OUT}/${sname}-${wname}-quote-${k}.png` });
      }
      await ctx.close();
    }
    // reduced-motion contexts for stable full-page + unchanged checks
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, reducedMotion: 'reduce', isMobile: wname === 'mobile', hasTouch: wname === 'mobile' });
    const p = await ctx.newPage();
    await p.goto(base + '/panat', { waitUntil: 'networkidle' });
    const h = await p.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < h; y += vp.height) { await p.evaluate((y) => window.scrollTo(0, y), y); await p.waitForTimeout(80); }
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(500);
    const parts = [];
    for (let y = 0, n = 0; y < h; y += 6000, n++) { const f = `/tmp/p2b-tools/chunk-${sname}-${wname}-${n}.png`; await p.screenshot({ path: f, fullPage: true, clip: { x: 0, y, width: vp.width, height: Math.min(6000, h - y) } }); parts.push(f); }
    (await import('child_process')).execFileSync('magick', [...parts, '-append', `${OUT}/${sname}-${wname}-panat-full.png`]);
    log.push(`${sname} ${wname} /panat height=${h}`);
    // (B) card overlays, like a user: scroll to the card, click its Details button
    for (let i = 0; i < pages.length; i++) {
      await p.goto(base + '/panat', { waitUntil: 'networkidle' });
      const label = ['Software Developer','Founder & CEO','Side Jobs','Hobbies'][i];
      let ok = 0, how = 'event';
      let link = p.getByRole('link', { name: label, exact: true }).locator('visible=true').first();
      if (!(await link.count())) {
        const menu = p.getByRole('button', { name: /menu/i }).locator('visible=true').first();
        if (await menu.count()) { await menu.click(); await p.waitForTimeout(700); }
        link = p.getByRole('link', { name: label, exact: true }).locator('visible=true').first();
      }
      if (await link.count()) { await link.click(); ok = 1; how = 'header-link'; }
      else { await p.evaluate((s) => window.dispatchEvent(new CustomEvent('panat:open-detail', { detail: s })), pages[i]); }
      await p.waitForTimeout(2000);
      await p.waitForTimeout(1500);
      await p.screenshot({ path: `${OUT}/${sname}-${wname}-overlay-${pages[i]}.png` });
      const title = await p.locator('#details-sheet-title').textContent().catch(() => null);
      log.push(`${sname} ${wname} overlay ${pages[i]} via=${how} title=${title}`);
    }
    for (const slug of pages) {
      await p.goto(`${base}/panat/${slug}`, { waitUntil: 'networkidle' });
      const hh = await p.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < hh; y += vp.height) { await p.evaluate((y) => window.scrollTo(0, y), y); await p.waitForTimeout(60); }
      await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(500);
      await p.screenshot({ path: `${OUT}/${sname}-${wname}-page-${slug}.png`, fullPage: true });
    }
    await ctx.close();
  }
}
await browser.close();
console.log(log.join('\n'));
