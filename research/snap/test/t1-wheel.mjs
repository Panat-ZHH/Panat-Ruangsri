// Test 1: wheel stops before / past anchors and at far points (desktop 1440x900, Chromium).
import fs from 'node:fs';
import { HEADED, chromium, openPage, P6, jump, wheelTo, analyse, DIR } from './common.mjs';
const pages = process.argv.slice(2);
const b = await chromium.launch(HEADED);
const results = [];
for (const path of pages) {
  const { ctx, page } = await openPage(b, P6 + path);
  await page.mouse.move(720, 450);
  const vh = 900;
  const { anchors, max } = await page.evaluate(() => ({ anchors: __snapT.anchors(), max: __snapT.max() }));
  const cases = [];
  for (const a of anchors) {
    if (a.y <= 0) continue;
    const pin = a.radius < 1;
    cases.push({ kind: 'before', a, start: a.y - 0.45 * vh, stop: a.y - (pin ? 0.12 : 0.18) * vh });
    cases.push({ kind: 'over8', a, start: a.y - 0.25 * vh, stop: a.y + 0.08 * vh });
    cases.push({ kind: 'over20', a, start: a.y - 0.15 * vh, stop: a.y + 0.20 * vh });
  }
  // far points: ≥ 0.4 vh from every anchor, outside free zones
  const far = await page.evaluate(({ max, vh }) => { const A = __snapT.anchors(), out = [];
    for (let y = vh * 0.5; y < max - vh * 0.1; y += 37) if (A.every((a) => Math.abs(a.y - y) >= 0.4 * vh) && !__snapT.freeAt(y)) out.push(Math.round(y));
    return out; }, { max, vh });
  const pickFar = far.length ? [far[0], far[Math.floor(far.length / 2)], far[far.length - 1]] : [];
  for (const y of [...new Set(pickFar)]) cases.push({ kind: 'far', a: null, start: y - 0.3 * vh, stop: y });
  for (const c of cases) {
    if (c.stop >= max - 2 || c.stop <= 2) continue;
    await jump(page, Math.max(0, Math.min(max, c.start)));
    const w = await wheelTo(page, c.stop);
    const exp = await page.evaluate((p) => __snapT.expect(p, 1), w.intended);
    const s = await page.evaluate(() => __snapT.sample(3000));
    const r = analyse(s);
    const later = await page.evaluate(() => __snapT.sample(1500));
    const drift = Math.max(...later.map((x) => Math.abs(x[1] - r.final)));
    const target = exp ? exp.y : w.intended;
    const err = Math.round(r.final - target);
    const allowRev = c.kind === 'before' || c.kind === 'far' ? 0 : 1;
    const req = c.kind === 'far' || c.kind === 'over20' ? !exp : true; // requirement view
    const ok = Math.abs(err) <= 3 && r.settled && drift <= 1 && r.reversals <= allowRev;
    const row = { path, kind: c.kind, anchor: c.a && `${c.a.y}:${c.a.el}`, intended: Math.round(w.intended), expected: exp && `${exp.y}:${exp.el}`, final: Math.round(r.final), err, reversals: r.reversals, settled: r.settled, drift: Math.round(drift), ok, reqNoSnap: req };
    results.push(row);
    if (!ok || !req) { console.log('FAIL', JSON.stringify(row)); await page.screenshot({ path: `${DIR}fail-t1-${path.replace(/\//g, '_')}-${c.kind}-${Math.round(c.stop)}.png` }); }
  }
  console.log(path, 'cases', results.filter((r) => r.path === path).length, 'fails', results.filter((r) => r.path === path && (!r.ok || !r.reqNoSnap)).length);
  await ctx.close();
}
fs.writeFileSync(`${DIR}t1-${pages.join('+').replace(/\//g, '_')}.json`, JSON.stringify(results, null, 1));
await b.close();
