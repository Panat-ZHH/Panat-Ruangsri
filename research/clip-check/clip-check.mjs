#!/usr/bin/env node
// Clipping audit for ruangsri.ch (phase 5). Usage + options: see README.md next to this file.
// Scrolls every page at every viewport (motion normal + reduced) and reports text/headings/images that are cut off.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// playwright is not a project dependency: use it if resolvable, else PLAYWRIGHT_PATH or ~/JARVIS/node_modules/playwright
async function loadPlaywright() {
  try { return await import('playwright'); } catch { /* fall through */ }
  const dir = process.env.PLAYWRIGHT_PATH || path.join(os.homedir(), 'JARVIS/node_modules/playwright');
  return import(pathToFileURL(path.join(dir, 'index.mjs')).href);
}
const { chromium } = await loadPlaywright();

const HERE = path.dirname(fileURLToPath(import.meta.url));
const env = process.env;
const BASE = (env.BASE || 'http://localhost:3514').replace(/\/$/, '');
const LONG = env.LONG === '1';
const list = (v, d) => (v ? v.split(',').map((s) => s.trim()).filter(Boolean) : d);
const PAGES = list(env.PAGES, [
  '/', '/panat',
  '/panat/software-developer', '/panat/founder', '/panat/side-jobs', '/panat/hobbys',
  '/panat/legal/impressum', '/panat/legal/privacy', '/panat/legal/cookies',
]);
const WIDTHS = list(env.WIDTHS, ['360', '390', '768', '1024', '1280', '1440', '1920', '2560']).map(Number);
const HEIGHTS = list(env.HEIGHTS, ['700', '900', '1200']).map(Number);
const MOTIONS = list(env.MOTIONS, ['normal', 'reduce']);
const CONCURRENCY = Number(env.CONCURRENCY || 6);
const STEP = Number(env.STEP || 0.6); // scroll step as a fraction of the viewport height
const TOL = Number(env.TOL || 2); // px
const IMG_CUT = Number(env.IMG_CUT || 0.08); // fraction of an image that may be cut by an overflow ancestor
const CROP = Number(env.CROP || 0.12); // object-fit: cover crop that counts as "content cropped"
const OUT_JSON = path.join(HERE, LONG ? 'report-long.json' : 'report.json');
const OUT_MD = path.join(HERE, LONG ? 'REPORT-LONG.md' : 'REPORT.md');
const SHOTS = path.join(HERE, LONG ? 'shots-long' : 'shots');

