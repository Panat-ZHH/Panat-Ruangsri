import { chromium, openPage, P6, PAGES, jump, wheelTo, analyse } from './common.mjs';
const b = await chromium.launch();
for (const p of PAGES) {
  const { ctx, page } = await openPage(b, P6 + p);
  const info = await page.evaluate(() => ({ lenis: __snapT.lenis(), max: __snapT.max(), ov: getComputedStyle(document.documentElement).overflowY + '/' + getComputedStyle(document.body).overflowY, anchors: __snapT.anchors().map((a) => `${a.y}:${a.el}`) }));
  console.log(p, JSON.stringify(info));
  await ctx.close();
}
// calibrate: wheel far from anchors on a detail page
const { ctx, page } = await openPage(b, P6 + '/panat/founder');
await page.mouse.move(720, 450);
console.log('jump', await jump(page, 3000));
const w = await wheelTo(page, 3200);
const s = await page.evaluate(() => __snapT.sample(2500));
console.log(w, analyse(s));
await b.close();
