import { chromium } from 'playwright';
import fs from 'fs';
const OUT = process.env.HOME + '/Projects/Panat-Ruangsri-wt/phase2b/research/test/shots/qa';
fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || 'http://localhost:3270';
const b = await chromium.launch({ channel: 'chromium', args: ['--ignore-gpu-blocklist'] });
const res = {};
for (const [w, vp] of Object.entries({ desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } }))
for (const motion of ['motion', 'reduced']) {
  const key = `${w}-${motion}`; const r = res[key] = { console: [], failed: [], bad: [] };
  const ctx = await b.newContext({ viewport: vp, reducedMotion: motion === 'reduced' ? 'reduce' : 'no-preference', isMobile: w==='mobile', hasTouch: w==='mobile' });
  const p = await ctx.newPage();
  p.on('console', m => { if (['error','warning'].includes(m.type())) r.console.push(`${m.type()}: ${m.text().slice(0,200)}`); });
  p.on('pageerror', e => r.console.push('pageerror: ' + e.message.slice(0,200)));
  p.on('response', x => { if (x.status() >= 400) r.failed.push(`${x.status()} ${x.url()}`); });
  p.on('requestfailed', x => r.failed.push(`FAILED ${x.failure()?.errorText} ${x.url()}`));
  await p.goto(BASE + '/panat', { waitUntil: 'networkidle' });
  const storyTop = await p.evaluate(() => document.querySelector('#story').getBoundingClientRect().top + scrollY);
  const h = await p.evaluate(() => document.documentElement.scrollHeight);
  // jump to just before the quote, then scroll slowly through the story
  await p.evaluate((y) => scrollTo(0, y), Math.max(0, storyTop - 2 * vp.height)); await p.waitForTimeout(500);
  let n = 0, maxOverflow = 0;
  for (let y = storyTop - 2 * vp.height; y < h; y += Math.round(vp.height * 0.35)) {
    await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(180);
    if (motion === 'motion' && n % 3 === 0) {} 
    if ((y - storyTop) >= 0 && ((n++) % 2 === 0)) await p.screenshot({ path: `${OUT}/${key}-${String(n).padStart(3,'0')}.png` });
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); maxOverflow = Math.max(maxOverflow, ov);
  }
  await p.waitForTimeout(1500);
  r.maxOverflowPx = maxOverflow;
  r.data = await p.evaluate(() => {
    const story = document.querySelector('#story');
    const vw = innerWidth;
    const wide = [...story.querySelectorAll('*')].filter(e => { const b = e.getBoundingClientRect(); const cs = getComputedStyle(e); return b.width > 0 && (b.right > vw + 1 || b.left < -1) && !e.closest('[class*="marquee"],[aria-hidden="true"]'); })
      .slice(0, 15).map(e => `${e.tagName}.${(e.className?.baseVal ?? e.className)}`.slice(0, 90) + ` L${Math.round(e.getBoundingClientRect().left)} R${Math.round(e.getBoundingClientRect().right)}`);
    const clipped = (() => { let el = story; const out = []; while (el) { const s = getComputedStyle(el); out.push(s.overflowX); el = el.parentElement; } return out.join(','); })();
    const sections = [...story.querySelectorAll('section')].map(s => `${s.id}: ${s.querySelector('h2')?.textContent?.trim()}`);
    const sw = document.querySelector('#story-software');
    const projects = sw ? [...sw.querySelectorAll('h3')].map(h => h.textContent.trim()) : [];
    const links = [...story.querySelectorAll('a')].map(a => `${a.textContent.trim().replace(/\s+/g,' ').slice(0,40)} -> ${a.getAttribute('href')}`);
    const text = story.innerText;
    const imgs = [...story.querySelectorAll('img')]; const broken = imgs.filter(i => !i.complete || i.naturalWidth === 0).map(i => i.currentSrc || i.src);
    const notRevealed = [...story.querySelectorAll('[data-reveal]')].filter(e => !e.classList.contains('is-in')).map(e => `${e.tagName}.${e.className}`.slice(0,80));
    const invisible = [...story.querySelectorAll('h2,h3,p')].filter(e => { const s = getComputedStyle(e); return s.visibility === 'hidden' || +s.opacity < 0.05; }).length;
    const smallText = [...story.querySelectorAll('p,li,span,a')].filter(e => e.childElementCount===0 && e.textContent.trim().length > 20 && parseFloat(getComputedStyle(e).fontSize) < 11).map(e => `${parseFloat(getComputedStyle(e).fontSize)}px "${e.textContent.trim().slice(0,40)}"`);
    return { sections, projects, links, imgs: imgs.length, broken, notRevealed: notRevealed.length, notRevealedSample: notRevealed.slice(0,8), invisible, smallText: smallText.slice(0,12), smallTextCount: smallText.length, wide, clipped,
      forbidden: ['Gusti','Mini Tank','minitank','Gustavo','@gmail','@me.com','info.wendico'].filter(t => text.toLowerCase().includes(t.toLowerCase())),
      restaurant: document.querySelector('#story-restaurant')?.innerText.replace(/\s+/g,' ').slice(0, 900) };
  });
  await ctx.close();
}
await b.close();
fs.writeFileSync('/tmp/p2b-tools/qa.json', JSON.stringify(res, null, 1));
for (const [k, r] of Object.entries(res)) console.log(k, 'console', r.console.length, 'failed', r.failed.length, 'overflow', r.maxOverflowPx, 'broken', r.data.broken.length, '/', r.data.imgs, 'notRevealed', r.data.notRevealed, 'invisible', r.data.invisible, 'small', r.data.smallTextCount, 'wide', r.data.wide.length, 'forbidden', r.data.forbidden);
