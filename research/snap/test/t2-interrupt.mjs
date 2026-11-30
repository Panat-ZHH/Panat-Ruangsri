// Test 2: wheel stop that triggers a snap, then wheel the other way mid-snap. Same script on phase5 (control, no snap).
import { HEADED, chromium, openPage, P5, P6, jump, analyse, DIR } from './common.mjs';
const b = await chromium.launch(HEADED);
const cases = [['/panat/founder', 1575], ['/panat/hobbys', 1976], ['/panat', 10890], ['/panat', 19162], ['/panat', 14280]];
const upSteps = Number(process.env.UP || 4);
for (const [base, label] of [[P6, 'phase6'], [P5, 'phase5']]) {
  for (const [path, a] of cases) {
    const { ctx, page } = await openPage(b, base + path);
    await page.mouse.move(720, 450);
    await jump(page, a - 0.45 * 900);
    for (let i = 0; i < 10; i++) { await page.mouse.wheel(0, 60); await page.waitForTimeout(16); } // +240px → stop ≈ a - 0.18vh
    const sampling = page.evaluate(() => __snapT.sample(3500));
    await page.waitForTimeout(Number(process.env.WAIT || 350));
    const y0 = await page.evaluate(() => scrollY);
    const t0 = Date.now();
    for (let i = 0; i < upSteps; i++) { await page.mouse.wheel(0, -60); await page.waitForTimeout(16); }
    const s = await sampling;
    // offset sample times to interrupt moment approx
    const ys = s.map((x) => x[1]);
    const iInt = ys.findIndex((y) => y >= y0 - 0.01);
    const after = ys.slice(iInt);
    const maxAfter = Math.max(...after);
    const final = ys[ys.length - 1];
    const later = await page.evaluate(() => __snapT.sample(1500));
    const drift = Math.max(...later.map((x) => Math.abs(x[1] - final)));
    const r = analyse(s);
    const verdict = final < y0 - 5 && Math.abs(final - a) > 10 && drift <= 1 ? 'user wins' : 'FIGHT?';
    console.log(label, path, 'anchor', a, 'y@interrupt', Math.round(y0), 'further down after interrupt', Math.round(maxAfter - y0), 'final', Math.round(final), 'reversals', r.reversals, 'drift', Math.round(drift), verdict);
    if (verdict !== 'user wins' && label === 'phase6') await page.screenshot({ path: `${DIR}fail-t2${path.replace(/\//g, '_')}-${a}.png` });
    await ctx.close();
  }
}
await b.close();
