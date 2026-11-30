// Clipping check for the p5-pacing sections (Software overlay names, transition labels, RebThai cover).
// For every size: Software project names (pinned: each project mid-segment; cards: each spread) must sit inside the
// viewport's safe area and inside their line mask with room for ascenders/descenders; the pinned text column must not
// overflow; transition labels (hold frame) and the RebThai heading/copy must be inside the viewport.
// Usage: PW=…/playwright BASE=http://localhost:3513 node research/pacing/clip.mjs [--shots] [--reduced]
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const { chromium } = await import(process.env.PW ? path.join(process.env.PW, 'index.mjs') : 'playwright');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const BASE = process.env.BASE || 'http://localhost:3513';
const SHOTS = process.argv.includes('--shots');
const REDUCED = process.argv.includes('--reduced');
const OUT = path.join(HERE, 'clip-shots');
if (SHOTS) fs.mkdirSync(OUT, { recursive: true });
const SIZES = (process.env.SIZES || '360x740,390x844,768x1024,1024x768,1280x720,1440x900,1920x1080,2560x1200,1440x700,1280x1200').split(',').map((s) => s.split('x').map(Number));

const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist'] });
const problems = [];
for (const [width, height] of SIZES) {
  const key = `${width}x${height}${REDUCED ? '-reduced' : ''}`;
  const mobile = width <= 760;
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: REDUCED ? 'reduce' : 'no-preference', isMobile: mobile, hasTouch: mobile });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 160)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 160)); });
  await page.goto(BASE + '/panat', { waitUntil: 'networkidle' });
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < total; y += height * 1.5) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(60); }
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  const mode = await page.evaluate(() => document.querySelector('.sw3d')?.dataset.mode);
  const n = await page.evaluate(() => document.querySelectorAll('.sw-proj').length);
  for (let i = 0; i < n; i++) {
    await page.evaluate(({ i, n }) => {
      const t = document.querySelector('.sw3d'); const r = t.getBoundingClientRect(); const top = r.top + scrollY;
      if (t.dataset.mode === 'pinned') scrollTo(0, top + ((i + 0.5) / n) * (r.height - innerHeight));
      else { const it = document.querySelectorAll('.sw-proj')[i]; scrollTo(0, it.getBoundingClientRect().top + scrollY - 60); }
    }, { i, n });
    await page.waitForTimeout(1200);
    // wait until the name transitions have settled (time-based CSS transitions)
    await page.waitForFunction((i) => [...document.querySelectorAll('.sw-proj')[i].querySelectorAll('.sw-proj__name-line > span')].every((s) => !s.getAnimations().length), i, { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(200);
    const res = await page.evaluate((i) => {
      const out = [];
      const vw = document.documentElement.clientWidth, vh = innerHeight;
      const item = document.querySelectorAll('.sw-proj')[i];
      const name = item.querySelector('.sw-proj__name');
      const fs = parseFloat(getComputedStyle(name).fontSize);
      for (const line of name.querySelectorAll('.sw-proj__name-line')) {
        const lr = line.getBoundingClientRect(), sr = line.firstElementChild.getBoundingClientRect();
        // Inter Tight at line-height .84: the span box is the content box minus .185em half-leading per side, so glyph
        // tops (i-dots, apostrophes, ascenders ≈ .76em) stay ≈ .03em inside the span top and descenders (≈ .24em)
        // reach ≈ .055em below the span bottom. Require .06em / .1em of mask room to be safe.
        if (sr.top - .06 * fs < lr.top - 1 || sr.bottom + .1 * fs > lr.bottom + 1) out.push(`mask-vertical "${line.textContent.trim()}" span ${sr.top|0}-${sr.bottom|0} mask ${lr.top|0}-${lr.bottom|0} fs ${fs|0}`);
        if (line.scrollWidth > line.clientWidth + 1) out.push(`mask-horizontal "${line.textContent.trim()}" ${line.scrollWidth}>${line.clientWidth}`);
        if (sr.left < 8 || sr.right > vw - 8) out.push(`viewport "${line.textContent.trim()}" ${sr.left|0}..${sr.right|0} / ${vw}`);
      }
      const text = item.querySelector('.sw-proj__text');
      if (document.querySelector('.sw3d').dataset.mode === 'pinned') {
        if (text.scrollHeight > text.clientHeight + 2) out.push(`column overflow ${text.scrollHeight}>${text.clientHeight}`);
        const tr = text.getBoundingClientRect();
        for (const el of text.querySelectorAll('.sw-proj__links, .sw-proj__kicker')) { const r = el.getBoundingClientRect(); if (r.bottom > vh - 70 || r.top < 60) out.push(`column item off safe area ${el.className} ${r.top|0}-${r.bottom|0}`); }
        void tr;
      }
      return { out, fs: Math.round(fs) };
    }, i);
    res.out.forEach((p) => problems.push(`${key} [${mode}] project ${i + 1}: ${p}`));
    if (SHOTS) await page.screenshot({ path: `${OUT}/${key}-sw${i + 1}.png` });
  }
  // transitions at hold frame + restaurant cover
  for (const sel of ['.story-transition--blinds', '.story-transition--collide', '.story-transition--stamp', '.story-rm-pin']) {
    for (const f of sel === '.story-rm-pin' ? [0.7] : [0.5]) {
      await page.evaluate(({ sel, f }) => { const el = document.querySelector(sel); const r = el.getBoundingClientRect(); scrollTo(0, r.top + scrollY + Math.max(0, r.height - innerHeight) * f); }, { sel, f });
      await page.waitForTimeout(sel === '.story-rm-pin' ? 1500 : 350);
      const out = await page.evaluate((sel) => {
        const vw = document.documentElement.clientWidth, vh = innerHeight, o = [];
        const targets = sel === '.story-rm-pin' ? ['.story-rm-title', '.story-rm-text', '.story-rm-ticket', '.story-rm-mast'] : ['.st-blinds__label', '.st-collide__label', '.st-stamp__label', '.st-stamp__seal'];
        for (const t of targets) {
          const el = document.querySelector(sel + ' ' + t); if (!el) continue;
          const cs = getComputedStyle(el); if (cs.display === 'none' || +cs.opacity < .5) continue;
          const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) continue;
          const pinned = getComputedStyle(el.closest('.story-rm-stage, .story-pin__sticky')).position === 'sticky';
          if (r.left < 0 || r.right > vw || (pinned && (r.top < 0 || r.bottom > vh))) o.push(`${t} ${r.left|0},${r.top|0} → ${r.right|0},${r.bottom|0} (vp ${vw}x${vh})`);
        }
        return o;
      }, sel);
      out.forEach((p) => problems.push(`${key} ${sel}@${f}: ${p}`));
      if (SHOTS && (f === 0.5 || f === 0.7)) await page.screenshot({ path: `${OUT}/${key}-${sel.replace(/\W+/g, '')}.png` });
    }
  }
  const ov = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (ov > 0) problems.push(`${key}: horizontal overflow ${ov}px`);
  errors.forEach((e) => problems.push(`${key}: console ${e}`));
  console.log(key, mode, 'done');
  await ctx.close();
}
await browser.close();
console.log(problems.length ? problems.join('\n') : 'NO PROBLEMS');
fs.writeFileSync(path.join(HERE, `clip-${REDUCED ? 'reduced' : 'motion'}.txt`), problems.join('\n') + '\n');
