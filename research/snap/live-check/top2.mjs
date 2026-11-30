import { chromium } from '/Users/panat.ruangsri/JARVIS/node_modules/playwright/index.mjs';
const b = await chromium.launch();
for (const base of process.argv.slice(2)) for (const ticks of [2,3,4]) {
  const ctx = await b.newContext({viewport:{width:1440,height:900}}); const page = await ctx.newPage();
  await page.goto(base+'/panat',{waitUntil:'networkidle'}); await page.waitForTimeout(1200); await page.mouse.move(720,450);
  for(let k=0;k<ticks;k++){await page.mouse.wheel(0,100);await page.waitForTimeout(16);}
  const ys=[]; for(let t=0;t<10;t++){await page.waitForTimeout(200); ys.push(await page.evaluate(()=>Math.round(scrollY)));}
  console.log(base.slice(0,40), ticks, ys.join(','));
  await ctx.close();
}
await b.close();
