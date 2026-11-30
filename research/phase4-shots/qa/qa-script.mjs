import { chromium } from '/Users/panat.ruangsri/JARVIS/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';
const BASE = process.env.BASE || 'http://localhost:3471';
const OUT = process.env.OUT;
const MODE = process.argv[2] || 'all';
fs.mkdirSync(OUT, { recursive: true });
const exe = process.env.HOME + '/Library/Caches/ms-playwright/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';
const browser = await chromium.launch({ executablePath: fs.existsSync(exe) ? exe : undefined, headless: process.env.HEADED ? false : true,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
const report = {};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function wire(page, bag) {
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) bag.console.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
  page.on('pageerror', (e) => bag.console.push(`pageerror: ${e.message.slice(0, 300)}`));
  page.on('requestfailed', (r) => bag.failed.push(`${r.url()} ${r.failure()?.errorText}`));
  page.on('response', (r) => { if (r.status() >= 400) bag.failed.push(`${r.status()} ${r.url()}`); });
  page.on('request', (r) => { if (r.resourceType() === 'script') bag.scripts.push({ url: r.url().split('/').pop(), y: null }); });
}
async function scrollTo(page, y, wait = 650) {
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), y);
  await sleep(wait);
}
async function segments(page) {
  return page.evaluate(() => {
    const els = [...document.querySelectorAll('.story > .story-transition, .story > section.story-transition, .story > [data-chapter], .story > * ')]
      .filter((e) => e.matches('.story-transition, [data-chapter], [class*="story-transition"]'));
    const vh = innerHeight;
    return els.map((e) => { const r = e.getBoundingClientRect(); return {
      name: e.dataset.chapter ? 'ch-' + e.dataset.chapter : 't-' + (e.querySelector('.story-transition__hud-index, [class*=index]')?.textContent?.trim() || e.className.split(' ').join('.')),
      top: Math.round(r.top + scrollY), h: Math.round(r.height), vh }; });
  });
}
const states = (page) => page.evaluate(() => ({
  sw3d: document.querySelector('[data-sw3d-track]')?.dataset.sw3d ?? null,
  f3d: document.querySelector('[data-f3d]')?.dataset.f3d ?? null,
  canvases: [...document.querySelectorAll('.story canvas')].map((c) => ({ cls: c.className.slice(0, 40), w: c.width, cw: c.clientWidth, ratio: c.clientWidth ? +(c.width / c.clientWidth).toFixed(3) : null })),
}));

async function storyRun(label, ctxOpts, opts = {}) {
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  const bag = { console: [], failed: [], scripts: [] };
  wire(page, bag);
  await page.goto(BASE + '/panat', { waitUntil: 'networkidle' });
  await sleep(1500);
  const r = { label };
  r.glInfo = await page.evaluate(() => { try { const c = document.createElement('canvas'); const gl = c.getContext('webgl2'); const d = gl.getExtension('WEBGL_debug_renderer_info'); return gl ? gl.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : gl.RENDERER) : 'none'; } catch (e) { return 'err ' + e; } });
  r.atTop = { ...(await states(page)), scripts: bag.scripts.map((s) => s.url) };
  const segs = await segments(page);
  r.segments = segs;
  let n = 0;
  const shots = [];
  for (const s of segs) {
    const isT = s.name.startsWith('t-');
    const span = Math.max(0, s.h - s.vh);
    const count = isT ? 5 : Math.min(10, Math.max(4, Math.ceil(span / s.vh) + 1));
    const ys = [s.top - Math.round(s.vh * 0.5)];
    for (let i = 0; i < count; i++) ys.push(s.top + Math.round(span * (count === 1 ? 0 : i / (count - 1))));
    for (const y of ys) {
      const before = bag.scripts.length;
      await scrollTo(page, y, opts.wait ?? 700);
      const st = await states(page);
      const newScripts = bag.scripts.slice(before).map((x) => x.url);
      if (newScripts.length) (r.lazyLoads ??= []).push({ at: s.name, y, newScripts, st });
      const file = `${label}-${String(++n).padStart(2, '0')}-${s.name.replace(/[^a-z0-9-]/gi, '')}-y${y}.jpg`;
      await page.screenshot({ path: `${OUT}/${file}`, type: 'jpeg', quality: 62 });
      shots.push(file);
    }
  }
  r.shots = shots.length;
  r.final = await states(page);
  r.console = [...new Set(bag.console)];
  r.failed = [...new Set(bag.failed)];
  await ctx.close();
  return r;
}

