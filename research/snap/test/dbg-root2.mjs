import { chromium, openPage, P5 } from './common.mjs';
const b = await chromium.launch();
const { page } = await openPage(b, P5 + '/');
await page.mouse.move(720, 450);
console.log(await page.evaluate(() => { const e = document.elementFromPoint(720, 450); const cs = (n) => getComputedStyle(n); return { el: e.tagName + '.' + e.className, html: cs(document.documentElement).overflow, body: cs(document.body).overflow, se: document.scrollingElement.tagName, bodyH: document.body.scrollHeight, osb: cs(document.documentElement).overscrollBehavior }; }));
await page.evaluate(() => { window.__w = 0; addEventListener('wheel', () => window.__w++, { passive: true }); });
for (let i = 0; i < 5; i++) { await page.mouse.wheel(0, 100); await page.waitForTimeout(50); }
await page.waitForTimeout(800);
console.log(await page.evaluate(() => [scrollY, __w]));
await b.close();
