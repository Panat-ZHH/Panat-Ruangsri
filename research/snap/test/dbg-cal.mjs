import { HEADED, chromium, openPage, P5, P6, jump, wheelTo, analyse } from './common.mjs';
const b = await chromium.launch(HEADED);
for (const base of [P5, P6]) {
  const { page } = await openPage(b, base + '/panat/software-developer');
  await page.mouse.move(720, 450);
  for (const st of [2528, 2528, 3000, 1500]) {
    const y = await jump(page, st);
    const w = await wheelTo(page, st + 312);
    const s = await page.evaluate(() => __snapT.sample(3000));
    console.log(base.slice(-4), y, w.intended, analyse(s).final);
  }
}
await b.close();
