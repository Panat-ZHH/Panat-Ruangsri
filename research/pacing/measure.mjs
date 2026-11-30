// Pacing / dead-scroll audit for /panat (phase 5, p5-pacing).
// For every pinned scene in the story (any element whose child is position: sticky), it records the pin length
// (total height in lvh and sticky travel in px / vh), then scrolls the travel in 2 % steps, screenshots each step,
// and measures how much of the frame changed versus the previous step (greyscale 240px-wide downsample, a pixel
// "changed" when it moved by > 18/255, kept as `diffs` for reference). Dead stretches use the structural metric
// below: runs ≥ 15 % of the pin, or ≥ 40vh of scroll, in which nothing differs visibly from the run's first frame.
// Usage: BASE=http://localhost:3513 node research/pacing/measure.mjs before|after [1440x900,1920x1080]
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Playwright is not a project dependency: set PW=/path/to/node_modules/playwright (falls back to a plain import).
const { chromium } = await import(process.env.PW ? path.join(process.env.PW, 'index.mjs') : 'playwright');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const LABEL = process.argv[2] || 'run';
const SIZES = (process.argv[3] || '1440x900,1920x1080').split(',').map((s) => s.split('x').map(Number));
const BASE = process.env.BASE || 'http://localhost:3513';
const STEP = 0.02, W = 240, PIX = 18, STILL = 0.004;
// Structural metric (robust against ambient, time-based animation such as the 3D scene's idle float and twinkling
// stars): 80px-wide greyscale, a pixel counts when it moved by > 28/255, a step is "visibly changed" at ≥ 2 %.
const SW = 80, SPIX = 28, SSTILL = 0.02;
const OUT = path.join(HERE, LABEL);
fs.mkdirSync(OUT, { recursive: true });

const gray = async (buf, h) => sharp(buf).resize(W, h, { fit: 'fill' }).greyscale().raw().toBuffer();
const sgray = async (tile, th) => sharp(tile).resize(SW, Math.round(SW * th / W), { fit: 'fill' }).blur(0.6).greyscale().raw().toBuffer();
const sdiff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > SPIX) n++; return n / a.length; };
const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > PIX) n++; return n / a.length; };

// Dead stretch = a run of steps in which no frame differs visibly from the run's FIRST frame (so slow but steady
// drifts accumulate and count as change, while ambient idle animation does not).
function deadRuns(grays, travel, vh) {
  const steps = grays.length - 1, dead = [];
  let anchor = 0, still = 0;
  const close = (end) => {
    const run = end - anchor;
    if (run <= 0) return;
    still += run;
    const fromPct = anchor * STEP * 100, toPct = end * STEP * 100, pct = toPct - fromPct, vhLen = pct / 100 * travel / vh * 100;
    if (pct >= 15 || vhLen >= 40) dead.push({ from: +fromPct.toFixed(0), to: +toPct.toFixed(0), pct: +pct.toFixed(0), vh: +vhLen.toFixed(0) });
  };
  for (let k = 1; k <= steps; k++) {
    if (sdiff(grays[anchor], grays[k]) < SSTILL) continue;
    close(k - 1);
    anchor = k;
  }
  close(steps);
  // "Slow" stretches (hold-then-jump): runs where each single step changes < 2 % (it may still drift slowly).
  const slow = [];
  let run = 0;
  for (let k = 1; k <= steps + 1; k++) {
    if (k <= steps && sdiff(grays[k - 1], grays[k]) < SSTILL) { run++; continue; }
    if (run) {
      const fromPct = (k - 1 - run) * STEP * 100, pct = run * STEP * 100, vhLen = pct / 100 * travel / vh * 100;
      if (pct >= 15 || vhLen >= 40) slow.push({ from: +fromPct.toFixed(0), to: +(fromPct + pct).toFixed(0), pct: +pct.toFixed(0), vh: +vhLen.toFixed(0) });
    }
    run = 0;
  }
  return { dead, slow, stillPct: +(still / steps * 100).toFixed(0) };
}