// ---------------------------------------------------------------- in-page audit (serialised into the page)
function installAudit(opts) {
  const { TOL, IMG_CUT, CROP } = opts;
  const W = window;
  W.__clip = { refs: new Map(), nextId: 1 };
  const idOf = (el) => {
    if (!el.__clipId) { el.__clipId = W.__clip.nextId++; W.__clip.refs.set(el.__clipId, el); }
    return el.__clipId;
  };
  const cssPath = (el) => {
    const parts = [];
    for (let e = el; e && e.nodeType === 1 && e !== document.body && parts.length < 4; e = e.parentElement) {
      let s = e.tagName.toLowerCase();
      if (e.id) { parts.unshift(`${s}#${e.id}`); break; }
      const cls = [...e.classList].filter((c) => !/^(is-|in$|on$|active|visible|revealed)/.test(c)).slice(0, 2);
      if (cls.length) s += '.' + cls.join('.');
      parts.unshift(s);
    }
    return parts.join(' > ');
  };
  const sectionOf = (el) => {
    const s = el.closest('[data-case],[data-chapter],section[id],article[id],header,footer,main');
    if (!s) return 'page';
    if (s.dataset.case) return `case:${s.dataset.case}`;
    if (s.dataset.chapter) return `chapter:${s.dataset.chapter}`;
    return s.id ? `#${s.id}` : s.tagName.toLowerCase();
  };
  const clipOk = (el) => !!el.closest('[data-clip-ok]');
  const decorative = (el) => !!el.closest('[aria-hidden="true"]');
  const containsCB = (cs) => cs.transform !== 'none' || cs.filter !== 'none' || cs.perspective !== 'none' ||
    /paint|layout|strict|content/.test(cs.contain) || /transform|filter/.test(cs.willChange);
  // overflow-clipping ancestors that really clip `el` (respects absolute/fixed containing blocks)
  const clippers = (el) => {
    const out = [];
    let mode = null; // null | 'abs' | 'fixed'
    let cs0 = getComputedStyle(el);
    if (cs0.position === 'fixed') mode = 'fixed'; else if (cs0.position === 'absolute') mode = 'abs';
    for (let a = el.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
      const cs = getComputedStyle(a);
      let isCB = true;
      if (mode === 'abs') isCB = cs.position !== 'static' || containsCB(cs);
      else if (mode === 'fixed') isCB = containsCB(cs);
      if (isCB) {
        const cx = cs.overflowX === 'hidden' || cs.overflowX === 'clip' || /paint|strict|content/.test(cs.contain);
        const cy = cs.overflowY === 'hidden' || cs.overflowY === 'clip' || /paint|strict|content/.test(cs.contain);
        const scrolls = /auto|scroll/.test(cs.overflowX + cs.overflowY);
        if (scrolls) return { list: out, scroller: true };
        if (cx || cy) out.push({ el: a, cx, cy });
        if (mode === 'abs') mode = null;
      }
      if (cs.position === 'fixed') mode = 'fixed';
      else if (cs.position === 'absolute' && mode === null) mode = 'abs';
    }
    return { list: out, scroller: false };
  };
  const padBox = (a) => {
    const r = a.getBoundingClientRect();
    const sx = a.offsetWidth ? r.width / a.offsetWidth : 1, sy = a.offsetHeight ? r.height / a.offsetHeight : 1;
    const left = r.left + a.clientLeft * sx, top = r.top + a.clientTop * sy;
    return { left, top, right: left + a.clientWidth * sx, bottom: top + a.clientHeight * sy, w: r.width, h: r.height };
  };
  const visible = (el) => {
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true })) return false;
    const r = el.getBoundingClientRect();
    return r.width > 2 && r.height > 2;
  };
  const inView = (r, vw, vh) => r.bottom > 0 && r.top < vh && r.right > -vw && r.left < vw * 2;
  const r2 = (n) => Math.round(n);

  W.__clipScan = () => {
    const vw = innerWidth, vh = innerHeight;
    const out = [];
    // (1) document horizontal overflow
    const sw = document.documentElement.scrollWidth;
    if (sw > vw + 1) {
      const culprits = [];
      for (const el of document.body.querySelectorAll('*')) {
        const r = el.getBoundingClientRect();
        if (r.width && r.right > vw + 1 && culprits.length < 5) {
          const c = clippers(el);
          if (!c.list.some((x) => x.cx) && !c.scroller) culprits.push(cssPath(el));
        }
      }
      // text can overflow its own (fitting) box and still widen the document
      const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const rg = document.createRange();
      for (let n = tw.nextNode(); n && culprits.length < 5; n = tw.nextNode()) {
        if (!n.nodeValue.trim() || !n.parentElement) continue;
        rg.selectNodeContents(n);
        if (rg.getBoundingClientRect().right > vw + 1) culprits.push(`${cssPath(n.parentElement)} (text “${n.nodeValue.trim().slice(0, 30)}”)`);
      }
      out.push({ kind: 'doc-overflow-x', severity: 'high', id: 0, selector: culprits[0] || 'html', section: 'page',
        detail: `scrollWidth ${sw} > innerWidth ${vw}; culprits: ${culprits.join(' | ') || '?'}`, rect: null });
    }
    // (2) text cut by an overflow ancestor or the viewport
    const seen = new Set();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.nodeValue.trim().length > 0 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
    });
    const range = document.createRange();
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      if (!el || seen.has(el) || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|OPTION|TITLE)$/.test(el.tagName)) continue;
      const er = el.getBoundingClientRect();
      if (!inView(er, vw, vh) || clipOk(el)) continue;
      if (!visible(el)) continue;
      range.selectNodeContents(n);
      const lines = [...range.getClientRects()].filter((q) => q.width > 1 && q.height > 1);
      if (!lines.length) continue;
      const cs = getComputedStyle(el);
      const fs = parseFloat(cs.fontSize) || 16;
      const vTol = Math.max(TOL, fs * 0.18); // line boxes are taller than glyph ink
      const { list } = clippers(el);
      const boxes = list.map((x) => ({ ...x, b: padBox(x.el) })).filter((x) => x.b.w > 3 && x.b.h > 3);
      if (list.length && !boxes.length) continue; // visually-hidden (sr-only) pattern
      let worst = null; let anyVisible = false; let hiddenLines = 0;
      for (const q of lines) {
        let cutL = 0, cutR = 0, cutT = 0, cutB = 0, fullyOut = false;
        for (const { b, cx, cy } of boxes) {
          if (cx) { cutL = Math.max(cutL, b.left - q.left); cutR = Math.max(cutR, q.right - b.right); if (q.left >= b.right || q.right <= b.left) fullyOut = true; }
          if (cy) { cutT = Math.max(cutT, b.top - q.top); cutB = Math.max(cutB, q.bottom - b.bottom); if (q.top >= b.bottom || q.bottom <= b.top) fullyOut = true; }
        }
        // the viewport always clips horizontally (body/html overflow-x is hidden on this site)
        const vL = -q.left, vR = q.right - vw;
        if (q.right <= 0 || q.left >= vw) fullyOut = true;
        cutL = Math.max(cutL, vL); cutR = Math.max(cutR, vR);
        // a sliver of the line box (mostly the empty ascender/descender area) = no glyphs visible = hidden state
        if (q.height - Math.max(0, cutT) - Math.max(0, cutB) < fs * 0.35) fullyOut = true;
        if (q.width - Math.max(0, cutL) - Math.max(0, cutR) < fs * 0.3) fullyOut = true;
        if (fullyOut) { hiddenLines++; continue; }
        anyVisible = true;
        const h = Math.max(cutL, cutR), v = Math.max(cutT, cutB);
        if (h > TOL || v > vTol) {
          const amt = Math.max(h, v - vTol + TOL);
          if (!worst || amt > worst.amt) worst = { amt, h, v, q };
        }
      }
      if (!anyVisible) continue;
      if (!worst && hiddenLines && lines.length > 1) worst = { amt: 99, h: 0, v: 99, q: lines[0], lostLines: hiddenLines };
      if (!worst) continue;
      seen.add(el);
      const big = fs >= 32 || /^H[1-6]$/.test(el.tagName) || !!el.closest('h1,h2,h3,h4,h5,h6');
      const ellipsis = cs.textOverflow === 'ellipsis';
      const deco = decorative(el);
      out.push({
        kind: big ? 'heading-clipped' : 'text-clipped',
        severity: deco ? 'low' : ellipsis ? 'low' : big ? 'high' : 'medium',
        id: idOf(el), selector: cssPath(el), section: sectionOf(el), decorative: deco,
        text: n.nodeValue.trim().slice(0, 60), fontSize: r2(fs),
        detail: worst.lostLines ? `${worst.lostLines} line(s) fully hidden by overflow` :
          `cut ${r2(worst.h)}px horizontally / ${r2(worst.v)}px vertically${ellipsis ? ' (text-overflow: ellipsis)' : ''}`,
        rect: { x: r2(worst.q.left), y: r2(worst.q.top), w: r2(worst.q.width), h: r2(worst.q.height) },
      });
    }
    // (3) headings / images / figures partially outside the viewport horizontally
    // (4) images cut by an overflow ancestor, (5) screenshots cropped by object-fit: cover
    for (const el of document.body.querySelectorAll('h1,h2,h3,h4,h5,h6,img,picture,figure,video,svg[role="img"]')) {
      if (clipOk(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 8 || r.bottom <= 0 || r.top >= vh || r.right <= 0 || r.left >= vw) continue;
      if (!visible(el)) continue;
      const deco = decorative(el);
      const isImg = el.tagName === 'IMG' || el.tagName === 'VIDEO';
      const outL = -r.left, outR = r.right - vw;
      if (Math.max(outL, outR) > TOL && !(el.tagName === 'PICTURE' || el.tagName === 'FIGURE') ) {
        const frac = Math.max(0, outL) / r.width + Math.max(0, outR) / r.width;
        if (/^H/.test(el.tagName) || frac > IMG_CUT) out.push({
          kind: /^H/.test(el.tagName) ? 'heading-offscreen-x' : 'media-offscreen-x',
          severity: deco ? 'low' : /^H/.test(el.tagName) ? 'high' : 'medium', id: idOf(el), selector: cssPath(el), section: sectionOf(el),
          decorative: deco, detail: `${r2(Math.max(outL, outR))}px (${r2(frac * 100)}%) outside the viewport`,
          rect: { x: r2(r.left), y: r2(r.top), w: r2(r.width), h: r2(r.height) },
        });
      }
      if (!isImg) continue;
      const { list } = clippers(el);
      let L = Math.max(r.left, 0), R = Math.min(r.right, vw), T = r.top, B = r.bottom;
      for (const { el: a, cx, cy } of list) {
        const b = padBox(a);
        if (cx) { L = Math.max(L, b.left); R = Math.min(R, b.right); }
        if (cy) { T = Math.max(T, b.top); B = Math.min(B, b.bottom); }
      }
      // vertical viewport cuts are normal while scrolling: only count ancestor cuts vertically
      const visW = Math.max(0, R - L), visH = Math.max(0, B - T);
      const cut = 1 - (visW * visH) / (r.width * r.height);
      if (cut > IMG_CUT && visW * visH > 0) out.push({
        kind: 'image-clipped', severity: deco ? 'low' : 'medium', id: idOf(el), selector: cssPath(el), section: sectionOf(el),
        decorative: deco, src: (el.currentSrc || el.src || '').replace(location.origin, '').slice(0, 90),
        detail: `${r2(cut * 100)}% of the image box is cut by an overflow ancestor / the viewport edge`,
        rect: { x: r2(r.left), y: r2(r.top), w: r2(r.width), h: r2(r.height) },
      });
      if (el.tagName === 'IMG' && el.naturalWidth && r.width > 160) {
        const ocs = getComputedStyle(el);
        if (ocs.objectFit === 'cover') {
          const ra = el.naturalWidth / el.naturalHeight, rb = r.width / r.height;
          const crop = 1 - Math.min(ra, rb) / Math.max(ra, rb);
          const shot = /screen|shot|desktop|mobile|app|ui|site|dashboard|hero/i.test(el.currentSrc || el.src);
          if (crop > CROP) out.push({
            kind: 'object-fit-crop', severity: shot && !deco ? 'medium' : 'low', id: idOf(el), selector: cssPath(el), section: sectionOf(el),
            decorative: deco, src: (el.currentSrc || el.src || '').replace(location.origin, '').slice(0, 90),
            detail: `object-fit: cover crops ${r2(crop * 100)}% of the ${shot ? 'screenshot' : 'image'} (natural ${el.naturalWidth}x${el.naturalHeight}, box ${r2(r.width)}x${r2(r.height)})`,
            rect: { x: r2(r.left), y: r2(r.top), w: r2(r.width), h: r2(r.height) },
          });
        }
      }
    }
    return out;
  };
  // position of an element relative to its first clipping ancestor (to tell moving/animated from static)
  W.__clipPos = (id) => {
    const el = W.__clip.refs.get(id);
    if (!el || !el.isConnected) return null;
    const r = el.getBoundingClientRect();
    const c = clippers(el).list[0];
    const b = c ? padBox(c.el) : { left: 0, top: 0 };
    return { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height };
  };
  W.__clipMark = (rects) => {
    const host = document.createElement('div');
    host.id = '__clipmarks';
    host.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647';
    for (const q of rects) {
      const d = document.createElement('div');
      d.style.cssText = `position:absolute;left:${q.x - 2}px;top:${q.y - 2}px;width:${q.w + 4}px;height:${q.h + 4}px;outline:3px solid #ff00b4;outline-offset:0;background:rgba(255,0,180,.08)`;
      host.appendChild(d);
    }
    document.body.appendChild(host);
  };
  W.__clipUnmark = () => document.getElementById('__clipmarks')?.remove();
}

