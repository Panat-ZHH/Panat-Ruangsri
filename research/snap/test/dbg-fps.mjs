import { chromium, openPage, P6 } from './common.mjs';
for (const opt of [{ args: ['--use-angle=metal', '--enable-gpu'] }, { headless: false }]) {
  const b = await chromium.launch(opt);
  for (const p of ['/panat/software-developer', '/panat']) {
    const { ctx, page } = await openPage(b, P6 + p);
    const s = await page.evaluate(() => __snapT.sample(2000));
    console.log(JSON.stringify(opt), p, 'frames/2s', s.length);
    await ctx.close();
  }
  await b.close();
}