async function fpsRun() {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const bag = { console: [], failed: [], scripts: [] }; wire(page, bag);
  await page.goto(BASE + '/panat?sw3d-fixed', { waitUntil: 'networkidle' });
  await sleep(1000);
  const segs = await segments(page);
  const out = {};
  for (const name of (process.env.FPS_SEGS||'ch-restaurant,ch-software,ch-founder').split(',')) {
    const s = segs.find((x) => x.name === name);
    await scrollTo(page, s.top - s.vh, 2500); // let lazy WebGL mount + warm up
    out[name] = await page.evaluate(async ({ from, to, ms }) => {
      const deltas = []; let last = performance.now(); const t0 = last;
      await new Promise((res) => { function f(t) { deltas.push(t - last); last = t; const p = Math.min(1, (t - t0) / ms);
        window.scrollTo(0, from + (to - from) * p); if (p < 1) requestAnimationFrame(f); else res(); } requestAnimationFrame(f); });
      deltas.shift();
      const secs = []; let acc = 0, fr = 0;
      for (const d of deltas) { acc += d; fr++; if (acc >= 1000) { secs.push(fr * 1000 / acc); acc = 0; fr = 0; } }
      const sorted = [...deltas].sort((a, b) => a - b);
      return { frames: deltas.length, avgFps: +(1000 * deltas.length / deltas.reduce((a, b) => a + b, 0)).toFixed(1),
        minFps1s: +Math.min(...secs).toFixed(1), p95ms: +sorted[Math.floor(sorted.length * 0.95)].toFixed(1), maxMs: +sorted.at(-1).toFixed(1),
        over33ms: deltas.filter((d) => d > 33.4).length };
    }, { from: s.top - s.vh * 0.5, to: s.top + s.h - s.vh * 0.5, ms: +(process.env.FPS_MS||12000) });
    out[name].state = await states(page);
  }
  out.console = [...new Set(bag.console)];
  await ctx.close();
  return out;
}

async function pages() {
  const res = {};
  for (const [lbl, vp] of [['d', { width: 1440, height: 900 }], ['m', { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]]) {
    for (const slug of ['', 'software-developer', 'founder', 'side-jobs', 'hobbys']) {
      const ctx = await browser.newContext(vp.isMobile ? { viewport: { width: vp.width, height: vp.height }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: vp });
      const page = await ctx.newPage(); const bag = { console: [], failed: [], scripts: [] }; wire(page, bag);
      await page.goto(`${BASE}/panat${slug ? '/' + slug : ''}`, { waitUntil: 'networkidle' });
      await sleep(1200);
      if (slug) {
        await page.screenshot({ path: `${OUT}/detail-${lbl}-${slug}.jpg`, type: 'jpeg', quality: 62, fullPage: true });
      } else {
        // card grid (above the story)
        const y = await page.evaluate(() => { const e = document.querySelector('.story'); return e ? e.getBoundingClientRect().top + scrollY : 0; });
        await page.screenshot({ path: `${OUT}/cards-${lbl}.jpg`, type: 'jpeg', quality: 62, fullPage: true, clip: undefined }).catch(() => {});
        res['cards-story-top-' + lbl] = y;
      }
      res[`${lbl}:${slug || 'panat-top'}`] = { console: [...new Set(bag.console)], failed: [...new Set(bag.failed)] };
      await ctx.close();
    }
  }
  return res;
}

if (MODE === 'all' || MODE === 'story') {
  report.desktop = await storyRun("desktop", { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  report.mobile = await storyRun('mobile', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  report.reduced = await storyRun('reduced', { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }, { wait: 400 });
}
if (MODE === 'all' || MODE === 'fps') report.fps = await fpsRun();
if (MODE === 'all' || MODE === 'pages') report.pages = await pages();
fs.writeFileSync(`${OUT}/qa-${MODE}.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, (k, v) => (k === 'segments' ? v.map((s) => `${s.name}@${s.top}+${s.h}`) : v), 2).slice(0, 12000));
await browser.close();