// long-strings mode: stress every heading with long German/English words
function injectLong() {
  const words = [
    'Lehrstellenbewerbungsverwaltungsplattform', 'Internationalisierungsvorbereitung',
    'Unternehmenskommunikationsstrategie', 'Counterrevolutionary-Internationalization',
    'Bewerbungsunterlagenzusammenstellung', 'Mitarbeiterzufriedenheitsumfrageauswertung',
  ];
  let i = 0;
  for (const h of document.querySelectorAll('h1,h2,h3,h4')) {
    const walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
    let best = null;
    for (let n = walker.nextNode(); n; n = walker.nextNode()) if (!best || n.nodeValue.length > best.nodeValue.length) best = n;
    if (best && best.nodeValue.trim()) best.nodeValue = `${best.nodeValue.trim()} ${words[i++ % words.length]}`;
  }
  window.dispatchEvent(new Event('resize'));
}

// ---------------------------------------------------------------- runner
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const slugOf = (p) => (p === '/' ? 'home' : p.replace(/^\//, '').replace(/\//g, '_'));

async function auditOne(browser, job) {
  const { page: route, w, h, motion } = job;
  const ctx = await browser.newContext({
    viewport: { width: w, height: h }, reducedMotion: motion === 'reduce' ? 'reduce' : 'no-preference',
    isMobile: w < 768, hasTouch: w < 768, deviceScaleFactor: 1,
  });
  const p = await ctx.newPage();
  const consoleErrors = [];
  p.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200)); });
  p.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message.slice(0, 200)));
  const findings = [];
  let shot = null;
  try {
    await p.goto(BASE + route, { waitUntil: 'load', timeout: 60000 });
    await p.evaluate(() => document.fonts && document.fonts.ready);
    await sleep(motion === 'reduce' ? 300 : 900);
    await p.evaluate(installAudit, { TOL, IMG_CUT, CROP });
    if (LONG) { await p.evaluate(injectLong); await sleep(300); }
    const total = await p.evaluate(() => document.documentElement.scrollHeight);
    const step = Math.max(120, Math.round(h * STEP));
    const seenKey = new Set();
    for (let y = 0, i = 0; ; y += step, i++) {
      const yy = Math.min(y, Math.max(0, total - h));
      await p.evaluate((y) => window.scrollTo(0, y), yy);
      await sleep(motion === 'reduce' ? 90 : 160);
      let cands = await p.evaluate(() => window.__clipScan());
      if (cands.length) {
        // let transitions settle, then keep only what is still clipped
        const pos1 = await p.evaluate((ids) => ids.map((id) => window.__clipPos(id)), cands.map((c) => c.id));
        await sleep(motion === 'reduce' ? 250 : 850);
        const again = await p.evaluate(() => window.__clipScan());
        const keep = new Map(again.map((c) => [`${c.kind}|${c.id}`, c]));
        const pos2 = await p.evaluate((ids) => ids.map((id) => window.__clipPos(id)), cands.map((c) => c.id));
        const animated = new Set(cands.filter((c, k) => c.id && pos1[k] && pos2[k] &&
          (Math.abs(pos1[k].x - pos2[k].x) > 3 || Math.abs(pos1[k].y - pos2[k].y) > 3)).map((c) => c.id));
        cands = [...keep.values()];
        // nudge the scroll a little: scroll-driven motion relative to the clipper => in transit, not a static clip
        if (cands.length && yy + 40 < total - h) {
          const a = await p.evaluate((ids) => ids.map((id) => window.__clipPos(id)), cands.map((c) => c.id));
          await p.evaluate((y) => window.scrollTo(0, y), yy + Math.max(30, Math.round(h * 0.05)));
          await sleep(motion === 'reduce' ? 120 : 220);
          const b = await p.evaluate((ids) => ids.map((id) => window.__clipPos(id)), cands.map((c) => c.id));
          cands.forEach((c, k) => {
            if (c.id && a[k] && b[k] && (Math.abs(a[k].x - b[k].x) > 3 || Math.abs(a[k].y - b[k].y) > 3)) c.moving = 'scroll';
            else if (animated.has(c.id)) c.moving = 'time';
          });
          await p.evaluate((y) => window.scrollTo(0, y), yy);
          await sleep(motion === 'reduce' ? 90 : 200);
        }
        for (const c of cands) {
          if (c.moving && c.severity !== 'low') { c.severityStatic = c.severity; c.severity = 'low'; }
          c.scrollY = yy; c.step = i;
          const key = `${c.kind}|${c.selector}|${c.text || c.src || ''}`;
          if (seenKey.has(key)) continue;
          seenKey.add(key);
          findings.push(c);
        }
        const serious = cands.filter((c) => c.severity !== 'low');
        if (serious.length && !shot) {
          fs.mkdirSync(SHOTS, { recursive: true });
          shot = path.join(SHOTS, `${slugOf(route)}-${w}x${h}-${motion}.jpg`);
          await p.evaluate((rects) => window.__clipMark(rects), serious.map((c) => c.rect).filter(Boolean));
          // screenshots can time out when many WebGL pages run in parallel: never abort the audit for that
          await p.screenshot({ path: shot, type: 'jpeg', quality: 60, timeout: 60000 }).catch(() => { shot = null; });
          await p.evaluate(() => window.__clipUnmark());
        }
      }
      if (yy >= total - h) break;
      if (i > 400) break;
    }
  } catch (e) {
    consoleErrors.push('audit error: ' + e.message.slice(0, 200));
  }
  await ctx.close();
  return { ...job, findings, consoleErrors, shot: shot && path.relative(HERE, shot) };
}

