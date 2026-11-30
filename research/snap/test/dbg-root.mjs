import { chromium, openPage, P6, jump } from './common.mjs';
const b = await chromium.launch();
const { page } = await openPage(b, (process.env.BASE||P6) + "/");
await page.mouse.move(720, 450);
console.log(await jump(page, 698));
const samp = page.evaluate(() => __snapT.sample(3500));
for (let i = 0; i < 5; i++) { await page.mouse.wheel(0, 60); await page.waitForTimeout(16); }
const s = await samp;
console.log(s.filter((_, i) => i % 6 === 0).map((x) => x.join(':')).join(' '));
await b.close();