// Re-analyse saved contact sheets (no browser): node measure.mjs before --from-sheets
if (process.argv.includes('--from-sheets')) {
  const data = JSON.parse(fs.readFileSync(path.join(HERE, `${LABEL}.json`), 'utf8'));
  for (const [key, vp] of Object.entries(data.viewports)) {
    const [width, height] = key.split('x').map(Number);
    const th = Math.round(W * height / width);
    for (const pin of vp.pins) {
      const file = path.join(HERE, pin.sheet);
      const tiles = [];
      for (let k = 0; k < pin.diffs.length; k++) tiles.push(await sharp(file).extract({ left: (k % 10) * (W + 4), top: Math.floor(k / 10) * (th + 4), width: W, height: th }).toBuffer());
      const grays = [];
      for (const t of tiles) grays.push(await sgray(t, th));
      const coarse = deadRuns(grays, pin.travel, height);
      Object.assign(pin, { stillPct: coarse.stillPct, dead: coarse.dead, slow: coarse.slow });
      console.log(key, pin.name, `${pin.heightLvh}lvh (travel ${pin.travelVh}vh)`, 'still', pin.stillPct + '%', 'dead', JSON.stringify(pin.dead), 'slow', JSON.stringify(pin.slow));
    }
  }
  fs.writeFileSync(path.join(HERE, `${LABEL}.json`), JSON.stringify(data, null, 1));
  process.exit(0);
}

const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
const result = { label: LABEL, base: BASE, date: new Date().toISOString(), viewports: {} };
for (const [width, height] of SIZES) {
  const key = `${width}x${height}`;
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  await page.goto(BASE + '/panat', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  // walk the whole story once so lazy images / the WebGL engine are created
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < total; y += height) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(120); }
  await page.waitForTimeout(1500);
  const pins = await page.evaluate(() => {
    const story = document.querySelector('#story');
    const vh = innerHeight;
    const out = [];
    for (const el of story.querySelectorAll('*')) {
      if (getComputedStyle(el).position !== 'sticky') continue;
      const pin = el.parentElement;
      const r = pin.getBoundingClientRect();
      const travel = Math.round(r.height - vh);
      if (travel < vh * 0.15) continue;
      const name = pin.id || pin.dataset.variant && `transition-${pin.dataset.variant}` || pin.dataset.case || String(pin.className).split(' ')[0];
      out.push({ name, top: Math.round(r.top + scrollY), height: Math.round(r.height), travel, heightLvh: +(r.height / vh * 100).toFixed(0), travelVh: +(travel / vh * 100).toFixed(0) });
    }
    return out;
  });
  const vp = result.viewports[key] = { pins: [], errors };
  for (const pin of pins) {
    const steps = Math.round(1 / STEP);
    const frames = [], diffs = [];
    let prev = null;
    const sheet = [];
    const th = Math.round(W * height / width);
    for (let s = 0; s <= steps; s++) {
      const f = s * STEP;
      await page.evaluate((v) => window.scrollTo(0, v), Math.round(pin.top + f * pin.travel));
      await page.waitForTimeout(pin.name.includes('sw3d') || pin.name === 'sw3d' ? 1100 : 550);
      const buf = await page.screenshot({ type: 'jpeg', quality: 70 });
      const g = await gray(buf, th);
      const d = prev ? diff(prev, g) : 1;
      prev = g;
      diffs.push(+d.toFixed(4));
      sheet.push(await sharp(buf).resize(W, th).jpeg({ quality: 70 }).toBuffer());
      frames.push(f);
    }
    const grays = [];
    for (const t of sheet) grays.push(await sgray(t, th));
    const { dead, slow, stillPct } = deadRuns(grays, pin.travel, height);
    // contact sheet, 10 per row
    const cols = 10, rows = Math.ceil(sheet.length / cols);
    const composite = sheet.map((input, i) => ({ input, left: (i % cols) * (W + 4), top: Math.floor(i / cols) * (th + 4) }));
    const file = `${key}-${pin.name}.jpg`;
    await sharp({ create: { width: cols * (W + 4), height: rows * (th + 4), channels: 3, background: '#ff00aa' } }).composite(composite).jpeg({ quality: 72 }).toFile(path.join(OUT, file));
    vp.pins.push({ ...pin, stillPct, dead, slow, diffs, sheet: `${LABEL}/${file}` });
    console.log(key, pin.name, `${pin.heightLvh}lvh (travel ${pin.travelVh}vh)`, 'still', stillPct + '%', 'dead', JSON.stringify(dead), 'slow', JSON.stringify(slow));
  }
  await ctx.close();
}
await browser.close();
fs.writeFileSync(path.join(HERE, `${LABEL}.json`), JSON.stringify(result, null, 1));
