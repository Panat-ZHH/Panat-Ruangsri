// Test 3: keyboard + in-page links + header links land exactly, no snap correction afterwards (desktop).
import { HEADED, chromium, openPage, P6, jump, wheelTo, analyse, DIR } from './common.mjs';
const BASE = process.env.BASE || P6;
const b = await chromium.launch(HEADED);
const keys = [['Space', ' ', 540], ['Shift+Space', ' ', -540], ['ArrowDown', 'ArrowDown', 70], ['ArrowUp', 'ArrowUp', -70], ['PageDown', 'PageDown', 540], ['PageUp', 'PageUp', -540], ['Home', 'Home', null], ['End', 'End', null]];
let fails = 0;
const report = (ok, msg) => { if (!ok) fails++; console.log(ok ? 'ok  ' : 'FAIL', msg); };
async function settle(page) {
  const s = await page.evaluate(() => __snapT.sample(2600));
  const r = analyse(s, { tail: 600 });
  const later = await page.evaluate(() => __snapT.sample(2000));
  const drift = Math.max(...later.map((x) => Math.abs(x[1] - r.final)));
  return { ...r, drift };
}
for (const path of ['/panat/founder', '/panat/hobbys', '/panat']) {
  const { ctx, page } = await openPage(b, BASE + path);
  await page.mouse.move(720, 450);
  const { anchors, max } = await page.evaluate(() => ({ anchors: __snapT.anchors().filter((a) => a.y > 0), max: __snapT.max() }));
  const starts = anchors.slice(1, 4).map((a) => Math.round(a.y - 0.15 * 900));
  for (const start of starts) for (const [name, key, off] of keys) {
    await page.click('body', { position: { x: 5, y: 450 }, force: true }).catch(() => {});
    const y = await jump(page, start);
    await page.keyboard.press(name === 'Shift+Space' ? 'Shift+Space' : key);
    const target = name === 'Home' ? 0 : name === 'End' ? max : Math.max(0, Math.min(max, y + off));
    const r = await settle(page);
    const ok = Math.abs(r.final - target) <= 1 && r.drift <= 1 && r.reversals === 0;
    report(ok, `${path} key ${name} from ${y} → ${Math.round(r.final)} (target ${Math.round(target)}) reversals ${r.reversals} drift ${r.drift}`);
    if (!ok) await page.screenshot({ path: `${DIR}fail-t3${path.replace(/\//g, '_')}-${name}-${start}.png` });
  }
  // wheel near an anchor then press PageDown 50ms later → no snap afterwards
  const a = anchors[2];
  await jump(page, a.y - 0.45 * 900);
  const w = await wheelTo(page, a.y - 0.15 * 900);
  await page.waitForTimeout(40);
  await page.keyboard.press('PageDown');
  const r = await settle(page);
  report(Math.abs(r.final - Math.min(max, w.intended + 540)) <= 1 && r.drift <= 1, `${path} wheel→PageDown: final ${Math.round(r.final)} expected ${Math.round(w.intended + 540)} drift ${r.drift}`);
  await ctx.close();
}
// in-page anchor links on the story outro + back to top
{
  const { ctx, page } = await openPage(b, BASE + '/panat');
  for (const href of ['#story-software', '#story-founder', '#story-restaurant']) {
    const max = await page.evaluate(() => __snapT.max());
    await jump(page, max);
    await page.mouse.move(720, 450);
    const link = page.locator(`.story-rm-outro a[href="${href}"]`);
    await link.click();
    const r = await settle(page);
    const top = await page.evaluate((h) => { let y = 0; for (let n = document.querySelector(h); n; n = n.offsetParent) y += n.offsetTop; return y; }, href);
    const ok = Math.abs(r.final - top) <= 2 && r.drift <= 1;
    report(ok, `/panat link ${href} → ${Math.round(r.final)} (element top ${top}) drift ${r.drift} reversals ${r.reversals}`);
    if (!ok) await page.screenshot({ path: `${DIR}fail-t3-link${href.slice(1)}.png` });
  }
  const max = await page.evaluate(() => __snapT.max());
  await jump(page, max);
  await page.locator('.story-rm-outro__top').click();
  const r = await settle(page);
  report(r.final <= 1 && r.drift <= 1, `/panat back to top → ${r.final} drift ${r.drift}`);
  await ctx.close();
}
// hobby index buttons (mouse) and header links
{
  const { ctx, page } = await openPage(b, BASE + '/panat/hobbys');
  for (const i of [0, 1, 2, 3]) {
    await jump(page, 0);
    const btn = page.locator('.hb-index button').nth(i);
    await btn.click();
    const r = await settle(page);
    const top = await page.evaluate((i) => { const el = document.querySelectorAll('.hb-row')[i]; let y = 0; for (let n = el; n; n = n.offsetParent) y += n.offsetTop; return y - parseFloat(getComputedStyle(el).scrollMarginTop); }, i);
    report(Math.abs(r.final - top) <= 2 && r.drift <= 1, `/panat/hobbys index ${i} → ${Math.round(r.final)} (row top − scroll-margin ${Math.round(top)}) drift ${r.drift} reversals ${r.reversals}`);
  }
  await jump(page, 1500);
  await page.locator('header a[href="/panat/founder"]').first().click();
  await page.waitForURL('**/panat/founder');
  const r = await settle(page);
  report(r.final <= 1 && r.drift <= 1, `header link hobbys→founder: scrollY ${r.final} drift ${r.drift}`);
  await page.locator('header a[href="/panat"]').first().click();
  await page.waitForURL(/\/panat$/);
  const r2 = await settle(page);
  report(r2.final <= 1 && r2.drift <= 1, `header wordmark founder→/panat: scrollY ${r2.final} drift ${r2.drift}`);
  await ctx.close();
}
console.log('fails', fails);
await b.close();