async function main() {
  const t0 = Date.now();
  const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const jobs = [];
  for (const page of PAGES) for (const w of WIDTHS) for (const h of HEIGHTS) for (const motion of MOTIONS) jobs.push({ page, w, h, motion });
  // longest first (the story) so the pool stays busy
  jobs.sort((a, b) => (b.page === '/panat') - (a.page === '/panat'));
  if (fs.existsSync(SHOTS)) fs.rmSync(SHOTS, { recursive: true });
  const results = [];
  let done = 0;
  const worker = async () => {
    while (jobs.length) {
      const job = jobs.shift();
      const r = await auditOne(browser, job);
      results.push(r);
      done++;
      const n = r.findings.filter((f) => f.severity !== 'low').length;
      process.stdout.write(`[${done}] ${job.page} ${job.w}x${job.h} ${job.motion}: ${n} issue(s)${r.consoleErrors.length ? `, ${r.consoleErrors.length} console error(s)` : ''}\n`);
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  await browser.close();
  const secs = Math.round((Date.now() - t0) / 1000);
  writeReports(results, secs);
  const serious = results.flatMap((r) => r.findings).filter((f) => f.severity !== 'low').length;
  console.log(`\n${results.length} runs in ${secs}s, ${serious} high/medium finding instances -> ${path.relative(process.cwd(), OUT_MD)}`);
  if (env.STRICT === '1' && serious) process.exitCode = 1;
}

function writeReports(results, secs) {
  // group: page -> section -> selector+kind, with the list of sizes it fails at
  const groups = new Map();
  for (const r of results) for (const f of r.findings) {
    const key = `${r.page}|${f.section}|${f.selector}|${f.kind}`;
    if (!groups.has(key)) groups.set(key, {
      page: r.page, section: f.section, selector: f.selector, kind: f.kind, severity: f.severity,
      text: f.text, src: f.src, detail: f.detail, moving: f.moving, sizes: [], shots: new Set(),
    });
    const g = groups.get(key);
    const rank = { high: 3, medium: 2, low: 1 };
    if (rank[f.severity] > rank[g.severity]) { g.severity = f.severity; g.detail = f.detail; g.moving = f.moving; }
    g.sizes.push(`${r.w}x${r.h}${r.motion === 'reduce' ? ' (reduced)' : ''}`);
    if (r.shot && f.severity !== 'low') g.shots.add(r.shot);
  }
  const list = [...groups.values()].map((g) => ({ ...g, sizes: [...new Set(g.sizes)], shots: [...g.shots].slice(0, 3) }));
  const order = { high: 0, medium: 1, low: 2 };
  list.sort((a, b) => order[a.severity] - order[b.severity] || a.page.localeCompare(b.page) || a.section.localeCompare(b.section));
  const consoleErrors = results.filter((r) => r.consoleErrors.length).map((r) => ({ page: r.page, size: `${r.w}x${r.h}`, motion: r.motion, errors: r.consoleErrors }));
  const summary = {
    base: BASE, long: LONG, date: new Date().toISOString(), seconds: secs, runs: results.length,
    pages: PAGES, widths: WIDTHS, heights: HEIGHTS, motions: MOTIONS,
    counts: { high: list.filter((g) => g.severity === 'high').length, medium: list.filter((g) => g.severity === 'medium').length, low: list.filter((g) => g.severity === 'low').length },
  };
  fs.writeFileSync(OUT_JSON, JSON.stringify({ summary, groups: list, consoleErrors }, null, 1));
  const md = [];
  md.push(`# Clip check${LONG ? ' (long strings)' : ''} — ${summary.date.slice(0, 16).replace('T', ' ')}`, '');
  md.push(`Base \`${BASE}\` · ${summary.runs} runs (${PAGES.length} pages × widths ${WIDTHS.join('/')} × heights ${HEIGHTS.join('/')} × motion ${MOTIONS.join('/')}) in ${secs}s.`, '');
  md.push(`**${summary.counts.high} high · ${summary.counts.medium} medium** · ${summary.counts.low} low (decorative, moving/animated or ellipsis) finding groups. Console errors in ${consoleErrors.length} run(s).`, '');
  const fmtSizes = (s) => (s.length > 12 ? `${s.slice(0, 12).join(', ')} … (+${s.length - 12})` : s.join(', '));
  const byPage = (sev) => {
    const items = list.filter((g) => sev.includes(g.severity));
    if (!items.length) return md.push('_None._', '');
    let cur = '';
    for (const g of items) {
      const head = `${g.page} — ${g.section}`;
      if (head !== cur) { md.push(`### ${head}`, ''); cur = head; }
      md.push(`- **${g.severity}** \`${g.kind}\` \`${g.selector}\`${g.text ? ` “${g.text}”` : ''}${g.src ? ` (${g.src})` : ''}${g.moving ? ` _(moving: ${g.moving})_` : ''}`);
      md.push(`  - ${g.detail}`);
      md.push(`  - sizes: ${fmtSizes(g.sizes)}`);
      if (g.shots.length) md.push(`  - shots: ${g.shots.map((s) => `[${path.basename(s)}](${s})`).join(', ')}`);
    }
    md.push('');
  };
  md.push('## High + medium', '');
  byPage(['high', 'medium']);
  md.push('## Low (review only)', '', '<details><summary>show</summary>', '');
  byPage(['low']);
  md.push('</details>', '');
  if (consoleErrors.length) {
    md.push('## Console errors', '');
    for (const c of consoleErrors.slice(0, 40)) md.push(`- ${c.page} ${c.size} ${c.motion}: ${c.errors.slice(0, 3).join(' · ')}`);
    md.push('');
  }
  fs.writeFileSync(OUT_MD, md.join('\n'));
}

main().catch((e) => { console.error(e); process.exit(1); });
